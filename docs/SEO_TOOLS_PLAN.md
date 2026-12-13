# SEO Tools Suite — Plan

Status: **Phases 0–4 built** (all 24 tools live; ready for review) · Branch: `seo-tools-suite` · Date: 2026-12-13

Goal: add 24 working SEO tools to adsensechecker.in. A visitor enters a URL, the site scans it, and they get a clear report that says what is wrong, why it matters, and exactly how to fix it, with the most important fixes first. OpenAI is used to turn raw scan data into a prioritised, plain-English action plan and to do the jobs rules can't (content quality, rewrites, schema suggestions).

---

## 1. Principles

1. **Real data first, AI second.** Every check that can be measured (title length, status codes, robots rules, schema validity, Core Web Vitals) is done with code, so results are exact and repeatable. OpenAI only interprets, prioritises, judges content, and writes suggestions. It never invents a number.
2. **One engine, many tools.** All tools share one fetcher, one parser and one result format. A small tool is a thin view over a few checks; the Full Audit runs all of them. Fix a check once and every tool benefits.
3. **Every issue is actionable.** Each finding has: what we found (with the actual element/value), why it matters, how to fix it (with a code snippet when useful), severity, and estimated effort.
4. **Honest scope.** We don't fake data we don't have. Backlinks, search volume and rank tracking need paid data providers, so they are out of scope (see section 9).
5. **Safe and affordable to run.** SSRF protection, rate limits, caching and an OpenAI budget are part of the foundation, not an afterthought.

---

## 2. The tools (24)

Legend: **AI** = uses OpenAI · **PSI** = uses Google PageSpeed Insights API · Phase = build order (section 7).

### A. Flagship

| # | Tool | What the user gets | Data | Phase |
|---|------|--------------------|------|-------|
| 1 | **Full Website SEO Audit** | Crawls up to 25 pages, runs every check, gives an overall score, 6 category scores, an AI executive summary, a top-10 priority fix list (impact vs effort), and a page-by-page table. Shareable link + PDF. | All engines + **AI** + **PSI** | 2–3 |
| 2 | **AdSense Readiness Checker** | Checks what AdSense reviewers look at: required pages (privacy, about, contact, terms), privacy policy cookie/ads disclosure, content volume and depth, navigation with no empty sections, ads.txt, author info, policy-risk topics. Fits this site's audience exactly. | Crawler + **AI** | 3 |

### B. On-page & content

| # | Tool | What the user gets | Data | Phase |
|---|------|--------------------|------|-------|
| 3 | **Meta Tags Analyzer** | Title + description length (characters and pixel width), duplicates, missing tags, robots meta, viewport, charset, lang. Live Google snippet preview. | Parser | 1 |
| 4 | **Heading Structure Checker** | Visual H1–H6 outline tree, missing/multiple H1, skipped levels, empty headings. | Parser | 1 |
| 5 | **Content Quality & E-E-A-T Analyzer** | Word count, thin content, originality signals, author/date presence, depth vs search intent; AI scores helpfulness and E-E-A-T and lists specific improvements. | Parser + **AI** | 3 |
| 6 | **Keyword & Topic Analyzer** | Keyword density (1/2/3-word phrases), keyword placement (title, H1, first 100 words, URL), AI-suggested missing subtopics and related entities. | Parser + **AI** | 3 |
| 7 | **Readability Checker** | Flesch reading ease, grade level, long sentences, long paragraphs, passive voice share, highlighted problem sentences. | Parser | 1 |
| 8 | **Image SEO Checker** | Missing/empty alt text, oversized files, missing width/height (layout shift), non-modern formats, lazy-loading; AI writes alt-text suggestions from surrounding context. | Parser + HEAD requests + **AI** | 1 (AI in 3) |
| 9 | **Internal & External Link Analyzer** | Link counts, anchor text quality ("click here"), nofollow/sponsored/ugc, links to HTTP, orphan-page hints in the audit. | Parser | 1 |

### C. Technical SEO

