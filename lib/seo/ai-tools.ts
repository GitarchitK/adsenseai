/**
 * AI prompts for the AI-powered tools. Inputs are compact summaries of measured page data; outputs are
 * validated structures. No search volumes, rankings or traffic numbers: we don't have that data and
 * the prompts forbid inventing it.
 */
import { z } from 'zod'
import { askAi, clip, HOUSE_STYLE } from './ai'
import type { PageSnapshot } from './types'
import type { Phrase } from './checks/keywords'
import type { PageMetrics } from './checks/compare'
import { descWidth, titleWidth, DESC_MAX_PX, TITLE_MAX_PX } from './pixels'

const outline = (p: PageSnapshot, max = 40) => p.headings.slice(0, max).map((h) => `H${h.level} ${h.text}`)

function pageBrief(p: PageSnapshot, words = 900) {
  return {
    url: p.finalUrl,
    title: p.title,
    metaDescription: p.metaDescription,
    headings: outline(p),
    wordCount: p.mainWordCount,
    author: p.byline.author,
    published: p.byline.published,
    modified: p.byline.modified,
    externalSources: new Set(p.links.filter((l) => !l.internal && l.url).map((l) => new URL(l.url!).hostname)).size,
    images: p.images.length,
    text: clip(p.mainText, words),
  }
}

// ── Content quality & E-E-A-T ─────────────────────────────────
export const ContentReview = z.object({
  searchIntent: z.string().describe('What someone landing on this page most likely wants, in one sentence.'),
  signals: z
    .array(
      z.object({
        name: z.enum(['Helpfulness', 'Experience', 'Expertise', 'Trust']),
        rating: z.enum(['strong', 'adequate', 'weak']),
        evidence: z.string().describe('One sentence citing what on the page supports this rating.'),
      }),
    )
    .describe('Exactly four entries, one per name.'),
  strengths: z.array(z.string()).describe('Up to 3 things the page does well.'),
  improvements: z
    .array(z.object({ title: z.string(), detail: z.string(), priority: z.enum(['high', 'medium', 'low']) }))
    .describe('3–6 specific, actionable improvements, highest priority first.'),
  missingTopics: z.array(z.string()).describe('Up to 6 subtopics or questions a thorough page on this subject would cover but this one does not.'),
})

export async function contentReview(p: PageSnapshot, keyword: string | null) {
  return (
    await askAi({
      name: 'content_review',
      maxOutputTokens: 1800,
      system: `You review web content against Google's helpful content and E-E-A-T guidance (experience, expertise, authoritativeness, trust). Judge only from the text and signals provided. Experience means first-hand evidence (own tests, photos, specifics). Ratings are qualitative; do not give numeric scores. ${HOUSE_STYLE}`,
      user: JSON.stringify({ targetKeyword: keyword, page: pageBrief(p, 1200) }),
      schema: ContentReview,
    })
  ).data
}

// ── Keyword & topic coverage ──────────────────────────────────
export const TopicReview = z.object({
  mainTopic: z.string().describe('The topic the page is actually about, in a few words.'),
  matchesKeyword: z.boolean().nullable().describe('Whether the page matches the target keyword’s intent; null if no keyword given.'),
  coveredWell: z.array(z.string()).describe('Up to 5 subtopics the page covers well.'),
  missingSubtopics: z.array(z.object({ topic: z.string(), why: z.string() })).describe('Up to 6 subtopics readers would expect that are missing.'),
  relatedTerms: z.array(z.string()).describe('Up to 12 related terms and entities that naturally belong in content on this topic. Ideas only.'),
  questions: z.array(z.string()).describe('Up to 6 questions searchers commonly have about this topic that the page could answer.'),
})

export async function topicReview(p: PageSnapshot, keyword: string | null, phrases: { one: Phrase[]; two: Phrase[]; three: Phrase[] }) {
  return (
    await askAi({
      name: 'topic_review',
      maxOutputTokens: 1500,
      system: `You analyse topical coverage of a web page for SEO. Suggest related terms and questions from your general knowledge of the topic; they are ideas, not keyword data, so never mention search volume, difficulty or traffic. ${HOUSE_STYLE}`,
      user: JSON.stringify({
        targetKeyword: keyword,
        frequentPhrases: [...phrases.two.slice(0, 8), ...phrases.three.slice(0, 6)].map((x) => x.phrase),
        page: pageBrief(p, 800),
      }),
      schema: TopicReview,
    })
  ).data
}

// ── Title and meta description generator ──────────────────────
export const MetaIdeas = z.object({
  titles: z.array(z.object({ text: z.string(), angle: z.string().describe('2–4 words on the approach, e.g. "benefit first", "with year".') })).describe('5 title options, each 45–60 characters.'),
  descriptions: z.array(z.object({ text: z.string() })).describe('4 meta description options, each 120–155 characters.'),
})

