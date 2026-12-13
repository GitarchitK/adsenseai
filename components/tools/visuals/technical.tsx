'use client'

import { ArrowDown, ChevronRight } from 'lucide-react'
import type { RobotsIssue } from '@/lib/seo/robots'
import type { ChainResult } from '@/lib/seo/checks/redirects'
import type { IndexVerdict } from '@/lib/seo/checks/indexability'
import type { SchemaItem } from '@/lib/seo/checks/schema'
import type { HeaderRow } from '@/lib/seo/checks/security'
import type { TlsInfo } from '@/lib/seo/types'
import { CodeSnippet } from '../code-snippet'
import { AiPanel } from '../ai-panel'
import { Panel, StatStrip, Status, Verdict, formatBytes, shortUrl, tableClass, tableWrap, tdClass, thClass } from './shared'

type Data = Record<string, unknown>

// ── Robots.txt ────────────────────────────────────────────────
interface RobotsData {
  robotsUrl: string
  mode: 'parsed' | 'missing' | 'unreachable'
  status: number
  lines: string[]
  issues: RobotsIssue[]
  agent: string
  tested: string
  verdict: { allowed: boolean; line: number | null; rule: string | null; reason: string | null }
  crawlers: { agent: string; name: string; purpose: string; allowed: boolean; line: number | null }[]
}