| # | Tool | What the user gets | Data | Phase |
|---|------|--------------------|------|-------|
| 10 | **Robots.txt Tester** | Parses robots.txt, flags syntax errors, tests any URL against any user-agent (Googlebot, Bingbot, GPTBot…), checks sitemap reference. | Fetcher | 1 |
| 11 | **XML Sitemap Validator** | Finds sitemaps (robots.txt, /sitemap.xml, index files), validates XML, counts URLs, samples URLs for non-200 / noindex / redirected entries. | Fetcher | 1 |
| 12 | **Broken Link Checker** | Checks every link on a page (or across the audit crawl) and lists 4xx/5xx/timeouts with the anchor text and location. | Fetcher | 1 |
| 13 | **Redirect Chain Checker** | Full hop-by-hop chain with status codes, loops, http→https and www/non-www consistency. | Fetcher | 1 |
| 14 | **Indexability & Canonical Checker** | Can Google index this page? Combines status code, robots.txt, meta robots, X-Robots-Tag, canonical (self/other/conflicting), hreflang validity. One clear verdict. | Fetcher + Parser | 1 |
| 15 | **Schema Markup Validator & Generator** | Extracts JSON-LD / microdata, validates against required and recommended properties for common types (Article, BlogPosting, Product, FAQ, Breadcrumb, Organization, LocalBusiness), shows rich-result eligibility; AI generates missing schema ready to paste. | Parser + **AI** | 1 (AI in 3) |
| 16 | **HTTP Headers & Security Checker** | HTTPS, valid TLS, HSTS, mixed content, security headers, compression, caching headers, server response time. | Fetcher | 1 |
| 17 | **AI Search Visibility Checker** | Are AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended) allowed? llms.txt present? Is content in server HTML or only rendered by JavaScript? Clear-answer structure (FAQs, definitions, summaries). | Fetcher + Parser + **AI** | 2 |

### D. Performance & mobile

| # | Tool | What the user gets | Data | Phase |
|---|------|--------------------|------|-------|
| 18 | **Page Speed & Core Web Vitals** | Real-user CrUX data (LCP, INP, CLS) when available plus lab Lighthouse scores, mobile and desktop, with the top opportunities explained in plain English. | **PSI** + **AI** summary | 2 |
| 19 | **Mobile-Friendliness Checker** | Viewport, font sizes, tap-target spacing, content wider than screen, mobile Lighthouse SEO/accessibility audits, mobile screenshot. | **PSI** + Parser | 2 |
| 20 | **Page Weight & Resource Analyzer** | HTML/CSS/JS/image/font sizes, request count, render-blocking resources, third-party scripts, unused large assets. | **PSI** + Parser | 2 |

### E. SERP, social & AI writing

| # | Tool | What the user gets | Data | Phase |
|---|------|--------------------|------|-------|
| 21 | **Open Graph & Social Preview** | Facebook, X, LinkedIn, WhatsApp previews; missing og:image, wrong image size, missing twitter:card. | Parser + HEAD | 1 |
| 22 | **AI Title & Meta Description Generator** | 3–5 title and description variations that fit pixel limits, built from the page's actual content and target keyword, with live SERP preview and copy buttons. | Parser + **AI** | 3 |
| 23 | **AI Content Brief Generator** | Enter a keyword (and optionally your URL): get search intent, suggested title, outline (H2/H3), questions to answer, entities to cover, internal link ideas. Clearly labelled as AI suggestions, no fake volumes. | **AI** (+ Parser) | 3 |
| 24 | **Competitor Page Comparison** | Your URL vs a competitor URL side by side: word count, headings, topics covered, schema, speed, links; AI explains what the competitor does better and what to add. | All engines + **AI** | 3 |

Twelve tools are fully deterministic (fast, free to run), seven are deterministic with an optional AI layer, and five rely on AI for their main output.

---

## 3. Architecture

The site is Next.js 16 (App Router) on Vercel (region `bom1`). It is currently a static blog; the tools add server route handlers.

```
Browser                         Next.js on Vercel                         External
─────────                       ─────────────────                         ────────
/tools/[slug] page  ──POST──▶  /api/tools/[slug]        ┐
/audit page         ──POST──▶  /api/audit  (streams     ├─▶ lib/seo engine ─▶ target website
                    ◀─events─   progress as NDJSON)     │       │
/report/[id] page   ◀──GET───  report store (Redis)     ┘       ├─▶ PageSpeed Insights API
                                                                └─▶ OpenAI API (structured output)
```

