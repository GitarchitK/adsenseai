/**
 * Single source of truth for every SEO tool: drives the /tools hub, tool pages, the API route,
 * the sitemap and navigation. Safe to import on the client (no server code here).
 *
 * `status: 'live'` tools get a page, an API route and a sitemap entry. `planned` tools only appear
 * on the hub as "Coming soon", so we never publish an empty tool page.
 */

export type ToolGroup = 'audit' | 'onpage' | 'technical' | 'performance' | 'serp'

export interface ExtraField {
  name: string
  label: string
  placeholder?: string
  required?: boolean
  /** Shown as a select when present. */
  options?: { value: string; label: string }[]
}

export interface ToolDef {
  slug: string
  name: string
  /** One-line benefit for cards and the page subtitle. */
  tagline: string
  group: ToolGroup
  /** Uses OpenAI (an optional AI section or the whole result). Gets Turnstile and the AI rate limit. */
  ai: boolean
  /** Uses Google PageSpeed Insights. */
  psi: boolean
  status: 'live' | 'planned'
  /** Build phase from docs/SEO_TOOLS_PLAN.md. */
  phase: 1 | 2 | 3
  /** Extra inputs besides the URL. */
  fields?: ExtraField[]
  /** Label for the main input. Defaults to "Website or page URL". */
  inputLabel?: string
  /** Submit button text. Defaults to "Analyze page". */
  submitLabel?: string
  /** What the main input takes. Defaults to "url". */
  inputKind?: 'url' | 'text'
  /** "generator" tools produce content, not a scored report, so the score card is hidden. */
  resultKind?: 'report' | 'generator'
  /** Placeholder for the main input. */
  placeholder?: string
  /** Named steps shown while scanning. */
  steps: string[]
  /** Related tool slugs for "Next steps". */
  related: string[]
  /** Related blog post slug. */
  guide?: string
}

export const GROUPS: { id: ToolGroup; name: string; description: string }[] = [
  { id: 'audit', name: 'Site audits', description: 'Scan a whole site and get one prioritised report.' },
  { id: 'onpage', name: 'On-page and content', description: 'Titles, headings, content quality, images and links.' },
  { id: 'technical', name: 'Technical SEO', description: 'Crawling, indexing, redirects, schema and security.' },
  { id: 'performance', name: 'Speed and mobile', description: 'Core Web Vitals, mobile usability and page weight.' },
  { id: 'serp', name: 'Search, social and AI writing', description: 'How your pages look when shared and found, and help writing them.' },
]

const PAGE_STEPS = ['Fetching the page', 'Reading the HTML', 'Running checks']

