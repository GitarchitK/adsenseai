/**
 * The free preview of a full audit report. Built on the server: what isn't in the preview never
 * reaches the browser, so it can't be uncovered by inspecting the page.
 */
import type { AuditReport } from './audit'
import type { CheckResult } from './types'

/** How many of the top fixes the preview shows in full. */
export const PREVIEW_TOP = 3

export interface PreviewInfo {
  /** Failing findings whose details are hidden. */
  hiddenFindings: number
  /** Pages in the full page explorer. */
  pagesChecked: number
  /** Near-duplicate groups found (their URLs are hidden). */
  duplicateGroups: number
  /** The full report includes an AI action plan. */
  hasAiPlan: boolean
  /** Headline numbers from the advanced sections, without the details. */
  advanced: string[]
}

export type ViewableReport = AuditReport & { preview?: PreviewInfo }

/** A finding reduced to what the preview may show: its title, severity and category. */
function locked(r: CheckResult): CheckResult {
  return { id: r.id, category: r.category, severity: r.severity, impact: r.impact, title: r.title, label: r.label, why: '', effort: r.effort }
}

function teasers(report: AuditReport): string[] {
  const a = report.advanced
  if (!a) return []
  const out = [`Scores for ${a.sections.length} section${a.sections.length === 1 ? '' : 's'} of your site`]
  if (a.images) out.push(`${a.images.checked} images checked: ${a.images.broken.length} broken, ${a.images.heavy.length} heavy`)
  if (a.external) out.push(`${a.external.checked} outbound links checked: ${a.external.broken.length} broken`)
  if (a.speed) out.push(`Speed tested on ${a.speed.length} page types`)
  if (a.adsense) out.push('AdSense readiness checks')
  out.push('Structured data coverage and internal link text')
  return out
}

export function previewReport(report: AuditReport): ViewableReport {
  const top = report.top.slice(0, PREVIEW_TOP)
  const shown = new Set(top.map((r) => r.id))
  const results = report.results.map((r) => (r.severity === 'passed' || shown.has(r.id) ? r : locked(r)))
  return {
    ...report,
    top,
    results,
    pages: [],
    ai: null,
    aiUnavailable: null,
    advanced: undefined,
    comparison: undefined,
    structure: report.structure ? { ...report.structure, duplicateClusters: [] } : undefined,
    preview: {
      hiddenFindings: report.results.filter((r) => r.severity !== 'passed' && !shown.has(r.id)).length,
      pagesChecked: report.pages.length,
      duplicateGroups: report.structure?.duplicateClusters.length ?? 0,
      hasAiPlan: !!report.ai,
      advanced: teasers(report),
    },
  }
}

/** Pages checked, whether or not the page list is included. */
export const pagesChecked = (r: ViewableReport) => r.preview?.pagesChecked ?? r.pages.length