### 3.1 Engine (`lib/seo/`)

| Module | Job |
|--------|-----|
| `fetcher.ts` | Safe fetch: only http/https, blocks private/loopback/metadata IPs (checked after DNS resolution and on every redirect hop), 10 s timeout, 5 MB cap, max 10 redirects, records each hop, timing and headers. Identifies itself with a clear bot user-agent. |
| `parser.ts` | Parses HTML once with `cheerio` into a `PageSnapshot` (meta, headings, links, images, schema, text, word count). Every check reads the snapshot, never re-parses. |
| `crawler.ts` | Breadth-first crawl of same-host pages from the homepage and sitemap, concurrency 4, page limit (25 default), respects robots.txt. |
| `checks/*.ts` | One file per area (`meta`, `headings`, `content`, `links`, `images`, `indexability`, `robots`, `sitemap`, `schema`, `security`, `social`, `ai-visibility`, `adsense`, `performance`). Each check is a pure function `(snapshot, context) → CheckResult[]`. |
| `scoring.ts` | Turns results into category and overall scores. |
| `psi.ts` | PageSpeed Insights client (mobile + desktop in parallel, cached). |
| `ai.ts` | OpenAI client: compact prompts, JSON-schema structured outputs validated with `zod`, token logging, per-request budget. |
| `registry.ts` | Single source of truth for all 24 tools: slug, name, category, description, which checks it runs, whether it uses AI/PSI, page copy and FAQ. Drives the hub page, routes, sitemap and nav. |

### 3.2 Result format (shared by every tool)

```ts
type Severity = 'critical' | 'warning' | 'notice' | 'passed'

interface CheckResult {
  id: string                 // 'meta.title.too-long'
  category: 'technical' | 'onpage' | 'content' | 'performance' | 'social' | 'ai-visibility'
  severity: Severity
  title: string              // 'Title tag is too long (78 characters)'
  found?: string             // the actual value / element
  why: string                // why it matters, 1–2 sentences
  fix: string                // what to do
  snippet?: string           // example code to paste
  effort: 'quick' | 'medium' | 'large'
  pages?: string[]           // in audits: affected URLs
}
```

### 3.3 Scoring

- Each problem removes a share of the remaining score: critical 25%, warning 10%, notice 3% (one critical → 75, one warning → 90). This keeps tools with few checks from swinging to 0 on a single issue. Category scores use the same rule; overall score = weighted average of categories (Technical 25%, On-page 20%, Content 20%, Performance 20%, Social 5%, AI visibility 10%).
- Score bands: 90–100 Good · 70–89 Needs work · 0–69 Poor. Colours follow the existing palette plus a green/amber/red status set that passes WCAG AA in light and dark mode.
- Priority list = sort by (severity weight × pages affected) ÷ effort. AI rewrites the top items into a plain-English plan but cannot change the order or the scores.

### 3.4 OpenAI usage

- Server-side only; key in `OPENAI_API_KEY`, model in `OPENAI_MODEL` (default: a current low-cost model; switchable without code changes).
- We send a **compact summary** (failed checks, headings, first ~1,500 words of text, metadata), never raw HTML. Target ≤ 8k input tokens per page, ≤ 1.5k output.
- Structured output with a JSON schema; response validated with `zod`; on failure, retry once, then show the deterministic report without the AI section (the tool never breaks because AI failed).
- Results cached by URL + content hash for 24 h, so rescans of an unchanged page cost nothing.
- Per-day global spend cap; when hit, AI sections show "AI analysis is busy, try again later" and everything else still works.

### 3.5 Abuse, cost and safety

