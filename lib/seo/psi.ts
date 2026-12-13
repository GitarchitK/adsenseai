/**
 * Google PageSpeed Insights client. Returns real-user Core Web Vitals (CrUX) when Google has them,
 * plus Lighthouse lab results. Parsing is defensive and version-agnostic: findings are read from
 * the performance category's audit references instead of hard-coded audit ids, so Lighthouse
 * renaming or replacing audits (e.g. "insights") doesn't break the tool.
 */
import { cacheGet, cacheSet, hashKey } from './store'
import { ScanError } from './types'
import type { FieldMetric, Rating } from './metrics'

export type Strategy = 'mobile' | 'desktop'
export type { Rating, FieldMetric }

export interface LabMetric {
  id: string
  label: string
  value: number
  display: string
  score: number | null
}

export interface Finding {
  id: string
  title: string
  description: string
  display: string
  score: number | null
  /** Estimated ms saved, when Lighthouse reports it. */
  savingsMs: number
  savingsBytes: number
  group: 'opportunity' | 'diagnostic'
  items: { url?: string; label?: string; bytes?: number; ms?: number }[]
}

export interface NetworkRequest {
  url: string
  type: string
  bytes: number
  thirdParty: boolean
}

export interface CategoryAudit {
  id: string
  title: string
  description: string
  score: number | null
  display: string
}

export interface PsiResult {
  strategy: Strategy
  url: string
  fetchedAt: string
  scores: { performance: number | null; seo: number | null; accessibility: number | null; bestPractices: number | null }
  /** Real-user data for this URL, or for the whole origin when the URL has too little traffic. */
  field: { scope: 'url' | 'origin' | null; overall: Rating | null; metrics: FieldMetric[] }
  lab: LabMetric[]
  findings: Finding[]
  /** Failing SEO, accessibility and best-practice audits (for mobile-friendliness). */
  otherAudits: { seo: CategoryAudit[]; accessibility: CategoryAudit[]; bestPractices: CategoryAudit[] }
  requests: NetworkRequest[]
  totalBytes: number | null
  /** Base64 JPEG data URI of the rendered page. */
  screenshot: string | null
  lighthouseVersion: string | null
}

const FIELD_KEYS: Record<string, { id: FieldMetric['id']; label: string }> = {
  LARGEST_CONTENTFUL_PAINT_MS: { id: 'lcp', label: 'Largest Contentful Paint' },
  INTERACTION_TO_NEXT_PAINT: { id: 'inp', label: 'Interaction to Next Paint' },
  CUMULATIVE_LAYOUT_SHIFT_SCORE: { id: 'cls', label: 'Cumulative Layout Shift' },
  FIRST_CONTENTFUL_PAINT_MS: { id: 'fcp', label: 'First Contentful Paint' },
  EXPERIMENTAL_TIME_TO_FIRST_BYTE: { id: 'ttfb', label: 'Time to First Byte' },
}

const LAB_IDS: [string, string][] = [
  ['first-contentful-paint', 'First Contentful Paint'],
  ['largest-contentful-paint', 'Largest Contentful Paint'],
  ['total-blocking-time', 'Total Blocking Time'],
  ['cumulative-layout-shift', 'Cumulative Layout Shift'],
  ['speed-index', 'Speed Index'],
]

const RATING: Record<string, Rating> = { FAST: 'good', AVERAGE: 'needs-improvement', SLOW: 'poor' }