export const TOOLS: ToolDef[] = [
  // ── Site audits ─────────────────────────────────────────────
  {
    slug: 'seo-audit', name: 'Full Website SEO Audit', group: 'audit', ai: true, psi: true, status: 'live', phase: 2,
    tagline: 'Scan every page in your sitemap: scores, site structure, duplicates and a prioritised fix list you can share.',
    inputLabel: 'Your website', submitLabel: 'Start audit',
    steps: ['Finding pages', 'Scanning pages', 'Checking site settings', 'Measuring speed', 'Building your report', 'Writing your action plan'],
    related: ['adsense-readiness', 'page-speed', 'meta-tags'], guide: 'adsense-approval-requirements',
  },
  {
    slug: 'adsense-readiness', name: 'AdSense Readiness Checker', group: 'audit', ai: true, psi: false, status: 'live', phase: 3,
    inputLabel: 'Your website', submitLabel: 'Check readiness',
    tagline: 'Check required pages, content depth, ads.txt and policy risks before you apply.',
    steps: ['Finding pages', 'Checking required pages', 'Checking policies and ads.txt', 'AI review'],
    related: ['seo-audit', 'content-quality', 'robots-txt'], guide: 'adsense-approval-requirements',
  },

  // ── On-page and content ─────────────────────────────────────
  {
    slug: 'meta-tags', name: 'Meta Tags Analyzer', group: 'onpage', ai: false, psi: false, status: 'live', phase: 1,
    tagline: 'Check your title, meta description and head tags, with a live Google preview.',
    steps: PAGE_STEPS, related: ['ai-meta-generator', 'heading-structure', 'social-preview'], guide: 'adsense-approval-requirements',
  },
  {
    slug: 'heading-structure', name: 'Heading Structure Checker', group: 'onpage', ai: false, psi: false, status: 'live', phase: 1,
    tagline: 'See your H1–H6 outline and fix missing, duplicate or skipped headings.',
    steps: PAGE_STEPS, related: ['meta-tags', 'readability', 'content-quality'],
  },
  {
    slug: 'content-quality', name: 'Content Quality & E-E-A-T Analyzer', group: 'onpage', ai: true, psi: false, status: 'live', phase: 3,
    fields: [{ name: 'keyword', label: 'Target keyword (optional)', placeholder: 'e.g. adsense approval' }],
    submitLabel: 'Review content',
    tagline: 'Find thin content and get specific ways to make a page more helpful and trustworthy.',
    steps: [...PAGE_STEPS, 'AI review'], related: ['readability', 'keyword-analyzer', 'adsense-readiness'], guide: 'thin-content-guide',
  },
  {
    slug: 'keyword-analyzer', name: 'Keyword & Topic Analyzer', group: 'onpage', ai: true, psi: false, status: 'live', phase: 3,
    submitLabel: 'Analyze topics',
    tagline: 'Keyword density, placement, and the subtopics your page is missing.',
    fields: [{ name: 'keyword', label: 'Target keyword (optional)', placeholder: 'e.g. adsense approval' }],
    steps: [...PAGE_STEPS, 'AI review'], related: ['content-brief', 'content-quality', 'meta-tags'],
  },
  {
    slug: 'readability', name: 'Readability Checker', group: 'onpage', ai: false, psi: false, status: 'live', phase: 1,
    tagline: 'Reading ease, grade level, and the sentences that are hardest to read.',
    steps: PAGE_STEPS, related: ['content-quality', 'heading-structure', 'keyword-analyzer'],
  },
  {
    slug: 'image-seo', name: 'Image SEO Checker', group: 'onpage', ai: true, psi: false, status: 'live', phase: 1,
    tagline: 'Missing alt text, oversized files, layout shift and lazy-loading problems.',
    steps: [...PAGE_STEPS, 'Checking image files'], related: ['page-weight', 'page-speed', 'meta-tags'],
  },
  {
    slug: 'link-analyzer', name: 'Internal & External Link Analyzer', group: 'onpage', ai: false, psi: false, status: 'live', phase: 1,
    tagline: 'Every link on the page, with anchor text, nofollow and HTTP problems flagged.',
    steps: PAGE_STEPS, related: ['broken-links', 'redirect-checker', 'heading-structure'],
  },

  // ── Technical SEO ───────────────────────────────────────────
  {
    slug: 'robots-txt', name: 'Robots.txt Tester', group: 'technical', ai: false, psi: false, status: 'live', phase: 1,
    submitLabel: 'Test URL',
    inputLabel: 'Page URL to test',
    tagline: 'Find robots.txt errors and test whether any URL is blocked for any crawler.',
    fields: [{
      name: 'agent', label: 'Crawler', options: [
        { value: 'Googlebot', label: 'Googlebot' }, { value: 'Bingbot', label: 'Bingbot' },
        { value: 'GPTBot', label: 'GPTBot (OpenAI)' }, { value: 'ClaudeBot', label: 'ClaudeBot (Anthropic)' },
        { value: 'Mediapartners-Google', label: 'AdSense (Mediapartners-Google)' }, { value: '*', label: 'Any crawler (*)' },
      ],
    }],
    steps: ['Fetching robots.txt', 'Parsing rules', 'Testing the URL'], related: ['sitemap-validator', 'indexability', 'ai-visibility'],
  },
  {
    slug: 'sitemap-validator', name: 'XML Sitemap Validator', group: 'technical', ai: false, psi: false, status: 'live', phase: 1,
    submitLabel: 'Check sitemap',
    inputLabel: 'Website or sitemap URL',
    tagline: 'Find your sitemaps, validate them, and spot listed URLs that are broken or noindexed.',
    steps: ['Finding sitemaps', 'Validating XML', 'Sampling URLs'], related: ['robots-txt', 'indexability', 'broken-links'],
  },
  {
    slug: 'broken-links', name: 'Broken Link Checker', group: 'technical', ai: false, psi: false, status: 'live', phase: 1,
    submitLabel: 'Check links',
    tagline: 'Check every link on a page and list the ones that return errors.',
    steps: [...PAGE_STEPS.slice(0, 2), 'Checking links'], related: ['link-analyzer', 'redirect-checker', 'sitemap-validator'],
  },
  {
    slug: 'redirect-checker', name: 'Redirect Chain Checker', group: 'technical', ai: false, psi: false, status: 'live', phase: 1,
    submitLabel: 'Check redirects',
    tagline: 'See every redirect hop, find loops, and check HTTPS and www consistency.',
    steps: ['Following redirects', 'Checking variants'], related: ['indexability', 'security-headers', 'broken-links'],
  },
  {
    slug: 'indexability', name: 'Indexability & Canonical Checker', group: 'technical', ai: false, psi: false, status: 'live', phase: 1,
    submitLabel: 'Check indexability',
    tagline: 'One clear answer: can Google index this page, and if not, why not.',
    steps: [...PAGE_STEPS, 'Checking robots.txt'], related: ['robots-txt', 'redirect-checker', 'sitemap-validator'],
  },
  {
    slug: 'schema-validator', name: 'Schema Markup Validator & Generator', group: 'technical', ai: true, psi: false, status: 'live', phase: 1,
    tagline: 'Validate your structured data, check rich result eligibility, and generate what’s missing.',
    steps: PAGE_STEPS, related: ['meta-tags', 'social-preview', 'ai-visibility'],
  },
  {
    slug: 'security-headers', name: 'HTTP Headers & Security Checker', group: 'technical', ai: false, psi: false, status: 'live', phase: 1,
    submitLabel: 'Check headers',
    tagline: 'HTTPS, mixed content, security headers, compression and caching.',
    steps: PAGE_STEPS, related: ['redirect-checker', 'page-speed', 'indexability'],
  },
  {
    slug: 'ai-visibility', name: 'AI Search Visibility Checker', group: 'technical', ai: false, psi: false, status: 'live', phase: 2,
    submitLabel: 'Check AI access',
    tagline: 'Can ChatGPT, Claude, Perplexity and Google’s AI read and cite your content?',
    steps: [...PAGE_STEPS, 'Checking AI crawler access'], related: ['robots-txt', 'schema-validator', 'content-quality'],
  },

  // ── Speed and mobile ────────────────────────────────────────
  {
    slug: 'page-speed', name: 'Page Speed & Core Web Vitals', group: 'performance', ai: true, psi: true, status: 'live', phase: 2,
    submitLabel: 'Test speed',
    tagline: 'Real-user LCP, INP and CLS plus lab scores, explained in plain English.',
    steps: ['Testing on mobile', 'Testing on desktop', 'Explaining results'], related: ['mobile-friendly', 'page-weight', 'image-seo'],
    guide: 'core-web-vitals-adsense',
  },
  {
    slug: 'mobile-friendly', name: 'Mobile-Friendliness Checker', group: 'performance', ai: false, psi: true, status: 'live', phase: 2,
    submitLabel: 'Test on mobile',
    tagline: 'Viewport, text size, tap targets and layout on a phone, with a screenshot.',
    steps: ['Loading on a phone', 'Checking layout'], related: ['page-speed', 'page-weight', 'meta-tags'],
  },
  {
    slug: 'page-weight', name: 'Page Weight & Resource Analyzer', group: 'performance', ai: false, psi: true, status: 'live', phase: 2,
    submitLabel: 'Measure page',
    tagline: 'What your page downloads, what blocks rendering, and which third-party scripts cost most.',
    steps: ['Loading the page', 'Measuring resources'], related: ['page-speed', 'image-seo', 'security-headers'],
  },

  // ── Search, social and AI writing ───────────────────────────
  {
    slug: 'social-preview', name: 'Open Graph & Social Preview', group: 'serp', ai: false, psi: false, status: 'live', phase: 1,
    submitLabel: 'Preview shares',
    tagline: 'See how your page looks when shared on Facebook, X, LinkedIn and WhatsApp.',
    steps: [...PAGE_STEPS, 'Checking the share image'], related: ['meta-tags', 'schema-validator', 'ai-meta-generator'],
  },
  {
    slug: 'ai-meta-generator', name: 'AI Title & Meta Description Generator', group: 'serp', ai: true, psi: false, status: 'live', phase: 3,
    submitLabel: 'Write suggestions', resultKind: 'generator',
    tagline: 'Get titles and descriptions written from your page’s content that fit Google’s limits.',
    fields: [{ name: 'keyword', label: 'Target keyword (optional)', placeholder: 'e.g. best running shoes' }],
    steps: [...PAGE_STEPS.slice(0, 2), 'Writing suggestions'], related: ['meta-tags', 'social-preview', 'keyword-analyzer'],
  },
  {
    slug: 'content-brief', name: 'AI Content Brief Generator', group: 'serp', ai: true, psi: false, status: 'live', phase: 3,
    inputKind: 'text', resultKind: 'generator', placeholder: 'e.g. how to start a food blog', submitLabel: 'Create brief',
    fields: [{ name: 'audience', label: 'Audience (optional)', placeholder: 'e.g. beginners in India' }],
    inputLabel: 'Keyword or topic',
    tagline: 'Search intent, outline, questions to answer and topics to cover for any keyword.',
    steps: ['Understanding the topic', 'Building the outline'], related: ['keyword-analyzer', 'content-quality', 'competitor-compare'],
  },
  {
    slug: 'competitor-compare', name: 'Competitor Page Comparison', group: 'serp', ai: true, psi: false, status: 'live', phase: 3,
    submitLabel: 'Compare pages',
    tagline: 'Compare your page with a competitor’s and see exactly what they do better.',
    fields: [{ name: 'competitor', label: 'Competitor page URL', placeholder: 'competitor.com/their-page', required: true }],
    steps: ['Fetching both pages', 'Comparing', 'AI review'], related: ['content-brief', 'content-quality', 'keyword-analyzer'],
  },
]

