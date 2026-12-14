'use client'

import { useCallback, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth/auth-provider'
import { trackEvent } from '@/lib/analytics'
import type { ProductId } from '@/lib/payments/products'

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js'

interface RazorpayResponse {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}
interface RazorpayInstance {
  open(): void
  on(event: 'payment.failed', cb: (r: { error?: { description?: string } }) => void): void
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance
  }
}

let scriptPromise: Promise<void> | null = null
function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SCRIPT
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      scriptPromise = null
      reject(new Error('Razorpay checkout failed to load'))
    }
    document.head.appendChild(s)
  })
  return scriptPromise
}

export type CheckoutStatus = 'idle' | 'starting' | 'paying' | 'confirming' | 'paid' | 'error'

export interface PaidResult {
  product: ProductId
  reportId: string | null
  passUntil: string | null
}

const post = async (url: string, body: unknown) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => null)
  return { res, data }
}

/** Razorpay Checkout for a fixed product. Prices and access are decided on the server. */
export function useCheckout(onPaid?: (r: PaidResult) => void) {
  const { user, openSignIn } = useAuth()
  const router = useRouter()
  const [status, setStatus] = useState<CheckoutStatus>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const busy = useRef(false)

  const buy = useCallback(
    async (product: ProductId, reportId?: string) => {
      if (busy.current) return
      if (!user) {
        openSignIn(product === 'pass' ? 'Sign in to buy the 30-day pass. Your purchase is saved to your account.' : 'Sign in to unlock this report. It’s saved to your account.')
        return
      }
      busy.current = true
      setStatus('starting')
      setMessage(null)
      const stop = (s: CheckoutStatus, m: string | null = null) => {
        busy.current = false
        setStatus(s)
        setMessage(m)
      }
      try {
        const [{ res, data }] = await Promise.all([post('/api/pay/order', { product, reportId }), loadCheckout()])
        if (!res.ok) {
          if (data?.error?.code === 'sign-in') openSignIn()
          if (data?.error?.code === 'already-unlocked' || data?.error?.code === 'has-pass') router.refresh()
          return stop('error', data?.error?.message ?? 'We couldn’t start the payment. Please try again.')
        }
        trackEvent('checkout_start', { product })
        setStatus('paying')
        const rzp = new window.Razorpay!({
          key: data.keyId,
          order_id: data.orderId,
          amount: data.amount,
          currency: data.currency,
          name: data.name,
          description: data.description,
          prefill: data.prefill,
          theme: { color: '#C0161F' },
          modal: {
            // Closing the window isn't an error; nothing was charged.
            ondismiss: () => busy.current && stop('idle'),
            confirm_close: true,
          },
          handler: async (r: RazorpayResponse) => {
            setStatus('confirming')
            const { res: vr, data: vd } = await post('/api/pay/verify', { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }).catch(() => ({ res: null, data: null }))
            if (!vr?.ok) {
              return stop('error', vd?.error?.message ?? 'We received your payment but couldn’t confirm it yet. Access is added automatically within a few minutes.')
            }
            trackEvent('checkout_paid', { product })
            stop('paid')
            onPaid?.({ product: vd.product, reportId: vd.reportId, passUntil: vd.passUntil })
            router.refresh()
          },
        })
        // Shown inside Razorpay's window too; we keep the latest reason for after it closes.
        rzp.on('payment.failed', (r) => setMessage(r.error?.description ? `Payment failed: ${r.error.description}` : 'Payment failed. You weren’t charged; please try again.'))
        rzp.open()
      } catch {
        stop('error', 'We couldn’t open the payment window. Check your connection, or turn off any blocker for checkout.razorpay.com, and try again.')
      }
    },
    [user, openSignIn, router, onPaid],
  )

  return { buy, status, message, busy: status === 'starting' || status === 'paying' || status === 'confirming' }
}
