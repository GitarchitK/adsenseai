import { randomUUID } from 'node:crypto'
import { crawlSite, crawlKey, type CrawledPage } from './crawler'
import { fetchRobots, type RobotsFile } from './robots'
import { checkUrls } from './net'
import { normalizeUrl } from './url'
import { runPsi, type PsiResult } from './psi'
import { cacheGet, cacheSet } from './store'
import { check } from './checks/helpers'
import { metaChecks } from './checks/meta'
import { headingChecks } from './checks/headings'
import { readabilityChecks } from './checks/readability'
import { imageChecks, imageRows } from './checks/images'
import { linkChecks, linkRows } from './checks/links'
import { schemaChecks } from './checks/schema'
import { socialChecks } from './checks/social'
import { indexabilityChecks } from './checks/indexability'
import { robotsChecks } from './checks/robots'
import { sitemapChecks } from './checks/sitemap'
import { redirectChecks } from './checks/redirects'
import { securityChecks } from './checks/security'
import { aiVisibilityChecks } from './checks/ai-visibility'
import { mobileChecks, speedChecks } from './checks/performance'
import { discoverSitemaps, sample, sampleUrl, chain, statusAs, fetchLlmsTxt, AI_SEARCH_UA, wwwAlternate } from './tools/site-tools'
import { mapLimit } from './net'
import { bySeverity, countBySeverity, overallScore, prioritize, scoreByCategory, scoreResults, CATEGORY_LABEL } from './scoring'
import type { Category, CheckResult, PageSnapshot, Severity } from './types'
import { tryAi } from './ai'
import { auditPlan, type AuditPlan } from './ai-features'

export const MAX_PAGES = Number(process.env.AUDIT_MAX_PAGES ?? 25)
const REPORT_TTL = 30 * 24 * 60 * 60

export interface PageRow {
  url: string
  status: number
  score: number | null
  title: string | null
  words: number
  critical: number
  warnings: number
  error?: string
}

export interface AuditReport {
  id: string
  version: 1
  site: string
  startUrl: string
  createdAt: string
  score: number
  categories: Partial<Record<Category, number>>
  counts: Record<Severity, number>
  results: CheckResult[]
  top: CheckResult[]
  pages: PageRow[]
  summary: string
  /** Homepage speed, mobile. Null when PageSpeed Insights was unavailable. */
  speed: Omit<PsiResult, 'screenshot' | 'requests' | 'otherAudits'> | null
  speedError: string | null
  /** AI-written summary and step-by-step plan; null when AI was unavailable. */
  ai: (AuditPlan & { model?: string }) | null
  aiUnavailable: string | null
  limits: { maxPages: number; reachedLimit: boolean; sitemapUrls: number }
}

export type AuditProgress = { step: string; detail?: string; done?: number; total?: number }

/** Page-level checks for one crawled page. */
function pageChecks(p: PageSnapshot, robots: RobotsFile): CheckResult[] {
  const out: CheckResult[] = []
  out.push(...metaChecks(p))
  out.push(...headingChecks(p))
  out.push(...imageChecks(imageRows(p, new Map())).filter((r) => r.id !== 'images.weight' && r.id !== 'images.format' && r.id !== 'images.broken'))
  out.push(...linkChecks(p, linkRows(p)))
  out.push(...schemaChecks(p).results.filter((r) => !r.id.startsWith('schema.recommended') && r.id !== 'schema.eligible'))
  out.push(...socialChecks(p, null).filter((r) => r.id !== 'social.image-alt'))
  // Status, noindex and canonical are already covered by the meta checks.
  out.push(...indexabilityChecks(p, robots).filter((r) => ['index.robots-txt', 'index.blocked-noindex', 'index.hreflang'].includes(r.id)))
  out.push(...readabilityChecks(p).results.filter((r) => r.id === 'readability.ease' || r.id === 'readability.sentences'))
  {
    const c = check({
      id: 'content.thin', category: 'content', impact: 'warning', effort: 'large',
      why: 'Pages with little original text rarely rank and are the most common reason for AdSense “low value content” rejections.',
    })
    const isHome = new URL(p.finalUrl).pathname === '/'
    out.push(
      !isHome && p.status < 400 && p.mainWordCount < 300
        ? c.fail(`Thin content (${p.mainWordCount} words)`, { fix: 'Expand the page with genuinely useful detail, merge it into a stronger page, or noindex it if it only exists for navigation.' })
        : c.pass('Page has substantial content'),
    )
  }
  return out
}

const path = (u: string) => {
  try {
    const url = new URL(u)
    return url.pathname + url.search
  } catch {
    return u
  }
}