export const getTool = (slug: string) => TOOLS.find((t) => t.slug === slug)
export const liveTools = () => TOOLS.filter((t) => t.status === 'live')

/** Compact names for the workspace sidebar. */
const SHORT: Record<string, string> = {
  'seo-audit': 'Full site audit',
  'adsense-readiness': 'AdSense readiness',
  'meta-tags': 'Meta tags',
  'heading-structure': 'Headings',
  'content-quality': 'Content quality',
  'keyword-analyzer': 'Keywords & topics',
  readability: 'Readability',
  'image-seo': 'Image SEO',
  'link-analyzer': 'Links',
  'robots-txt': 'Robots.txt',
  'sitemap-validator': 'XML sitemap',
  'broken-links': 'Broken links',
  'redirect-checker': 'Redirects',
  indexability: 'Indexability',
  'schema-validator': 'Schema markup',
  'security-headers': 'Security headers',
  'ai-visibility': 'AI search visibility',
  'page-speed': 'Page speed',
  'mobile-friendly': 'Mobile-friendly',
  'page-weight': 'Page weight',
  'social-preview': 'Social preview',
  'ai-meta-generator': 'Title & meta writer',
  'content-brief': 'Content brief',
  'competitor-compare': 'Competitor compare',
}

export const shortName = (t: Pick<ToolDef, 'slug' | 'name'>) => SHORT[t.slug] ?? t.name

/** Typical time to a result, shown before running so long scans don't feel stuck. */
export function estimatedTime(t: Pick<ToolDef, 'slug' | 'psi' | 'ai'>): string {
  if (t.slug === 'seo-audit') return '1–10 min'
  if (t.slug === 'adsense-readiness') return '20–40 s'
  if (t.psi) return '30–60 s'
  if (t.slug === 'broken-links' || t.slug === 'sitemap-validator') return '10–40 s'
  if (t.ai || t.slug === 'image-seo') return '10–20 s'
  return 'About 5 s'
}
