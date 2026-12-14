import type { AdvancedReport } from './advanced-types'
import type { Comparison } from './compare-reports'
import type { RobotsFile } from './robots'
import { cacheGet } from './store'
import { check } from './checks/helpers'
import { metaChecks } from './checks/meta'
import { headingChecks } from './checks/headings'
import { readabilityChecks } from './checks/readability'
import { imageChecks, imageRows } from './checks/images'
import { linkChecks, linkRows } from './checks/links'
import { schemaChecks } from './checks/schema'
import { socialChecks } from './checks/social'
import { indexabilityChecks } from './checks/indexability'
import { securityChecks } from './checks/security'
import { aiVisibilityChecks } from './checks/ai-visibility'
import { CATEGORY_LABEL } from './scoring'
import type { PsiResult } from './psi'
import type { Category, CheckResult, PageSnapshot, Severity } from './types'
import type { AuditPlan } from './ai-features'
import type { PageRow, SiteStructure } from './audit-types'

export type { PageRow } from './audit-types'

/** Pages per audit. Every sitemap URL is scanned up to this limit, then pages found only through links. */
export const MAX_PAGES = Math.max(1, Number(process.env.AUDIT_MAX_PAGES ?? 1000))
export const REPORT_TTL = 30 * 24 * 60 * 60

export interface AuditReport {
  id: string
  version: 1 | 2
  site: string
  startUrl: string
  /** What the site appears to be built with (older reports don't have it). */
  platform?: string | null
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
  /** Site-wide structure (version 2 reports). */
  structure?: SiteStructure
  /** Advanced sections (reports made before they existed don't have them). */
  advanced?: AdvancedReport
  /** Changes since this person's previous report of the same site. Added when viewing, never stored. */
  comparison?: Comparison
  limits: { maxPages: number; reachedLimit: boolean; sitemapUrls: number; durationSeconds?: number }
}

/** Page-level checks for one crawled page. */
export function pageChecks(p: PageSnapshot, robots: RobotsFile): CheckResult[] {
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
  // Mixed content can appear on any page, not just the homepage.
  if (p.finalUrl.startsWith('https:')) out.push(...securityChecks(p).filter((r) => r.id === 'security.mixed-content'))
  // AI-search checks that depend on each page's own content.
  out.push(...aiVisibilityChecks({ page: p, robots, botStatus: null, llmsTxt: null }).filter((r) => ['ai.html-content', 'ai.structure', 'ai.byline'].includes(r.id)))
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
export function stripCounts(t: string): string {
  return t.replace(/\s*\([^)]*\)\s*$/, '').replace(/^\d+ of \d+ /, '').trim()
}

export function summarize(report: Pick<AuditReport, 'score' | 'counts' | 'top' | 'categories' | 'pages'>): string {
  const band = report.score >= 90 ? 'in good shape' : report.score >= 70 ? 'in fair shape with clear room to improve' : 'held back by several serious problems'
  const cats = Object.entries(report.categories) as [Category, number][]
  const weakest = cats.sort((a, b) => a[1] - b[1]).filter(([, s]) => s < 90).slice(0, 2).map(([c]) => CATEGORY_LABEL[c].replace(/^(?!AI)\w/, (ch) => ch.toLowerCase()))
  const parts = [`We checked ${report.pages.length} page${report.pages.length === 1 ? '' : 's'}. The site scores ${report.score} out of 100 and is ${band}.`]
  if (report.counts.critical) parts.push(`There ${report.counts.critical === 1 ? 'is 1 critical problem' : `are ${report.counts.critical} critical problems`} to fix first.`)
  if (weakest.length) parts.push(`The weakest area${weakest.length > 1 ? 's are' : ' is'} ${weakest.join(' and ')}.`)
  if (report.top[0]) parts.push(`Start with “${stripCounts(report.top[0].title)}”.`)
  return parts.join(' ')
}

export async function getReport(id: string): Promise<AuditReport | null> {
  if (!/^[a-f0-9]{16}$/.test(id)) return null
  const cached = await cacheGet<AuditReport>(`seo:report:${id}`)
  if (cached) return cached
  // Unlocked reports outlive the 30-day cache in Cloud Storage. Imported lazily: server only.
  const { loadStoredReport } = await import('@/lib/payments/reports')
  return loadStoredReport(id)
}