export async function metaIdeas(p: PageSnapshot, keyword: string | null) {
  const res = await askAi({
    name: 'meta_ideas',
    maxOutputTokens: 1200,
    system: `You write title tags and meta descriptions that earn clicks from Google results. Each must accurately describe the page (no clickbait, no claims the page doesn't support), put the main topic early, and read naturally. Titles 45–60 characters, descriptions 120–155 characters. Include the target keyword naturally if one is given. Brand name only at the end of a title if it fits. ${HOUSE_STYLE}`,
    user: JSON.stringify({ targetKeyword: keyword, siteName: p.openGraph['og:site_name'] ?? new URL(p.finalUrl).hostname, page: pageBrief(p, 500) }),
    schema: MetaIdeas,
  })
  // Measure every suggestion ourselves; never trust the model's character counting.
  return {
    titles: res.data.titles.map((t) => ({ ...t, chars: t.text.length, px: titleWidth(t.text), fits: titleWidth(t.text) <= TITLE_MAX_PX })),
    descriptions: res.data.descriptions.map((d) => ({ ...d, chars: d.text.length, px: descWidth(d.text), fits: descWidth(d.text) <= DESC_MAX_PX && d.text.length >= 70 })),
  }
}

// ── Content brief ─────────────────────────────────────────────
export const ContentBrief = z.object({
  searchIntent: z.enum(['informational', 'commercial', 'transactional', 'navigational', 'mixed']),
  intentExplained: z.string().describe('One or two sentences on what searchers want and the best format to give it to them.'),
  audience: z.string().describe('Who is likely searching this, in one sentence.'),
  suggestedTitle: z.string(),
  suggestedMetaDescription: z.string(),
  angle: z.string().describe('A distinctive angle or first-hand element that would make this page better than typical results.'),
  outline: z.array(z.object({ heading: z.string(), points: z.array(z.string()), subheadings: z.array(z.string()) })).describe('5–9 H2 sections in order.'),
  questions: z.array(z.string()).describe('Up to 8 questions the article should answer, e.g. for an FAQ section.'),
  entities: z.array(z.string()).describe('Up to 12 concepts, tools, people or terms a thorough article would mention.'),
  lengthGuidance: z.string().describe('How long and how detailed the piece should be and why, without inventing statistics.'),
  eeatTips: z.array(z.string()).describe('Up to 4 ways to show first-hand experience and trust on this topic.'),
})

export async function contentBrief(keyword: string, audienceHint: string | null) {
  return (
    await askAi({
      name: 'content_brief',
      maxOutputTokens: 2600,
      system: `You are a senior content strategist creating a brief a writer can follow to produce a genuinely helpful article that could rank for a search query. Base it on general knowledge of the topic and of what helpful content looks like. Do not claim to know current search results, search volumes, keyword difficulty or competitor data. ${HOUSE_STYLE}`,
      user: JSON.stringify({ keyword, audienceHint }),
      schema: ContentBrief,
    })
  ).data
}

// ── Competitor comparison ─────────────────────────────────────
export const CompetitorReview = z.object({
  summary: z.string().describe('2–3 sentences on how the two pages compare for the same searcher.'),
  theyCoverYouDont: z.array(z.object({ topic: z.string(), detail: z.string() })).describe('Up to 6 topics or elements present on their page and missing from yours.'),
  yourAdvantages: z.array(z.string()).describe('Up to 4 things your page does better.'),
  recommendations: z.array(z.object({ title: z.string(), detail: z.string() })).describe('3–5 concrete changes to your page, most impactful first. Never suggest copying their text.'),
})

export async function competitorReview(you: PageSnapshot, them: PageSnapshot, ym: PageMetrics, tm: PageMetrics) {
  return (
    await askAi({
      name: 'competitor_review',
      maxOutputTokens: 1800,
      system: `You compare two web pages targeting similar searches and explain how the first ("yours") can become more useful than the second ("theirs"). Focus on substance: topics covered, depth, evidence, format. Never recommend copying. ${HOUSE_STYLE}`,
      user: JSON.stringify({ yours: { ...pageBrief(you, 600), metrics: ym }, theirs: { ...pageBrief(them, 600), metrics: tm } }),
      schema: CompetitorReview,
    })
  ).data
}

// ── AdSense readiness review ──────────────────────────────────
export const AdsenseReview = z.object({
  summary: z.string().describe('3–4 sentences on how an AdSense reviewer would likely see this site and why.'),
  policyRisks: z
    .array(z.object({ topic: z.string(), level: z.enum(['possible', 'likely']), page: z.string(), evidence: z.string().describe('Short quote or description from the sample.') }))
    .describe('Content that may break AdSense Program Policies (adult, violent, dangerous, hacking/piracy, misleading, copyrighted, gambling, drugs, weapons). Empty if none seen. Discussing policies is not a violation.'),
  qualityConcerns: z.array(z.string()).describe('Up to 5 concerns about value or originality (thin, generic, auto-generated looking, little first-hand experience).'),
  nextSteps: z.array(z.string()).describe('3–6 concrete next steps before applying, most important first.'),
})

export async function adsenseReview(input: { site: string; pages: PageSnapshot[]; checkSummary: string[] }) {
  const sample = input.pages
    .filter((p) => p.mainWordCount > 50)
    .slice(0, 8)
    .map((p) => ({ url: new URL(p.finalUrl).pathname, title: p.title, words: p.mainWordCount, text: clip(p.mainText, 160) }))
  return (
    await askAi({
      name: 'adsense_review',
      maxOutputTokens: 1800,
      system: `You are an experienced Google AdSense publisher consultant reviewing whether a site is ready to apply. Use the automated check results and the content samples. Be honest and specific; do not promise approval, and say the decision is Google's. Only flag policy risks you can point to in the samples. ${HOUSE_STYLE}`,
      user: JSON.stringify({ site: input.site, automatedChecks: input.checkSummary, contentSamples: sample }),
      schema: AdsenseReview,
    })
  ).data
}