export function RobotsVisual({ data }: { data: Data }) {
  const d = data as unknown as RobotsData
  const issueLines = new Map(d.issues.map((i) => [i.line, i]))
  const who = d.agent === '*' ? 'Crawlers' : d.agent
  return (
    <div className="space-y-8">
      <Verdict tone={d.verdict.allowed ? 'ok' : 'bad'} title={`${who} ${d.verdict.allowed ? 'can' : 'cannot'} crawl ${d.tested}`}>
        {d.verdict.rule ? <>Decided by line {d.verdict.line}: <code className="font-mono text-foreground">{d.verdict.rule}</code></> : d.verdict.reason ?? 'No rule matches this URL, so it is allowed.'}
      </Verdict>

      <Panel id="crawlers-heading" title="Crawler access" description={`Who can crawl ${d.tested} under your current rules.`}>
        <div className={tableWrap}>
          <table className={tableClass}>
            <thead className="border-b border-border">
              <tr>
                <th scope="col" className={thClass}>Crawler</th>
                <th scope="col" className={thClass}>Used for</th>
                <th scope="col" className={thClass}>Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {d.crawlers.map((c) => (
                <tr key={c.agent}>
                  <td className={`${tdClass} font-medium text-foreground`}>{c.name}</td>
                  <td className={`${tdClass} text-muted-foreground`}>{c.purpose}</td>
                  <td className={tdClass}>
                    <Status tone={c.allowed ? 'ok' : 'bad'}>{c.allowed ? 'Allowed' : 'Blocked'}</Status>
                    {c.line && <span className="ml-2 text-xs text-muted-foreground">line {c.line}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {d.mode === 'parsed' && d.lines.some((l) => l.trim()) && (
        <Panel id="robots-file-heading" title="Your robots.txt" description={d.robotsUrl}>
          <div className="max-h-[28rem] overflow-auto rounded-lg border border-border bg-card font-mono text-[13px]">
            <table className="w-full">
              <tbody>
                {d.lines.map((line, i) => {
                  const n = i + 1
                  const issue = issueLines.get(n)
                  const matched = d.verdict.line === n
                  return (
                    <tr key={n} className={matched ? 'bg-amber-500/10' : issue ? 'bg-red-500/5' : undefined}>
                      <td className="w-12 select-none border-r border-border px-3 py-0.5 text-right align-top text-muted-foreground">{n}</td>
                      <td className="whitespace-pre-wrap break-all px-3 py-0.5 text-foreground">
                        {line || ' '}
                        {matched && <span className="ml-3 font-sans text-xs text-amber-700 dark:text-amber-400">← decides the tested URL</span>}
                        {issue && <span className="block font-sans text-xs text-red-700 dark:text-red-400">{issue.message}</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  )
}

// ── Sitemap ───────────────────────────────────────────────────
interface SitemapData {
  foundVia: 'robots' | 'guess' | 'input'
  files: { url: string; kind: string; count: number; error: string | null; compressed: boolean; bytes: number }[]
  childSitemapsTotal: number
  childSitemapsChecked: number
  pageCount: number
  sampled: { url: string; status: number; finalUrl: string; outcome: string; noindex: boolean; note: string | null }[]
}

export function SitemapVisual({ data }: { data: Data }) {
  const d = data as unknown as SitemapData
  if (!d.files.length) return null
  const via = { robots: 'Listed in robots.txt', guess: 'Found at a standard address', input: 'The address you entered' }[d.foundVia]
  return (
    <div className="space-y-8">
      <StatStrip
        stats={[
          { label: 'Sitemap files', value: d.files.length },
          { label: 'Page URLs found', value: d.pageCount.toLocaleString() },
          { label: 'URLs sampled', value: d.sampled.length },
          { label: 'Found via', value: <span className="text-sm font-medium">{via}</span> },
        ]}
      />
      {d.childSitemapsTotal > d.childSitemapsChecked && (
        <p className="text-sm text-muted-foreground">
          Your sitemap index lists {d.childSitemapsTotal} sitemaps; we read the first {d.childSitemapsChecked} to keep the scan fast.
        </p>
      )}
      <Panel id="files-heading" title="Sitemap files">
        <div className={tableWrap}>
          <table className={tableClass}>
            <thead className="border-b border-border">
              <tr>
                <th scope="col" className={thClass}>File</th>
                <th scope="col" className={thClass}>Type</th>
                <th scope="col" className={`${thClass} text-right`}>Entries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {d.files.map((f) => (
                <tr key={f.url}>
                  <td className={`${tdClass} max-w-[24rem]`}>
                    <a href={f.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-primary hover:underline">{shortUrl(f.url)}</a>
                    {f.error && <p className="mt-0.5 text-xs text-red-700 dark:text-red-400">{f.error}</p>}
                  </td>
                  <td className={`${tdClass} text-muted-foreground`}>
                    {f.kind === 'sitemapindex' ? 'Index' : f.kind === 'urlset' ? 'URLs' : '—'}
                    {f.compressed && ' · gzip'} · {formatBytes(f.bytes)}
                  </td>
                  <td className={`${tdClass} text-right tabular-nums text-foreground`}>{f.count.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {d.sampled.length > 0 && (
        <Panel id="sampled-heading" title="Sampled URLs" description="A spread of URLs from your sitemap, loaded to check they are live and indexable.">
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {d.sampled.map((s) => (
              <li key={s.url} className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block break-all text-foreground">{shortUrl(s.url)}</span>
                  {s.outcome === 'redirect' && <span className="block break-all text-xs text-muted-foreground">→ {shortUrl(s.finalUrl)}</span>}
                  {s.note && <span className="block text-xs text-muted-foreground">{s.note}</span>}
                </span>
                {s.noindex ? (
                  <Status tone="warn">noindex</Status>
                ) : s.outcome === 'ok' ? (
                  <Status tone="ok">{s.status} OK</Status>
                ) : s.outcome === 'redirect' ? (
                  <Status tone="warn">Redirects</Status>
                ) : s.outcome === 'broken' ? (
                  <Status tone="bad">{s.status || 'Failed'}</Status>
                ) : (
                  <Status tone="muted">Couldn’t verify</Status>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}

// ── Redirects ─────────────────────────────────────────────────
function statusTone(s: number): 'ok' | 'bad' | 'warn' | 'info' {
  if (s >= 200 && s < 300) return 'ok'
  if (s === 301 || s === 308) return 'info'
  if (s >= 300 && s < 400) return 'warn'
  return 'bad'
}

export function RedirectsVisual({ data }: { data: Data }) {
  const chains = data.chains as ChainResult[]
  return (
    <Panel id="chains-heading" title="Redirect paths" description="What happens when someone visits each version of the address.">
      <div className="space-y-4">
        {chains.map((c) => (
          <div key={c.start} className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{c.primary ? 'The address you entered' : c.start.startsWith('http:') ? 'Without HTTPS' : 'With or without www'}</p>
            {c.error ? (
              <div className="mt-2 text-sm">
                <p className="break-all font-medium text-foreground">{c.start}</p>
                <p className="mt-1 text-red-700 dark:text-red-400">{c.error}</p>
              </div>
            ) : (
              <ol className="mt-2 space-y-1">
                {c.hops.map((h, i) => (
                  <li key={i}>
                    {i > 0 && <ArrowDown className="my-1 ml-4 h-3.5 w-3.5 text-muted-foreground" aria-hidden />}
                    <div className="flex items-start gap-3 text-sm">
                      <span className="w-24 shrink-0"><Status tone={statusTone(h.status)}>{h.status}</Status></span>
                      <span className="min-w-0 break-all text-foreground">{h.url}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>
    </Panel>
  )
}

// ── Indexability ──────────────────────────────────────────────
export function IndexabilityVisual({ data }: { data: Data }) {
  const v = data.verdict as IndexVerdict
  const warn = v.indexable && v.signals.some((s) => s.ok === false)
  return (
    <div className="space-y-6">
      <Verdict tone={!v.indexable ? 'bad' : warn ? 'warn' : 'ok'} title={v.summary} />
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {v.signals.map((s) => (
          <li key={s.label} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
            <span className="font-medium text-foreground">{s.label}</span>
            <span className="flex min-w-0 items-start gap-3">
              <span className="break-all text-right text-muted-foreground">{s.detail}</span>
              <Status tone={s.ok === null ? 'muted' : s.ok ? 'ok' : 'bad'}>{s.ok === null ? 'Check' : s.ok ? 'OK' : 'Problem'}</Status>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ── Schema ────────────────────────────────────────────────────
type SchemaAi = {
  suggestion: { type: string; reason: string; code: string; missingRequired: string[]; hasTodo: boolean } | null
  unavailable: string | null
}

function SchemaSuggestionPanel({ ai }: { ai: SchemaAi | undefined }) {
  if (!ai || (!ai.suggestion && !ai.unavailable)) return null
  const s = ai.suggestion
  return (
    <AiPanel
      id="schema-ai-heading"
      title={s ? `Suggested ${s.type} markup` : 'Suggested markup'}
      unavailable={ai.unavailable}
      note="Written by AI from this page’s content and checked against Google’s required properties. Verify every value before publishing."
    >
      {s ? (
        <div className="space-y-3 text-sm">
          <p className="text-foreground">{s.reason}</p>
          {s.hasTodo && <p className="text-amber-700 dark:text-amber-400">Replace the TODO placeholders with real values.</p>}
          {s.missingRequired.length > 0 && <p className="text-muted-foreground">Still missing for a rich result: {s.missingRequired.join(', ')}.</p>}
          <CodeSnippet code={s.code} />
        </div>
      ) : null}
    </AiPanel>
  )
}

export function SchemaVisual({ data }: { data: Data }) {
  const items = (data.items as SchemaItem[]).filter((i) => !i.nested)
  const blocks = data.blocks as { index: number; error: string | null; code: string }[]
  const aiPanel = <SchemaSuggestionPanel ai={data.ai as SchemaAi | undefined} />
  if (!blocks.length) return aiPanel
  return (
    <div className="space-y-8">
      {aiPanel}
      {items.length > 0 && (
        <Panel id="items-heading" title="Structured data items">
          <div className={tableWrap}>
            <table className={tableClass}>
              <thead className="border-b border-border">
                <tr>
                  <th scope="col" className={thClass}>Type</th>
                  <th scope="col" className={thClass}>Rich result</th>
                  <th scope="col" className={thClass}>Missing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((it, i) => (
                  <tr key={i}>
                    <td className={`${tdClass} font-medium text-foreground`}>{it.type}</td>
                    <td className={tdClass}>
                      {!it.richResult ? (
                        <span className="text-muted-foreground">—</span>
                      ) : it.note ? (
                        <Status tone="muted">Limited</Status>
                      ) : it.eligible ? (
                        <Status tone="ok">{it.richResult}</Status>
                      ) : (
                        <Status tone="bad">Not eligible</Status>
                      )}
                    </td>
                    <td className={`${tdClass} text-muted-foreground`}>
                      {it.missingRequired.length > 0 && <p className="text-red-700 dark:text-red-400">Required: {it.missingRequired.join(', ')}</p>}
                      {it.missingRecommended.length > 0 && <p>Recommended: {it.missingRecommended.join(', ')}</p>}
                      {!it.missingRequired.length && !it.missingRecommended.length && 'Nothing'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      <Panel id="blocks-heading" title={`JSON-LD blocks (${blocks.length})`}>
        <div className="space-y-2">
          {blocks.map((b) => (
            <details key={b.index} className="group rounded-lg border border-border bg-card">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-open:rotate-90" aria-hidden />
                Block {b.index}
                {b.error && <Status tone="bad">Invalid JSON</Status>}
              </summary>
              <div className="px-4 pb-4">
                {b.error && <p className="mb-2 text-sm text-red-700 dark:text-red-400">{b.error}</p>}
                <CodeSnippet code={b.code} />
              </div>
            </details>
          ))}
        </div>
      </Panel>
    </div>
  )
}

// ── Security headers ──────────────────────────────────────────
export function SecurityVisual({ data }: { data: Data }) {
  const headers = data.headers as HeaderRow[]
  const raw = data.raw as [string, string][]
  const tls = data.tls as TlsInfo | null
  const timeMs = data.timeMs as number
  const days = tls ? Math.floor((new Date(tls.validTo).getTime() - Date.now()) / 86_400_000) : null
  return (
    <div className="space-y-8">
      <StatStrip
        stats={[
          { label: 'Security headers', value: `${headers.filter((h) => h.ok).length} of ${headers.length}` },
          { label: 'Certificate', value: days === null ? '—' : days < 0 ? 'Expired' : `${days} days`, hint: tls?.issuer ?? undefined },
          { label: 'TLS', value: tls?.protocol ?? '—' },
          { label: 'Response time', value: `${timeMs} ms` },
        ]}
      />
      <Panel id="sec-heading" title="Security headers">
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {headers.map((h) => (
            <li key={h.name} className="px-4 py-3 text-sm">
              <div className="flex items-start justify-between gap-4">
                <span>
                  <span className="font-mono text-[13px] text-foreground">{h.name}</span>
                  <span className="block text-xs text-muted-foreground">{h.purpose}</span>
                </span>
                <Status tone={h.ok ? 'ok' : 'warn'}>{h.ok ? 'Set' : 'Missing'}</Status>
              </div>
              {h.value && <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{h.value}</p>}
            </li>
          ))}
        </ul>
      </Panel>
      <details className="group rounded-lg border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-open:rotate-90" aria-hidden />
          All response headers <span className="font-normal text-muted-foreground">{raw.length}</span>
        </summary>
        <table className="w-full border-t border-border text-[13px]">
          <tbody className="divide-y divide-border">
            {raw.map(([k, v]) => (
              <tr key={k} className="align-top">
                <th scope="row" className="w-56 px-4 py-2 text-left font-mono font-normal text-muted-foreground">{k}</th>
                <td className="break-all px-4 py-2 font-mono text-foreground">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
