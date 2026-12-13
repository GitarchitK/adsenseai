import { XMLParser, XMLValidator } from 'fast-xml-parser'
import zlib from 'node:zlib'
import type { CheckResult, FetchResult } from '../types'
import type { UrlStatus } from '../net'
import { check } from './helpers'

export interface SitemapEntry {
  loc: string
  lastmod?: string
}

export interface ParsedSitemap {
  url: string
  status: number
  kind: 'urlset' | 'sitemapindex' | 'unknown'
  /** Page URLs (urlset) or child sitemap URLs (index). */
  entries: SitemapEntry[]
  /** XML error, or a non-XML problem like "returns HTML". */
  error?: string
  namespaceOk: boolean
  bytes: number
  compressed: boolean
}

const NS = 'http://www.sitemaps.org/schemas/sitemap/0.9'
const W3C_DATE = /^\d{4}(-\d{2}(-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?)?)?$/

const parser = new XMLParser({ ignoreAttributes: false, removeNSPrefix: true, isArray: (name) => name === 'url' || name === 'sitemap' })

const asText = (v: unknown): string => (typeof v === 'string' ? v.trim() : v && typeof v === 'object' && '#text' in v ? String((v as any)['#text']).trim() : v == null ? '' : String(v).trim())

/** Parses a fetched sitemap, including .xml.gz files. */
export function parseSitemap(res: FetchResult): ParsedSitemap {
  const base = { url: res.finalUrl, status: res.status, entries: [] as SitemapEntry[], namespaceOk: false, bytes: res.bytes, compressed: false }
  if (res.status >= 400) return { ...base, kind: 'unknown', error: `HTTP ${res.status}` }

  let xml = res.body
  const raw = res.raw
  if (raw && raw.length > 2 && raw[0] === 0x1f && raw[1] === 0x8b) {
    try {
      xml = zlib.gunzipSync(raw, { maxOutputLength: 60 * 1024 * 1024 }).toString('utf8')
      base.compressed = true
      base.bytes = Buffer.byteLength(xml)
    } catch {
      return { ...base, kind: 'unknown', error: 'The .gz file could not be decompressed.' }
    }
  }
  xml = xml.replace(/^﻿/, '').trim()
  if (/^<!doctype html|^<html/i.test(xml)) return { ...base, kind: 'unknown', error: 'This address returns a web page, not an XML sitemap.' }
  if (!xml.startsWith('<')) return { ...base, kind: 'unknown', error: 'This file is not XML.' }

  const valid = XMLValidator.validate(xml)
  if (valid !== true) {
    return { ...base, kind: 'unknown', error: `XML error on line ${valid.err.line}: ${valid.err.msg}` }
  }
  const doc = parser.parse(xml)
  // removeNSPrefix also drops xmlns attributes, so read the namespace from the root tag itself.
  const rootTag = /<(?:\w+:)?(urlset|sitemapindex)\b[^>]*>/i.exec(xml)?.[0] ?? ''
  const namespaceOk = rootTag.includes(NS)
  if (doc.urlset) {
    const urls = (doc.urlset.url ?? []) as any[]
    return { ...base, kind: 'urlset', namespaceOk, entries: urls.map((u) => ({ loc: asText(u.loc), lastmod: asText(u.lastmod) || undefined })) }
  }
  if (doc.sitemapindex) {
    const maps = (doc.sitemapindex.sitemap ?? []) as any[]
    return { ...base, kind: 'sitemapindex', namespaceOk, entries: maps.map((m) => ({ loc: asText(m.loc), lastmod: asText(m.lastmod) || undefined })) }
  }
  return { ...base, kind: 'unknown', error: 'The root element must be <urlset> or <sitemapindex>.' }
}

export interface SampledUrl extends UrlStatus {
  noindex?: boolean
}

