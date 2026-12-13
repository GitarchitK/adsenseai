import { bySeverity, countBySeverity, scoreResults } from '../scoring'
import type { ToolResult } from '../types'
import { PAGE_RUNNERS } from './page-tools'
import { SITE_RUNNERS } from './site-tools'
import { SPEED_RUNNERS } from './speed-tools'
import { AI_RUNNERS } from './ai-runners'
import type { Runner, ToolInput } from './types'

export type { ToolInput }

/** Server-side implementations, keyed by registry slug. A tool is only callable if it is here AND live in the registry. */
const RUNNERS: Record<string, Runner> = { ...PAGE_RUNNERS, ...SITE_RUNNERS, ...SPEED_RUNNERS, ...AI_RUNNERS }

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
