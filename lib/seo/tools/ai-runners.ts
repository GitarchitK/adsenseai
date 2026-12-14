import { normalizeUrl } from '../url'
import { tryAi, AI_UNAVAILABLE_MESSAGE, hasAi } from '../ai'
import { contentReview, topicReview, metaIdeas, contentBrief, competitorReview, adsenseReview } from '../ai-tools'
import { contentChecks } from '../checks/content'
import { keywordChecks, keywordPlacement, topPhrases } from '../checks/keywords'
import { metaChecks } from '../checks/meta'
import { compareChecks, pageMetrics } from '../checks/compare'
import { adsenseAudit } from '../adsense-audit'
import { loadPage } from './page-tools'
import { ScanError, type PageSnapshot } from '../types'
import type { Runner } from './types'

export const AI_RUNNERS: Record<string, Runner> = {
  'content-quality': async ({ url, fields }) => {
    const page = await loadPage(url)
    const keyword = fields.keyword?.trim() || null
    const ai = page.mainWordCount >= 80 ? await tryAi(() => contentReview(page, keyword)) : { value: null, unavailable: 'There isn’t enough text on this page for an AI review.' }
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results: contentChecks(page),
      data: { words: page.mainWordCount, byline: page.byline, ai: { review: ai.value, unavailable: ai.unavailable } },
    }
  },

  'keyword-analyzer': async ({ url, fields }) => {
    const page = await loadPage(url)
    const keyword = fields.keyword?.trim().slice(0, 80) || null
    const phrases = topPhrases(page.mainText)
    const ai = phrases.words >= 150 ? await tryAi(() => topicReview(page, keyword, phrases)) : { value: null, unavailable: null }
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results: keywordChecks(page, keyword, phrases),
      data: { keyword, phrases, placement: keyword ? keywordPlacement(page, keyword) : null, ai: { topics: ai.value, unavailable: ai.unavailable } },
    }
  },

  'ai-meta-generator': async ({ url, fields }) => {
    const page = await loadPage(url)
    const keyword = fields.keyword?.trim().slice(0, 80) || null
    const ai = await tryAi(() => metaIdeas(page, keyword))
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results: metaChecks(page).filter((r) => r.id.startsWith('meta.title') || r.id.startsWith('meta.description')),
      data: {
        current: { title: page.title, description: page.metaDescription, url: page.finalUrl, favicon: page.favicon, siteName: page.openGraph['og:site_name'] ?? new URL(page.finalUrl).hostname.replace(/^www\./, '') },
        ai: { ideas: ai.value, unavailable: ai.unavailable },
      },
    }
  },

  'content-brief': async ({ url: keyword, fields }) => {
    // This tool takes a keyword, not a URL; the route passes the raw text through.
    if (!hasAi()) throw new ScanError(AI_UNAVAILABLE_MESSAGE.not_configured + ' This tool is written entirely by AI, so it can’t run yet.', 'fetch_failed', 503)
    const ai = await tryAi(() => contentBrief(keyword, fields.audience?.trim().slice(0, 120) || null))
    if (!ai.value) throw new ScanError(ai.unavailable ?? AI_UNAVAILABLE_MESSAGE.failed, 'fetch_failed', 503)
    return { url: keyword, finalUrl: keyword, results: [], data: { keyword, brief: ai.value } }
  },

  'competitor-compare': async ({ url, fields }) => {
    const theirsUrl = normalizeUrl(fields.competitor ?? '').toString()
    const [you, them] = await Promise.all([
      loadPage(url),
      loadPage(theirsUrl).catch((e) => {
        throw new ScanError(`Couldn’t load the competitor page: ${(e as Error).message}`, 'fetch_failed', 502)
      }),
    ])
    const ym = pageMetrics(you)
    const tm = pageMetrics(them)
    const ai = await tryAi(() => competitorReview(you, them, ym, tm))
    return {
      url: you.url,
      finalUrl: you.finalUrl,
      results: compareChecks(ym, tm),
      data: {
        you: ym,
        them: tm,
        outlines: { you: you.headings.filter((h) => h.level <= 3), them: them.headings.filter((h) => h.level <= 3) },
        ai: { review: ai.value, unavailable: ai.unavailable },
      },
    }
  },

  'adsense-readiness': async ({ url }) => {
    const start = normalizeUrl(url)
    const home = new URL('/', start).toString()
    const { homeSnap, pages, required, adsTxt, results, failing, readiness, sitemapUrls } = await adsenseAudit(home)
    const ai = await tryAi(() => adsenseReview({ site: homeSnap.finalUrl, pages, checkSummary: failing.map((f) => `${f.severity}: ${f.title}`) }))
    return {
      url: start.toString(),
      finalUrl: homeSnap.finalUrl,
      results,
      data: {
        readiness,
        pagesChecked: pages.length,
        sitemapUrls,
        required: required.map(({ key, label, url: u, status, words }) => ({ key, label, url: u, status, words })),
        adsTxt: { status: adsTxt.status, googleLines: adsTxt.googleLines.length },
        ai: { review: ai.value, unavailable: ai.unavailable },
      },
    }
  },
}