export function sitemapChecks(opts: {
  site: string
  maps: ParsedSitemap[]
  foundVia: 'robots' | 'guess' | 'input'
  robotsListed: boolean
  pageUrls: SitemapEntry[]
  sampled: SampledUrl[]
}): CheckResult[] {
  const { site, maps, pageUrls, sampled } = opts
  const out: CheckResult[] = []
  const host = new URL(site).hostname.replace(/^www\./, '')

  {
    const c = check({
      id: 'sitemap.found', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'A sitemap lists the pages you want indexed, helping search engines find new and updated pages faster.',
    })
    const ok = maps.filter((m) => !m.error)
    if (maps.length && !ok.length && maps.every((m) => [401, 403, 429].includes(m.status))) {
      out.push(c.fail('Sitemap blocked our scanner', {
        severity: 'notice',
        found: maps.map((m) => `${m.url}: HTTP ${m.status}`).join('\n'),
        fix: 'The server refused our request. Search engines are often allowed, so check the sitemap’s status in Google Search Console instead.',
      }))
      return out
    }
    if (!maps.length || !ok.length) {
      out.push(c.fail(maps.length ? 'Sitemap could not be read' : 'No sitemap found', {
        found: maps.map((m) => `${m.url}: ${m.error}`).join('\n') || 'Checked robots.txt, /sitemap.xml, /sitemap_index.xml and /wp-sitemap.xml',
        fix: 'Create an XML sitemap (most CMSs and SEO plugins do this automatically), list it in robots.txt, and submit it in Google Search Console.',
      }))
      return out
    }
    out.push(c.pass(`${ok.length} sitemap file${ok.length === 1 ? '' : 's'} found`, ok.map((m) => m.url).join('\n')))
  }

  {
    const c = check({
      id: 'sitemap.robots', category: 'technical', impact: 'notice', effort: 'quick',
      why: 'Listing the sitemap in robots.txt lets every search engine find it automatically.',
    })
    out.push(
      opts.robotsListed
        ? c.pass('Sitemap is listed in robots.txt')
        : c.fail('Sitemap is not listed in robots.txt', { fix: 'Add a Sitemap line to robots.txt.', snippet: `Sitemap: ${maps[0].url}` }),
    )
  }

  {
    const c = check({
      id: 'sitemap.valid', category: 'technical', impact: 'critical', effort: 'medium',
      why: 'Search engines reject sitemaps with XML errors, so none of the URLs in them are read.',
    })
    // status 0 = we couldn't download it (timeout, connection): not the same as a broken file.
    const broken = maps.filter((m) => m.error && m.status > 0)
    const unreachable = maps.filter((m) => m.error && m.status === 0)
    if (unreachable.length) {
      out.push(check({ id: 'sitemap.unreachable', category: 'technical', impact: 'notice', effort: 'quick', why: 'We couldn’t download some sitemap files in time. That’s often our connection or a large file, not a problem with the sitemap.' })
        .fail(`${unreachable.length} sitemap file${unreachable.length === 1 ? '' : 's'} couldn’t be downloaded`, {
          found: unreachable.slice(0, 6).map((m) => `${m.url}: ${m.error}`).join('\n'),
          fix: 'Open them in your browser to confirm they load, and check the Sitemaps report in Google Search Console.',
        }))
    }
    out.push(
      broken.length
        ? c.fail(`${broken.length} sitemap file${broken.length === 1 ? ' has' : 's have'} errors`, {
            found: broken.map((m) => `${m.url}: ${m.error}`).join('\n'),
            fix: 'Fix the XML error shown. If your CMS generates the sitemap, a plugin may be printing text or blank lines before the <?xml?> declaration.',
          })
        : c.pass('All sitemap files are valid XML'),
    )
  }

  {
    const bad = maps.filter((m) => !m.error && !m.namespaceOk)
    if (bad.length) {
      out.push(check({
        id: 'sitemap.namespace', category: 'technical', impact: 'warning', effort: 'quick',
        why: 'Without the standard sitemap namespace, some search engines can’t recognise the file as a sitemap.',
      }).fail('Sitemap namespace is missing or wrong', {
        found: bad.map((m) => m.url).join('\n'),
        fix: `Use xmlns="${NS}" on the root element.`,
        snippet: `<urlset xmlns="${NS}">`,
      }))
    }
  }

  {
    const c = check({
      id: 'sitemap.size', category: 'technical', impact: 'critical', effort: 'medium',
      why: 'One sitemap file can hold at most 50,000 URLs and 50 MB uncompressed. Larger files are rejected.',
    })
    const big = maps.filter((m) => m.entries.length > 50_000 || m.bytes > 50 * 1024 * 1024)
    out.push(
      big.length
        ? c.fail('A sitemap file is over the 50,000 URL / 50 MB limit', {
            found: big.map((m) => `${m.url}: ${m.entries.length.toLocaleString()} URLs`).join('\n'),
            fix: 'Split it into several sitemaps and list them in a sitemap index.',
          })
        : c.pass(`${pageUrls.length.toLocaleString()} page URL${pageUrls.length === 1 ? '' : 's'} listed`),
    )
  }

  if (pageUrls.length === 0) {
    out.push(check({
      id: 'sitemap.empty', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'An empty sitemap gives search engines nothing to discover.',
    }).fail('Sitemap lists no pages', { fix: 'Make sure your sitemap generator includes your published pages and posts.' }))
    return out
  }

  {
    const c = check({
      id: 'sitemap.hosts', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'A sitemap should list URLs on its own site. Google ignores URLs for other domains unless you’ve verified both in Search Console or the other domain’s robots.txt lists this sitemap.',
    })
    const foreign = pageUrls.filter((u) => {
      try {
        return new URL(u.loc).hostname.replace(/^www\./, '') !== host
      } catch {
        return true
      }
    })
    out.push(
      foreign.length
        ? c.fail(`${foreign.length} URL${foreign.length === 1 ? ' is' : 's are'} on another domain or invalid`, {
            found: foreign.slice(0, 10).map((u) => u.loc || '(empty <loc>)').join('\n'),
            fix: 'List only full URLs on this site. A staging or old domain in the sitemap usually means the CMS site address is set wrongly; old URLs from a previous domain should be removed.',
          })
        : c.pass('All URLs are on this site'),
    )
  }

  {
    const siteHttps = site.startsWith('https:')
    const mixed = pageUrls.filter((u) => (siteHttps ? u.loc.startsWith('http:') : false))
    const www = new URL(site).hostname.startsWith('www.')
    const otherHost = pageUrls.filter((u) => {
      try {
        return new URL(u.loc).hostname.startsWith('www.') !== www
      } catch {
        return false
      }
    })
    const c = check({
      id: 'sitemap.canonical-urls', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'Sitemap URLs should be the exact versions you want indexed. http:// or wrong-www versions are redirects, which waste crawling and send mixed signals.',
    })
    out.push(
      mixed.length || otherHost.length
        ? c.fail('Sitemap lists non-canonical URL versions', {
            found: [
              mixed.length ? `${mixed.length} http:// URL(s), e.g. ${mixed[0].loc}` : '',
              otherHost.length ? `${otherHost.length} URL(s) with ${www ? 'no ' : ''}www, e.g. ${otherHost[0].loc}` : '',
            ].filter(Boolean).join('\n'),
            fix: 'Make every URL use the same protocol and host as your live site.',
          })
        : c.pass('URLs use the site’s https and www settings'),
    )
  }

  {
    const seen = new Set<string>()
    const dupes = new Set<string>()
    for (const u of pageUrls) (seen.has(u.loc) ? dupes : seen).add(u.loc)
    if (dupes.size) {
      out.push(check({
        id: 'sitemap.duplicates', category: 'technical', impact: 'notice', effort: 'quick',
        why: 'Duplicate entries are harmless but suggest the sitemap generator is misconfigured.',
      }).fail(`${dupes.size} URL${dupes.size === 1 ? ' is' : 's are'} listed more than once`, { found: [...dupes].slice(0, 10).join('\n'), fix: 'Remove the duplicate entries.' }))
    }
  }

  {
    const bad = pageUrls.filter((u) => u.lastmod && !W3C_DATE.test(u.lastmod))
    const c = check({
      id: 'sitemap.lastmod', category: 'technical', impact: 'notice', effort: 'quick',
      why: 'Google uses <lastmod> to decide what to recrawl, but only if the date is valid and accurate.',
    })
    const withLastmod = pageUrls.filter((u) => u.lastmod).length
    out.push(
      bad.length
        ? c.fail(`${bad.length} <lastmod> date${bad.length === 1 ? ' is' : 's are'} in the wrong format`, {
            found: bad.slice(0, 5).map((u) => `${u.lastmod} — ${u.loc}`).join('\n'),
            fix: 'Use W3C date format, e.g. 2026-12-13 or 2026-12-13T10:30:00+00:00.',
          })
        : withLastmod === 0
          ? c.fail('No <lastmod> dates', { fix: 'Add the date each page last meaningfully changed, so search engines know what to recrawl first.' })
          : c.pass('<lastmod> dates are valid'),
    )
  }

  if (sampled.length) {
    const c = check({
      id: 'sitemap.sample', category: 'technical', impact: 'warning', effort: 'medium',
      why: 'Sitemaps should only list live, indexable pages. Broken, redirected or noindex URLs make search engines trust the sitemap less.',
    })
    const bad = sampled.filter((s) => s.outcome === 'broken' || s.outcome === 'redirect' || s.noindex)
    out.push(
      bad.length
        ? c.fail(`${bad.length} of ${sampled.length} sampled URLs shouldn’t be in the sitemap`, {
            found: bad.map((s) => `${s.noindex ? 'noindex' : s.outcome === 'redirect' ? `redirects → ${s.finalUrl}` : s.status ? `HTTP ${s.status}` : s.note} — ${s.url}`).join('\n'),
            fix: 'Remove broken and noindex pages from the sitemap, and replace redirected URLs with their final address.',
          })
        : c.pass(`All ${sampled.length} sampled URLs are live and indexable`),
    )
  }

  return out
}