| Risk | Control |
|------|---------|
| Server-side request forgery (scanning internal networks) | IP checks after DNS and on every redirect; block private ranges, localhost, cloud metadata. |
| Bots burning OpenAI / PSI quota | Cloudflare Turnstile on Full Audit and AI tools; per-IP limits (e.g. 30 quick scans / 5 full audits / 20 AI calls per day) via Upstash Ratelimit. |
| Using us to hammer someone's site | Crawl concurrency 4, page limit 25, polite delays, robots.txt respected. |
| Slow sites / timeouts | Per-request timeouts; Full Audit streams progress and returns partial results if a page times out; route `maxDuration` set within Vercel limits. |
| Report pages indexed as thin content | `/report/*` and `/api/*` are `noindex`; reports expire after 30 days. |

### 3.6 Storage

Upstash Redis (works natively on Vercel, free tier is enough to start) for: rate-limit counters, 24 h scan cache, saved reports (30-day TTL, shareable `/report/[id]`). No user accounts in v1.

### 3.7 New dependencies

`cheerio`, `openai`, `zod`, `@upstash/redis`, `@upstash/ratelimit`, `fast-xml-parser`, `robots-parser`. Turnstile needs no package. No headless browser in v1 (too heavy for serverless); JavaScript rendering checks use PSI's rendered data instead.

### 3.8 New environment variables

`OPENAI_API_KEY`, `OPENAI_MODEL`, `GOOGLE_PSI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `AI_DAILY_BUDGET_USD`.

---

## 4. UI / UX

Same calm, flat style as the redesigned blog (existing tokens in `app/globals.css`, shadcn `Button`/`Card`, lucide icons, dark mode). No gradients, no fake "AI magic" animations; the report should feel like a trustworthy professional audit.

### 4.1 Pages

| Route | Purpose |
|-------|---------|
| `/tools` | Hub: short intro, big "Run a full audit" entry, then tools grouped by category (A–E) as cards with name, one-line benefit and "AI"/"Free" badges. Client-side filter box. |
| `/tools/[slug]` | One page per tool (24 pages, indexable). |
| `/audit` | Full audit start page with live progress. |
| `/report/[id]` | Saved full-audit report (noindex, shareable, printable). |

### 4.2 Tool page layout (identical for all 24, so users learn it once)

1. **Header**: tool name (H1), one-sentence promise, category breadcrumb.
2. **Input**: one URL field (auto-adds `https://`, validates as you type) + primary "Analyze" button; extra inputs only when a tool needs them (keyword, user-agent, competitor URL).
3. **Progress**: named steps ("Fetching page → Reading HTML → Running 18 checks → AI review") instead of a spinner; skeleton of the result layout below.
4. **Result summary**: score ring + band label, counts (3 critical · 5 warnings · 21 passed), one-line verdict.
5. **Tool-specific visual**: SERP preview, heading tree, redirect chain diagram, social cards, CWV gauges, etc.
6. **Issues list**: grouped Critical → Warnings → Notices, Passed collapsed. Each row expands to *Found / Why it matters / How to fix / code snippet with copy button*.
7. **Next steps**: "Run the full audit" + 2–3 related tools + a related blog guide (links tools into the existing content).
8. **Explainer content** (600–1,000 words, server-rendered): what the tool checks, how to read results, FAQ with FAQPage schema. This keeps each tool page a useful, indexable page rather than an empty form, which matters for both Google and AdSense review.

### 4.3 Full audit report layout