/** One finding per check id across pages, listing the pages it applies to. */
export function aggregate(perPage: { url: string; results: CheckResult[] }[]): CheckResult[] {
  const byId = new Map<string, { failed: { url: string; r: CheckResult }[]; passed: CheckResult | null }>()
  for (const { url, results } of perPage) {
    for (const r of results) {
      const e = byId.get(r.id) ?? { failed: [], passed: null }
      if (r.severity === 'passed') e.passed ??= r
      else e.failed.push({ url, r })
      byId.set(r.id, e)
    }
  }
  const out: CheckResult[] = []
  for (const [, e] of byId) {
    if (!e.failed.length) {
      if (e.passed) out.push({ ...e.passed, title: perPage.length > 1 ? `${stripCounts(e.passed.title)} on every page checked` : e.passed.title, found: perPage.length > 1 ? undefined : e.passed.found })
      continue
    }
    // Worst severity across pages decides.
    const order: Severity[] = ['critical', 'warning', 'notice']
    const worst = e.failed.map((f) => f.r).sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity))[0]
    const pages = [...new Set(e.failed.map((f) => f.url))]
    if (pages.length === 1) {
      out.push({ ...worst, pages, found: [`Page: ${path(pages[0])}`, worst.found].filter(Boolean).join('\n') })
    } else {
      // Per-page titles carry that page's numbers ("3 images have no alt"); use the generic label instead.
      const titles = new Set(e.failed.map((f) => stripCounts(f.r.title)))
      const base = worst.label && (titles.size > 1 || /^\d/.test(worst.title)) ? worst.label : stripCounts(worst.title)
      out.push({
        ...worst,
        title: `${base} (${pages.length} pages)`,
        pages,
        found: e.failed.slice(0, 12).map((f) => `${path(f.url)} — ${f.r.title}`).join('\n') + (e.failed.length > 12 ? `\n…and ${e.failed.length - 12} more` : ''),
      })
    }
  }
  return out
}

/** "Title is too long (78 characters, about 640px)" → "Title is too long". */
function stripCounts(t: string): string {
  return t.replace(/\s*\([^)]*\)\s*$/, '').replace(/^\d+ of \d+ /, '').trim()
}

/** Site-wide duplicate titles and descriptions. */
function duplicateChecks(pages: PageSnapshot[]): CheckResult[] {
  const out: CheckResult[] = []
  const dup = (key: (p: PageSnapshot) => string | null) => {
    const m = new Map<string, string[]>()
    for (const p of pages) {
      const k = key(p)?.trim().toLowerCase()
      if (k) m.set(k, [...(m.get(k) ?? []), p.finalUrl])
    }
    return [...m].filter(([, urls]) => urls.length > 1)
  }
  const titles = dup((p) => p.title)
  const tc = check({ id: 'site.duplicate-titles', category: 'onpage', impact: 'warning', effort: 'medium', why: 'Every page needs its own title. Duplicates make it hard for Google to tell pages apart and to pick which to rank.' })
  out.push(
    titles.length
      ? tc.fail(`${titles.length} title${titles.length === 1 ? ' is' : 's are'} used on more than one page`, {
          found: titles.slice(0, 8).map(([t, urls]) => `“${t}”: ${urls.map(path).join(', ')}`).join('\n'),
          fix: 'Write a unique title for each page that describes what that page, specifically, is about.',
        })
      : tc.pass('Every page has a unique title'),
  )
  const descs = dup((p) => p.metaDescription)
  const dc = check({ id: 'site.duplicate-descriptions', category: 'onpage', impact: 'notice', effort: 'medium', why: 'Duplicate descriptions usually mean a theme or plugin is filling in the same text everywhere; Google then ignores them.' })
  out.push(
    descs.length
      ? dc.fail(`${descs.length} meta description${descs.length === 1 ? ' is' : 's are'} used on more than one page`, {
          found: descs.slice(0, 6).map(([, urls]) => urls.map(path).join(', ')).join('\n'),
          fix: 'Write a specific description for each important page, or leave it empty so Google writes one from the content.',
        })
      : dc.pass('Meta descriptions are unique'),
  )
  return out
}

