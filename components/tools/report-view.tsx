'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, Check, ChevronRight, Link2, Printer, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AuditReport, PageRow } from '@/lib/seo/audit'
import type { Category, CheckResult } from '@/lib/seo/types'
import { CATEGORY_LABEL, scoreBand } from '@/lib/seo/scoring'
import { THRESHOLDS, formatMetric } from '@/lib/seo/metrics'
import { ScoreRing } from './score-ring'
import { IssueList } from './issue-list'
import { CodeSnippet } from './code-snippet'
import { AiPanel } from './ai-panel'
import { BAND, EFFORT_LABEL, SEVERITY } from './status'
import { Filter, StatStrip, Status, shortUrl } from './visuals/shared'

const CATEGORY_ORDER: Category[] = ['technical', 'onpage', 'content', 'performance', 'ai-visibility', 'social']

const BAR: Record<string, string> = {
  good: 'bg-emerald-600 dark:bg-emerald-400',
  fair: 'bg-amber-500 dark:bg-amber-400',
  poor: 'bg-red-600 dark:bg-red-400',
}

function CategoryBars({ categories }: { categories: AuditReport['categories'] }) {
  return (
    <dl className="space-y-3">
      {CATEGORY_ORDER.filter((c) => categories[c] !== undefined).map((c) => {
        const s = categories[c]!
        const band = scoreBand(s)
        return (
          <div key={c}>
            <div className="mb-1 flex justify-between text-sm">
              <dt className="text-foreground">{CATEGORY_LABEL[c]}</dt>
              <dd className={`font-medium tabular-nums ${BAND[band].text}`}>{s}</dd>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className={`h-full rounded-full ${BAR[band]}`} style={{ width: `${s}%` }} />
            </div>
          </div>
        )
      })}
    </dl>
  )
}

/** Top fixes with a "done" checkbox kept in this browser. */
function PriorityList({ items, reportId }: { items: CheckResult[]; reportId: string }) {
  const storageKey = `seo-report:${reportId}:done`
  const [done, setDone] = useState<string[]>([])
  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(storageKey) ?? '[]')) } catch {}
  }, [storageKey])
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id]
    setDone(next)
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch {}
  }

  return (
    <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {items.map((r, i) => {
        const s = SEVERITY[r.severity]
        const isDone = done.includes(r.id)
        return (
          <li key={r.id} className="flex gap-3 px-4 py-3">
            <span className="mt-0.5 w-5 shrink-0 text-right text-sm tabular-nums text-muted-foreground">{i + 1}</span>
            <label className="mt-0.5 flex shrink-0 cursor-pointer items-start print:hidden">
              <input type="checkbox" checked={isDone} onChange={() => toggle(r.id)} className="peer sr-only" />
              <span className="flex h-5 w-5 items-center justify-center rounded border border-input bg-background peer-checked:border-emerald-600 peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-ring" aria-hidden>
                {isDone && <Check className="h-3.5 w-3.5 text-white" />}
              </span>
              <span className="sr-only">Mark “{r.title}” as done</span>
            </label>
            <details className="group min-w-0 flex-1">
              <summary className="flex cursor-pointer list-none items-start gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-medium ${isDone ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{r.title}</span>
                  <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    <span className={s.text}>{s.label}</span>
                    <span>· {CATEGORY_LABEL[r.category]}</span>
                    <span>· {EFFORT_LABEL[r.effort]}</span>
                    {r.pages && r.pages.length > 1 && <span>· {r.pages.length} pages</span>}
                  </span>
                </span>
                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90" aria-hidden />
              </summary>
              <div className="mt-3 space-y-3 text-sm">
                {r.why && <p className="leading-relaxed text-foreground"><span className="text-muted-foreground">Why it matters: </span>{r.why}</p>}
                {r.fix && <p className="leading-relaxed text-foreground"><span className="text-muted-foreground">How to fix it: </span>{r.fix}</p>}
                {r.found && <p className="whitespace-pre-wrap break-words rounded-md bg-muted/50 px-3 py-2 font-mono text-[13px] text-foreground">{r.found}</p>}
                {r.snippet && <CodeSnippet code={r.snippet} />}
              </div>
            </details>
          </li>
        )
      })}
    </ol>
  )
}

