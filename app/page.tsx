import { pageMetadata } from '@/lib/seo'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { POSTS, type Post } from '@/lib/posts'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import type { Metadata } from 'next'
import { TOOLS } from '@/lib/seo/registry'

const FEATURED_TOOLS = ['adsense-readiness', 'seo-audit', 'content-quality', 'meta-tags']

export const metadata = pageMetadata({
  title: 'AdSense Approval Guides & Publisher Insights — AdSense Checker AI',
  description: 'Independent guides on Google AdSense approval, fixing “Low value content” rejections, policy compliance, high CPC niches, and website monetization.',
  path: '/',
})

function post(slug: string): Post {
  const found = POSTS.find((p) => p.slug === slug)
  if (!found) throw new Error(`Homepage links to unknown post: ${slug}`)
  return found
}

// The path most readers need, in the order they need it.
const START_HERE = [
  { step: 1, slug: 'adsense-approval-requirements', summary: 'What Google actually requires, and what is only good practice.' },
  { step: 2, slug: 'adsense-low-value-content-fix', summary: 'Fix the most common reason sites are turned down.' },
  { step: 3, slug: 'why-adsense-keeps-rejecting-my-site', summary: 'Already rejected? Decode the email and plan your reapplication.' },
]

const POPULAR = [
  'how-to-check-adsense-approval',
  'adsense-approval-time',
  'mandatory-pages-for-adsense-approval',
  'does-google-adsense-allow-ai-content',
  'fix-adsense-valuable-inventory-under-construction',
  'adsense-high-cpc-niches-2026',
  'how-to-increase-adsense-cpc-rpm',
  'adsense-account-disabled-appeal-guide',
]

const CHECKLIST = [
  {
    title: 'Content and site',
    items: [
      '20–30 substantial, original articles on one topic',
      'Menus and categories lead to real content, with no empty pages',
      'Sitemap submitted in Google Search Console',
      'Pages load quickly and read well on a phone',
    ],
  },
  {
    title: 'Trust and policy',
    items: [
      'Privacy policy with Google’s advertising cookie disclosures',
      'About and Contact pages with a working email address',
      'Named authors on every article',
      'Nothing that breaks the AdSense Program Policies',
    ],
  },
]

const HOMEPAGE_FAQ = [
  { q: 'How long does Google AdSense approval take in 2026?', a: 'Google says most reviews take a few days, but some take two to four weeks. Meeting every content and policy requirement before you apply avoids a rejection and a second wait.' },
  { q: 'How many posts do I need for AdSense approval?', a: 'Google publishes no minimum number of posts. In practice, sites with 20 to 30 substantial, original articles on one topic are in a much stronger position than sites with a handful of short posts.' },
  { q: 'Why does Google AdSense reject sites for “Low Value Content”?', a: 'Low Value Content usually means the pages are thin, generic, copied, or mass-produced without real expertise, so they add little that is not already available elsewhere.' },
  { q: 'Is a Privacy Policy page mandatory for AdSense?', a: 'Yes. AdSense requires a privacy policy that tells visitors third parties, including Google, use cookies to serve ads, and explains how to opt out of personalized advertising.' },
]

const latestUpdate = POSTS.reduce((max, p) => (p.modified > max ? p.modified : max), POSTS[0].modified)
const latestUpdateLabel = new Date(`${latestUpdate}T00:00:00Z`).toLocaleDateString('en-US', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
})

