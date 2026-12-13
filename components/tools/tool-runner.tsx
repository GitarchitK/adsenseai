'use client'

import { useCallback, useEffect, useRef, useState, type ComponentType, type FormEvent } from 'react'
import { AlertCircle, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ToolDef } from '@/lib/seo/registry'
import type { Severity, ToolResult } from '@/lib/seo/types'
import { ScoreRing } from './score-ring'
import { IssueList } from './issue-list'
import { ResultSkeleton, ScanProgress } from './scan-progress'
import { SEVERITY } from './status'
import { useTurnstile } from './turnstile'
import { MetaTagsVisual } from './visuals/meta-tags'
import { BrokenLinksVisual, HeadingsVisual, ImagesVisual, LinksVisual, ReadabilityVisual } from './visuals/content'
import { IndexabilityVisual, RedirectsVisual, RobotsVisual, SchemaVisual, SecurityVisual, SitemapVisual } from './visuals/technical'
import { SocialVisual } from './visuals/social'
import { AiVisibilityVisual, MobileVisual, PageSpeedVisual, WeightVisual } from './visuals/performance'
import { AdsenseVisual, CompareVisual, ContentBriefVisual, ContentQualityVisual, KeywordVisual, MetaGeneratorVisual } from './visuals/ai-tools'

/** Tool-specific panels shown between the summary and the issue list. */
const VISUALS: Record<string, ComponentType<{ data: Record<string, unknown> }>> = {
  'meta-tags': MetaTagsVisual,
  'heading-structure': HeadingsVisual,
  readability: ReadabilityVisual,
  'image-seo': ImagesVisual,
  'link-analyzer': LinksVisual,
  'broken-links': BrokenLinksVisual,
  'robots-txt': RobotsVisual,
  'sitemap-validator': SitemapVisual,
  'redirect-checker': RedirectsVisual,
  indexability: IndexabilityVisual,
  'schema-validator': SchemaVisual,
  'security-headers': SecurityVisual,
  'social-preview': SocialVisual,
  'page-speed': PageSpeedVisual,
  'mobile-friendly': MobileVisual,
  'page-weight': WeightVisual,
  'ai-visibility': AiVisibilityVisual,
  'content-quality': ContentQualityVisual,
  'keyword-analyzer': KeywordVisual,
  'ai-meta-generator': MetaGeneratorVisual,
  'content-brief': ContentBriefVisual,
  'competitor-compare': CompareVisual,
  'adsense-readiness': AdsenseVisual,
}

const RECENT_KEY = 'seo-tools:recent'

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; result: ToolResult }

function verdict(r: ToolResult): string {
  const { critical, warning, notice } = r.counts
  if (critical) return `${critical} critical ${critical === 1 ? 'problem needs' : 'problems need'} fixing first.`
  if (warning) return `No critical problems. ${warning} ${warning === 1 ? 'warning is' : 'warnings are'} worth fixing.`
  if (notice) return `Looking good. ${notice} small ${notice === 1 ? 'improvement' : 'improvements'} to consider.`
  return 'Everything we checked passed.'
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}