function SpeedPanel({ speed, error }: { speed: AuditReport['speed']; error: string | null }) {
  if (!speed) {
    return (
      <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        Speed couldn’t be measured for this audit. {error}
      </p>
    )
  }
  const core = speed.field.metrics.filter((m) => ['lcp', 'inp', 'cls'].includes(m.id))
  return (
    <div className="space-y-3">
      <StatStrip
        stats={[
          { label: 'Mobile performance', value: speed.scores.performance ?? '—', hint: 'Lighthouse lab score' },
          ...(core.length
            ? core.map((m) => ({ label: m.label, value: formatMetric(m.id, m.value), hint: m.rating === 'good' ? 'Good' : m.rating === 'poor' ? 'Poor' : 'Needs improvement' }))
            : speed.lab.filter((l) => ['largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift'].includes(l.id)).map((l) => ({ label: l.label, value: l.display, hint: 'Lab' }))),
        ]}
      />
      <p className="text-xs text-muted-foreground">
        Homepage on a simulated mid-range phone. {speed.field.scope ? `Real-user data from the Chrome UX Report (${speed.field.scope === 'origin' ? 'whole site' : 'this page'}).` : 'Not enough real-user data yet, so lab values are shown.'} Good LCP is under {formatMetric('lcp', THRESHOLDS.lcp.good)}.
      </p>
    </div>
  )
}

type SortKey = 'score' | 'words' | 'url'