export default function BlogHomePage() {
  return (
    <>
      <Navbar />

      <main id="main-content" className="min-h-screen bg-background text-foreground">
        {/* Hero */}
        <section className="border-b border-border">
          <div className="container mx-auto grid gap-12 px-6 py-16 md:py-20 lg:grid-cols-[1fr_24rem] lg:items-start">
            <div className="max-w-2xl">
              <p className="text-sm text-muted-foreground">
                Independent guides for publishers · Updated {latestUpdateLabel}
              </p>
              <h1 className="mt-3 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                Get your site approved for AdSense, then earn more from it
              </h1>
              <p className="mt-5 max-w-prose text-lg leading-relaxed text-muted-foreground">
                Practical guides on Google AdSense approval, policy, and monetization — checked against
                Google’s published rules, with no tools to buy and nothing to sign up for.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild className="h-11 px-5">
                  <Link href="/blog/adsense-approval-requirements">
                    Start with the approval checklist <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-11 px-5 shadow-none">
                  <Link href="/blog">Browse all {POSTS.length} guides</Link>
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">Free to read. Supported by display advertising.</p>
            </div>

            {/* Start here */}
            <div className="rounded-lg border border-border bg-card">
              <p className="border-b border-border px-5 py-3.5 text-sm font-medium">New to AdSense? Start here</p>
              <ol className="divide-y divide-border">
                {START_HERE.map(({ step, slug, summary }) => (
                  <li key={slug}>
                    <Link href={`/blog/${slug}`} className="group flex gap-4 px-5 py-4 transition-colors hover:bg-muted/60">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border text-xs font-medium tabular-nums text-muted-foreground">
                        {step}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium leading-snug group-hover:text-primary">{post(slug).title}</span>
                        <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">{summary}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Popular guides */}
        <section className="container mx-auto px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Popular guides</h2>
              <p className="mt-1 text-sm text-muted-foreground">The questions publishers ask us most.</p>
            </div>
            <Link href="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              All {POSTS.length} guides <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ul className="mt-6 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {POPULAR.map((slug) => {
              const p = post(slug)
              return (
                <li key={slug}>
                  <Link
                    href={`/blog/${slug}`}
                    className="group grid gap-1 px-5 py-4 transition-colors hover:bg-muted/60 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-6"
                  >
                    <span className="min-w-0">
                      <span className="block font-medium leading-snug group-hover:text-primary">{p.title}</span>
                      <span className="mt-1 line-clamp-1 text-[13px] text-muted-foreground">{p.description}</span>
                    </span>
                    <span className="text-[13px] tabular-nums text-muted-foreground">
                      {p.category} · {p.readMinutes} min
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Free tools */}
        <section className="container mx-auto px-6 pb-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Check your own site</h2>
              <p className="mt-1 text-sm text-muted-foreground">Free tools that scan your pages and explain exactly what to fix.</p>
            </div>
            <Link href="/tools" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              All {TOOLS.length} tools <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ul className="mt-6 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
            {FEATURED_TOOLS.map((slug) => {
              const t = TOOLS.find((x) => x.slug === slug)!
              return (
                <li key={slug} className="bg-card">
                  <Link href={`/tools/${slug}`} className="group block h-full px-5 py-4 transition-colors hover:bg-muted/60">
                    <span className="block font-medium leading-snug group-hover:text-primary">{t.name}</span>
                    <span className="mt-1 block text-[13px] text-muted-foreground">{t.tagline}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Checklist */}
        <section className="border-y border-border bg-muted/40">
          <div className="container mx-auto px-6 py-16">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight">Before you apply</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The checks that catch most rejections. Each one is explained in the full checklist.
              </p>
            </div>
            <div className="mt-6 grid overflow-hidden rounded-lg border border-border bg-card md:grid-cols-2 md:divide-x md:divide-border">
              {CHECKLIST.map((group, i) => (
                <div key={group.title} className={`px-5 py-5 ${i > 0 ? 'border-t border-border md:border-t-0' : ''}`}>
                  <h3 className="text-sm font-semibold">{group.title}</h3>
                  <ul className="mt-3 space-y-2.5">
                    {group.items.map((item) => (
                      <li key={item} className="flex gap-2.5 text-sm text-muted-foreground">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/70" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Link
              href="/blog/adsense-approval-requirements"
              className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Read the full approval checklist <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Author */}
        <section className="container mx-auto px-6 py-16">
          <div className="flex max-w-3xl flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-foreground" aria-hidden="true">
              AK
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Who writes these guides</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">
                Archit Karmakar, founder and editor at Navroll Studio, writes about AdSense approval, policy compliance,
                and monetization for independent publishers. Every guide is checked against Google’s published policies,
                and we correct mistakes when readers point them out.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <Link href="/about" className="font-medium text-primary hover:underline">About us</Link>
                <Link href="/contact" className="font-medium text-primary hover:underline">Report a mistake</Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-border">
          <div className="container mx-auto px-6 py-16">
            <h2 className="text-2xl font-semibold tracking-tight">Common questions</h2>
            <div className="mt-6 max-w-3xl divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {HOMEPAGE_FAQ.map((faq) => (
                <details key={faq.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium transition-colors hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  )
}
