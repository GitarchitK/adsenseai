/**
 * The advanced sections of a paid full-site report. Types only, safe to import in the browser.
 */
import type { CheckResult } from './types'

/** Compact per-page facts gathered while crawling, for the site-wide advanced analysis. */
export interface PageExtras {
  /** Absolute image URLs (unique, capped). */
  img: string[]
  /** External link URLs (unique, capped). */
  ext: string[]
  /** Internal links with their anchor text: [target crawl key, text]. */
  anchors: [string, string][]
  /** hreflang alternates: [lang, absolute URL]. */
  alt: [string, string][]
  /** Structured data items: [type, has all required properties]. */
  sd: [string, boolean][]
}

export interface SectionScore {
  name: string
  pages: number
  score: number
  medianWords: number
  /** Most common problems in this section. */
  top: { title: string; pages: number }[]
}

export interface AnchorReport {
  genericLinks: number
  pagesWithGeneric: number
  examples: { from: string; to: string; text: string }[]
  /** Pages whose every internal link uses generic text. */
  weakOnly: string[]
}

export interface HreflangReport {
  pages: number
  issues: { page: string; problem: string }[]
}

export interface SchemaCoverage {
  pagesWith: number
  pagesWithout: number
  types: { type: string; pages: number; incomplete: number }[]
  sections: { name: string; types: string[]; without: number }[]
}

export interface ImageAudit {
  checked: number
  total: number
  broken: { url: string; from: string }[]
  heavy: { url: string; kb: number; from: string }[]
  legacyFormat: number
}

export interface ExternalLinkAudit {
  checked: number
  total: number
  unverified: number
  broken: { url: string; status: number; from: string }[]
}

export interface TemplateSpeed {
  url: string
  section: string
  performance: number | null
  lcpMs: number | null
  cls: number | null
  tbtMs: number | null
}

export interface AdsenseSection {
  readiness: 'ready' | 'almost' | 'not-ready'
  results: CheckResult[]
}

export interface KeyPageReview {
  url: string
  searchIntent: string
  ratings: { name: string; rating: 'strong' | 'adequate' | 'weak' }[]
  improvements: string[]
}

export interface MetaSuggestion {
  url: string
  title: string | null
  description: string | null
}

export interface AiDeepReview {
  reviews: KeyPageReview[]
  meta: MetaSuggestion[]
}

export interface AdvancedReport {
  sections: SectionScore[]
  anchors: AnchorReport
  hreflang: HreflangReport | null
  schema: SchemaCoverage
  images: ImageAudit | null
  external: ExternalLinkAudit | null
  speed: TemplateSpeed[] | null
  adsense: AdsenseSection | null
  /** Written after the report is unlocked (it costs money to generate). */
  ai: AiDeepReview | null
}
