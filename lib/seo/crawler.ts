import { fetchHtml } from './fetcher'
import { parsePage } from './parser'
import { robotsVerdict, type RobotsFile } from './robots'
import { sameSite } from './url'
import { ScanError, type PageSnapshot } from './types'

export interface CrawledPage {
  url: string
  /** 0 when the request failed. */
  status: number
  snapshot: PageSnapshot | null
  error?: string
  /** How the crawler found it. */
  source: 'start' | 'link' | 'sitemap'
}

export interface CrawlOptions {
  maxPages: number
  concurrency?: number
  deadlineMs?: number
  robots: RobotsFile
  /** URLs from the sitemap, queued after links from the homepage. */
  seeds?: string[]
  onPage?: (page: CrawledPage, done: number) => void
}

const SKIP_EXT = /\.(pdf|jpe?g|png|gif|webp|avif|svg|ico|mp4|webm|mp3|wav|zip|gz|rar|7z|exe|dmg|docx?|xlsx?|pptx?|csv|xml|json|txt|css|js|woff2?|ttf|eot)$/i
const SKIP_PATH = /\/(wp-admin|wp-login|wp-json|cart|checkout|my-account|login|logout|signin|signup|register|feed|cdn-cgi|xmlrpc)(\/|$|\.)/i
const SKIP_QUERY = /(^|&)(replytocom|share|add-to-cart|utm_[a-z]+|fbclid|gclid|sort|orderby|filter|session|sid)=/i

const USER_AGENT_TOKEN = 'AdSenseCheckerBot'

/** Canonical form for de-duplication: no fragment, lowercase host, no trailing slash except root. */
export function crawlKey(u: string): string {
  try {
    const url = new URL(u)
    url.hash = ''
    url.hostname = url.hostname.toLowerCase()
    let path = url.pathname.replace(/\/{2,}/g, '/')
    if (path.length > 1) path = path.replace(/\/$/, '')
    return `${url.protocol}//${url.host}${path}${url.search}`
  } catch {
    return u
  }
}

/** Should the crawler visit this URL? */
export function shouldCrawl(u: string, site: string, robots: RobotsFile): boolean {
  let url: URL
  try {
    url = new URL(u)
  } catch {
    return false
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
  if (!sameSite(u, site)) return false
  if (SKIP_EXT.test(url.pathname) || SKIP_PATH.test(url.pathname)) return false
  if (url.search && SKIP_QUERY.test(url.search.slice(1))) return false
  // Pages with query strings are usually filters or duplicates; keep the crawl on real pages.
  if (url.search.length > 1 && !/^\?(p|page_id|page|lang)=[\w-]+$/i.test(url.search)) return false
  return robotsVerdict(robots, USER_AGENT_TOKEN, u).allowed
}

/**
 * Breadth-first crawl of one site: the start page, then links it finds, then sitemap URLs.
 * Respects robots.txt for our crawler, stays on the same site, and stops at the page limit or deadline.
 */
export async function crawlSite(start: string, opts: CrawlOptions): Promise<CrawledPage[]> {
  const { maxPages, concurrency = 4, deadlineMs = 60_000, robots, seeds = [], onPage } = opts
  const stopAt = Date.now() + deadlineMs
  const seen = new Set<string>()
  const finalKeys = new Set<string>()
  const linkQueue: { url: string; source: CrawledPage['source'] }[] = []
  const seedQueue: typeof linkQueue = []
  const pages: CrawledPage[] = []
  let site = start
  let inFlight = 0

  const enqueue = (u: string, source: CrawledPage['source']) => {
    const key = crawlKey(u)
    if (seen.has(key) || !shouldCrawl(u, site, robots)) return
    seen.add(key)
    ;(source === 'link' ? linkQueue : seedQueue).push({ url: u, source })
  }

  async function processOne(item: { url: string; source: CrawledPage['source'] }) {
    let page: CrawledPage
    try {
      const res = await fetchHtml(item.url, { timeoutMs: 10_000, maxBytes: 3 * 1024 * 1024 })
      const finalKey = crawlKey(res.finalUrl)
      // Redirected to a page we already have: don't count it twice.
      if (finalKeys.has(finalKey)) return
      finalKeys.add(finalKey)
      seen.add(finalKey)
      if (item.source === 'start') site = res.finalUrl // follow http → https and www redirects
      const snapshot = parsePage(res)
      page = { url: res.requestedUrl, status: res.status, snapshot, source: item.source }
      if (res.status < 400) for (const l of snapshot.links) if (l.url && l.internal && !l.rel.includes('nofollow')) enqueue(l.url, 'link')
    } catch (e) {
      if (e instanceof ScanError && e.code === 'not_html') return
      page = { url: item.url, status: 0, snapshot: null, error: (e as Error).message, source: item.source }
    }
    if (pages.length < maxPages) {
      pages.push(page)
      onPage?.(page, pages.length)
    }
  }

  // The start page first, alone, so "same site" uses the host it really lives on.
  seen.add(crawlKey(start))
  await processOne({ url: start, source: 'start' })
  for (const s of seeds) enqueue(s, 'sitemap')

  async function worker() {
    while (pages.length + inFlight < maxPages && Date.now() < stopAt) {
      // Links from crawled pages first (they reflect the site's own navigation), then sitemap URLs.
      const item = linkQueue.shift() ?? seedQueue.shift()
      if (!item) {
        if (inFlight === 0) return
        await new Promise((r) => setTimeout(r, 100))
        continue
      }
      inFlight++
      try {
        await processOne(item)
      } finally {
        inFlight--
      }
    }
  }

  if (pages.length && pages[0].status && pages[0].status < 400) {
    await Promise.all(Array.from({ length: concurrency }, worker))
  }
  return pages
}