1. Site, scan date, pages crawled, rescan / share / download PDF buttons.
2. Overall score + six category score bars.
3. **AI executive summary** (4–6 sentences: biggest problems, what's good, expected impact).
4. **Top 10 priority fixes**: severity, pages affected, effort tag, expandable fix steps. Checkbox to mark done (stored locally).
5. Category sections (tabs on desktop, accordions on mobile) with all findings.
6. Page-by-page table: URL, status, score, title length, words, issues; sortable, filterable.
7. Performance panel: CWV for homepage (mobile/desktop).
8. PDF export via a print stylesheet (`window.print`): clean A4 layout, no nav, page breaks between sections.

### 4.4 States and details

- Empty, loading, partial, error states for every tool, with errors written for humans ("This site blocked our scanner (403). Check the URL or try again later.").
- Fully keyboard-usable, visible focus, ARIA live region for progress, colour never the only signal (icons + labels on severities).
- Mobile first: single column, sticky "Analyze" on small screens, tables become stacked cards.
- Recent scans remembered in `localStorage` for quick re-run.
- Ads (if AdSense is approved): only in the explainer section of tool pages, never inside results or reports.

---

## 5. File layout

```
app/
  tools/page.tsx                    hub
  tools/[slug]/page.tsx             tool page (content from registry + per-tool explainer)
  audit/page.tsx                    full audit
  report/[id]/page.tsx              saved report
  api/tools/[slug]/route.ts         runs one tool
  api/audit/route.ts                streams full audit
components/tools/
  url-form.tsx  scan-progress.tsx  score-ring.tsx  category-bars.tsx
  issue-list.tsx  issue-card.tsx  code-snippet.tsx
  serp-preview.tsx  social-preview.tsx  heading-tree.tsx  redirect-chain.tsx
  cwv-gauges.tsx  pages-table.tsx  report-view.tsx
  visuals/<tool>.tsx                tool-specific panels
content/tools/<slug>.tsx            explainer + FAQ for each tool
lib/seo/                            engine (section 3.1)
```

---

## 6. Quality bar ("every tool works properly")

- **Unit tests** (Vitest) for every check against HTML fixtures (good page, broken page, edge cases: no `<head>`, relative canonicals, multiple JSON-LD blocks, non-UTF-8).
- **Golden-site tests**: a fixed list of ~15 real public sites of different kinds (WordPress blog, Shopify store, Next.js app, news site, single-page app, a site that blocks bots) checked manually once, then compared on each change.
- **Fetcher security tests**: localhost, `169.254.169.254`, private IPs, DNS rebinding via redirect, huge responses, endless redirects.
- **AI tests**: schema validation, fallback when OpenAI errors or times out, token usage logged.
- **Definition of done per tool**: works on all golden sites, handles all error states, mobile layout checked, Lighthouse accessibility ≥ 95 on the tool page, explainer content written.

---

## 7. Build phases

| Phase | Scope | Result |
|-------|-------|--------|
| **0. Foundation** ✅ | Engine skeleton (fetcher with SSRF protection, parser, result format, scoring, registry), shared UI components, rate limiting + cache, env setup, test setup, `/tools` hub. | Any tool can now be added in a few hours. |
| **1. Core tools (12)** ✅ | #3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 21 + Image & Schema without AI. All deterministic. | Half the suite live, zero AI cost. |
| **2. Performance + audit** ✅ | PSI client, #17, 18, 19, 20, crawler, Full Audit (#1) without AI, report storage, share link, PDF. | Full site report works end to end. |
| **3. AI layer** ✅ | `ai.ts`, AI executive summary + priority plan in the audit, #2, 5, 6, 22, 23, 24, AI parts of #8 and #15, Turnstile, daily budget. | All 24 tools live. |
| **4. Polish** ✅ | Golden-site pass, copy review, explainer content for all tool pages, nav/footer/sitemap/llms.txt updates, analytics events, performance tuning. | Ready to launch. |

Each phase is its own pull request so it can be reviewed and deployed independently.

---

## 8. Decisions needed before building

| # | Question | Recommendation |
|---|----------|----------------|
| 1 | **AdSense timing.** The last commit deliberately removed the old scanner tool to present a pure content site for AdSense review. Adding interactive tools now changes what reviewers see. | Build on a separate branch; merge after AdSense approval, or before it only if the explainer content (section 4.2 #8) is complete for every tool page. |
| 2 | Storage / rate limiting | Upstash Redis (free tier). Alternative: Firestore, since a Firebase project already exists. |
| 3 | Login / limits | No accounts in v1; per-IP daily limits + Turnstile. Accounts and higher limits can come later. |
| 4 | Google PageSpeed API key | Needed for #18–20 and the audit (free, from Google Cloud console). |
| 5 | OpenAI model and daily budget | Low-cost model by default, configurable; start with a small daily cap (e.g. $3) and raise it based on usage. |
| 6 | Crawl limit for the Full Audit | 25 pages (fits serverless time limits and keeps cost low). |

## 9. Out of scope for v1 (and why)

- **Backlink checker, domain authority, keyword search volume, rank tracking**: need paid data (Ahrefs, Semrush, DataForSEO). Without it these tools would show made-up numbers. Can be added later with a DataForSEO key.
- **Headless-browser rendering** (Puppeteer/Playwright): too heavy for Vercel functions; PSI covers rendered metrics.
- **Scheduled re-scans / email alerts / user dashboards**: need accounts; candidate for v2.

## 10. Phase 4 results (2026-12-13)

**Real-site pass.** 18 URL-based tools × 12 sites (own blog, WordPress, Wikipedia, GitHub, BBC, a Shopify store, Next.js docs, GOV.UK, example.com, Le Monde, http://google.com, LinkedIn): 214 of 216 runs completed; the two failures were a network blip on GOV.UK. False positives found and fixed:

- `Accept: */*` on link checks made GitHub return 400 → browser-style Accept header
- `.json` rules in robots.txt read as blocked JavaScript
- Identical duplicate canonical tags reported as conflicts → notice; conflicts stay a warning
- Cross-domain sitemap URLs critical → warning (allowed when both domains are verified)
- Rate-limited (429) and blocked (403) responses analysed as if they were the page → clear "site is limiting/blocking our scanner" error
- Reading ease scored on non-English pages and on link lists (one giant "sentence") → per-block sentence splitting; English-only score skipped for other languages
- Blog index pages judged as thin articles → recognised as listing pages
- Child sitemap download timeouts reported as XML errors → separate notice; gentler fetching
- `www.gov.uk` paired with the public suffix `gov.uk`
- Temporary DNS failures (`EAI_AGAIN`) blamed on spelling → own message, plus one automatic DNS retry

**Copy.** Each tool page gained a practical section (examples, checklists, common mistakes) and an extra FAQ: 474–701 words per page, about 570 on average. Ten pages are still under the 600-word target; the shortest are the AI writing tools.

**Navigation and discovery.** Tools added to the footer, homepage, HTML sitemap and llms.txt (already in sitemap.xml and the main menu).

**Analytics.** GA4 and Vercel Analytics events: `tool_run`, `tool_result`, `tool_error`, `audit_start`, `audit_complete`, `audit_error`, `report_copy_link`, `report_pdf`, `copy_snippet`. Only tool names, outcomes, scores and timings; never the URL or keyword entered.

**Accessibility and performance.** In-browser audit (alt text, accessible names, labels, heading order, duplicate IDs, WCAG AA contrast) on the hub, the audit form, a report and 9 tool result pages in light and dark mode: no issues. Result panels now load on demand, so each tool page only downloads its own panel's code.

## 11. Full-site audits (2026-12-13)

The audit now scans **every sitemap URL**, then pages found only through links, up to `AUDIT_MAX_PAGES` (default 1,000), instead of 25 pages.

- **Resumable job** (`lib/seo/audit-job.ts`): start (robots.txt + all sitemap files, up to 50 child sitemaps) → ~40-second crawl batches, each its own request (`/api/audit/[id]/step`) → finish (`/api/audit/[id]/finish`: site-wide analysis, homepage checks, broken links, speed test, AI plan). Compact per-page records are stored between batches; a lock stops two tabs processing the same job. The job id is in the page address, so a reload resumes; users can finish early.
- **Polite crawling**: honours `Crawl-delay`, 6 requests at a time otherwise, halves concurrency and backs off on HTTP 429, retrying those pages.
- **Site-wide analysis** (`lib/seo/checks/site.ts`): click depth, orphan pages, internal links per page, near-duplicate content (SimHash), duplicate titles/descriptions/H1s, competing titles, canonical targets, every sitemap entry's status, indexable pages missing from the sitemap, slow and heavy pages, per-page mixed content. On partial scans (limit reached or finished early) link-based claims are worded as "not linked from the pages we scanned".
- **Report**: site overview (coverage, depth chart, status codes, duplicate groups) and a page explorer (search, 9 filters, sortable columns, pagination, CSV).
- **Production requirement**: Upstash Redis, because batches run on different serverless instances.

Measured: adsensechecker.in, all 51 pages in 16 s; wordpress.org, 150 pages in 2 batches, 69 s.
