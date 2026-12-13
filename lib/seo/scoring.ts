import type { Category, CheckResult, Severity } from './types'

/** How much a failed check costs. Passed checks earn the weight they would have cost. */
export const SEVERITY_WEIGHT: Record<Exclude<Severity, 'passed'>, number> = {
  critical: 10,
  warning: 4,
  notice: 1,
}

/** Share of the overall audit score for each category. Sums to 1. */
export const CATEGORY_WEIGHT: Record<Category, number> = {
  technical: 0.25,
  onpage: 0.2,
  content: 0.2,
  performance: 0.2,
  social: 0.05,
  'ai-visibility': 0.1,
}

export const CATEGORY_LABEL: Record<Category, string> = {
  technical: 'Technical',
  onpage: 'On-page',
  content: 'Content',
  performance: 'Performance',
  social: 'Social',
  'ai-visibility': 'AI visibility',
}

/** Share of the remaining score each failed check removes. */
export const SEVERITY_PENALTY: Record<Exclude<Severity, 'passed'>, number> = {
  critical: 0.25,
  warning: 0.1,
  notice: 0.03,
}

/**
 * 0–100. Each problem removes a share of what's left: one critical problem gives 75, one warning 90,
 * one notice 97. Multiplying (instead of dividing by the number of checks) keeps scores comparable
 * between tools with 3 checks and tools with 30, and never drops to 0 for a single issue.
 */
export function scoreResults(results: CheckResult[]): number {
  let score = 1
  for (const r of results) if (r.severity !== 'passed') score *= 1 - SEVERITY_PENALTY[r.severity]
  return Math.round(score * 100)
}

export function countBySeverity(results: CheckResult[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { critical: 0, warning: 0, notice: 0, passed: 0 }
  for (const r of results) counts[r.severity]++
  return counts
}

/** Score per category, only for categories that have checks. */
export function scoreByCategory(results: CheckResult[]): Partial<Record<Category, number>> {
  const groups = new Map<Category, CheckResult[]>()
  for (const r of results) groups.set(r.category, [...(groups.get(r.category) ?? []), r])
  const out: Partial<Record<Category, number>> = {}
  for (const [cat, list] of groups) out[cat] = scoreResults(list)
  return out
}

/** Weighted average of the categories present (weights re-normalised so missing categories don't drag the score). */
export function overallScore(byCategory: Partial<Record<Category, number>>): number {
  let wSum = 0
  let sum = 0
  for (const [cat, score] of Object.entries(byCategory) as [Category, number][]) {
    sum += score * CATEGORY_WEIGHT[cat]
    wSum += CATEGORY_WEIGHT[cat]
  }
  return wSum === 0 ? 100 : Math.round(sum / wSum)
}

export type ScoreBand = 'good' | 'fair' | 'poor'

export function scoreBand(score: number): ScoreBand {
  if (score >= 90) return 'good'
  if (score >= 70) return 'fair'
  return 'poor'
}

export const BAND_LABEL: Record<ScoreBand, string> = {
  good: 'Good',
  fair: 'Needs work',
  poor: 'Poor',
}

const EFFORT_COST = { quick: 1, medium: 2, large: 4 } as const

/**
 * Most valuable fixes first. Severity always wins (a critical problem outranks any number of notices);
 * within a severity, problems on more pages and quicker fixes come first.
 */
export function prioritize(results: CheckResult[]): CheckResult[] {
  const value = (r: CheckResult) => Math.max(1, r.pages?.length ?? 1) / EFFORT_COST[r.effort]
  return results
    .filter((r) => r.severity !== 'passed')
    .sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || value(b) - value(a))
}

const ORDER: Record<Severity, number> = { critical: 0, warning: 1, notice: 2, passed: 3 }
export const bySeverity = (a: CheckResult, b: CheckResult) => ORDER[a.severity] - ORDER[b.severity]
