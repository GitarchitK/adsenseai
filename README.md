# AdSense Checker AI — Publisher Blog

A Next.js (App Router) publisher blog covering Google AdSense approval, low value content fixes, high CPC niches, E-E-A-T, and website monetization strategies.

## Architecture

- **UI**: `app/**/page.tsx` (home, blog index, blog posts, about, contact, privacy, terms, disclaimer, sitemap)
- **Shared components**: `components/` (navbar, footer, author box, theme provider, UI primitives)
- **Static assets**: `public/` (icons, logo, og-image)

All blog content is statically authored in `app/blog/**/page.tsx`.

### SEO tools (`/tools`)

- **Engine**: `lib/seo/` — safe fetcher (public IPs only, checked at connect time on every redirect), HTML parser, checks, scoring, cache and rate limits
- **Tool list**: `lib/seo/registry.ts` is the single source of truth (hub, pages, API, sitemap)
- **Runners**: `lib/seo/tools/index.ts`; **API**: `app/api/tools/[slug]/route.ts`
- **UI**: `components/tools/`; **page copy**: `content/tools/`
- **Full audit**: `lib/seo/crawler.ts` (same-site crawl, robots-aware) and `lib/seo/audit.ts` (per-page checks merged across pages, site-wide checks, report saved for 30 days); streamed by `app/api/audit/route.ts`, shown at `/report/[id]`
- **Speed**: `lib/seo/psi.ts` (Google PageSpeed Insights; needs `GOOGLE_PSI_API_KEY`)
- **AI**: `lib/seo/ai.ts` (OpenAI Responses API, strict JSON schema output validated with zod, 24 h cache, daily budget), prompts in `lib/seo/ai-features.ts` and `lib/seo/ai-tools.ts`. AI interprets measured results and never changes scores; every tool falls back cleanly without it.
- **Bot check**: `lib/seo/turnstile.ts` + `components/tools/turnstile.tsx` (Cloudflare Turnstile on the audit and AI tools; off when no keys are set)
- **Plan**: `docs/SEO_TOOLS_PLAN.md`

To add a tool: write its checks in `lib/seo/checks/`, add a runner in `lib/seo/tools/` (page-based or site-based), a result panel in `components/tools/visuals/`, page copy in `content/tools/`, then set `status: 'live'` in the registry. `npm test` fails if a live tool is missing a runner or copy.

## Local setup

```bash
npm install
npm run dev
```

The blog needs no environment variables. The SEO tools work locally without any; see `.env.local.example` for production keys (Upstash Redis for shared rate limits and cache).

```bash
npm test          # unit tests
npm run typecheck
```

## Build

```bash
npm run build
npm run start
```

## Deployment

The site is a static Next.js app and can be deployed to any Node-compatible host (Vercel, Firebase Hosting, Netlify, etc.).
