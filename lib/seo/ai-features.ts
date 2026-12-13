/**
 * AI features for existing tools. Each function sends a compact summary of data the deterministic
 * checks already produced and returns validated structured output. None of them change scores.
 */
import { z } from 'zod'
import { askAi, clip, HOUSE_STYLE } from './ai'
import { analyzeSchema } from './checks/schema'
import type { CheckResult, PageSnapshot } from './types'
import type { PsiResult } from './psi'

const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}

// ── Audit: executive summary and action plan ──────────────────
export const AuditPlan = z.object({
  summary: z.string().describe('3–5 sentences: overall state, the biggest problems, what is already good.'),
  plan: z
    .array(
      z.object({
        title: z.string().describe('Short imperative step title, e.g. "Fix broken internal links".'),
        why: z.string().describe('One sentence on the benefit.'),
        steps: z.array(z.string()).describe('2–4 concrete actions.'),
        findingIds: z.array(z.string()).describe('IDs of the findings this step addresses, from the list given.'),
      }),
    )
    .describe('3–6 steps in the order to do them.'),
  quickWins: z.array(z.string()).describe('Up to 3 changes that take under 15 minutes.'),
})
export type AuditPlan = z.infer<typeof AuditPlan>

export async function auditPlan(input: {
  site: string
  score: number
  categories: Record<string, number>
  pagesChecked: number
  findings: CheckResult[]
  speed: string | null
}) {
  const findings = input.findings.slice(0, 18).map((f) => ({
    id: f.id,
    severity: f.severity,
    category: f.category,
    title: f.title,
    pages: f.pages?.length ?? 1,
    effort: f.effort,
    fix: clip(f.fix ?? '', 40),
  }))
  const res = await askAi({
    name: 'audit_plan',
    maxOutputTokens: 1800,
    system: `You are an experienced SEO consultant writing the action plan for a website audit. The findings come from automated checks and are already ranked by priority; keep that order (critical first) when grouping them into steps. Only reference finding IDs from the list. ${HOUSE_STYLE}`,
    user: JSON.stringify({ site: input.site, overallScore: input.score, categoryScores: input.categories, pagesChecked: input.pagesChecked, homepageSpeed: input.speed, findings }),
    schema: AuditPlan,
  })
  const ids = new Set(input.findings.map((f) => f.id))
  return { ...res.data, plan: res.data.plan.map((p) => ({ ...p, findingIds: p.findingIds.filter((id) => ids.has(id)) })) }
}

// ── Page speed: plain-English explanation ─────────────────────
export const SpeedExplanation = z.object({
  verdict: z.string().describe('One or two sentences: how fast the page feels to real visitors and whether it passes Core Web Vitals.'),
  priorities: z
    .array(z.object({ title: z.string(), detail: z.string().describe('What to change and roughly what it will improve, in plain words.') }))
    .describe('The 3 changes with the biggest impact, most important first.'),
  adsNote: z.string().nullable().describe('If ad or third-party scripts are a major cost, one sentence on handling them; otherwise null.'),
})

export async function explainSpeed(mobile: Omit<PsiResult, 'screenshot' | 'requests' | 'otherAudits'>) {
  const res = await askAi({
    name: 'speed_explanation',
    maxOutputTokens: 900,
    system: `You explain Google PageSpeed Insights results to website owners. Base everything on the data given; mention metric values with their units. ${HOUSE_STYLE}`,
    user: JSON.stringify({
      url: mobile.url,
      scores: mobile.scores,
      realUserData: mobile.field,
      lab: mobile.lab.map((l) => ({ metric: l.label, value: l.display })),
      findings: mobile.findings.slice(0, 10).map((f) => ({ title: f.title, savingsMs: f.savingsMs, display: f.display, examples: f.items.slice(0, 3).map((i) => i.label ?? i.url) })),
    }),
    schema: SpeedExplanation,
  })
  return res.data
}

// ── Image alt text suggestions ────────────────────────────────
export const AltSuggestions = z.object({
  images: z.array(
    z.object({
      src: z.string().describe('The image URL exactly as given.'),
      decorative: z.boolean().describe('True if the image is likely decorative and should have alt="".'),
      alt: z.string().describe('Suggested alt text (empty string when decorative). Under 125 characters, describes the image in context, no "image of".'),
    }),
  ),
})

export async function suggestAltText(page: PageSnapshot, images: { url: string; context?: string }[]) {
  const list = images.slice(0, 15).map((i) => ({ src: i.url, fileName: decodeURIComponent(i.url.split('/').pop()?.split('?')[0] ?? ''), nearbyText: i.context ?? null }))
  const res = await askAi({
    name: 'alt_text',
    maxOutputTokens: 1500,
    system: `You write alt text for images on a web page. You cannot see the images: infer their likely content only from the file name, nearby text and the page topic, and keep suggestions modest and factual rather than guessing details. Logos should use the brand name; icons and spacers are decorative. ${HOUSE_STYLE}`,
    user: JSON.stringify({ pageTitle: page.title, pageTopic: page.headings.find((h) => h.level === 1)?.text ?? null, images: list }),
    schema: AltSuggestions,
  })
  const wanted = new Set(list.map((i) => i.src))
  return res.data.images.filter((i) => wanted.has(i.src))
}

// ── Structured data generation ────────────────────────────────
export const SchemaSuggestion = z.object({
  type: z.string().describe('The main schema.org type chosen, e.g. BlogPosting, Product, LocalBusiness.'),
  reason: z.string().describe('One sentence on why this type fits the page.'),
  jsonLd: z.string().describe('A complete JSON-LD object as a JSON string, using only facts present in the page data. Use "TODO" for unknown required values.'),
})

export async function suggestSchema(page: PageSnapshot) {
  const res = await askAi({
    name: 'schema_suggestion',
    maxOutputTokens: 1600,
    system: `You write schema.org JSON-LD for web pages following Google's structured data guidelines. Use only information present in the page data; never invent ratings, prices, reviews, addresses or dates. Include "@context": "https://schema.org". Prefer Article/BlogPosting for posts, Organization+WebSite for homepages, Product only when there is clearly a product with a price. ${HOUSE_STYLE}`,
    user: JSON.stringify({
      url: page.canonical ?? page.finalUrl,
      title: page.title,
      description: page.metaDescription,
      h1: page.headings.find((h) => h.level === 1)?.text ?? null,
      headings: page.headings.filter((h) => h.level <= 3).slice(0, 20).map((h) => `H${h.level} ${h.text}`),
      siteName: page.openGraph['og:site_name'] ?? host(page.finalUrl),
      image: page.openGraph['og:image'] ?? null,
      ogType: page.openGraph['og:type'] ?? null,
      author: page.byline.author,
      published: page.byline.published,
      modified: page.byline.modified,
      logo: page.favicon,
      existingTypes: page.microdataTypes,
      textSample: clip(page.mainText, 250),
    }),
    schema: SchemaSuggestion,
  })
  // Only offer markup that is valid JSON and passes our own required-property checks.
  let parsed: unknown
  try {
    parsed = JSON.parse(res.data.jsonLd)
  } catch {
    return null
  }
  const pretty = JSON.stringify(parsed, null, 2)
  const check = analyzeSchema({ ...page, jsonLd: [pretty], microdataTypes: [] })
  if (check.blocks.some((b) => b.error)) return null
  return {
    type: res.data.type,
    reason: res.data.reason,
    code: `<script type="application/ld+json">\n${pretty}\n</script>`,
    missingRequired: [...new Set(check.items.filter((i) => !i.nested).flatMap((i) => i.missingRequired))],
    hasTodo: /TODO/.test(pretty),
  }
}

export { host }
