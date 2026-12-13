import type { CheckResult } from '../types'
import type { PageRecord, SiteStructure } from '../audit-types'
import { crawlKey } from '../crawler'
import { hamming } from '../simhash'
import { check } from './helpers'

const path = (u: string) => {
  try {
    const url = new URL(u)
    return url.pathname + url.search
  } catch {
    return u
  }
}

const list = (items: string[], max = 12) => items.slice(0, max).join('\n') + (items.length > max ? `\n…and ${items.length - max} more` : '')

const isOk = (r: PageRecord) => !r.error && r.status >= 200 && r.status < 300
const indexable = (r: PageRecord) => isOk(r) && !r.noindex && (!r.canonical || r.canonical === crawlKey(r.finalUrl))

function percentile(values: number[], p: number): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))]
}

/** Title words that matter for comparing topics: drops the site name suffix and short words. */
function titleTokens(t: string): Set<string> {
  const main = t.split(/\s[|–—-]\s/)[0]
  return new Set(main.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2))
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0
  let inter = 0
  for (const x of a) if (b.has(x)) inter++
  return inter / (a.size + b.size - inter)
}

export interface SiteAnalysis {
  results: CheckResult[]
  structure: SiteStructure
  /** Click depth and incoming internal links per page (keyed by final URL). */
  depth: Map<string, number>
  inlinks: Map<string, number>
}

/**
 * Site-wide analysis over every crawled page: link graph (click depth, orphans, internal links),
 * duplicates, canonical targets, sitemap coverage, speed and size outliers.
 */
