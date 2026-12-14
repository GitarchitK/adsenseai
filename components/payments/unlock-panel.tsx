'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/components/auth/auth-provider'
import type { ReportAccess } from '@/lib/payments/reports'
import { PASS_AUDITS, PASS_DAYS, PRODUCTS, formatInr } from '@/lib/payments/products'
import type { PreviewInfo } from '@/lib/seo/report-preview'
import { BuyButton } from './buy-button'

type Preview = Extract<ReportAccess, { mode: 'preview' }>

/** What a free preview leaves out, and the ways to unlock it. */
export function UnlockPanel({ reportId, info, access }: { reportId: string; info: PreviewInfo; access: Preview }) {
  const router = useRouter()
  const { openSignIn } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pass = access.pass
  const canUsePass = !!pass && pass.remaining > 0

  const usePass = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/reports/${reportId}/unlock`, { method: 'POST' })
      const data = await res.json().catch(() => null)
      if (res.status === 401) openSignIn('Sign in to use your pass.')
      if (!res.ok) throw new Error(data?.error?.message ?? 'We couldn’t unlock this report. Please try again.')
      router.refresh()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const items = [
    `${info.hiddenFindings} more finding${info.hiddenFindings === 1 ? '' : 's'}, each with every affected page and how to fix it`,
    `Page explorer for all ${info.pagesChecked.toLocaleString('en-IN')} pages, with CSV export`,
    ...info.advanced,
    'AI action plan, content review of your key pages and suggested titles',
    'Fix list for your AI coding assistant (PDF or Markdown), and a printable PDF',
  ]

  return (
    <section id="unlock" aria-labelledby="unlock-heading" className="scroll-mt-28 rounded-lg border border-border bg-card p-5 sm:p-6 print:hidden">
      <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <h2 id="unlock-heading" className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Lock className="size-4 text-muted-foreground" aria-hidden /> This is a free preview
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">The full report adds:</p>
          <ul className="mt-3 space-y-1.5 text-sm text-foreground">
            {items.map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">Once unlocked, anyone with this link can see the full report for 12 months.</p>
        </div>

        <div className="w-full space-y-2 md:w-64">
          {canUsePass ? (
            <>
              <Button className="h-10 w-full" onClick={usePass} disabled={busy}>
                {busy && <Loader2 className="animate-spin" aria-hidden />}
                Unlock with your pass
              </Button>
              <p className="text-xs text-muted-foreground">
                Uses 1 of your remaining {pass!.remaining} full report{pass!.remaining === 1 ? '' : 's'}. Pass active until{' '}
                {new Date(pass!.until).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}.
              </p>
            </>
          ) : (
            <>
              <BuyButton product="report" reportId={reportId} className="h-10 w-full">
                Unlock full report · {formatInr(PRODUCTS.report.amount)}
              </BuyButton>
              {pass ? (
                <p className="text-xs text-muted-foreground">You’ve used all the full reports in your pass. <Link href="/pricing" className="underline underline-offset-4">Extend your pass</Link>.</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Or get the <Link href="/pricing" className="underline underline-offset-4">{PASS_DAYS}-day pass</Link> ({formatInr(PRODUCTS.pass.amount)}) for up to {PASS_AUDITS} full reports.
                </p>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
