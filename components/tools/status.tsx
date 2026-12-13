import { AlertOctagon, AlertTriangle, Info, CheckCircle2 } from 'lucide-react'
import type { Severity } from '@/lib/seo/types'
import type { ScoreBand } from '@/lib/seo/scoring'

/** The one place that maps severities and score bands to words, icons and colours. */

export const SEVERITY: Record<Severity, { label: string; plural: string; icon: typeof Info; text: string; dot: string }> = {
  critical: { label: 'Critical', plural: 'Critical', icon: AlertOctagon, text: 'text-red-700 dark:text-red-400', dot: 'bg-red-600 dark:bg-red-400' },
  warning: { label: 'Warning', plural: 'Warnings', icon: AlertTriangle, text: 'text-amber-700 dark:text-amber-400', dot: 'bg-amber-500 dark:bg-amber-400' },
  notice: { label: 'Notice', plural: 'Notices', icon: Info, text: 'text-sky-700 dark:text-sky-400', dot: 'bg-sky-600 dark:bg-sky-400' },
  passed: { label: 'Passed', plural: 'Passed', icon: CheckCircle2, text: 'text-emerald-700 dark:text-emerald-400', dot: 'bg-emerald-600 dark:bg-emerald-400' },
}

export const BAND: Record<ScoreBand, { label: string; text: string; stroke: string }> = {
  good: { label: 'Good', text: 'text-emerald-700 dark:text-emerald-400', stroke: 'stroke-emerald-600 dark:stroke-emerald-400' },
  fair: { label: 'Needs work', text: 'text-amber-700 dark:text-amber-400', stroke: 'stroke-amber-500 dark:stroke-amber-400' },
  poor: { label: 'Poor', text: 'text-red-700 dark:text-red-400', stroke: 'stroke-red-600 dark:stroke-red-400' },
}

export const EFFORT_LABEL = { quick: 'Quick fix', medium: 'Some work', large: 'Bigger job' } as const

export function SeverityLabel({ severity, className = '' }: { severity: Severity; className?: string }) {
  const s = SEVERITY[severity]
  const Icon = s.icon
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${s.text} ${className}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {s.label}
    </span>
  )
}
