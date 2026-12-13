'use client'

import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'

/**
 * Named steps while a scan runs. Single-page tools don't stream progress, so steps advance on a
 * timer and the last one stays active until the result arrives (it never claims to be done early).
 */
export function ScanProgress({ steps, stepMs = 1200 }: { steps: string[]; stepMs?: number }) {
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (active >= steps.length - 1) return
    const t = setTimeout(() => setActive((a) => a + 1), stepMs)
    return () => clearTimeout(t)
  }, [active, steps.length, stepMs])

  return (
    <div role="status" aria-live="polite" className="rounded-lg border border-border bg-card p-5">
      <ol className="space-y-3">
        {steps.map((step, i) => {
          const done = i < active
          const current = i === active
          return (
            <li key={step} className="flex items-center gap-3 text-sm">
              <span className="flex h-5 w-5 items-center justify-center">
                {done ? (
                  <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden />
                ) : current ? (
                  <Loader2 className="h-4 w-4 animate-spin text-foreground motion-reduce:animate-none" aria-hidden />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-border" aria-hidden />
                )}
              </span>
              <span className={current ? 'font-medium text-foreground' : done ? 'text-muted-foreground' : 'text-muted-foreground/70'}>
                {step}
                {current && '…'}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="sr-only">{steps[active]}</p>
    </div>
  )
}

/** Placeholder shaped like the result, shown under the progress steps. */
export function ResultSkeleton() {
  return (
    <div className="mt-6 space-y-4" aria-hidden>
      <div className="flex items-center gap-6 rounded-lg border border-border bg-card p-6">
        <div className="h-24 w-24 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-12 animate-pulse rounded-lg border border-border bg-muted/40 motion-reduce:animate-none" />
      ))}
    </div>
  )
}
