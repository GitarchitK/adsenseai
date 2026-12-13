'use client'

import { useState, type ReactNode } from 'react'
import { AlertOctagon, AlertTriangle, CheckCircle2, CircleSlash, Info } from 'lucide-react'

export function Panel({ id, title, description, children, action }: { id: string; title: string; description?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={id} className="text-base font-semibold text-foreground">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** A single bordered strip of key numbers. */
export function StatStrip({ stats }: { stats: { label: string; value: ReactNode; hint?: string }[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-px overflow-hidden rounded-lg border border-border bg-border">
      {stats.map((s) => (
        <div key={s.label} className="bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">{s.label}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums text-foreground">{s.value}</dd>
          {s.hint && <dd className="text-xs text-muted-foreground">{s.hint}</dd>}
        </div>
      ))}
    </dl>
  )
}

type Tone = 'ok' | 'bad' | 'warn' | 'info' | 'muted'

const TONE: Record<Tone, { text: string; icon: typeof Info }> = {
  ok: { text: 'text-emerald-700 dark:text-emerald-400', icon: CheckCircle2 },
  bad: { text: 'text-red-700 dark:text-red-400', icon: AlertOctagon },
  warn: { text: 'text-amber-700 dark:text-amber-400', icon: AlertTriangle },
  info: { text: 'text-sky-700 dark:text-sky-400', icon: Info },
  muted: { text: 'text-muted-foreground', icon: CircleSlash },
}

/** Icon + word, never colour alone. */
export function Status({ tone, children }: { tone: Tone; children: ReactNode }) {
  const t = TONE[tone]
  const Icon = t.icon
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${t.text}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {children}
    </span>
  )
}

/** One-line verdict at the top of a panel. */
export function Verdict({ tone, title, children }: { tone: 'ok' | 'bad' | 'warn'; title: string; children?: ReactNode }) {
  const t = TONE[tone]
  const Icon = t.icon
  return (
    <div className="flex gap-3 rounded-lg border border-border bg-card p-4">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${t.text}`} aria-hidden />
      <div className="min-w-0">
        <p className="font-medium text-foreground">{title}</p>
        {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
      </div>
    </div>
  )
}

/** Segmented filter for tables. */
export function Filter<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-md border border-border bg-card p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 rounded px-3 text-xs font-medium transition-colors ${value === o.value ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 tabular-nums text-muted-foreground">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Shows the first `initial` rows with a "Show all" button. */
export function useShowMore<T>(rows: T[], initial = 25) {
  const [all, setAll] = useState(false)
  const visible = all ? rows : rows.slice(0, initial)
  const button =
    rows.length > initial ? (
      <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 text-sm font-medium text-primary hover:underline">
        {all ? 'Show fewer' : `Show all ${rows.length}`}
      </button>
    ) : null
  return { visible, button }
}

export const tableClass = 'w-full text-sm'
export const thClass = 'px-4 py-2.5 text-left text-xs font-medium text-muted-foreground'
export const tdClass = 'px-4 py-2.5 align-top'
export const tableWrap = 'overflow-x-auto rounded-lg border border-border bg-card'

export function shortUrl(u: string, base?: string): string {
  try {
    const url = new URL(u)
    if (base && new URL(base).host === url.host) return url.pathname + url.search || '/'
    return url.host + (url.pathname === '/' ? '' : url.pathname) + url.search
  } catch {
    return u
  }
}

export function formatBytes(b: number | null | undefined): string {
  if (!b) return '—'
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`
  return `${(b / 1024 / 1024).toFixed(1)} MB`
}
