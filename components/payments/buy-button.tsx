'use client'

import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ProductId } from '@/lib/payments/products'
import { useCheckout } from './use-checkout'

const LABEL: Record<string, string> = { starting: 'Opening checkout…', paying: 'Waiting for payment…', confirming: 'Confirming payment…' }

/** A product's buy button with its own progress and error line. */
export function BuyButton({ product, reportId, children, className }: { product: ProductId; reportId?: string; children: React.ReactNode; className?: string }) {
  const { buy, status, message, busy } = useCheckout()
  return (
    <div className="space-y-2">
      {status === 'paid' ? (
        <p role="status" className="rounded-md border border-border bg-muted/40 px-3 py-2.5 text-sm text-foreground">
          Payment received. {product === 'pass' ? 'Your pass is active' : 'The report is unlocked'}, and a receipt is on its way.{' '}
          <Link href="/account" className="underline underline-offset-4">View your account</Link>
        </p>
      ) : (
        <Button className={className} onClick={() => buy(product, reportId)} disabled={busy}>
          {busy && <Loader2 className="animate-spin" aria-hidden />}
          {busy ? LABEL[status] : children}
        </Button>
      )}
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </div>
  )
}
