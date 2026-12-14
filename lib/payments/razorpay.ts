/**
 * Razorpay over its REST API (no SDK needed): orders, payments, and signature checks.
 * Docs: https://razorpay.com/docs/api/orders/ and https://razorpay.com/docs/webhooks/validate-test/
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

const API = 'https://api.razorpay.com/v1'

export function razorpayConfigured(): boolean {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
}

export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID ?? ''
export const isTestMode = () => razorpayKeyId().startsWith('rzp_test_')

export class RazorpayError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message)
  }
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // Never echo Razorpay's raw error to users; log it for us.
    console.error('[razorpay]', method, path, res.status, data?.error?.description ?? data)
    throw new RazorpayError(data?.error?.description ?? `Razorpay returned ${res.status}`, res.status)
  }
  return data as T
}

export interface RazorpayOrder {
  id: string
  amount: number
  currency: string
  receipt: string | null
  status: 'created' | 'attempted' | 'paid'
}

export interface RazorpayPayment {
  id: string
  order_id: string | null
  amount: number
  currency: string
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed'
  amount_refunded?: number
  email?: string
  method?: string
}

export function createRazorpayOrder(input: { amount: number; currency: string; receipt: string; notes: Record<string, string> }) {
  return call<RazorpayOrder>('POST', '/orders', input)
}

export function fetchPayment(paymentId: string) {
  return call<RazorpayPayment>('GET', `/payments/${encodeURIComponent(paymentId)}`)
}

/** Needed only when automatic capture is off in the Razorpay dashboard. */
export function capturePayment(paymentId: string, amount: number, currency: string) {
  return call<RazorpayPayment>('POST', `/payments/${encodeURIComponent(paymentId)}/capture`, { amount, currency })
}

function safeEqualHex(expected: string, given: string): boolean {
  if (!/^[a-f0-9]+$/i.test(given)) return false
  const a = Buffer.from(expected, 'hex')
  const b = Buffer.from(given, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Checkout success: signature = HMAC-SHA256(order_id + "|" + payment_id, key secret). */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, secret = process.env.RAZORPAY_KEY_SECRET ?? ''): boolean {
  if (!secret || !orderId || !paymentId || !signature) return false
  const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
  return safeEqualHex(expected, signature)
}

/** Webhooks: signature = HMAC-SHA256(raw request body, webhook secret). */
export function verifyWebhookSignature(rawBody: string, signature: string | null, secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? ''): boolean {
  if (!secret || !signature) return false
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex')
  return safeEqualHex(expected, signature)
}