export function analyzeSite(
  records: PageRecord[],
  /** `complete`: every page was scanned (no page limit, not finished early). Orphan claims need a complete link graph. */
  opts: { home: string; sitemapKeys: Set<string>; sitemapTruncated: boolean; hasSitemap: boolean; complete?: boolean },
): SiteAnalysis {
  const complete = opts.complete ?? true
  const out: CheckResult[] = []
  // Every URL a record answers to (requested and final) resolves to that record.
  const byKey = new Map<string, PageRecord>()
  for (const r of records) {
    byKey.set(crawlKey(r.url), r)
    if (!byKey.has(crawlKey(r.finalUrl)) || isOk(r)) byKey.set(crawlKey(r.finalUrl), r)
  }
  const finalKey = (k: string) => {
    const r = byKey.get(k)
    return r ? crawlKey(r.finalUrl) : k
  }
  const ok = records.filter(isOk)
  const okUnique = [...new Map(ok.map((r) => [crawlKey(r.finalUrl), r])).values()]

  // ── Link graph ──
  const inlinks = new Map<string, number>()
  const sources = new Map<string, Set<string>>()
  for (const r of okUnique) {
    const from = crawlKey(r.finalUrl)
    for (const t of r.outlinks) {
      const to = finalKey(t)
      if (to === from) continue
      if (!sources.has(to)) sources.set(to, new Set())
      sources.get(to)!.add(from)
    }
  }
  for (const [k, s] of sources) inlinks.set(k, s.size)

  const depth = new Map<string, number>()
  const homeKey = finalKey(crawlKey(opts.home))
  depth.set(homeKey, 0)
  let frontier = [homeKey]
  while (frontier.length) {
    const next: string[] = []
    for (const k of frontier) {
      const r = byKey.get(k)
      if (!r || !isOk(r)) continue
      for (const t of r.outlinks) {
        const to = finalKey(t)
        if (!depth.has(to)) {
          depth.set(to, depth.get(k)! + 1)
          next.push(to)
        }
      }
    }
    frontier = next
  }

  const idx = okUnique.filter(indexable)
  const keyOf = (r: PageRecord) => crawlKey(r.finalUrl)

  // ── Pages returning errors ──
  {
    const broken = records.filter((r) => r.status >= 400 || (r.status === 0 && r.error))
    const c = check({ id: 'site.errors', category: 'technical', impact: 'critical', effort: 'medium', why: 'Pages that return errors waste visitors’ clicks and search engines’ crawling, and lose any rankings they had.' })
    out.push(
      broken.length
        ? c.fail(`${broken.length} page${broken.length === 1 ? '' : 's'} returned an error`, {
            found: list(broken.map((r) => `${r.status ? `HTTP ${r.status}` : 'Failed'} — ${path(r.url)}${r.error ? ` (${r.error.slice(0, 80)})` : ''}`)),
            fix: 'Restore these pages, or 301-redirect them to the closest live page and update links pointing to them.',
          })
        : c.pass('Every page we scanned loaded successfully'),
    )
  }

  // ── Redirecting URLs found on the site ──
  {
    const redirected = records.filter((r) => r.firstStatus >= 300 && r.firstStatus < 400 && r.source !== 'start')
    if (redirected.length) {
      out.push(check({ id: 'site.redirecting-urls', category: 'technical', impact: 'notice', effort: 'quick', why: 'Links and sitemap entries that go through a redirect add a hop for every visitor and crawler.' })
        .fail(`${redirected.length} URL${redirected.length === 1 ? '' : 's'} on your site redirect`, {
          // Show full URLs when only the host or protocol changes, so the redirect is visible.
          found: list(redirected.map((r) => (path(r.url) === path(r.finalUrl) ? `${r.url} → ${r.finalUrl}` : `${path(r.url)} → ${path(r.finalUrl)}`))),
          fix: 'Update links and sitemap entries to point straight at the final address.',
        }))
    }
  }

  // ── Click depth ──
  {
    const deep = idx.filter((r) => (depth.get(keyOf(r)) ?? 0) > 3)
    const c = check({ id: 'site.depth', category: 'technical', impact: 'warning', effort: 'medium', label: 'Pages buried deep in the site', why: 'Pages more than three clicks from the homepage get crawled less often and are seen as less important.' })
    out.push(
      deep.length
        ? c.fail(`${deep.length} page${deep.length === 1 ? ' is' : 's are'} more than 3 clicks from the homepage`, {
            found: list(deep.sort((a, b) => (depth.get(keyOf(b)) ?? 0) - (depth.get(keyOf(a)) ?? 0)).map((r) => `${depth.get(keyOf(r))} clicks — ${path(r.finalUrl)}`)),
            fix: 'Link important pages from the homepage, main menu, category pages or related articles so they’re within three clicks.',
          })
        : c.pass('Every page is within 3 clicks of the homepage'),
    )
  }

  // ── Orphans: in the sitemap (or crawled) but no internal links ──
  {
    const orphans = idx.filter((r) => keyOf(r) !== homeKey && !depth.has(keyOf(r)))
    const c = check({ id: 'site.orphans', category: 'technical', impact: complete ? 'warning' : 'notice', effort: 'quick', why: 'Orphan pages have no links pointing to them from your site. Search engines find them only through the sitemap and treat them as unimportant; visitors can’t find them at all.' })
    out.push(
      !orphans.length
        ? c.pass('No orphan pages: everything is reachable through links')
        : complete
          ? c.fail(`${orphans.length} orphan page${orphans.length === 1 ? '' : 's'} (no internal links to ${orphans.length === 1 ? 'it' : 'them'})`, {
              found: list(orphans.map((r) => path(r.finalUrl))),
              fix: 'Link to each one from at least one relevant page, or remove pages you no longer need from the site and sitemap.',
            })
          : c.fail(`${orphans.length} page${orphans.length === 1 ? ' isn’t' : 's aren’t'} linked from the pages we scanned`, {
              found: list(orphans.map((r) => path(r.finalUrl))),
              fix: 'This audit didn’t scan every page, so links to these may exist on pages we didn’t reach. Check whether each is linked from a relevant page; if not, add links or remove it.',
            }),
    )
  }

  // ── Weakly linked pages ──
  if (idx.length >= 20) {
    const weak = idx.filter((r) => keyOf(r) !== homeKey && depth.has(keyOf(r)) && (inlinks.get(keyOf(r)) ?? 0) === 1)
    const c = check({ id: 'site.inlinks', category: 'technical', impact: 'notice', effort: 'medium', why: 'Pages with only one internal link pointing to them get little of the site’s link value and are easy to miss.' })
    out.push(
      weak.length > idx.length * 0.15
        ? c.fail(`${weak.length} page${weak.length === 1 ? ' has' : 's have'} only one internal link pointing to ${weak.length === 1 ? 'it' : 'them'}`, {
            found: list(weak.map((r) => path(r.finalUrl))),
            fix: 'Add contextual links from related articles. A “related posts” section helps across the whole site.',
          })
        : c.pass('Pages are well linked internally'),
    )
  }

  // ── Near-duplicate content ──
  const clusters: string[][] = []
  {
    const candidates = idx.filter((r) => r.simhash && r.words >= 150)
    const assigned = new Set<number>()
    for (let i = 0; i < candidates.length; i++) {
      if (assigned.has(i)) continue
      const group = [i]
      for (let j = i + 1; j < candidates.length; j++) {
        if (!assigned.has(j) && hamming(candidates[i].simhash!, candidates[j].simhash!) <= 3) group.push(j)
      }
      if (group.length > 1) {
        group.forEach((g) => assigned.add(g))
        clusters.push(group.map((g) => candidates[g].finalUrl))
      }
    }
    const c = check({ id: 'site.near-duplicates', category: 'content', impact: 'warning', effort: 'large', label: 'Near-duplicate pages', why: 'Pages with almost the same text compete with each other, and Google usually shows only one. Many near-duplicates also look like low-value content to AdSense reviewers.' })
    out.push(
      clusters.length
        ? c.fail(`${clusters.reduce((n, g) => n + g.length, 0)} pages in ${clusters.length} group${clusters.length === 1 ? '' : 's'} of near-duplicate content`, {
            found: clusters.slice(0, 8).map((g) => g.map(path).join('  ≈  ')).join('\n'),
            fix: 'Merge near-duplicates into one stronger page and redirect the others, or make each page clearly different. For true variants (e.g. print versions), point a canonical tag at the main page.',
          })
        : c.pass('No near-duplicate content found'),
    )
  }

  // ── Duplicate titles, descriptions and H1s ──
  const dupes = (key: (r: PageRecord) => string | null) => {
    const m = new Map<string, string[]>()
    for (const r of idx) {
      const k = key(r)?.trim().toLowerCase()
      if (k) m.set(k, [...(m.get(k) ?? []), r.finalUrl])
    }
    return [...m].filter(([, urls]) => urls.length > 1)
  }
  {
    const d = dupes((r) => r.title)
    const c = check({ id: 'site.duplicate-titles', category: 'onpage', impact: 'warning', effort: 'medium', why: 'Every page needs its own title. Duplicates make it hard for Google to tell pages apart and to pick which to rank.' })
    out.push(d.length ? c.fail(`${d.length} title${d.length === 1 ? ' is' : 's are'} used on more than one page`, { found: list(d.map(([t, u]) => `“${t}”: ${u.map(path).join(', ')}`), 8), fix: 'Write a unique title for each page.' }) : c.pass('Every page has a unique title'))
  }
  {
    const d = dupes((r) => r.description)
    const c = check({ id: 'site.duplicate-descriptions', category: 'onpage', impact: 'notice', effort: 'medium', why: 'Duplicate descriptions usually mean a theme or plugin is filling in the same text everywhere; Google then ignores them.' })
    out.push(d.length ? c.fail(`${d.length} meta description${d.length === 1 ? ' is' : 's are'} used on more than one page`, { found: list(d.map(([, u]) => u.map(path).join(', ')), 8), fix: 'Write a specific description for each important page.' }) : c.pass('Meta descriptions are unique'))
  }
  {
    const d = dupes((r) => r.h1)
    const c = check({ id: 'site.duplicate-h1', category: 'onpage', impact: 'notice', effort: 'medium', why: 'Pages sharing the same H1 are usually about the same thing, or have a template heading instead of a real one.' })
    out.push(d.length ? c.fail(`${d.length} H1 heading${d.length === 1 ? ' is' : 's are'} used on more than one page`, { found: list(d.map(([t, u]) => `“${t}”: ${u.map(path).join(', ')}`), 8), fix: 'Give each page a heading that describes its own content.' }) : c.pass('H1 headings are unique'))
  }

  // ── Keyword cannibalisation: different pages with near-identical titles ──
  if (idx.length >= 5) {
    const titled = idx.filter((r) => r.title).map((r) => ({ r, t: titleTokens(r.title!) }))
    const pairs: string[] = []
    for (let i = 0; i < titled.length && pairs.length < 20; i++) {
      for (let j = i + 1; j < titled.length && pairs.length < 20; j++) {
        const s = jaccard(titled[i].t, titled[j].t)
        if (s >= 0.75 && s < 1) pairs.push(`${path(titled[i].r.finalUrl)}  ↔  ${path(titled[j].r.finalUrl)}`)
      }
    }
    const c = check({ id: 'site.cannibalization', category: 'content', impact: 'notice', effort: 'large', why: 'When two pages target almost the same topic, they compete for the same searches and often both rank worse than one strong page would.' })
    out.push(
      pairs.length
        ? c.fail(`${pairs.length} pair${pairs.length === 1 ? '' : 's'} of pages with near-identical titles`, { found: pairs.join('\n'), fix: 'Check whether each pair really serves different searches. If not, merge them and redirect the weaker page.' })
        : c.pass('No pages competing for the same topic'),
    )
  }

  // ── Canonical targets ──
  {
    const bad: string[] = []
    for (const r of okUnique) {
      if (!r.canonical || r.canonical === keyOf(r)) continue
      const target = byKey.get(r.canonical)
      if (!target) continue
      if (!isOk(target)) bad.push(`${path(r.finalUrl)} → ${path(r.canonical)} (HTTP ${target.status || 'error'})`)
      else if (crawlKey(target.finalUrl) !== r.canonical) bad.push(`${path(r.finalUrl)} → ${path(r.canonical)} (redirects to ${path(target.finalUrl)})`)
      else if (target.noindex) bad.push(`${path(r.finalUrl)} → ${path(r.canonical)} (noindex)`)
      else if (target.canonical && target.canonical !== crawlKey(target.finalUrl)) bad.push(`${path(r.finalUrl)} → ${path(r.canonical)} → ${path(target.canonical)} (chain)`)
    }
    const c = check({ id: 'site.canonical-targets', category: 'technical', impact: 'warning', effort: 'quick', why: 'A canonical tag must point to a live, indexable page that is its own canonical. Otherwise Google ignores it and may index the wrong page, or neither.' })
    out.push(bad.length ? c.fail(`${bad.length} canonical tag${bad.length === 1 ? ' points' : 's point'} to a broken, redirected or noindex page`, { found: list(bad), fix: 'Point each canonical straight at the final, indexable URL.' }) : c.pass('Canonical tags point to valid pages'))
  }

  // ── Sitemap coverage (every sitemap URL we crawled, not a sample) ──
  if (opts.hasSitemap) {
    const inSitemap = records.filter((r) => opts.sitemapKeys.has(crawlKey(r.url)))
    const badEntries = inSitemap.filter((r) => !isOk(r) || r.firstStatus >= 300 || r.noindex || (r.canonical && r.canonical !== crawlKey(r.finalUrl)))
    const c = check({ id: 'site.sitemap-quality', category: 'technical', impact: 'warning', effort: 'medium', why: 'Your sitemap should list only live, indexable, canonical pages. Every bad entry makes search engines trust the sitemap less.' })
    out.push(
      badEntries.length
        ? c.fail(`${badEntries.length} of ${inSitemap.length} sitemap URLs shouldn’t be in it`, {
            found: list(badEntries.map((r) => `${!isOk(r) ? `HTTP ${r.status || 'error'}` : r.firstStatus >= 300 ? `redirects → ${path(r.finalUrl)}` : r.noindex ? 'noindex' : `canonical → ${path(r.canonical!)}`} — ${path(r.url)}`)),
            fix: 'Remove broken and noindex URLs, replace redirected ones with their final address, and list only canonical versions.',
          })
        : c.pass(`All ${inSitemap.length} sitemap URLs we scanned are live and indexable`),
    )

    if (!opts.sitemapTruncated) {
      const missing = idx.filter((r) => r.source === 'link' && !opts.sitemapKeys.has(keyOf(r)) && !opts.sitemapKeys.has(crawlKey(r.url)))
      const m = check({ id: 'site.sitemap-missing', category: 'technical', impact: 'notice', effort: 'quick', why: 'Indexable pages missing from the sitemap are discovered more slowly, especially new ones.' })
      out.push(missing.length ? m.fail(`${missing.length} indexable page${missing.length === 1 ? ' is' : 's are'} missing from the sitemap`, { found: list(missing.map((r) => path(r.finalUrl))), fix: 'Make sure your sitemap generator includes all published pages you want in search.' }) : m.pass('All indexable pages we found are in the sitemap'))
    }
  }

  // ── Speed and size outliers ──
  {
    const times = okUnique.map((r) => r.timeMs)
    const slow = okUnique.filter((r) => r.timeMs > 1500).sort((a, b) => b.timeMs - a.timeMs)
    const c = check({ id: 'site.slow-pages', category: 'performance', impact: 'warning', effort: 'large', why: 'Slow server responses delay everything else on the page. Pages that are much slower than the rest often run heavy database queries or miss the cache.' })
    out.push(
      slow.length
        ? c.fail(`${slow.length} page${slow.length === 1 ? '' : 's'} took over 1.5 s to respond`, { found: list(slow.map((r) => `${(r.timeMs / 1000).toFixed(1)} s — ${path(r.finalUrl)}`)), fix: 'Check caching for these pages and what makes them slow (large queries, plugins, uncached search or archive pages).' })
        : c.pass(`Server response is consistent (median ${percentile(times, 50)} ms)`),
    )
    const heavy = okUnique.filter((r) => r.bytes > 500 * 1024)
    if (heavy.length) {
      out.push(check({ id: 'site.heavy-html', category: 'performance', impact: 'notice', effort: 'medium', why: 'Very large HTML documents (inline data, huge menus, long comment threads) slow down every visit.' })
        .fail(`${heavy.length} page${heavy.length === 1 ? ' has' : 's have'} HTML over 500 KB`, { found: list(heavy.map((r) => `${Math.round(r.bytes / 1024)} KB — ${path(r.finalUrl)}`)), fix: 'Paginate long lists and comments, and move inline data or SVG sprites into separate cached files.' }))
    }
  }

  // ── Numbers for the overview ──
  const statusCounts: Record<string, number> = {}
  for (const r of records) {
    const k = r.error && !r.status ? 'Failed' : r.firstStatus >= 300 && r.firstStatus < 400 ? '3xx' : `${Math.floor(r.status / 100)}xx`
    statusCounts[k] = (statusCounts[k] ?? 0) + 1
  }
  const depthBuckets = new Map<string, number>()
  let maxDepth = 0
  for (const r of idx) {
    const d = depth.get(keyOf(r))
    const label = d === undefined ? 'Not linked' : d >= 5 ? '5+' : String(d)
    if (d !== undefined) maxDepth = Math.max(maxDepth, d)
    depthBuckets.set(label, (depthBuckets.get(label) ?? 0) + 1)
  }
  const order = ['0', '1', '2', '3', '4', '5+', 'Not linked']
  const inCounts = idx.filter((r) => keyOf(r) !== homeKey).map((r) => inlinks.get(keyOf(r)) ?? 0)

  return {
    results: out,
    depth,
    inlinks,
    structure: {
      crawled: records.length,
      sitemapUrls: opts.sitemapKeys.size,
      sitemapTruncated: opts.sitemapTruncated,
      statusCounts,
      depthHistogram: order.filter((o) => depthBuckets.has(o)).map((o) => ({ depth: o, count: depthBuckets.get(o)! })),
      maxDepth,
      orphans: idx.filter((r) => keyOf(r) !== homeKey && !depth.has(keyOf(r))).length,
      complete,
      notInSitemap: opts.hasSitemap && !opts.sitemapTruncated ? idx.filter((r) => !opts.sitemapKeys.has(keyOf(r)) && !opts.sitemapKeys.has(crawlKey(r.url))).length : 0,
      avgInlinks: inCounts.length ? Math.round((inCounts.reduce((a, b) => a + b, 0) / inCounts.length) * 10) / 10 : 0,
      response: { p50: percentile(okUnique.map((r) => r.timeMs), 50), p90: percentile(okUnique.map((r) => r.timeMs), 90) },
      wordsMedian: percentile(idx.map((r) => r.words), 50),
      duplicateClusters: clusters.slice(0, 20),
      noindex: okUnique.filter((r) => r.noindex).length,
      canonicalised: okUnique.filter((r) => r.canonical && r.canonical !== keyOf(r)).length,
    },
  }
}
