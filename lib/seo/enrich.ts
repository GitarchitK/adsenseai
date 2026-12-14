/**
 * The AI parts of a paid report, written once after it is unlocked: the action plan, a content review of
 * the most-linked pages, and titles/descriptions for pages with title or description problems.
 */
import type { AuditReport } from './audit'
import type { AiDeepReview, KeyPageReview, MetaSuggestion } from './advanced-types'
import { fetchHtml } from './fetcher'
import { parsePage } from './parser'
import { mapLimit } from './net'
import { hasAi, tryAi } from './ai'
import { auditPlan } from './ai-features'
import { contentReview, metaIdeas } from './ai-tools'
import { prioritize } from './scoring'

const KEY_PAGES = 10
const META_PAGES = 15

const load = async (url: string) => parsePage(await fetchHtml(url, { timeoutMs: 10_000 }))

/** Most internally linked pages first. */
export function keyPages(report: AuditReport): string[] {
  return [...report.pages]
    .filter((p) => p.status === 200 && !p.noindex && p.words >= 100)
    .sort((a, b) => (b.inlinks ?? 0) - (a.inlinks ?? 0))
    .slice(0, KEY_PAGES)
    .map((p) => p.url)
}

/** Pages listed under a title or meta description problem. */
export function metaProblemPages(report: AuditReport): string[] {
  const urls = report.results.filter((r) => r.severity !== 'passed' && /^meta\.(title|description)/.test(r.id)).flatMap((r) => r.pages ?? [])
  return [...new Set(urls)].slice(0, META_PAGES)
}

export function needsEnrichment(report: AuditReport): boolean {
  return hasAi() && (!report.ai || !report.advanced?.ai)
}

export async function enrichReport(report: AuditReport): Promise<AuditReport> {
  const out: AuditReport = { ...report }

  if (!out.ai) {
    const ai = await tryAi(() =>
      auditPlan({
        site: report.site,
        score: report.score,
        categories: report.categories as Record<string, number>,
        pagesChecked: report.pages.length,
        findings: prioritize(report.results),
        speed: report.speed ? `Mobile performance ${report.speed.scores.performance}` : null,
      }),
    )
    out.ai = ai.value
    out.aiUnavailable = ai.unavailable
  }

  if (out.advanced && !out.advanced.ai) {
    const reviews = await mapLimit(keyPages(report), 3, async (url): Promise<KeyPageReview | null> => {
      try {
        const page = await load(url)
        const r = await contentReview(page, null)
        return { url, searchIntent: r.searchIntent, ratings: r.signals.map((s) => ({ name: s.name, rating: s.rating })), improvements: r.improvements.slice(0, 3).map((i) => `${i.title}: ${i.detail}`) }
      } catch (err) {
        console.error('[enrich] review failed', url, (err as Error).message)
        return null
      }
    })
    const meta = await mapLimit(metaProblemPages(report), 3, async (url): Promise<MetaSuggestion | null> => {
      try {
        const ideas = await metaIdeas(await load(url), null)
        const title = ideas.titles.find((t) => t.fits)?.text ?? ideas.titles[0]?.text ?? null
        const description = ideas.descriptions.find((d) => d.fits)?.text ?? ideas.descriptions[0]?.text ?? null
        return { url, title, description }
      } catch (err) {
        console.error('[enrich] meta ideas failed', url, (err as Error).message)
        return null
      }
    })
    const deep: AiDeepReview = { reviews: reviews.filter((r): r is KeyPageReview => !!r), meta: meta.filter((m): m is MetaSuggestion => !!m) }
    // Nothing at all (e.g. the daily AI budget ran out): leave it unset so it can be tried again.
    if (deep.reviews.length || deep.meta.length) out.advanced = { ...out.advanced, ai: deep }
  }
  return out
}
