import type { Category, CheckResult, Effort, Severity } from '../types'

type Impact = Exclude<Severity, 'passed'>

interface Base {
  id: string
  category: Category
  /** How serious a failure of this check is (also its weight when it passes). */
  impact: Impact
  effort: Effort
  why: string
  /** Generic headline used when results from several pages are merged. */
  label?: string
}

/**
 * Small builder so each check reads as a rule:
 *   const c = check({ id, category, impact, effort, why })
 *   return ok ? c.pass('Title length is good', value) : c.fail('Title is too long', { found, fix })
 */
export function check(base: Base) {
  return {
    pass(title: string, found?: string): CheckResult {
      return { ...base, severity: 'passed', title, found }
    },
    fail(title: string, extra: { found?: string; fix: string; snippet?: string; severity?: Impact }): CheckResult {
      const { severity, ...rest } = extra
      return { ...base, severity: severity ?? base.impact, title, ...rest }
    },
  }
}

export const truncate = (s: string, n = 300) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

export const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
