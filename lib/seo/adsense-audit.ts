/** AdSense readiness checks, shared by the AdSense Readiness tool and the full-site audit. */
import { fetchHtml, safeFetch } from './fetcher'
import { parsePage } from './parser'
import { crawlSite } from './crawler'
import { fetchRobots, type RobotsFile } from './robots'
import { discoverSitemaps, sample } from './tools/site-tools'
import { adsenseChecks, findRequiredPages, parseAdsTxt, REQUIRED_PAGES, type FoundPage } from './checks/adsense'
import { ScanError, type PageSnapshot } from './types'

export async function adsenseAudit(home: string, opts: { robots?: RobotsFile; urls?: string[]; deadlineMs?: number } = {}) {
  const robots = opts.robots ?? (await fetchRobots(home))
  const urls = opts.urls ?? (await discoverSitemaps(new URL(home), robots)).distinctUrls
  const crawled = await crawlSite(home, { maxPages: 15, robots, seeds: sample(urls, 30), deadlineMs: opts.deadlineMs ?? 35_000 })
  const pages = crawled.filter((c) => c.snapshot).map((c) => c.snapshot!) as PageSnapshot[]
  if (!pages.length) throw new ScanError(crawled[0]?.error ?? 'We couldn’t load your homepage.', 'fetch_failed', 502)
  const homeSnap = pages[0]

  // Required pages: find the links, then load any we haven't crawled yet.
  const links = findRequiredPages(pages)
  const byUrl = new Map(pages.map((p) => [p.finalUrl.replace(/\/$/, ''), p]))
  const required: (FoundPage & { text?: string })[] = await Promise.all(
    REQUIRED_PAGES.map(async (r) => {
      const u = links[r.key]
      if (!u) return { key: r.key, label: r.label, url: null, status: null, words: null }
      let snap = byUrl.get(u.replace(/\/$/, ''))
      if (!snap) {
        try {
          snap = parsePage(await fetchHtml(u, { timeoutMs: 8000 }))
        } catch {
          return { key: r.key, label: r.label, url: u, status: 0, words: null }
        }
      }
      return { key: r.key, label: r.label, url: u, status: snap.status, words: snap.mainWordCount, text: r.key === 'privacy' ? snap.mainText : undefined }
    }),
  )
  const privacyText = required.find((r) => r.key === 'privacy')?.text ?? null

  let adsStatus: number | null = null
  let adsBody = ''
  try {
    const res = await safeFetch(new URL('/ads.txt', home).toString(), { maxBytes: 256 * 1024, timeoutMs: 6000, accept: 'text/plain,*/*' })
    adsStatus = /<html|<!doctype/i.test(res.body.slice(0, 300)) ? 404 : res.status
    adsBody = adsStatus === 200 ? res.body : ''
  } catch {}
  const adsTxt = parseAdsTxt(adsStatus, adsBody)

  const brokenInternal = crawled.filter((c) => c.status >= 400).map((c) => new URL(c.url).pathname)
  const results = adsenseChecks({ home: homeSnap, pages, required, privacyText, robots, adsTxt, sitemapUrls: urls.length, brokenInternal })

  const failing = results.filter((r) => r.severity !== 'passed')
  const critical = failing.filter((r) => r.severity === 'critical').length
  const warnings = failing.filter((r) => r.severity === 'warning').length
  // Readiness is measured, not AI opinion: it follows from the checks above.
  const readiness: 'ready' | 'almost' | 'not-ready' = critical ? 'not-ready' : warnings > 2 ? 'almost' : 'ready'
  return { homeSnap, pages, required, adsTxt, results, failing, readiness, sitemapUrls: urls.length }
}