function PagesTable({ pages }: { pages: PageRow[] }) {
  const [sort, setSort] = useState<SortKey>('score')
  const sorted = useMemo(() => {
    const list = [...pages]
    if (sort === 'score') list.sort((a, b) => (a.score ?? -1) - (b.score ?? -1))
    if (sort === 'words') list.sort((a, b) => a.words - b.words)
    if (sort === 'url') list.sort((a, b) => a.url.localeCompare(b.url))
    return list
  }, [pages, sort])
  const th = (key: SortKey, label: string, align = 'text-left') => (
    <th scope="col" className={`px-4 py-2.5 text-xs font-medium text-muted-foreground ${align}`} aria-sort={sort === key ? 'ascending' : 'none'}>
      <button type="button" onClick={() => setSort(key)} className="inline-flex items-center gap-1 hover:text-foreground">
        {label} <ArrowUpDown className="h-3 w-3 print:hidden" aria-hidden />
      </button>
    </th>
  )
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="border-b border-border">
          <tr>
            {th('url', 'Page')}
            {th('score', 'Score', 'text-right')}
            {th('words', 'Words', 'text-right')}
            <th scope="col" className="px-4 py-2.5 text-right text-xs font-medium text-muted-foreground">Issues</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sorted.map((p) => (
            <tr key={p.url} className="align-top">
              <td className="max-w-[22rem] px-4 py-2.5">
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="break-all text-primary hover:underline">{shortUrl(p.url) || '/'}</a>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{p.error ?? p.title ?? 'No title'}</p>
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                {p.score === null ? <Status tone="bad">{p.status || 'Error'}</Status> : <span className={BAND[scoreBand(p.score)].text}>{p.score}</span>}
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{p.words.toLocaleString()}</td>
              <td className="whitespace-nowrap px-4 py-2.5 text-right text-xs">
                {p.critical > 0 && <span className={SEVERITY.critical.text}>{p.critical} critical </span>}
                {p.warnings > 0 && <span className={SEVERITY.warning.text}>{p.warnings} warn.</span>}
                {!p.critical && !p.warnings && p.score !== null && <span className="text-muted-foreground">—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ReportView({ report }: { report: AuditReport }) {
  const cats = CATEGORY_ORDER.filter((c) => report.results.some((r) => r.category === c))
  const [tab, setTab] = useState<Category>(cats[0])
  const [copied, setCopied] = useState(false)
  const host = new URL(report.site).hostname

  // Expand every finding when printing, so the PDF has the full details.
  useEffect(() => {
    const open = () =>
      document.querySelectorAll('details').forEach((d) => {
        d.setAttribute('data-was-open', String(d.open))
        d.open = true
      })
    const restore = () => document.querySelectorAll('details').forEach((d) => (d.open = d.getAttribute('data-was-open') === 'true'))
    window.addEventListener('beforeprint', open)
    window.addEventListener('afterprint', restore)
    return () => {
      window.removeEventListener('beforeprint', open)
      window.removeEventListener('afterprint', restore)
    }
  }, [])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const issueCount = (c: Category) => report.results.filter((r) => r.category === c && r.severity !== 'passed').length
  const date = new Date(report.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">SEO audit · {date} · {report.pages.length} pages checked</p>
          <h1 className="mt-1 break-words text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{host}</h1>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={copyLink}>{copied ? <Check aria-hidden /> : <Link2 aria-hidden />}{copied ? 'Link copied' : 'Copy link'}</Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}><Printer aria-hidden />Save as PDF</Button>
          <Button size="sm" asChild><Link href={`/tools/seo-audit?url=${encodeURIComponent(report.startUrl)}`}><RotateCw aria-hidden />Run again</Link></Button>
        </div>
      </header>

      <section aria-labelledby="overview-heading" className="grid gap-6 rounded-lg border border-border bg-card p-5 sm:p-6 md:grid-cols-[auto_1fr_minmax(14rem,18rem)] md:items-center">
        <ScoreRing score={report.score} size={128} label="Overall score" />
        <div className="min-w-0">
          <h2 id="overview-heading" className="text-lg font-semibold text-foreground">Summary</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">{report.summary}</p>
          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {(['critical', 'warning', 'notice', 'passed'] as const).map((s) => (
              <div key={s} className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${SEVERITY[s].dot}`} aria-hidden />
                <dt className="text-muted-foreground">{SEVERITY[s].plural}</dt>
                <dd className="font-medium tabular-nums text-foreground">{report.counts[s]}</dd>
              </div>
            ))}
          </dl>
        </div>
        <CategoryBars categories={report.categories} />
      </section>

      {(report.ai || report.aiUnavailable) && (
        <AiPanel
          id="plan-heading"
          title="Your action plan"
          unavailable={report.aiUnavailable}
          note="Written by AI from this audit’s findings. The scores and findings themselves come from our automated checks."
        >
          {report.ai ? (
            <div className="space-y-5 text-sm">
              <p className="leading-relaxed text-foreground">{report.ai.summary}</p>
              <ol className="space-y-4">
                {report.ai.plan.map((step, i) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs font-medium tabular-nums text-foreground">{i + 1}</span>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{step.title}</p>
                      <p className="mt-0.5 text-muted-foreground">{step.why}</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-foreground marker:text-muted-foreground">
                        {step.steps.map((s) => <li key={s}>{s}</li>)}
                      </ul>
                    </div>
                  </li>
                ))}
              </ol>
              {report.ai.quickWins.length > 0 && (
                <div>
                  <p className="font-medium text-foreground">Quick wins (under 15 minutes)</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground marker:text-muted-foreground">
                    {report.ai.quickWins.map((q) => <li key={q}>{q}</li>)}
                  </ul>
                </div>
              )}
            </div>
          ) : null}
        </AiPanel>
      )}

      {report.top.length > 0 && (
        <section aria-labelledby="top-heading">
          <h2 id="top-heading" className="text-lg font-semibold text-foreground">Fix these first</h2>
          <p className="mb-3 mt-0.5 text-sm text-muted-foreground">Ranked by impact, number of pages affected and effort. Tick items off as you go; your progress is saved in this browser.</p>
          <PriorityList items={report.top} reportId={report.id} />
        </section>
      )}

      <section aria-labelledby="speed-heading">
        <h2 id="speed-heading" className="mb-3 text-lg font-semibold text-foreground">Speed</h2>
        <SpeedPanel speed={report.speed} error={report.speedError} />
      </section>

      <section aria-labelledby="all-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 id="all-heading" className="text-lg font-semibold text-foreground">All findings</h2>
          <div className="print:hidden">
            <Filter label="Category" value={tab} onChange={setTab} options={cats.map((c) => ({ value: c, label: CATEGORY_LABEL[c], count: issueCount(c) }))} />
          </div>
        </div>
        {cats.map((c) => (
          <div key={c} className={c === tab ? '' : 'hidden print:block'}>
            <h3 className="mb-3 hidden text-base font-semibold text-foreground print:block">{CATEGORY_LABEL[c]}</h3>
            <IssueList results={report.results.filter((r) => r.category === c)} />
          </div>
        ))}
      </section>

      <section aria-labelledby="pages-heading" className="print:break-before-page">
        <h2 id="pages-heading" className="text-lg font-semibold text-foreground">Pages checked</h2>
        <p className="mb-3 mt-0.5 text-sm text-muted-foreground">
          {report.limits.reachedLimit ? `The first ${report.limits.maxPages} pages found, starting from your homepage.` : 'Every page we could find by following links from your homepage and sitemap.'}
          {report.limits.sitemapUrls > report.pages.length && ` Your sitemap lists ${report.limits.sitemapUrls.toLocaleString()} URLs.`}
        </p>
        <PagesTable pages={report.pages} />
      </section>

      <p className="text-xs text-muted-foreground">
        This report is saved for 30 days. Anyone with the link can view it. Scores are a guide to what to fix, not a prediction of rankings.
      </p>
    </div>
  )
}
