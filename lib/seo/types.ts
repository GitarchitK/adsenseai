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
  /** Generic headline for when this check is summarised across several pages, e.g. "Images without alt text". */
  label?: string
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

export interface TlsInfo {
  validFrom: string
  validTo: string
  issuer: string | null
  subject: string | null
  protocol: string | null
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
  /** Undecoded body, only when requested. */
  raw?: Buffer
  /** Certificate of the final https response. */
  tls?: TlsInfo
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
  srcset?: string
  /** Caption or nearby text, for writing alt text. */
  context?: string
}

export interface Resource {
  kind: 'script' | 'style' | 'image' | 'iframe' | 'media' | 'form'
  url: string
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
  /** Every canonical URL found (to tell harmless duplicates from conflicts). */
  canonicals: string[]
  hreflang: { lang: string; href: string }[]
  openGraph: Record<string, string>
  twitter: Record<string, string>
  favicon: string | null
  headings: Heading[]
  links: LinkInfo[]
  images: ImageInfo[]
  /** Raw JSON-LD blocks as strings (parsing and validation is a check's job). */
  jsonLd: string[]
  /** schema.org types declared with microdata (itemtype) or RDFa (typeof). */
  microdataTypes: string[]
  /** <meta http-equiv="refresh"> content, if any. */
  metaRefresh: string | null
  /** Sub-resources the page loads (for mixed-content and weight checks). */
  resources: Resource[]
  /** Visible body text, whitespace-collapsed. */
  text: string
  wordCount: number
  /** Text of the main content area (article/main), without navigation, header, footer and sidebars. */
  mainText: string
  mainWordCount: number
  /** Paragraph texts inside the main content area. */
  paragraphs: string[]
  /** Text blocks (paragraphs, list items, headings, cells) of the main content, for sentence splitting. */
  blocks: string[]
  /** Structure counts inside the main content, plus page-wide script count. */
  counts: { lists: number; tables: number; scripts: number; questionHeadings: number; articles: number }
  /** Authorship and dates from meta tags, JSON-LD or <time>. */
  byline: { author: string | null; published: string | null; modified: string | null }
  /** What the site appears to be built with (WordPress, Next.js…), or null. */
  platform: string | null
  tls?: TlsInfo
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
  /** What the scanned site appears to be built with, when the tool loaded a page. */
  platform?: string | null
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
