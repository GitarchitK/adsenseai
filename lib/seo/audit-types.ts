import type { PageExtras } from './advanced-types'
import type { CheckResult, Severity } from './types'

/** How the crawler found a page. */
export type Source = 'start' | 'sitemap' | 'link'

export interface QueueItem {
  url: string
  source: Source
  retried?: boolean
}

/**
 * One crawled page, stored compactly between batches. Check results are kept as [id, severity, title, found]
 * tuples plus passed ids; full wording comes from the job's shared templates.
 */
export interface PageRecord {
  url: string
  finalUrl: string
  /** Status of the first response (3xx when the URL redirects). */
  firstStatus: number
  /** Status of the final response. 0 when the request failed. */
  status: number
  error?: string
  source: Source
  title: string | null
  h1: string | null
  description: string | null
  /** Canonical URL key, or null. */
  canonical: string | null
  noindex: boolean
  words: number
  /** Content fingerprint for near-duplicate detection (null for very short pages). */
  simhash: string | null
  timeMs: number
  bytes: number
  /** Internal link targets (crawl keys), unique. */
  outlinks: string[]
  score: number
  fails: [id: string, severity: Exclude<Severity, 'passed'>, title: string, found?: string][]
  passes: string[]
  /** Facts for the advanced site-wide analysis (older jobs don't have it). */
  x?: PageExtras
}

/** Shared wording for a check id, so per-page records don't repeat it. */
export type Template = Omit<CheckResult, 'severity' | 'title' | 'found' | 'pages'> & { passTitle: string }

export interface AuditJob {
  id: string
  /** Signed-in user who started it, so a pass holder's audit unlocks automatically. */
  ownerUid?: string | null
  /** Saved site this is a scheduled audit of. */
  siteId?: string | null
  /** Batches are run by the server queue; the browser only watches. */
  background?: boolean
  status: 'crawling' | 'finalizing' | 'done' | 'error'
  error?: string
  startUrl: string
  home: string
  createdAt: string
  updatedAt: string
  maxPages: number
  robots: { url: string; status: number; mode: 'parsed' | 'missing' | 'unreachable'; text: string; bytes: number }
  /** Sitemap-level findings computed at the start (robots.txt, sitemap files). */
  siteResults: CheckResult[]
  sitemap: { urls: number; chunks: number; files: number; truncated: boolean }
  queue: QueueItem[]
  /** Short hashes of every URL already queued (see seenKey in audit-job.ts). */
  seen: string[]
  chunks: number
  pagesDone: number
  errors: number
  rateLimited: number
  concurrency: number
  delayMs: number
  backoffUntil: number
  templates: Record<string, Template>
  /** Pages and milliseconds per batch, for the time estimate. */
  batches: { pages: number; ms: number }[]
  lastUrl: string | null
  reportId?: string
}

export interface AuditProgress {
  background?: boolean
  id: string
  status: AuditJob['status']
  pagesDone: number
  /** Best estimate of how many pages this audit will scan. */
  target: number
  queued: number
  errors: number
  rateLimited: number
  sitemapUrls: number
  lastUrl: string | null
  etaSeconds: number | null
  reportId?: string
  error?: string
  /** Another request is working on this job right now; try again shortly. */
  busy?: boolean
}

/** Site-wide numbers for the report's overview. */
export interface SiteStructure {
  crawled: number
  sitemapUrls: number
  sitemapTruncated: boolean
  statusCounts: Record<string, number>
  depthHistogram: { depth: string; count: number }[]
  maxDepth: number
  orphans: number
  /** False when the scan stopped at the page limit or finished early: link-based numbers are lower bounds. */
  complete?: boolean
  notInSitemap: number
  avgInlinks: number
  response: { p50: number; p90: number }
  wordsMedian: number
  duplicateClusters: string[][]
  noindex: number
  canonicalised: number
}

export interface PageRow {
  url: string
  status: number
  score: number | null
  title: string | null
  words: number
  critical: number
  warnings: number
  error?: string
  depth?: number | null
  inlinks?: number
  timeMs?: number
  inSitemap?: boolean
  noindex?: boolean
  redirectTo?: string | null
  canonicalised?: boolean
}