const pct = (s: unknown) => (typeof s === 'number' ? Math.round(s * 100) : null)
const stripMd = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`/g, '').trim()

function registrable(host: string): string {
  const parts = host.toLowerCase().replace(/^www\./, '').split('.')
  const sld = parts.length >= 3 && parts.at(-1)!.length === 2 && /^(co|com|org|net|ac|gov|edu)$/.test(parts.at(-2)!)
  return parts.slice(sld ? -3 : -2).join('.')
}

/** Parses a PSI v5 response. Exported for tests. */
export function parsePsi(json: any, strategy: Strategy): PsiResult {
  const lh = json?.lighthouseResult ?? {}
  const audits: Record<string, any> = lh.audits ?? {}
  const cats = lh.categories ?? {}
  const url: string = lh.finalDisplayedUrl ?? lh.finalUrl ?? json?.id ?? ''

  // Field data: URL first, origin as fallback.
  let scope: PsiResult['field']['scope'] = null
  let exp = json?.loadingExperience
  if (exp?.metrics && Object.keys(exp.metrics).length && !exp.origin_fallback) scope = 'url'
  else if (json?.originLoadingExperience?.metrics && Object.keys(json.originLoadingExperience.metrics).length) {
    exp = json.originLoadingExperience
    scope = 'origin'
  } else exp = null
  const fieldMetrics: FieldMetric[] = []
  for (const [key, meta] of Object.entries(FIELD_KEYS)) {
    const m = exp?.metrics?.[key]
    if (!m || typeof m.percentile !== 'number') continue
    fieldMetrics.push({ id: meta.id, label: meta.label, value: meta.id === 'cls' ? m.percentile / 100 : m.percentile, rating: RATING[m.category] ?? 'needs-improvement' })
  }

  const lab: LabMetric[] = LAB_IDS.filter(([id]) => audits[id]).map(([id, label]) => ({
    id,
    label,
    value: audits[id].numericValue ?? 0,
    display: audits[id].displayValue ?? '',
    score: audits[id].score ?? null,
  }))

  // Findings: every performance audit that isn't a metric and didn't pass.
  const perfRefs: any[] = cats.performance?.auditRefs ?? []
  const findings: Finding[] = []
  for (const ref of perfRefs) {
    const a = audits[ref.id]
    if (!a || ref.group === 'metrics' || ref.group === 'hidden') continue
    if (a.scoreDisplayMode === 'notApplicable' || a.scoreDisplayMode === 'manual' || a.scoreDisplayMode === 'error') continue
    if (a.score !== null && a.score >= 0.9) continue
    if (a.scoreDisplayMode === 'informative' && !a.details?.overallSavingsMs && !a.metricSavings) continue
    const savingsMs = Number(a.details?.overallSavingsMs ?? Math.max(0, ...Object.values<number>(a.metricSavings ?? {}).filter((v) => typeof v === 'number' && !Number.isNaN(v)), 0)) || 0
    const items = (a.details?.items ?? []).slice(0, 8).map((it: any) => ({
      url: typeof it.url === 'string' ? it.url : typeof it.source?.url === 'string' ? it.source.url : undefined,
      label: typeof it.entity === 'string' ? it.entity : typeof it.entity?.text === 'string' ? it.entity.text : typeof it.node?.nodeLabel === 'string' ? it.node.nodeLabel : undefined,
      bytes: typeof it.wastedBytes === 'number' ? it.wastedBytes : typeof it.transferSize === 'number' ? it.transferSize : undefined,
      ms: typeof it.wastedMs === 'number' ? it.wastedMs : typeof it.blockingTime === 'number' ? it.blockingTime : undefined,
    }))
    findings.push({
      id: ref.id,
      title: a.title ?? ref.id,
      description: stripMd(a.description ?? ''),
      display: a.displayValue ?? '',
      score: a.score ?? null,
      savingsMs: Math.round(savingsMs),
      savingsBytes: Number(a.details?.overallSavingsBytes ?? 0) || 0,
      group: savingsMs > 0 || a.details?.type === 'opportunity' ? 'opportunity' : 'diagnostic',
      items,
    })
  }
  findings.sort((a, b) => b.savingsMs - a.savingsMs || (a.score ?? 1) - (b.score ?? 1))

  const failing = (cat: string): CategoryAudit[] =>
    (cats[cat]?.auditRefs ?? [])
      .map((ref: any) => audits[ref.id])
      .filter((a: any) => a && a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'notApplicable' && a.scoreDisplayMode !== 'manual' && a.scoreDisplayMode !== 'informative')
      .map((a: any) => ({ id: a.id, title: a.title, description: stripMd(a.description ?? ''), score: a.score, display: a.displayValue ?? '' }))

  const pageHost = (() => {
    try {
      return registrable(new URL(url).hostname)
    } catch {
      return ''
    }
  })()
  const requests: NetworkRequest[] = (audits['network-requests']?.details?.items ?? [])
    .filter((r: any) => typeof r.url === 'string' && !r.url.startsWith('data:'))
    .map((r: any) => {
      let host = ''
      try {
        host = registrable(new URL(r.url).hostname)
      } catch {}
      return { url: r.url, type: String(r.resourceType ?? 'Other'), bytes: Number(r.transferSize ?? 0), thirdParty: !!host && host !== pageHost }
    })

  const totalBytes = typeof audits['total-byte-weight']?.numericValue === 'number' ? audits['total-byte-weight'].numericValue : requests.length ? requests.reduce((n, r) => n + r.bytes, 0) : null

  return {
    strategy,
    url,
    fetchedAt: lh.fetchTime ?? new Date().toISOString(),
    scores: { performance: pct(cats.performance?.score), seo: pct(cats.seo?.score), accessibility: pct(cats.accessibility?.score), bestPractices: pct(cats['best-practices']?.score) },
    field: {
      scope,
      overall: exp?.overall_category ? RATING[exp.overall_category] ?? null : null,
      metrics: fieldMetrics,
    },
    lab,
    findings,
    otherAudits: { seo: failing('seo'), accessibility: failing('accessibility'), bestPractices: failing('best-practices') },
    requests,
    totalBytes,
    screenshot: typeof audits['final-screenshot']?.details?.data === 'string' ? audits['final-screenshot'].details.data : null,
    lighthouseVersion: lh.lighthouseVersion ?? null,
  }
}

const ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed'
const CACHE_TTL = 60 * 60

export const hasPsiKey = () => !!process.env.GOOGLE_PSI_API_KEY

/** Runs PageSpeed Insights (cached for an hour). Throws ScanError with a readable message. */
export async function runPsi(url: string, strategy: Strategy, { fresh = false, timeoutMs = 90_000 } = {}): Promise<PsiResult> {
  const key = `seo:psi:${strategy}:${hashKey(url)}`
  if (!fresh) {
    const hit = await cacheGet<PsiResult>(key)
    if (hit) return hit
  }
  const params = new URLSearchParams({ url, strategy, locale: 'en' })
  for (const c of ['performance', 'seo', 'accessibility', 'best-practices']) params.append('category', c)
  if (process.env.GOOGLE_PSI_API_KEY) params.set('key', process.env.GOOGLE_PSI_API_KEY)

  let res: Response
  try {
    res = await fetch(`${ENDPOINT}?${params}`, { signal: AbortSignal.timeout(timeoutMs) })
  } catch (e) {
    const timeout = (e as Error).name === 'TimeoutError'
    throw new ScanError(timeout ? 'Google PageSpeed Insights took too long to test this page. Try again in a minute.' : 'We couldn’t reach Google PageSpeed Insights. Try again shortly.', timeout ? 'timeout' : 'fetch_failed', 504)
  }
  const json: any = await res.json().catch(() => null)
  if (!res.ok) {
    const msg: string = json?.error?.message ?? ''
    if (res.status === 429) {
      throw new ScanError(
        hasPsiKey() ? 'Google’s speed test is busy right now (daily quota reached). Try again later.' : 'Speed testing isn’t configured yet: Google’s speed test needs an API key on this site. Please try again later.',
        'rate_limited',
        503,
      )
    }
    if (/FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|NO_FCP|NOT_HTML|DNS_FAILURE/i.test(msg)) {
      throw new ScanError('Google couldn’t load this page to test it. Check the page works in a browser and isn’t blocking Google.', 'fetch_failed', 502)
    }
    console.error('[psi] error', res.status, msg)
    throw new ScanError('Google PageSpeed Insights returned an error for this page. Try again shortly.', 'fetch_failed', 502)
  }
  const result = parsePsi(json, strategy)
  await cacheSet(key, result, CACHE_TTL)
  return result
}

export { THRESHOLDS, formatMetric } from './metrics'
