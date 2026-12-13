import { safeFetch } from '../fetcher'
import { parsePage } from '../parser'
import { mapLimit } from '../net'
import { fetchRobots, robotsVerdict } from '../robots'
import { normalizeUrl } from '../url'
import { CRAWLERS, robotsChecks } from '../checks/robots'
import { parseSitemap, sitemapChecks, type ParsedSitemap, type SampledUrl, type SitemapEntry } from '../checks/sitemap'
import { redirectChecks, type ChainResult } from '../checks/redirects'
import { indexabilityChecks, indexabilityVerdict } from '../checks/indexability'
import { ScanError } from '../types'
import type { Runner } from './types'

/** The www / non-www twin of a host, or null for subdomains (blog.example.com has no www twin). */
export function wwwAlternate(host: string): string | null {
  if (host.startsWith('www.')) return host.slice(4)
  const labels = host.split('.')
  // example.com, or example.co.uk / example.com.au style second-level country domains.
  const sld = labels.length === 3 && labels[2].length === 2 && /^(co|com|org|net|ac|gov|edu|ne|or)$/.test(labels[1])
  return labels.length === 2 || sld ? `www.${host}` : null
}

const SITEMAP_GUESSES = ['/sitemap.xml', '/sitemap_index.xml', '/wp-sitemap.xml', '/sitemap-index.xml']

async function fetchSitemap(url: string): Promise<ParsedSitemap> {
  try {
    const res = await safeFetch(url, { keepRaw: true, maxBytes: 25 * 1024 * 1024, timeoutMs: 15_000, accept: 'application/xml,text/xml,*/*' })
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

export const SITE_RUNNERS: Record<string, Runner> = {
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
    const site = input.origin + '/'
    const robots = await fetchRobots(site)
    const robotsListed = robots.parsed.sitemaps.length > 0

    let foundVia: 'robots' | 'guess' | 'input' = 'guess'
    let candidates: string[]
    if (/\.xml(\.gz)?$|sitemap/i.test(input.pathname) && input.pathname !== '/') {
      foundVia = 'input'
      candidates = [input.toString()]
    } else if (robotsListed) {
      foundVia = 'robots'
      candidates = [...new Set(robots.parsed.sitemaps.map((s) => s.url).filter((u) => /^https?:\/\//.test(u)))].slice(0, 5)
    } else {
      candidates = []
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

    // Expand sitemap indexes (up to 5 children each, 10 in total).
    const children = maps.filter((m) => m.kind === 'sitemapindex').flatMap((m) => m.entries.slice(0, 5).map((e) => e.loc)).slice(0, 10)
    const childMaps = await mapLimit(children, 3, fetchSitemap)
    const all = [...maps, ...childMaps]
    const pageUrls: SitemapEntry[] = all.filter((m) => m.kind === 'urlset').flatMap((m) => m.entries)
    // The same URL can appear in several sitemap files; sample distinct URLs only.
    const distinct = [...new Set(pageUrls.map((e) => e.loc).filter((u) => /^https?:\/\//.test(u)))]
    const sampled = await mapLimit(sample(distinct, 12), 6, sampleUrl)

    const indexTotals = maps.filter((m) => m.kind === 'sitemapindex').reduce((n, m) => n + m.entries.length, 0)
    return {
      url: input.toString(),
      finalUrl: maps[0]?.url ?? site,
      results: sitemapChecks({ site, maps: all, foundVia, robotsListed, pageUrls, sampled }),
      data: {
        foundVia,
        files: all.map((m) => ({ url: m.url, kind: m.kind, count: m.entries.length, error: m.error ?? null, compressed: m.compressed, bytes: m.bytes })),
        childSitemapsTotal: indexTotals,
        childSitemapsChecked: childMaps.length,
        pageCount: pageUrls.length,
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
    if (!/html|xml/i.test(res.contentType) && res.status < 400) {
      throw new ScanError(`That address returns ${res.contentType || 'a non-HTML file'}, not a web page.`, 'not_html', 422)
    }
    const page = parsePage(res)
    const robots = await fetchRobots(page.finalUrl)
    const verdict = indexabilityVerdict(page, robots)
    return { url: page.url, finalUrl: page.finalUrl, results: indexabilityChecks(page, robots), data: { verdict } }
  },
}
