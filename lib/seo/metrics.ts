/** Core Web Vitals types and thresholds. No server code here, so the browser can import it. */

export type Rating = 'good' | 'needs-improvement' | 'poor'

export interface FieldMetric {
  id: 'lcp' | 'inp' | 'cls' | 'fcp' | 'ttfb'
  label: string
  /** ms, or unitless for CLS. */
  value: number
  rating: Rating
}

/** Plain-English thresholds from web.dev. */
export const THRESHOLDS: Record<FieldMetric['id'], { good: number; poor: number; unit: 'ms' | '' }> = {
  lcp: { good: 2500, poor: 4000, unit: 'ms' },
  inp: { good: 200, poor: 500, unit: 'ms' },
  cls: { good: 0.1, poor: 0.25, unit: '' },
  fcp: { good: 1800, poor: 3000, unit: 'ms' },
  ttfb: { good: 800, poor: 1800, unit: 'ms' },
}

export function formatMetric(id: FieldMetric['id'], v: number): string {
  if (id === 'cls') return v.toFixed(2)
  return v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`
}
