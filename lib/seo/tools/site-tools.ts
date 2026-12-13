import { safeFetch, assertNotBlocked } from '../fetcher'
import { parsePage } from '../parser'
import { mapLimit } from '../net'
import { fetchRobots, robotsVerdict, type RobotsFile } from '../robots'
import { normalizeUrl } from '../url'
import { CRAWLERS, robotsChecks } from '../checks/robots'
import { parseSitemap, sitemapChecks, type ParsedSitemap, type SampledUrl, type SitemapEntry } from '../checks/sitemap'
import { redirectChecks, type ChainResult } from '../checks/redirects'
import { indexabilityChecks, indexabilityVerdict } from '../checks/indexability'
import { aiVisibilityChecks, botAccess } from '../checks/ai-visibility'
import { loadPage } from './page-tools'
import { ScanError } from '../types'
import type { Runner } from './types'

/** The www / non-www twin of a host, or null for subdomains (blog.example.com has no www twin). */
export function wwwAlternate(host: string): string | null {
  // www.gov.uk → gov.uk is a public suffix, not a website.
  if (host.startsWith('www.')) return /^(co|com|org|net|ac|gov|edu|ne|or)\.[a-z]{2}$/.test(host.slice(4)) ? null : host.slice(4)
  const labels = host.split('.')
  // example.com, or example.co.uk / example.com.au style second-level country domains.
  const sld = labels.length === 3 && labels[2].length === 2 && /^(co|com|org|net|ac|gov|edu|ne|or)$/.test(labels[1])
  return labels.length === 2 || sld ? `www.${host}` : null
}

const SITEMAP_GUESSES = ['/sitemap.xml', '/sitemap_index.xml', '/wp-sitemap.xml', '/sitemap-index.xml']

async function fetchSitemap(url: string): Promise<ParsedSitemap> {
  try {
    const res = await safeFetch(url, { keepRaw: true, maxBytes: 25 * 1024 * 1024, timeoutMs: 25_000, accept: 'application/xml,text/xml,*/*' })
    return parseSitemap(res)
  } catch (e) {
    return { url, status: 0, kind: 'unknown', entries: [], namespaceOk: false, bytes: 0, compressed: false, error: (e as Error).message }
  }
}

/** Evenly spread sample so we don't only test the newest or oldest pages. */
function sample<T>(list: T[], n: number): T[] {
  if (list.length <= n) return list
  const step = list.length / n
  return Array.from({ length: n }, (_, i) => list[Math.floor(i * step)])
}

