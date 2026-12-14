'use client'

import { useCallback, useEffect, useRef, useState, type ComponentType, type FormEvent, type KeyboardEvent } from 'react'
import dynamic from 'next/dynamic'
import { AlertCircle, ArrowRight, Check, Clock, CornerDownLeft, Globe, Link2, Plus, RotateCw, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { estimatedTime, getTool, type ToolDef } from '@/lib/seo/registry'
import { toolFixDoc } from '@/lib/seo/fix-report'
import { FixExport } from './fix-export'
import type { CheckResult, Severity, ToolResult } from '@/lib/seo/types'
import { ScoreRing } from './score-ring'
import { IssueList, IssueRow } from './issue-list'
import { ScanProgress } from './scan-progress'
import { SEVERITY } from './status'
import { useTurnstile } from './turnstile'
import { addHistory, displayInput, readHistory, type HistoryItem } from './history'
import { trackEvent } from '@/lib/analytics'

type VisualProps = { data: Record<string, unknown> }
const v = (load: () => Promise<ComponentType<VisualProps>>) =>
  dynamic(load, { loading: () => <div className="h-40 animate-pulse rounded-lg border border-border bg-muted/40 motion-reduce:animate-none" aria-hidden /> })

/**
 * Tool-specific panels shown in the Overview tab. Loaded on demand, so a tool page only downloads
 * the code for its own panel.
 */
const VISUALS: Record<string, ComponentType<VisualProps>> = {
  'meta-tags': v(() => import('./visuals/meta-tags').then((m) => m.MetaTagsVisual)),
  'heading-structure': v(() => import('./visuals/content').then((m) => m.HeadingsVisual)),
  readability: v(() => import('./visuals/content').then((m) => m.ReadabilityVisual)),
  'image-seo': v(() => import('./visuals/content').then((m) => m.ImagesVisual)),
  'link-analyzer': v(() => import('./visuals/content').then((m) => m.LinksVisual)),
  'broken-links': v(() => import('./visuals/content').then((m) => m.BrokenLinksVisual)),
  'robots-txt': v(() => import('./visuals/technical').then((m) => m.RobotsVisual)),
  'sitemap-validator': v(() => import('./visuals/technical').then((m) => m.SitemapVisual)),
  'redirect-checker': v(() => import('./visuals/technical').then((m) => m.RedirectsVisual)),
  indexability: v(() => import('./visuals/technical').then((m) => m.IndexabilityVisual)),
  'schema-validator': v(() => import('./visuals/technical').then((m) => m.SchemaVisual)),
  'security-headers': v(() => import('./visuals/technical').then((m) => m.SecurityVisual)),
  'social-preview': v(() => import('./visuals/social').then((m) => m.SocialVisual)),
  'page-speed': v(() => import('./visuals/performance').then((m) => m.PageSpeedVisual)),
  'mobile-friendly': v(() => import('./visuals/performance').then((m) => m.MobileVisual)),
  'page-weight': v(() => import('./visuals/performance').then((m) => m.WeightVisual)),
  'ai-visibility': v(() => import('./visuals/performance').then((m) => m.AiVisibilityVisual)),
  'content-quality': v(() => import('./visuals/ai-tools').then((m) => m.ContentQualityVisual)),
  'keyword-analyzer': v(() => import('./visuals/ai-tools').then((m) => m.KeywordVisual)),
  'ai-meta-generator': v(() => import('./visuals/ai-tools').then((m) => m.MetaGeneratorVisual)),
  'content-brief': v(() => import('./visuals/ai-tools').then((m) => m.ContentBriefVisual)),
  'competitor-compare': v(() => import('./visuals/ai-tools').then((m) => m.CompareVisual)),
  'adsense-readiness': v(() => import('./visuals/ai-tools').then((m) => m.AdsenseVisual)),
}

/** Examples offered before the first scan. */
const EXAMPLE_URL = 'https://www.adsensechecker.in/blog/adsense-approval-requirements'
const EXAMPLE_SITE = 'https://www.adsensechecker.in'
const SITE_TOOLS = new Set(['robots-txt', 'sitemap-validator', 'redirect-checker', 'adsense-readiness', 'security-headers'])

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'done'; result: ToolResult }
type Tab = 'overview' | 'issues' | 'passed'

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

type ToolProps = Pick<ToolDef, 'slug' | 'name' | 'fields' | 'steps' | 'inputLabel' | 'submitLabel' | 'ai' | 'psi' | 'inputKind' | 'resultKind' | 'placeholder'>

