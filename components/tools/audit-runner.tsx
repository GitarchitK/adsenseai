'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, Check, Globe, Loader2, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AuditProgress } from '@/lib/seo/audit-types'
import { useTurnstile } from './turnstile'
import { trackEvent } from '@/lib/analytics'

const PHASES = ['Reading robots.txt and your sitemap', 'Scanning pages', 'Analysing the whole site', 'Speed test, report and action plan'] as const

type State =
  | { kind: 'idle' }
  | { kind: 'starting' }
  | { kind: 'running'; p: AuditProgress }
  | { kind: 'redirecting' }
  | { kind: 'error'; message: string; jobId?: string }

const post = async (url: string, body?: unknown): Promise<{ ok: boolean; status: number; data: any }> => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => null) }
}

function formatEta(s: number | null): string | null {
  if (s === null) return null
  if (s < 60) return 'Less than a minute left'
  const m = Math.round(s / 60)
  return m < 60 ? `About ${m} min left` : `About ${Math.floor(m / 60)} h ${m % 60} min left`
}

/**
 * Runs a full-site audit as a resumable job: starts it, crawls batch by batch (each a short request),
 * then builds the report. The job id is kept in the address so a reload resumes it.
 */
export function AuditRunner({ maxPages }: { maxPages: number }) {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const bot = useTurnstile(true)
  const autoStarted = useRef(false)
  const finishEarly = useRef(false)
  const startedAt = useRef(0)

  async function loop(id: string, first: AuditProgress) {
    let p = first
    let failures = 0
    while (true) {
      setState({ kind: 'running', p })
      if (p.status === 'done' && p.reportId) {
        trackEvent('audit_complete', { pages: p.pagesDone, seconds: Math.round((Date.now() - startedAt.current) / 1000) })
        setState({ kind: 'redirecting' })
        router.push(`/report/${p.reportId}`)
        return
      }
      if (p.status === 'error') {
        trackEvent('audit_error', { stage: 'finish' })
        setState({ kind: 'error', message: p.error ?? 'The audit failed.', jobId: id })
        return
      }
      const finishing = p.status === 'finalizing' || finishEarly.current
      // With the server queue running the batches, the page only watches (except for "finish now").
      const watching = !!p.background && !finishEarly.current
      if (watching) await new Promise((res) => setTimeout(res, 3000))
      const r = watching
        ? await fetch(`/api/audit/${id}`).then(async (res) => ({ ok: res.ok, status: res.status, data: await res.json().catch(() => null) }))
        : await post(`/api/audit/${id}/${finishing ? 'finish' : 'step'}`)
      if (!r.ok || !r.data) {
        // Transient failures (a cold start, a dropped connection) are retried a few times.
        const final = r.status === 404 || r.data?.error?.code === 'storage'
        if (final || ++failures > 3) {
          trackEvent('audit_error', { stage: 'step', status: r.status })
          if (r.status === 404) forgetJob()
          setState({ kind: 'error', message: r.data?.error?.message ?? 'The audit stopped responding.', jobId: r.status === 404 ? undefined : id })
          return
        }
        await new Promise((res) => setTimeout(res, 2000 * failures))
        continue
      }
      failures = 0
      p = r.data as AuditProgress
      // Another request (e.g. from before a reload) is still working on this job: wait instead of hammering.
      if (p.busy) await new Promise((res) => setTimeout(res, 2500))
    }
  }

  /** A job that no longer exists shouldn't be resumed again on reload. */
  function forgetJob() {
    const params = new URLSearchParams(window.location.search)
    if (!params.has('job')) return
    params.delete('job')
    const q = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${q ? `?${q}` : ''}`)
  }

  async function run(target: string) {
    if (!target.trim()) {
      setState({ kind: 'error', message: 'Enter your website’s address, for example example.com.' })
      return
    }
    finishEarly.current = false
    startedAt.current = Date.now()
    setState({ kind: 'starting' })
    trackEvent('audit_start')
    try {
      const r = await post('/api/audit', { url: target, turnstileToken: bot.token ?? undefined })
      bot.reset()
      if (!r.ok || !r.data?.id) {
        setState({ kind: 'error', message: r.data?.error?.message ?? 'The audit couldn’t start. Please try again.' })
        trackEvent('audit_error', { stage: 'start', status: r.status })
        return
      }
      const params = new URLSearchParams(window.location.search)
      params.delete('url')
      params.set('job', r.data.id)
      window.history.replaceState(null, '', `${window.location.pathname}?${params}`)
      await loop(r.data.id, r.data)
    } catch {
      setState({ kind: 'error', message: 'We lost the connection to the server. Check your internet connection and try again.' })
    }
  }

  async function resume(id: string) {
    startedAt.current = Date.now()
    setState({ kind: 'starting' })
    try {
      const res = await fetch(`/api/audit/${id}`)
      const data = await res.json().catch(() => null)
      if (!res.ok || !data) {
        if (res.status === 404) forgetJob()
        setState({ kind: 'error', message: data?.error?.message ?? 'This audit has expired or its progress was lost. Start a new one.' })
        return
      }
      await loop(id, data)
    } catch {
      setState({ kind: 'error', message: 'We lost the connection to the server. Check your internet connection and try again.', jobId: id })
    }
  }

  // Resume with ?job=, or start automatically with ?url= (e.g. "Run again") once the bot check is ready.
  useEffect(() => {
    if (autoStarted.current) return
    const params = new URLSearchParams(window.location.search)
    const job = params.get('job')
    const q = params.get('url')
    if (job && /^[a-f0-9]{16}$/.test(job)) {
      autoStarted.current = true
      resume(job)
    } else if (q) {
      setUrl(q)
      if (bot.ready) {
        autoStarted.current = true
        run(q)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bot.ready])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    run(url)
  }

  const busy = state.kind === 'starting' || state.kind === 'running' || state.kind === 'redirecting'
  const p = state.kind === 'running' ? state.p : null
  const phase = state.kind === 'starting' ? 0 : !p ? (state.kind === 'redirecting' ? 4 : -1) : p.status === 'crawling' ? 1 : p.status === 'finalizing' ? 2 : 4
  const pct = p && p.target ? Math.round((p.pagesDone / p.target) * 100) : 0

  return (
    <div>
      <form onSubmit={onSubmit} noValidate>
        <div className="rounded-xl border border-border bg-card transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/15">
          <label htmlFor="audit-url" className="sr-only">Your website</label>
          <div className="flex items-center gap-2 p-2 pl-4">
            <Globe className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <input
              id="audit-url"
              type="text"
              inputMode="url"
              autoComplete="url"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Enter your website, e.g. example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={busy}
              aria-invalid={state.kind === 'error' || undefined}
              aria-describedby={state.kind === 'error' ? 'audit-error' : 'audit-hint'}
              className="h-11 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-60 sm:text-[15px]"
            />
            <Button type="submit" disabled={busy || !bot.ready} className="h-10 shrink-0 px-4">
              <span className="hidden sm:inline">{busy ? 'Auditing…' : 'Start audit'}</span>
              <span className="sm:hidden">{busy ? '…' : 'Go'}</span>
              {!busy && <ArrowRight aria-hidden />}
            </Button>
          </div>
        </div>
        <p id="audit-hint" className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 px-1 text-xs text-muted-foreground">
          {state.kind === 'idle' && (
            <>
              <span>Try</span>
              <button type="button" onClick={() => run('https://www.adsensechecker.in')} className="rounded-md border border-border bg-background px-2 py-1 text-foreground hover:bg-muted">
                Example: adsensechecker.in
              </button>
            </>
          )}
          <span className="ml-auto">Every page in your sitemap, up to {maxPages.toLocaleString()} pages</span>
        </p>
        {bot.element}
        {state.kind === 'error' && (
          <div id="audit-error" role="alert" className="mt-3 flex flex-wrap items-start gap-3 rounded-lg border border-red-600/20 bg-red-500/5 px-4 py-3 text-sm text-red-700 dark:text-red-400">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">{state.message}</span>
            {state.jobId && (
              <Button type="button" variant="outline" size="sm" onClick={() => resume(state.jobId!)}>
                <RotateCw aria-hidden /> Continue audit
              </Button>
            )}
          </div>
        )}
      </form>

      {state.kind === 'idle' && (
        <div className="mt-8 grid gap-6 rounded-xl border border-dashed border-border p-6 sm:p-8 md:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-foreground">How it works</p>
            <ol className="mt-3 space-y-2.5">
              {PHASES.map((s, i) => (
                <li key={s} className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs tabular-nums text-foreground">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">What you’ll get</p>
            <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
              {[
                'Every sitemap page checked, plus pages found through links',
                'Site structure: click depth, orphan pages, internal links',
                'Duplicate content, canonical and sitemap problems',
                'A ranked fix list, a page explorer and a shareable report',
              ].map((x) => (
                <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />{x}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {busy && (
        <div role="status" aria-live="polite" className="mt-8 rounded-xl border border-border bg-card">
          {/* Headline numbers */}
          <div className="border-b border-border p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">{phase <= 1 ? 'Pages scanned' : 'Pages scanned · building your report'}</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums text-foreground">
                  {p ? p.pagesDone.toLocaleString() : 0}
                  <span className="text-lg font-normal text-muted-foreground"> of {p ? p.target.toLocaleString() : '…'}</span>
                </p>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                {p && phase === 1 && formatEta(p.etaSeconds) && <p>{formatEta(p.etaSeconds)}</p>}
                {p && p.sitemapUrls > 0 && <p className="text-xs">{p.sitemapUrls.toLocaleString()} URLs in your sitemap</p>}
              </div>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${phase >= 2 ? 100 : pct}%` }} />
            </div>
            {p?.lastUrl && phase === 1 && <p className="mt-2 truncate text-xs text-muted-foreground">Latest: {p.lastUrl}</p>}
          </div>

          {/* Phases */}
          <ol className="space-y-3 p-5 sm:p-6">
            {PHASES.map((label, i) => {
              const done = i < phase
              const active = i === phase
              return (
                <li key={label} className="flex items-center gap-3 text-sm">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                    {done ? <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden /> : active ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <span className="h-1.5 w-1.5 rounded-full bg-border" aria-hidden />}
                  </span>
                  <span className={active ? 'font-medium text-foreground' : done ? 'text-muted-foreground' : 'text-muted-foreground/70'}>{label}</span>
                </li>
              )
            })}
          </ol>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 text-xs text-muted-foreground sm:px-6">
            <span className="min-w-0 flex-1">
              {p && p.errors > 0 && <>{p.errors} page{p.errors === 1 ? '' : 's'} failed to load · </>}
              {p && p.rateLimited > 0 && <>The site is limiting requests, so we’ve slowed down · </>}
              Keep this tab open. If you close it, reopen this page’s link to continue.
            </span>
            {p && phase === 1 && p.pagesDone > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={finishEarly.current}
                onClick={() => {
                  finishEarly.current = true
                  setState({ kind: 'running', p: { ...p } })
                }}
              >
                {finishEarly.current ? 'Finishing after this batch…' : `Finish with ${p.pagesDone.toLocaleString()} pages`}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