export function ToolRunner({ tool }: { tool: Pick<ToolDef, 'slug' | 'name' | 'fields' | 'steps' | 'inputLabel' | 'submitLabel' | 'ai' | 'inputKind' | 'resultKind' | 'placeholder'> }) {
  const isText = tool.inputKind === 'text'
  const isGenerator = tool.resultKind === 'generator'
  const [url, setUrl] = useState('')
  const [fields, setFields] = useState<Record<string, string>>(() =>
    Object.fromEntries((tool.fields ?? []).map((f) => [f.name, f.options?.[0]?.value ?? ''])),
  )
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [recent, setRecent] = useState<string[]>([])
  const resultRef = useRef<HTMLDivElement>(null)
  const bot = useTurnstile(tool.ai)
  const autoRan = useRef(false)

  const run = useCallback(
    async (target: string, fresh = false) => {
      if (!target.trim()) {
        setState({ kind: 'error', message: 'Enter a website address to scan, for example example.com.' })
        return
      }
      setState({ kind: 'loading' })
      try {
        const res = await fetch(`/api/tools/${tool.slug}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: target, fields, fresh, turnstileToken: bot.token ?? undefined }),
        })
        const json = await res.json().catch(() => null)
        bot.reset()
        if (!res.ok || !json) {
          setState({ kind: 'error', message: json?.error?.message ?? 'Something went wrong. Please try again.' })
          return
        }
        const result = json as ToolResult
        setState({ kind: 'done', result })

        const params = new URLSearchParams(window.location.search)
        params.set('url', result.url)
        window.history.replaceState(null, '', `${window.location.pathname}?${params}`)

        const next = [result.url, ...recent.filter((u) => u !== result.url)].slice(0, 6)
        setRecent(next)
        try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)) } catch {}

        requestAnimationFrame(() => resultRef.current?.focus())
      } catch {
        setState({ kind: 'error', message: 'We couldn’t reach our server. Check your connection and try again.' })
      }
    },
    [fields, recent, tool.slug, bot],
  )

  useEffect(() => {
    try { setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')) } catch {}
    const fromQuery = new URLSearchParams(window.location.search).get('url')
    if (fromQuery) setUrl(fromQuery)
  }, [])

  // Run automatically when opened with ?url=, once the bot check (if any) has a token.
  useEffect(() => {
    const fromQuery = new URLSearchParams(window.location.search).get('url')
    if (fromQuery && bot.ready && !autoRan.current) {
      autoRan.current = true
      run(fromQuery)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bot.ready])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    run(url)
  }

  const loading = state.kind === 'loading'
  const Visual = VISUALS[tool.slug]
  // With extra fields the button goes last, so people fill everything in before submitting.
  const hasFields = (tool.fields ?? []).length > 0
  const submit = (
    <Button type="submit" size="lg" disabled={loading || !bot.ready} className="h-11 w-full sm:w-auto">
      {loading ? 'Analyzing…' : tool.submitLabel ?? 'Analyze page'}
    </Button>
  )

  return (
    <div>
      <form onSubmit={onSubmit} noValidate className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <label htmlFor="tool-url" className="mb-1.5 block text-sm font-medium text-foreground">
          {tool.inputLabel ?? 'Website or page URL'}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="tool-url"
            name="url"
            type="text"
            inputMode={isText ? 'text' : 'url'}
            autoComplete={isText ? 'off' : 'url'}
            autoCapitalize={isText ? 'sentences' : 'none'}
            spellCheck={isText}
            list={recent.length ? 'tool-url-recent' : undefined}
            placeholder={tool.placeholder ?? 'example.com/page'}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            aria-invalid={state.kind === 'error' || undefined}
            aria-describedby={state.kind === 'error' ? 'tool-error' : undefined}
            className="h-11 w-full min-w-0 rounded-md border border-input [&::-webkit-calendar-picker-indicator]:hidden sm:flex-1 bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-60 sm:text-sm"
          />
          {recent.length > 0 && (
            <datalist id="tool-url-recent">
              {recent.map((u) => <option key={u} value={u} />)}
            </datalist>
          )}
          {!hasFields && submit}
        </div>

        {(tool.fields ?? []).length > 0 && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {tool.fields!.map((f) => (
              <div key={f.name}>
                <label htmlFor={`field-${f.name}`} className="mb-1.5 block text-sm font-medium text-foreground">{f.label}</label>
                {f.options ? (
                  <select
                    id={`field-${f.name}`}
                    value={fields[f.name]}
                    onChange={(e) => setFields((s) => ({ ...s, [f.name]: e.target.value }))}
                    disabled={loading}
                    className="h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground sm:h-10 sm:text-sm"
                  >
                    {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : (
                  <input
                    id={`field-${f.name}`}
                    type="text"
                    required={f.required}
                    placeholder={f.placeholder}
                    value={fields[f.name]}
                    onChange={(e) => setFields((s) => ({ ...s, [f.name]: e.target.value }))}
                    disabled={loading}
                    className="h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground sm:h-10 sm:text-sm"
                  />
                )}
              </div>
            ))}
          </div>
        )}
        {hasFields && <div className="mt-4 flex sm:justify-end">{submit}</div>}

        {bot.element}
        {state.kind === 'error' && (
          <p id="tool-error" role="alert" className="mt-3 flex items-start gap-2 text-sm text-red-700 dark:text-red-400">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {state.message}
          </p>
        )}
      </form>

      {loading && (
        <div className="mt-6">
          <ScanProgress steps={tool.steps} />
          <ResultSkeleton />
        </div>
      )}

      {state.kind === 'done' && (
        <div ref={resultRef} tabIndex={-1} className="mt-8 space-y-8 focus:outline-none" aria-labelledby="result-heading">
          {isGenerator ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 id="result-heading" className="text-lg font-semibold text-foreground">{isText ? `Brief for “${state.result.url}”` : 'Results'}</h2>
                {!isText && <p className="mt-0.5 truncate text-sm text-muted-foreground">{state.result.finalUrl}</p>}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => run(state.result.url, true)}>
                <RotateCw aria-hidden /> Write new versions
              </Button>
            </div>
          ) : (
          <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <ScoreRing score={state.result.score} />
              <div className="min-w-0 flex-1">
                <h2 id="result-heading" className="text-lg font-semibold text-foreground">{verdict(state.result)}</h2>
                <p className="mt-1 truncate text-sm text-muted-foreground" title={state.result.finalUrl}>
                  {state.result.finalUrl}
                </p>
                <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  {(['critical', 'warning', 'notice', 'passed'] as Severity[]).map((s) => (
                    <div key={s} className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${SEVERITY[s].dot}`} aria-hidden />
                      <dt className="text-muted-foreground">{SEVERITY[s].plural}</dt>
                      <dd className="font-medium tabular-nums text-foreground">{state.result.counts[s]}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
              <span>
                Scanned {formatTime(state.result.scannedAt)}
                {state.result.cached && ' · saved result from the last hour'}
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => run(state.result.url, true)}>
                <RotateCw aria-hidden /> Scan again
              </Button>
            </div>
          </section>
          )}

          {Visual && state.result.data && <Visual data={state.result.data} />}

          {state.result.results.length > 0 && (
            <section aria-labelledby="findings-heading">
              <h2 id="findings-heading" className="mb-3 text-base font-semibold text-foreground">{isGenerator ? 'Your current title and description' : 'What to fix'}</h2>
              <IssueList results={state.result.results} />
            </section>
          )}
        </div>
      )}
    </div>
  )
}
