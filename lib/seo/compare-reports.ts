/** What changed between two audits of the same site. Pure, so it's easy to test. */
import type { AuditReport } from './audit'

export interface Comparison {
  previousId: string
  previousDate: string
  scoreBefore: number
  scoreAfter: number
  categories: { category: string; before: number; after: number }[]
  fixed: string[]
  added: string[]
  /** Problems in both, with more or fewer affected pages. */
  moved: { title: string; before: number; after: number }[]
  pagesAdded: string[]
  pagesRemoved: string[]
}

export function compareReports(previous: AuditReport, current: AuditReport): Comparison {
  const failing = (r: AuditReport) => new Map(r.results.filter((x) => x.severity !== 'passed').map((x) => [x.id, x]))
  const before = failing(previous)
  const after = failing(current)
  const urls = (r: AuditReport) => new Set(r.pages.map((p) => p.url))
  const oldUrls = urls(previous)
  const newUrls = urls(current)
  return {
    previousId: previous.id,
    previousDate: previous.createdAt,
    scoreBefore: previous.score,
    scoreAfter: current.score,
    categories: Object.entries(current.categories)
      .map(([category, v]) => ({ category, before: previous.categories[category as keyof AuditReport['categories']] ?? v, after: v }))
      .filter((c) => c.before !== c.after),
    fixed: [...before].filter(([id]) => !after.has(id)).map(([, r]) => r.title),
    added: [...after].filter(([id]) => !before.has(id)).map(([, r]) => r.title),
    moved: [...after]
      .flatMap(([id, r]) => {
        const old = before.get(id)
        const a = old?.pages?.length ?? 0
        const b = r.pages?.length ?? 0
        return old && a !== b && a && b ? [{ title: r.title, before: a, after: b }] : []
      })
      .slice(0, 20),
    pagesAdded: [...newUrls].filter((u) => !oldUrls.has(u)).slice(0, 50),
    pagesRemoved: [...oldUrls].filter((u) => !newUrls.has(u)).slice(0, 50),
  }
}