const NOINDEX_META = /<meta[^>]+name=["']?(robots|googlebot)["']?[^>]*content=["'][^"']*noindex/i
const NOINDEX_META_REV = /<meta[^>]+content=["'][^"']*noindex[^"']*["'][^>]*name=["']?(robots|googlebot)/i

async function sampleUrl(url: string): Promise<SampledUrl> {
  const start = Date.now()
  try {
    const res = await safeFetch(url, { maxBytes: 512 * 1024, timeoutMs: 8000 })
    const redirected = res.hops.length > 1
    const noindex = /noindex/i.test(res.headers['x-robots-tag'] ?? '') || NOINDEX_META.test(res.body) || NOINDEX_META_REV.test(res.body)
    return {
      url,
      status: res.status,
      finalUrl: res.finalUrl,
      redirected,
      contentType: res.contentType,
      size: null,
      outcome: res.status >= 400 ? 'broken' : redirected ? 'redirect' : 'ok',
      noindex,
      timeMs: Date.now() - start,
    }
  } catch (e) {
    return { url, status: 0, finalUrl: url, redirected: false, contentType: '', size: null, outcome: 'unverified', note: (e as Error).message, timeMs: Date.now() - start }
  }
}

export interface SitemapDiscovery {
  site: string
  robots: RobotsFile
  robotsListed: boolean
  foundVia: 'robots' | 'guess' | 'input'
  /** Top-level sitemap files. */
  maps: ParsedSitemap[]
  /** Top-level plus expanded child sitemaps. */
  all: ParsedSitemap[]
  pageUrls: SitemapEntry[]
  distinctUrls: string[]
  childSitemapsTotal: number
  childSitemapsChecked: number
}

/** Finds sitemaps the way search engines do: robots.txt first, then common addresses. */
export async function discoverSitemaps(
  input: URL,
  robotsFile?: RobotsFile,
  /** Validator defaults read a sample; full audits read more child sitemaps until they have enough URLs. */
  opts: { maxChildren?: number; perIndex?: number; stopAfterUrls?: number; budgetMs?: number } = {},
): Promise<SitemapDiscovery> {
  const { maxChildren = 10, perIndex = 5, stopAfterUrls = Infinity, budgetMs = Infinity } = opts
  const started = Date.now()
  const site = input.origin + '/'
  const robots = robotsFile ?? (await fetchRobots(site))
  const robotsListed = robots.parsed.sitemaps.length > 0

  let foundVia: SitemapDiscovery['foundVia'] = 'guess'
  let candidates: string[] = []
  if (/\.xml(\.gz)?$|sitemap/i.test(input.pathname) && input.pathname !== '/') {
    foundVia = 'input'
    candidates = [input.toString()]
  } else if (robotsListed) {
    foundVia = 'robots'
    candidates = [...new Set(robots.parsed.sitemaps.map((s) => s.url).filter((u) => /^https?:\/\//.test(u)))].slice(0, 5)
  }

  let maps: ParsedSitemap[] = await mapLimit(candidates, 3, fetchSitemap)
  if (foundVia === 'guess') {
    for (const path of SITEMAP_GUESSES) {
      const m = await fetchSitemap(new URL(path, site).toString())
      if (!m.error) {
        maps = [m]
        break
      }
    }
  }

  // Expand sitemap indexes. Child sitemaps can be several MB each, so fetch two at a time and stop
  // once we have enough URLs or run out of time.
  const children = maps.filter((m) => m.kind === 'sitemapindex').flatMap((m) => m.entries.slice(0, perIndex).map((e) => e.loc)).slice(0, maxChildren)
  const childMaps: ParsedSitemap[] = []
  let collected = maps.filter((m) => m.kind === 'urlset').reduce((n, m) => n + m.entries.length, 0)
  for (let i = 0; i < children.length; i += 2) {
    if (collected >= stopAfterUrls || Date.now() - started > budgetMs) break
    const batch = await mapLimit(children.slice(i, i + 2), 2, fetchSitemap)
    childMaps.push(...batch)
    collected += batch.reduce((n, m) => n + m.entries.length, 0)
  }
  const all = [...maps, ...childMaps]
  const pageUrls: SitemapEntry[] = all.filter((m) => m.kind === 'urlset').flatMap((m) => m.entries)
  // The same URL can appear in several sitemap files.
  const distinctUrls = [...new Set(pageUrls.map((e) => e.loc).filter((u) => /^https?:\/\//.test(u)))]
  return {
    site, robots, robotsListed, foundVia, maps, all, pageUrls, distinctUrls,
    childSitemapsTotal: maps.filter((m) => m.kind === 'sitemapindex').reduce((n, m) => n + m.entries.length, 0),
    childSitemapsChecked: childMaps.length,
  }
}

export { sample, sampleUrl, chain, statusAs, fetchLlmsTxt, AI_SEARCH_UA }

async function chain(start: string, primary: boolean): Promise<ChainResult> {
  try {
    const res = await safeFetch(start, { maxBytes: 256 * 1024, timeoutMs: 10_000 })
    const refresh = /<meta[^>]+http-equiv=["']?refresh["']?[^>]*content=["']([^"']+)["']/i.exec(res.body)?.[1] ?? null
    return { start, hops: res.hops, finalUrl: res.finalUrl, finalStatus: res.status, metaRefresh: refresh, primary }
  } catch (e) {
    const err = e as ScanError
    return { start, hops: [], finalUrl: null, finalStatus: null, error: err.message, errorCode: err.code, primary }
  }
}

const AI_SEARCH_UA = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.3; +https://openai.com/searchbot'

/** Status code the site gives a request identifying as an AI search crawler. */
async function statusAs(url: string, userAgent: string): Promise<number | null> {
  try {
    return (await safeFetch(url, { userAgent, maxBytes: 64 * 1024, timeoutMs: 8000 })).status
  } catch {
    return null
  }
}

async function fetchLlmsTxt(url: string): Promise<{ status: number; bytes: number } | null> {
  try {
    const res = await safeFetch(new URL('/llms.txt', url).toString(), { maxBytes: 256 * 1024, timeoutMs: 6000, accept: 'text/plain,text/markdown,*/*' })
    const html = /<html|<!doctype/i.test(res.body.slice(0, 300))
    return { status: html ? 404 : res.status, bytes: html ? 0 : res.bytes }
  } catch {
    return null
  }
}

export const SITE_RUNNERS: Record<string, Runner> = {
  'ai-visibility': async ({ url }) => {
    const page = await loadPage(url)
    const [robots, botStatus, llmsTxt] = await Promise.all([fetchRobots(page.finalUrl), statusAs(page.finalUrl, AI_SEARCH_UA), fetchLlmsTxt(page.finalUrl)])
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results: aiVisibilityChecks({ page, robots, botStatus, llmsTxt }),
      data: { access: botAccess(robots, page.finalUrl), robotsMode: robots.mode, botStatus, llmsTxt },
    }
  },

  'robots-txt': async ({ url, fields }) => {
    const agent = fields.agent || 'Googlebot'
    const target = normalizeUrl(url).toString()
    const file = await fetchRobots(target)
    const verdict = robotsVerdict(file, agent, target)
    const crawlers = CRAWLERS.map((c) => {
      const v = robotsVerdict(file, c.agent, target)
      return { ...c, allowed: v.allowed, line: v.rule?.line ?? null }
    })
    return {
      url: target,
      finalUrl: target,
      results: robotsChecks(file, target, agent),
      data: {
        robotsUrl: file.url,
        mode: file.mode,
        status: file.status,
        lines: file.parsed.lines.slice(0, 2000),
        issues: file.parsed.issues,
        agent,
        tested: new URL(target).pathname + new URL(target).search,
        verdict: { allowed: verdict.allowed, line: verdict.rule?.line ?? null, rule: verdict.rule ? `${verdict.rule.type === 'allow' ? 'Allow' : 'Disallow'}: ${verdict.rule.path}` : null, reason: verdict.reason ?? null },
        crawlers,
      },
    }
  },

  'sitemap-validator': async ({ url }) => {
    const input = normalizeUrl(url)
    const d = await discoverSitemaps(input)
    const sampled = await mapLimit(sample(d.distinctUrls, 12), 6, sampleUrl)
    return {
      url: input.toString(),
      finalUrl: d.maps[0]?.url ?? d.site,
      results: sitemapChecks({ site: d.site, maps: d.all, foundVia: d.foundVia, robotsListed: d.robotsListed, pageUrls: d.pageUrls, sampled }),
      data: {
        foundVia: d.foundVia,
        files: d.all.map((m) => ({ url: m.url, kind: m.kind, count: m.entries.length, error: m.error ?? null, compressed: m.compressed, bytes: m.bytes })),
        childSitemapsTotal: d.childSitemapsTotal,
        childSitemapsChecked: d.childSitemapsChecked,
        pageCount: d.pageUrls.length,
        sampled: sampled.map((s) => ({ url: s.url, status: s.status, finalUrl: s.finalUrl, outcome: s.outcome, noindex: !!s.noindex, note: s.note ?? null })),
      },
    }
  },

  'redirect-checker': async ({ url }) => {
    const input = normalizeUrl(url)
    const host = input.hostname
    const alt = wwwAlternate(host)
    const path = input.pathname + input.search
    const variants = [...new Set([`http://${host}${path}`, ...(alt ? [`https://${alt}${path}`] : [])])].filter((v) => v !== input.toString())
    const [main, ...others] = await Promise.all([chain(input.toString(), true), ...variants.map((v) => chain(v, false))])
    return {
      url: input.toString(),
      finalUrl: main.finalUrl ?? input.toString(),
      results: redirectChecks([main, ...others]),
      data: { chains: [main, ...others] },
    }
  },

  indexability: async ({ url }) => {
    const res = await safeFetch(url)
    assertNotBlocked(res)
    if (!/html|xml/i.test(res.contentType) && res.status < 400) {
      throw new ScanError(`That address returns ${res.contentType || 'a non-HTML file'}, not a web page.`, 'not_html', 422)
    }
    const page = parsePage(res)
    const robots = await fetchRobots(page.finalUrl)
    const verdict = indexabilityVerdict(page, robots)
    return { url: page.url, finalUrl: page.finalUrl, results: indexabilityChecks(page, robots), data: { verdict } }
  },
}