/** Summary panel beside the results: score, counts and actions. Sticky on wide screens. */
function SummaryRail({ result, isGenerator, onRescan, onNew }: { result: ToolResult; isGenerator: boolean; onRescan: () => void; onNew: () => void }) {
  const [copied, setCopied] = useState(false)
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }
  return (
    <aside aria-label="Result summary">
      <div className="rounded-xl border border-border bg-card">
        {!isGenerator && (
          <div className="flex items-center gap-4 border-b border-border p-5 xl:flex-col xl:items-start">
            <ScoreRing score={result.score} size={92} />
            <p className="text-sm font-medium leading-snug text-foreground">{verdict(result)}</p>
          </div>
        )}
        {!isGenerator && (
          <dl className="grid grid-cols-2 gap-px border-b border-border bg-border text-sm xl:grid-cols-1">
            {(['critical', 'warning', 'notice', 'passed'] as Severity[]).map((s) => (
              <div key={s} className="flex items-center justify-between gap-3 bg-card px-5 py-2.5">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <span className={`h-2 w-2 rounded-full ${SEVERITY[s].dot}`} aria-hidden />
                  {SEVERITY[s].plural}
                </dt>
                <dd className="font-medium tabular-nums text-foreground">{result.counts[s]}</dd>
              </div>
            ))}
          </dl>
        )}
        <FixExport source={result.tool} getDoc={() => toolFixDoc(result, getTool(result.tool)?.name ?? result.tool)} />
        <div className="space-y-2 p-4">
          <p className="truncate text-xs text-muted-foreground" title={result.finalUrl}>{displayInput(result.finalUrl)}</p>
          <p className="text-xs text-muted-foreground">
            {formatTime(result.scannedAt)}
            {result.cached && ' · saved result'}
          </p>
          <div className="grid gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onRescan} className="justify-start">
              <RotateCw aria-hidden /> {isGenerator ? 'Write new versions' : 'Scan again'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={copyLink} className="justify-start">
              {copied ? <Check aria-hidden /> : <Link2 aria-hidden />} {copied ? 'Link copied' : 'Copy link to results'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onNew} className="justify-start text-muted-foreground">
              <Plus aria-hidden /> New scan
            </Button>
          </div>
        </div>
      </div>
    </aside>
  )
}

