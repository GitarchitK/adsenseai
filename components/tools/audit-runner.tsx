'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTurnstile } from './turnstile'

const STEPS = ['Finding pages', 'Scanning pages', 'Checking site settings', 'Measuring speed', 'Building your report', 'Writing your action plan']

interface Progress {
  step: string
  detail?: string
  done?: number
  total?: number
}

type State = { kind: 'idle' } | { kind: 'running'; progress: Progress } | { kind: 'error'; message: string } | { kind: 'redirecting' }

/** Starts a full audit, shows real progress from the server stream, then opens the saved report. */
export function AuditRunner() {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const started = useRef(false)
  const bot = useTurnstile(true)

  async function run(target: string) {
    if (!target.trim()) {
      setState({ kind: 'error', message: 'Enter your website’s address, for example example.com.' })
      return
    }
    setState({ kind: 'running', progress: { step: STEPS[0] } })
    try {
      const res = await fetch('/api/audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: target, turnstileToken: bot.token ?? undefined }) })
      bot.reset()
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null)
        setState({ kind: 'error', message: j?.error?.message ?? 'The audit couldn’t start. Please try again.' })
        return
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.trim()) continue
          const ev = JSON.parse(line)
          if (ev.type === 'progress') setState({ kind: 'running', progress: ev })
          if (ev.type === 'error') return setState({ kind: 'error', message: ev.message })
          if (ev.type === 'done') {
            setState({ kind: 'redirecting' })
            router.push(`/report/${ev.id}`)
            return
          }
        }
      }
      setState({ kind: 'error', message: 'The connection closed before the audit finished. Please try again.' })
    } catch {
      setState({ kind: 'error', message: 'We lost the connection to the server. Check your internet connection and try again.' })
    }
  }

  // Start automatically when opened with ?url= (e.g. "Run again"), once the bot check has a token.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('url')
    if (q) setUrl(q)
    if (q && bot.ready && !started.current) {
      started.current = true
      run(q)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bot.ready])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    run(url)
  }

  const busy = state.kind === 'running' || state.kind === 'redirecting'
  const current = state.kind === 'running' ? STEPS.indexOf(state.progress.step) : state.kind === 'redirecting' ? STEPS.length : -1

  return (
    <div>
      <form onSubmit={onSubmit} noValidate className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <label htmlFor="audit-url" className="mb-1.5 block text-sm font-medium text-foreground">Your website</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="audit-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={busy}
            aria-invalid={state.kind === 'error' || undefined}
            aria-describedby={state.kind === 'error' ? 'audit-error' : 'audit-hint'}
            className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-60 sm:flex-1 sm:text-sm"
          />
          <Button type="submit" size="lg" disabled={busy || !bot.ready} className="h-11 w-full sm:w-auto">{busy ? 'Auditing…' : 'Start audit'}</Button>
        </div>
        <p id="audit-hint" className="mt-2 text-xs text-muted-foreground">
          We check up to 25 pages, starting from your homepage. It usually takes 1–2 minutes.
        </p>
        {bot.element}
        {state.kind === 'error' && (
          <p id="audit-error" role="alert" className="mt-3 flex items-start gap-2 text-sm text-red-700 dark:text-red-400">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {state.message}
          </p>
        )}
      </form>

      {busy && (
        <div role="status" aria-live="polite" className="mt-6 rounded-lg border border-border bg-card p-5">
          <ol className="space-y-3">
            {STEPS.map((step, i) => {
              const done = i < current
              const active = i === current
              const p = state.kind === 'running' && active ? state.progress : null
              return (
                <li key={step} className="flex items-start gap-3 text-sm">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                    {done ? <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden /> : active ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <span className="h-1.5 w-1.5 rounded-full bg-border" aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={active ? 'font-medium text-foreground' : done ? 'text-muted-foreground' : 'text-muted-foreground/70'}>
                      {step}
                      {p?.total ? <span className="ml-2 tabular-nums text-muted-foreground">{p.done} of {p.total}</span> : null}
                    </span>
                    {p?.detail && <span className="block truncate text-xs text-muted-foreground">{p.detail}</span>}
                    {p?.total ? (
                      <span className="mt-2 block h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <span className="block h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.round(((p.done ?? 0) / p.total) * 100)}%` }} />
                      </span>
                    ) : null}
                  </span>
                </li>
              )
            })}
          </ol>
          {state.kind === 'redirecting' && <p className="mt-4 text-sm text-muted-foreground">Opening your report…</p>}
        </div>
      )}
    </div>
  )
}
