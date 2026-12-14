'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PageRow, SiteStructure } from '@/lib/seo/audit-types'
import { scoreBand } from '@/lib/seo/scoring'
import { BAND, SEVERITY } from './status'
import { StatStrip, Status, shortUrl } from './visuals/shared'

const ms = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`)

/** Site-wide numbers: coverage, click depth, status codes, duplicates. */
export function SiteOverview({ s, limits, lockedDuplicates = 0 }: { s: SiteStructure; limits: { maxPages: number; reachedLimit: boolean; sitemapUrls: number; durationSeconds?: number }; lockedDuplicates?: number }) {
  const maxCount = Math.max(1, ...s.depthHistogram.map((d) => d.count))
  const statusOrder = ['2xx', '3xx', '4xx', '5xx', 'Failed']
  return (
    <div className="space-y-6">
      <StatStrip
        stats={[
          { label: 'Pages scanned', value: s.crawled.toLocaleString(), hint: limits.reachedLimit ? `Limit of ${limits.maxPages.toLocaleString()} reached` : undefined },
          { label: 'URLs in sitemap', value: s.sitemapUrls.toLocaleString(), hint: s.sitemapTruncated ? 'Large sitemap: partly read' : undefined },
          { label: 'Median response', value: ms(s.response.p50), hint: `90% under ${ms(s.response.p90)}` },
          { label: s.complete === false ? 'Not linked (scanned)' : 'Orphan pages', value: s.orphans, hint: s.complete === false ? 'Partial scan' : undefined },
          { label: 'Deepest page', value: `${s.maxDepth} clicks` },
          { label: 'Median words', value: s.wordsMedian.toLocaleString() },
        ]}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-foreground">Clicks from the homepage</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Indexable pages by how many clicks it takes to reach them{s.complete === false ? ', using links on the pages scanned' : ''}.
          </p>
          <ul className="mt-4 space-y-2">
            {s.depthHistogram.map((d) => (
              <li key={d.depth} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3 text-sm">
                <span className="text-muted-foreground">{d.depth === 'Not linked' ? 'Not linked' : d.depth === '0' ? 'Homepage' : `${d.depth} click${d.depth === '1' ? '' : 's'}`}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span
                    className={`block h-full rounded-full ${d.depth === 'Not linked' ? 'bg-red-500/70' : d.depth === '4' || d.depth === '5+' ? 'bg-amber-500/80' : 'bg-chart-2'}`}
                    style={{ width: `${(d.count / maxCount) * 100}%` }}
                  />
                </span>
                <span className="text-right tabular-nums text-foreground">{d.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-foreground">Page status</p>
          <p className="mt-0.5 text-xs text-muted-foreground">What every scanned URL returned.</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {statusOrder.filter((k) => s.statusCounts[k]).map((k) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{k === '2xx' ? 'OK (2xx)' : k === '3xx' ? 'Redirects (3xx)' : k === '4xx' ? 'Not found (4xx)' : k === '5xx' ? 'Server errors (5xx)' : 'Failed to load'}</dt>
                <dd className="tabular-nums text-foreground">{s.statusCounts[k]}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">Noindex</dt><dd className="tabular-nums text-foreground">{s.noindex}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">Canonicalised elsewhere</dt><dd className="tabular-nums text-foreground">{s.canonicalised}</dd></div>
            {s.sitemapUrls > 0 && <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">Missing from sitemap</dt><dd className="tabular-nums text-foreground">{s.sitemapTruncated ? '—' : s.notInSitemap}</dd></div>}
            <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">Avg. internal links in</dt><dd className="tabular-nums text-foreground">{s.avgInlinks}</dd></div>
          </dl>
        </div>
      </div>
      {lockedDuplicates > 0 && (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{lockedDuplicates} group{lockedDuplicates === 1 ? '' : 's'} of near-duplicate pages</span> found. The pages in each group are listed in the full report.
        </p>
      )}
      {s.duplicateClusters.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-medium text-foreground">Near-duplicate content</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Groups of pages whose text is almost the same.</p>
          <ul className="mt-3 space-y-2 text-sm">
            {s.duplicateClusters.map((g, i) => (
              <li key={i} className="rounded-md bg-muted/40 px-3 py-2">
                {g.map((u) => <span key={u} className="mr-3 inline-block break-all text-foreground">{shortUrl(u)}</span>)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

type FilterId = 'all' | 'errors' | 'redirects' | 'noindex' | 'thin' | 'orphans' | 'deep' | 'slow' | 'nositemap'
type SortKey = 'url' | 'score' | 'words' | 'depth' | 'inlinks' | 'timeMs'

const FILTERS: { id: FilterId; label: string; test: (p: PageRow) => boolean; needs?: keyof PageRow }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'errors', label: 'Errors', test: (p) => !!p.error || p.status >= 400 || p.status === 0 },
  { id: 'redirects', label: 'Redirects', test: (p) => p.status >= 300 && p.status < 400 },
  { id: 'noindex', label: 'Noindex', test: (p) => !!p.noindex, needs: 'noindex' },
  { id: 'thin', label: 'Thin', test: (p) => p.score !== null && p.words < 300 },
  { id: 'orphans', label: 'Orphans', test: (p) => p.score !== null && p.depth === null, needs: 'depth' },
  { id: 'deep', label: 'Deep (4+ clicks)', test: (p) => (p.depth ?? 0) > 3, needs: 'depth' },
  { id: 'slow', label: 'Slow', test: (p) => (p.timeMs ?? 0) > 1500, needs: 'timeMs' },
  { id: 'nositemap', label: 'Not in sitemap', test: (p) => p.inSitemap === false && p.score !== null, needs: 'inSitemap' },
]

const PAGE_SIZE = 50

function toCsv(rows: PageRow[]): string {
  const cols: (keyof PageRow)[] = ['url', 'status', 'score', 'title', 'words', 'critical', 'warnings', 'depth', 'inlinks', 'timeMs', 'inSitemap', 'noindex', 'canonicalised', 'redirectTo', 'error']
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n')
}

/** Every scanned page: search, filter, sort, paginate, export. */
export function PageExplorer({ pages, site }: { pages: PageRow[]; site: string }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterId>('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'score', dir: 1 })
  const [page, setPage] = useState(0)
  const hasExtra = pages.some((p) => p.depth !== undefined)

  const filters = FILTERS.filter((f) => !f.needs || hasExtra).map((f) => ({ ...f, count: pages.filter(f.test).length }))
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const f = FILTERS.find((x) => x.id === filter)!
    const list = pages.filter((p) => f.test(p) && (!q || p.url.toLowerCase().includes(q) || (p.title ?? '').toLowerCase().includes(q)))
    const val = (p: PageRow): number | string => {
      if (sort.key === 'url') return p.url
      if (sort.key === 'depth') return p.depth ?? 99
      const v = p[sort.key]
      return typeof v === 'number' ? v : -1
    }
    return list.sort((a, b) => {
      const x = val(a)
      const y = val(b)
      return (typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number)) * sort.dir
    })
  }, [pages, query, filter, sort])
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const visible = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  function download() {
    const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${new URL(site).hostname}-pages.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const th = (key: SortKey, label: string, align = 'text-left') => (
    <th scope="col" className={`whitespace-nowrap px-3 py-2.5 text-xs font-medium text-muted-foreground ${align}`} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => {
          setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))
          setPage(0)
        }}
        className="inline-flex items-center gap-1 hover:text-foreground"
      >
        {label}
        {sort.key === key && (sort.dir === 1 ? <ArrowUp className="h-3 w-3" aria-hidden /> : <ArrowDown className="h-3 w-3" aria-hidden />)}
      </button>
    </th>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="page-search" className="sr-only">Search pages</label>
          <input
            id="page-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(0)
            }}
            placeholder="Search URL or title"
            className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <div role="group" aria-label="Filter pages" className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              disabled={f.count === 0 && f.id !== 'all'}
              onClick={() => {
                setFilter(f.id)
                setPage(0)
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                filter === f.id ? 'border-foreground/30 bg-muted text-foreground' : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {f.label}
              <span className="tabular-nums">{f.count}</span>
            </button>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={download} className="ml-auto">
          <Download aria-hidden /> CSV
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border">
            <tr>
              {th('url', 'Page')}
              {th('score', 'Score', 'text-right')}
              {th('words', 'Words', 'text-right')}
              {hasExtra && th('depth', 'Depth', 'text-right')}
              {hasExtra && th('inlinks', 'Links in', 'text-right')}
              {hasExtra && th('timeMs', 'Response', 'text-right')}
              <th scope="col" className="px-3 py-2.5 text-right text-xs font-medium text-muted-foreground">Issues</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((p) => (
              <tr key={p.url} className="align-top">
                <td className="max-w-[22rem] px-3 py-2.5">
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="break-all text-primary hover:underline">{shortUrl(p.url) || '/'}</a>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {p.error ?? (p.redirectTo ? `Redirects to ${shortUrl(p.redirectTo)}` : p.title ?? 'No title')}
                  </p>
                  {(p.noindex || p.canonicalised || p.inSitemap === false) && (
                    <p className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
                      {p.noindex && <span>noindex</span>}
                      {p.canonicalised && <span>canonical elsewhere</span>}
                      {p.inSitemap === false && p.score !== null && <span>not in sitemap</span>}
                    </p>
                  )}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {p.score === null ? <Status tone={p.status >= 300 && p.status < 400 ? 'info' : 'bad'}>{p.status || 'Error'}</Status> : <span className={BAND[scoreBand(p.score)].text}>{p.score}</span>}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{p.words.toLocaleString()}</td>
                {hasExtra && <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{p.depth === null || p.depth === undefined ? (p.score === null ? '—' : <span className="text-amber-700 dark:text-amber-400">orphan</span>) : p.depth}</td>}
                {hasExtra && <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{p.inlinks ?? '—'}</td>}
                {hasExtra && <td className={`px-3 py-2.5 text-right tabular-nums ${(p.timeMs ?? 0) > 1500 ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}`}>{p.timeMs ? ms(p.timeMs) : '—'}</td>}
                <td className="whitespace-nowrap px-3 py-2.5 text-right text-xs">
                  {p.critical > 0 && <span className={SEVERITY.critical.text}>{p.critical} critical </span>}
                  {p.warnings > 0 && <span className={SEVERITY.warning.text}>{p.warnings} warn.</span>}
                  {!p.critical && !p.warnings && p.score !== null && <span className="text-muted-foreground">—</span>}
                </td>
              </tr>
            ))}
            {!visible.length && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-sm text-muted-foreground">No pages match.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground print:hidden">
        <span>
          {rows.length.toLocaleString()} page{rows.length === 1 ? '' : 's'}
          {rows.length > PAGE_SIZE && ` · showing ${page * PAGE_SIZE + 1}–${Math.min(rows.length, (page + 1) * PAGE_SIZE)}`}
        </span>
        {pageCount > 1 && (
          <span className="flex items-center gap-1">
            <Button type="button" variant="outline" size="icon-sm" onClick={() => setPage((n) => Math.max(0, n - 1))} disabled={page === 0} aria-label="Previous page">
              <ChevronLeft aria-hidden />
            </Button>
            <span className="px-2 tabular-nums">{page + 1} / {pageCount}</span>
            <Button type="button" variant="outline" size="icon-sm" onClick={() => setPage((n) => Math.min(pageCount - 1, n + 1))} disabled={page >= pageCount - 1} aria-label="Next page">
              <ChevronRight aria-hidden />
            </Button>
          </span>
        )}
      </div>
    </div>
  )
}