function Tabs({ tabs, active, onChange }: { tabs: { id: Tab; label: string; count?: number }[]; active: Tab; onChange: (t: Tab) => void }) {
  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]
    onChange(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }
  return (
    <div role="tablist" aria-label="Result sections" className="flex gap-1 border-b border-border">
      {tabs.map((t, i) => (
        <button
          key={t.id}
          id={`tab-${t.id}`}
          role="tab"
          type="button"
          aria-selected={active === t.id}
          aria-controls={`panel-${t.id}`}
          tabIndex={active === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => onKey(e, i)}
          className={`-mb-px inline-flex h-10 items-center gap-2 border-b-2 px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
            active === t.id ? 'border-foreground font-medium text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className="rounded bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Before the first scan: what the tool does and how long it takes. */
function EmptyCanvas({ tool }: { tool: ToolProps }) {
  return (
    <div className="grid gap-6 rounded-xl border border-dashed border-border p-6 sm:p-8 md:grid-cols-2">
      <div>
        <p className="text-sm font-medium text-foreground">How it works</p>
        <ol className="mt-3 space-y-2.5">
          {tool.steps.map((s, i) => (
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
          {tool.resultKind === 'generator' ? (
            <>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />Ready-to-use suggestions you can copy</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />Built from your input, checked by our own rules</li>
            </>
          ) : (
            <>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />A score and a clear verdict</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />Problems ranked by severity, with why they matter</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />Step-by-step fixes and code you can copy</li>
            </>
          )}
          {tool.ai && <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />An AI review, clearly labelled</li>}
        </ul>
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" aria-hidden /> Usually takes {estimatedTime(tool).toLowerCase()}
        </p>
      </div>
    </div>
  )
}

export function ToolRunner({ tool }: { tool: ToolProps }) {
  const isText = tool.inputKind === 'text'
  const isGenerator = tool.resultKind === 'generator'
  const [url, setUrl] = useState('')
  const [fields, setFields] = useState<Record<string, string>>(() =>
    Object.fromEntries((tool.fields ?? []).map((f) => [f.name, f.options?.[0]?.value ?? ''])),
  )
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [tab, setTab] = useState<Tab>('overview')
  const resultRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const bot = useTurnstile(tool.ai)
  const autoRan = useRef(false)
  const Visual = VISUALS[tool.slug]

  const run = useCallback(
    async (target: string, fresh = false) => {
      if (!target.trim()) {
        setState({ kind: 'error', message: isText ? 'Enter a keyword or topic.' : 'Enter a website address to scan, for example example.com.' })
        inputRef.current?.focus()
        return
      }
      setUrl(target)
      setState({ kind: 'loading' })
      const started = Date.now()
      trackEvent('tool_run', { tool: tool.slug, rescan: fresh })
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
          trackEvent('tool_error', { tool: tool.slug, code: json?.error?.code ?? `http_${res.status}` })
          return
        }
        const result = json as ToolResult
        setState({ kind: 'done', result })
        setTab(VISUALS[tool.slug] && result.data ? 'overview' : 'issues')
        trackEvent('tool_result', { tool: tool.slug, score: result.score, critical: result.counts.critical, cached: !!result.cached, seconds: Math.round((Date.now() - started) / 1000) })

        const params = new URLSearchParams(window.location.search)
        params.set('url', result.url)
        window.history.replaceState(null, '', `${window.location.pathname}?${params}`)
        setHistory(addHistory({ tool: tool.slug, input: result.url, score: isGenerator ? null : result.score }))
        requestAnimationFrame(() => resultRef.current?.focus())
      } catch {
        setState({ kind: 'error', message: 'We couldn’t reach our server. Check your connection and try again.' })
        trackEvent('tool_error', { tool: tool.slug, code: 'network' })
      }
    },
    [fields, tool.slug, bot, isText, isGenerator],
  )

  useEffect(() => {
    setHistory(readHistory())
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

  function startNew() {
    setState({ kind: 'idle' })
    setUrl('')
    window.history.replaceState(null, '', window.location.pathname)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const loading = state.kind === 'loading'
  const recent = history.filter((h) => h.tool === tool.slug).slice(0, 3)
  const example = isText ? 'how to start a food blog' : SITE_TOOLS.has(tool.slug) ? EXAMPLE_SITE : EXAMPLE_URL
  const hasFields = (tool.fields ?? []).length > 0
  const InputIcon = isText ? Search : Globe

  const results: CheckResult[] = state.kind === 'done' ? state.result.results : []
  const failing = results.filter((r) => r.severity !== 'passed')
  const passed = results.filter((r) => r.severity === 'passed')
  const tabs: { id: Tab; label: string; count?: number }[] = state.kind === 'done'
    ? [
        ...(Visual && state.result.data ? [{ id: 'overview' as Tab, label: isGenerator ? 'Suggestions' : 'Overview' }] : []),
        ...(results.length ? [{ id: 'issues' as Tab, label: isGenerator ? 'Current tags' : 'Issues', count: failing.length }] : []),
        ...(passed.length && !isGenerator ? [{ id: 'passed' as Tab, label: 'Passed', count: passed.length }] : []),
      ]
    : []

  return (
    <div>
      {/* Command bar */}
      <form onSubmit={onSubmit} noValidate>
        <div className="rounded-xl border border-border bg-card transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/15">
          <label htmlFor="tool-url" className="sr-only">{tool.inputLabel ?? 'Website or page URL'}</label>
          <div className="flex items-center gap-2 p-2 pl-4">
            <InputIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <input
              ref={inputRef}
              id="tool-url"
              name="url"
              type="text"
              inputMode={isText ? 'text' : 'url'}
              autoComplete={isText ? 'off' : 'url'}
              autoCapitalize={isText ? 'sentences' : 'none'}
              spellCheck={isText}
              placeholder={tool.placeholder ?? (isText ? 'Enter a keyword' : 'Enter a page address, e.g. example.com/page')}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading}
              aria-invalid={state.kind === 'error' || undefined}
              aria-describedby={state.kind === 'error' ? 'tool-error' : 'tool-hint'}
              className="h-11 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-60 sm:text-[15px]"
            />
            {!hasFields && (
              <Button type="submit" disabled={loading || !bot.ready} className="h-10 shrink-0 px-4">
                <span className="hidden sm:inline">{loading ? 'Working…' : tool.submitLabel ?? 'Analyze page'}</span>
                <span className="sm:hidden">{loading ? '…' : 'Go'}</span>
                {!loading && <ArrowRight aria-hidden />}
              </Button>
            )}
          </div>
          {hasFields && (
            <div className="grid gap-3 border-t border-border p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              {tool.fields!.map((f) => (
                <div key={f.name}>
                  <label htmlFor={`field-${f.name}`} className="mb-1.5 block text-xs font-medium text-muted-foreground">{f.label}</label>
                  {f.options ? (
                    <select
                      id={`field-${f.name}`}
                      value={fields[f.name]}
                      onChange={(e) => setFields((s) => ({ ...s, [f.name]: e.target.value }))}
                      disabled={loading}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground"
                    />
                  )}
                </div>
              ))}
              <Button type="submit" disabled={loading || !bot.ready} className="h-10 w-full sm:w-auto sm:col-start-3">
                {loading ? 'Working…' : tool.submitLabel ?? 'Analyze page'}
                {!loading && <ArrowRight aria-hidden />}
              </Button>
            </div>
          )}
        </div>

        <div id="tool-hint" className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 px-1 text-xs text-muted-foreground">
          {(recent.length > 0 || state.kind === 'idle') && <span>Try</span>}
          {recent.map((h) => (
            <button key={h.input} type="button" onClick={() => run(h.input)} disabled={loading} title={h.input} className="inline-flex max-w-[18rem] items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 text-foreground hover:bg-muted">
              <span className="truncate">{displayInput(h.input)}</span>
              {h.score !== null && <span className="shrink-0 tabular-nums text-muted-foreground">{h.score}</span>}
            </button>
          ))}
          {recent.length === 0 && state.kind === 'idle' && (
            <button type="button" onClick={() => run(example)} disabled={loading} title={example} className="inline-flex max-w-[18rem] items-center rounded-md border border-border bg-background px-2 py-1 text-foreground hover:bg-muted">
              <span className="truncate">Example: {displayInput(example)}</span>
            </button>
          )}
          <span className="ml-auto hidden items-center gap-1 sm:inline-flex">
            <kbd className="inline-flex items-center rounded border border-border px-1 font-mono text-[10px]"><CornerDownLeft className="h-3 w-3" aria-hidden /></kbd>
            to run
          </span>
        </div>

        {bot.element}
        {state.kind === 'error' && (
          <p id="tool-error" role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-red-600/20 bg-red-500/5 px-4 py-3 text-sm text-red-700 dark:text-red-400">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {state.message}
          </p>
        )}
      </form>

      {/* Canvas */}
      <div className="mt-8">
        {state.kind === 'idle' && <EmptyCanvas tool={tool} />}

        {loading && (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_17rem]">
            <div className="space-y-4">
              <ScanProgress steps={tool.steps} />
              <p className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden /> Usually takes {estimatedTime(tool).toLowerCase()}
              </p>
              {[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg border border-border bg-muted/40 motion-reduce:animate-none" aria-hidden />)}
            </div>
            <div className="hidden h-72 animate-pulse rounded-xl border border-border bg-muted/40 motion-reduce:animate-none xl:block" aria-hidden />
          </div>
        )}

        {state.kind === 'done' && (
          <div ref={resultRef} tabIndex={-1} aria-labelledby="result-heading" className="grid gap-6 focus:outline-none xl:grid-cols-[minmax(0,1fr)_17rem] xl:items-start">
            <h2 id="result-heading" className="sr-only">{isGenerator ? 'Results' : verdict(state.result)}</h2>
            {/* The grid column itself is sticky: it needs room in the row to move within. */}
            <div className="xl:sticky xl:top-[calc(var(--ws-top,141px)+1.5rem)] xl:order-2 xl:self-start">
              <SummaryRail result={state.result} isGenerator={isGenerator} onRescan={() => run(state.result.url, true)} onNew={startNew} />
            </div>
            <div className="min-w-0 xl:order-1">
              {tabs.length > 1 && <Tabs tabs={tabs} active={tab} onChange={setTab} />}
              <div className="pt-6">
                {tabs.some((t) => t.id === 'overview') && (
                  <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" hidden={tab !== 'overview'}>
                    {Visual && state.result.data && <Visual data={state.result.data} />}
                  </div>
                )}
                {tabs.some((t) => t.id === 'issues') && (
                  <div role="tabpanel" id="panel-issues" aria-labelledby="tab-issues" hidden={tab !== 'issues'}>
                    <IssueList results={failing} emptyText={passed.length ? `No problems found. All ${passed.length} checks passed.` : 'No problems found.'} />
                  </div>
                )}
                {tabs.some((t) => t.id === 'passed') && (
                  <div role="tabpanel" id="panel-passed" aria-labelledby="tab-passed" hidden={tab !== 'passed'}>
                    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                      {passed.map((r) => <IssueRow key={r.id + r.title} r={r} />)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
