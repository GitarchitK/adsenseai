'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowRight, Clock, Globe, History, Search, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GROUPS, TOOLS, estimatedTime, getTool, shortName } from '@/lib/seo/registry'
import { scoreBand } from '@/lib/seo/scoring'
import { BAND } from './status'
import { clearHistory, displayInput, readHistory, type HistoryItem } from './history'

/** Command bar that starts a full-site audit. */
export function QuickAudit() {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!url.trim()) return setError('Enter your website’s address, for example example.com.')
    router.push(`/tools/seo-audit?url=${encodeURIComponent(url.trim())}`)
  }
  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="rounded-xl border border-border bg-card transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/15">
        <label htmlFor="quick-audit" className="sr-only">Your website</label>
        <div className="flex items-center gap-2 p-2 pl-4">
          <Globe className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            id="quick-audit"
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Enter your website to audit it, e.g. example.com"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setError(null)
            }}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? 'quick-audit-error' : 'quick-audit-hint'}
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-[15px]"
          />
          <Button type="submit" className="h-10 shrink-0 px-4">
            <span className="hidden sm:inline">Audit site</span>
            <span className="sm:hidden">Go</span>
            <ArrowRight aria-hidden />
          </Button>
        </div>
      </div>
      {error ? (
        <p id="quick-audit-error" role="alert" className="mt-2 px-1 text-sm text-red-700 dark:text-red-400">{error}</p>
      ) : (
        <p id="quick-audit-hint" className="mt-2 px-1 text-xs text-muted-foreground">Scans every page in your sitemap and gives you a ranked fix list. Usually 1–10 minutes, depending on size.</p>
      )}
    </form>
  )
}

function timeAgo(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} d ago`
}

/** Recent scans from every tool, stored only in this browser. */
export function RecentScans() {
  const [items, setItems] = useState<HistoryItem[] | null>(null)
  useEffect(() => setItems(readHistory().slice(0, 6)), [])
  if (!items?.length) return null
  return (
    <section aria-labelledby="recent-heading">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id="recent-heading" className="flex items-center gap-2 text-base font-semibold text-foreground">
          <History className="h-4 w-4 text-muted-foreground" aria-hidden /> Recent scans
        </h2>
        <button
          type="button"
          onClick={() => {
            clearHistory()
            setItems([])
          }}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          Clear
        </button>
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {items.map((h) => {
          const t = getTool(h.tool)
          if (!t) return null
          return (
            <li key={h.tool + h.input}>
              <Link href={`/tools/${h.tool}?url=${encodeURIComponent(h.input)}`} className="flex items-center gap-4 px-4 py-2.5 text-sm transition-colors hover:bg-muted/50">
                <span className="w-36 shrink-0 truncate text-muted-foreground">{shortName(t)}</span>
                <span className="min-w-0 flex-1 truncate text-foreground">{displayInput(h.input)}</span>
                {h.score !== null && <span className={`shrink-0 tabular-nums ${BAND[scoreBand(h.score)].text}`}>{h.score}</span>}
                <span className="hidden w-20 shrink-0 text-right text-xs text-muted-foreground sm:block">{timeAgo(h.at)}</span>
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Saved in this browser only. Opening one runs a fresh scan.</p>
    </section>
  )
}

/** Every tool as a card, grouped by category, with a filter for small screens (the sidebar has its own). */
export function ToolGrid() {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const live = useMemo(() => TOOLS.filter((t) => t.status === 'live' && (!q || `${t.name} ${t.tagline}`.toLowerCase().includes(q))), [q])
  return (
    <div className="space-y-10">
      <div className="relative max-w-sm lg:hidden">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label htmlFor="grid-filter" className="sr-only">Find a tool</label>
        <input
          id="grid-filter"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a tool"
          className="h-11 w-full rounded-md border border-input bg-background pl-9 pr-3 text-base text-foreground placeholder:text-muted-foreground"
        />
      </div>
      {GROUPS.map((g) => {
        const list = live.filter((t) => t.group === g.id)
        if (!list.length) return null
        return (
          <section key={g.id} aria-labelledby={`grid-${g.id}`}>
            <h2 id={`grid-${g.id}`} className="text-base font-semibold text-foreground">{g.name}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{g.description}</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {list.map((t) => (
                <li key={t.slug}>
                  <Link href={`/tools/${t.slug}`} className="group flex h-full flex-col rounded-lg border border-border bg-card p-4 transition-colors hover:border-foreground/20 hover:bg-muted/30">
                    <span className="flex items-start justify-between gap-3">
                      <span className="font-medium leading-snug text-foreground">{t.name}</span>
                      <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
                    </span>
                    <span className="mt-1 flex-1 text-[13px] leading-snug text-muted-foreground">{t.tagline}</span>
                    <span className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{estimatedTime(t)}</span>
                      {t.ai && <span className="inline-flex items-center gap-1"><Sparkles className="h-3 w-3" aria-hidden />Uses AI</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {!live.length && <p className="text-sm text-muted-foreground">No tools match “{query}”.</p>}
    </div>
  )
}
