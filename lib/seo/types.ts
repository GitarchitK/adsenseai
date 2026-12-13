/**
 * Shared types for the SEO tools engine. Every check in every tool returns `CheckResult`s,
 * so the UI, scoring and the full audit can treat all tools the same way.
 */

export type Severity = 'critical' | 'warning' | 'notice' | 'passed'

export type Category = 'technical' | 'onpage' | 'content' | 'performance' | 'social' | 'ai-visibility'

export type Effort = 'quick' | 'medium' | 'large'

export interface CheckResult {
  /** Stable id, e.g. "meta.title.too-long". */
  id: string
  category: Category
  severity: Severity
  /** How serious this check is when it fails. Lets passed checks count toward the score with the right weight. */
  impact?: Exclude<Severity, 'passed'>
  /** Short headline, e.g. "Title tag is too long (78 characters)". */
  title: string
  /** The actual value or element we found, shown as evidence. */
  found?: string
  /** Why it matters, 1–2 sentences. */
  why: string
  /** What to do about it. Empty for passed checks. */
  fix?: string
  /** Example code to paste. */
  snippet?: string
  effort: Effort
  /** In audits: the pages this applies to. */
  pages?: string[]
}

/** One hop of a redirect chain. */
export interface Hop {
  url: string
  status: number
  location?: string
}

export interface FetchResult {
  /** URL that was requested. */
  requestedUrl: string
  /** URL after following redirects. */
  finalUrl: string
  status: number
  headers: Record<string, string>
  /** Every response, including the final one. */
  hops: Hop[]
  body: string
  /** Bytes of body received (capped). */
  bytes: number
  truncated: boolean
  /** Time to final response headers, ms. */
  timeMs: number
  contentType: string
}

export interface Heading {
  level: 1 | 2 | 3 | 4 | 5 | 6
  text: string
}

export interface LinkInfo {
  href: string
  /** Absolute URL, or null if it could not be resolved (mailto:, javascript:, broken). */
  url: string | null
  text: string
  rel: string[]
  internal: boolean
}

export interface ImageInfo {
  src: string
  url: string | null
  alt: string | null
  width?: string
  height?: string
  loading?: string
}

/** Everything a check needs from one page, parsed once. */
export interface PageSnapshot {
  url: string
  finalUrl: string
  status: number
  headers: Record<string, string>
  hops: Hop[]
  timeMs: number
  bytes: number
  lang: string | null
  charset: string | null
  title: string | null
  titleCount: number
  metaDescription: string | null
  metaDescriptionCount: number
  metaRobots: string | null
  viewport: string | null
  canonical: string | null
  canonicalCount: number
  hreflang: { lang: string; href: string }[]
  openGraph: Record<string, string>
  twitter: Record<string, string>
  favicon: string | null
  headings: Heading[]
  links: LinkInfo[]
  images: ImageInfo[]
  /** Raw JSON-LD blocks as strings (parsing and validation is a check's job). */
  jsonLd: string[]
  /** Visible body text, whitespace-collapsed. */
  text: string
  wordCount: number
}

export interface ToolResult {
  tool: string
  url: string
  finalUrl: string
  scannedAt: string
  score: number
  counts: Record<Severity, number>
  results: CheckResult[]
  /** Tool-specific data for the visual panel (SERP preview, heading tree…). */
  data?: Record<string, unknown>
  cached?: boolean
}

/** An error we can show the user as-is. */
export class ScanError extends Error {
  constructor(
    message: string,
    public readonly code: 'invalid_url' | 'blocked_host' | 'fetch_failed' | 'timeout' | 'too_many_redirects' | 'not_html' | 'rate_limited' | 'not_found',
    public readonly status = 400,
  ) {
    super(message)
    this.name = 'ScanError'
  }
}