function summarize(report: Pick<AuditReport, 'score' | 'counts' | 'top' | 'categories' | 'pages'>): string {
  const band = report.score >= 90 ? 'in good shape' : report.score >= 70 ? 'in fair shape with clear room to improve' : 'held back by several serious problems'
  const cats = Object.entries(report.categories) as [Category, number][]
  const weakest = cats.sort((a, b) => a[1] - b[1]).filter(([, s]) => s < 90).slice(0, 2).map(([c]) => CATEGORY_LABEL[c].replace(/^(?!AI)\w/, (ch) => ch.toLowerCase()))
  const parts = [`We checked ${report.pages.length} page${report.pages.length === 1 ? '' : 's'}. The site scores ${report.score} out of 100 and is ${band}.`]
  if (report.counts.critical) parts.push(`There ${report.counts.critical === 1 ? 'is 1 critical problem' : `are ${report.counts.critical} critical problems`} to fix first.`)
  if (weakest.length) parts.push(`The weakest area${weakest.length > 1 ? 's are' : ' is'} ${weakest.join(' and ')}.`)
  if (report.top[0]) parts.push(`Start with “${stripCounts(report.top[0].title)}”.`)
  return parts.join(' ')
}

/** Runs a full-site audit. Calls `onProgress` as it goes; never throws for individual page failures. */
export async function runAudit(input: string, onProgress: (p: AuditProgress) => void = () => {}): Promise<AuditReport> {
  const start = normalizeUrl(input)
  const home = new URL('/', start).toString()

  onProgress({ step: 'Finding pages', detail: 'Reading robots.txt and your sitemap' })
  const robots = await fetchRobots(home)
  // Start the speed test now: it takes the longest and runs on Google's servers.
  const speedP: Promise<PsiResult | Error> = runPsi(home, 'mobile').catch((e) => e as Error)
  const discovery = await discoverSitemaps(new URL(home), robots)

  onProgress({ step: 'Scanning pages', detail: 'Starting with your homepage', done: 0, total: MAX_PAGES })
  const crawled: CrawledPage[] = await crawlSite(start.pathname === '/' ? home : start.toString(), {
    maxPages: MAX_PAGES,
    robots,
    seeds: sample(discovery.distinctUrls, MAX_PAGES * 2),
    deadlineMs: 75_000,
    onPage: (p, done) => onProgress({ step: 'Scanning pages', detail: path(p.url), done, total: MAX_PAGES }),
  })
  const ok = crawled.filter((c): c is CrawledPage & { snapshot: PageSnapshot } => !!c.snapshot)
  if (!ok.length) {
    throw new Error(crawled[0]?.error ?? 'We couldn’t load the homepage, so the site couldn’t be audited.')
  }
  const homeSnap = ok[0].snapshot

  onProgress({ step: 'Checking site settings', detail: 'Redirects, sitemap, security and AI access' })
  const host = new URL(homeSnap.finalUrl).hostname
  const alt = wwwAlternate(host)
  const variants = [`http://${host}/`, ...(alt ? [`https://${alt}/`] : [])].filter((v) => v !== homeSnap.finalUrl)

  // Internal links pointing at pages we didn't crawl: check up to 60 of them for errors.
  // Status 0 means the request failed or timed out: unknown, not broken.
  const known = new Map(crawled.map((c) => [crawlKey(c.url), c.status]))
  for (const c of ok) known.set(crawlKey(c.snapshot.finalUrl), c.status)
  const linkSources = new Map<string, Set<string>>()
  for (const c of ok) for (const l of c.snapshot.links) if (l.url && l.internal) {
    const k = crawlKey(l.url)
    if (!linkSources.has(k)) linkSources.set(k, new Set())
    linkSources.get(k)!.add(c.snapshot.finalUrl)
  }
  const unchecked = [...linkSources.keys()].filter((k) => !known.has(k)).slice(0, 60)

  const [chains, sampled, botStatus, llmsTxt, linkStatuses] = await Promise.all([
    Promise.all([chain(home, true), ...variants.map((v) => chain(v, false))]),
    mapLimit(sample(discovery.distinctUrls, 8), 4, sampleUrl),
    statusAs(homeSnap.finalUrl, AI_SEARCH_UA),
    fetchLlmsTxt(homeSnap.finalUrl),
    checkUrls(unchecked, { concurrency: 6, deadlineMs: 25_000 }),
  ])
  // Only real errors count as broken; timeouts and bot blocks stay unknown (0).
  for (const s of linkStatuses) known.set(crawlKey(s.url), s.outcome === 'broken' ? s.status || 404 : s.outcome === 'unverified' ? 0 : s.status)

  onProgress({ step: 'Measuring speed', detail: 'Waiting for Google PageSpeed Insights' })
  const speedRes = await speedP
  const psi = speedRes instanceof Error ? null : speedRes

  onProgress({ step: 'Building your report' })
  const perPage = ok.map((c) => ({ url: c.snapshot.finalUrl, results: pageChecks(c.snapshot, robots) }))
  const site: CheckResult[] = [
    ...robotsChecks(robots, homeSnap.finalUrl, 'Googlebot').filter((r) => r.id !== 'robots.test'),
    ...sitemapChecks({ site: discovery.site, maps: discovery.all, foundVia: discovery.foundVia, robotsListed: discovery.robotsListed, pageUrls: discovery.pageUrls, sampled }),
    ...redirectChecks(chains),
    ...securityChecks(homeSnap),
    ...aiVisibilityChecks({ page: homeSnap, robots, botStatus, llmsTxt }).filter((r) => !['ai.html-content', 'ai.structure', 'ai.schema', 'ai.byline'].includes(r.id)),
    ...duplicateChecks(ok.map((c) => c.snapshot)),
    ...(psi ? [...speedChecks(psi), ...mobileChecks(homeSnap, psi).filter((r) => r.id !== 'mobile.viewport' && r.id !== 'mobile.speed')] : []),
  ]
  // AI structure and byline checks apply per page; html-content too.
  for (const pp of perPage) {
    const snap = ok.find((c) => c.snapshot.finalUrl === pp.url)!.snapshot
    pp.results.push(...aiVisibilityChecks({ page: snap, robots, botStatus: null, llmsTxt: null }).filter((r) => ['ai.html-content', 'ai.structure', 'ai.byline'].includes(r.id)))
  }

  // Broken internal links found across the site.
  {
    const broken = [...linkSources].filter(([k]) => {
      const st = known.get(k)
      return st !== undefined && st >= 400
    })
    const c = check({ id: 'site.broken-internal', category: 'technical', impact: 'critical', effort: 'quick', why: 'Broken links to your own pages send visitors and crawlers to dead ends.' })
    site.push(
      broken.length
        ? c.fail(`${broken.length} broken internal link${broken.length === 1 ? '' : 's'}`, {
            found: broken.slice(0, 15).map(([k, from]) => `${path(k)} (HTTP ${known.get(k)}) — linked from ${[...from].slice(0, 2).map(path).join(', ')}`).join('\n'),
            fix: 'Fix or remove these links, or restore the pages. If a page moved, 301-redirect the old address.',
            snippet: undefined,
          })
        : c.pass('No broken internal links found'),
    )
  }

  const results = [...aggregate(perPage), ...site].sort(bySeverity)
  const categories = scoreByCategory(results)
  const score = overallScore(categories)
  const counts = countBySeverity(results)
  const top = prioritize(results).slice(0, 10)

  const pages: PageRow[] = crawled.map((c) => {
    if (!c.snapshot) return { url: c.url, status: c.status, score: null, title: null, words: 0, critical: 0, warnings: 0, error: c.error }
    const rs = perPage.find((p) => p.url === c.snapshot!.finalUrl)?.results ?? []
    return {
      url: c.snapshot.finalUrl,
      status: c.status,
      score: scoreResults(rs),
      title: c.snapshot.title,
      words: c.snapshot.mainWordCount,
      critical: rs.filter((r) => r.severity === 'critical').length,
      warnings: rs.filter((r) => r.severity === 'warning').length,
    }
  })

  let speed: AuditReport['speed'] = null
  if (psi) {
    const { screenshot, requests, otherAudits, ...rest } = psi
    void screenshot
    void requests
    void otherAudits
    speed = rest
  }

  const report: AuditReport = {
    id: randomUUID().replace(/-/g, '').slice(0, 16),
    version: 1,
    site: new URL(homeSnap.finalUrl).origin,
    startUrl: start.toString(),
    createdAt: new Date().toISOString(),
    score,
    categories,
    counts,
    results,
    top,
    pages,
    summary: '',
    speed,
    speedError: speedRes instanceof Error ? speedRes.message : null,
    ai: null,
    aiUnavailable: null,
    limits: { maxPages: MAX_PAGES, reachedLimit: crawled.length >= MAX_PAGES, sitemapUrls: discovery.distinctUrls.length },
  }
  report.summary = summarize(report)

  onProgress({ step: 'Writing your action plan' })
  const ai = await tryAi(() =>
    auditPlan({
      site: report.site,
      score,
      categories: categories as Record<string, number>,
      pagesChecked: pages.length,
      findings: prioritize(results),
      speed: psi ? `Mobile performance ${psi.scores.performance}; Core Web Vitals ${psi.field.overall ?? 'no real-user data'}` : null,
    }),
  )
  report.ai = ai.value
  report.aiUnavailable = ai.unavailable

  await cacheSet(`seo:report:${report.id}`, report, REPORT_TTL)
  return report
}

export async function getReport(id: string): Promise<AuditReport | null> {
  if (!/^[a-f0-9]{16}$/.test(id)) return null
  return cacheGet<AuditReport>(`seo:report:${id}`)
}
