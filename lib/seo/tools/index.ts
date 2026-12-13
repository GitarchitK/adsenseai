import { fetchHtml } from '../fetcher'
import { parsePage } from '../parser'
import { metaChecks } from '../checks/meta'
import { bySeverity, countBySeverity, scoreResults } from '../scoring'
import { DESC_FONT_PX, DESC_MAX_PX, TITLE_FONT_PX, TITLE_MAX_PX, descWidth, fitToWidth, titleWidth } from '../pixels'
import type { CheckResult, ToolResult } from '../types'

export interface ToolInput {
  url: string
  /** Extra fields from the tool form (keyword, competitor URL…). */
  fields: Record<string, string>
}

type Runner = (input: ToolInput) => Promise<Omit<ToolResult, 'tool' | 'scannedAt' | 'score' | 'counts'> & { results: CheckResult[] }>

/** Server-side implementations, keyed by registry slug. A tool is only callable if it is here AND live in the registry. */
const RUNNERS: Record<string, Runner> = {
  'meta-tags': async ({ url }) => {
    const res = await fetchHtml(url)
    const page = parsePage(res)
    const title = page.title ?? ''
    const description = page.metaDescription ?? ''
    return {
      url: res.requestedUrl,
      finalUrl: res.finalUrl,
      results: metaChecks(page),
      data: {
        serp: {
          url: page.finalUrl,
          favicon: page.favicon,
          siteName: page.openGraph['og:site_name'] ?? new URL(page.finalUrl).hostname.replace(/^www\./, ''),
          title,
          titleShown: title ? fitToWidth(title, TITLE_FONT_PX, TITLE_MAX_PX) : '',
          titlePx: titleWidth(title),
          titleMaxPx: TITLE_MAX_PX,
          description,
          descriptionShown: description ? fitToWidth(description, DESC_FONT_PX, DESC_MAX_PX) : '',
          descriptionPx: descWidth(description),
          descriptionMaxPx: DESC_MAX_PX,
        },
        tags: [
          ['Title', page.title],
          ['Meta description', page.metaDescription],
          ['Canonical', page.canonical],
          ['Robots', page.metaRobots ?? page.headers['x-robots-tag'] ?? null],
          ['Viewport', page.viewport],
          ['Language', page.lang],
          ['Charset', page.charset],
          ['Open Graph title', page.openGraph['og:title'] ?? null],
          ['Open Graph image', page.openGraph['og:image'] ?? null],
          ['Twitter card', page.twitter['twitter:card'] ?? null],
        ],
      },
    }
  },
}

export const hasRunner = (slug: string) => slug in RUNNERS

export async function runTool(slug: string, input: ToolInput): Promise<ToolResult> {
  const runner = RUNNERS[slug]
  if (!runner) throw new Error(`No runner for tool "${slug}"`)
  const out = await runner(input)
  const results = [...out.results].sort(bySeverity)
  return {
    ...out,
    tool: slug,
    scannedAt: new Date().toISOString(),
    results,
    score: scoreResults(results),
    counts: countBySeverity(results),
  }
}
