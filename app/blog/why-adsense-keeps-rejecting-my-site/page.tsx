import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { AlertCircle, CheckCircle2, ArrowRight, ShieldAlert, FileText, Check, XCircle } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('why-adsense-keeps-rejecting-my-site')

const reasons = [
  {
    title: '1. "Low Value Content" — The #1 Rejection Trigger',
    problem: 'Your articles are too short, too generic, or mass-produced without real editing, so they add little that is not already available elsewhere.',
    fix: 'Expand or merge weak posts until each fully answers its topic. Add original examples, screenshots, data, and a visible author.',
    critical: true,
  },
  {
    title: '2. Missing Privacy Policy with Google Cookie Clause',
    problem: 'AdSense requires a privacy policy that discloses how Google and other vendors use cookies to serve ads. Without it the site does not meet the program’s requirements.',
    fix: 'State that third parties including Google use cookies to serve ads, and link to Google’s Ads Settings so visitors can opt out.',
    critical: true,
  },
  {
    title: '3. Not Enough Content to Review',
    problem: 'Google sets no minimum, but a site with a handful of posts rarely shows reviewers a real publication.',
    fix: 'Build out the site first. Most approved blogs have 20–30 substantial articles on one topic when they apply.',
    critical: true,
  },
  {
    title: '4. Copied, Scraped, or Paraphrased Content',
    problem: 'If your text relies heavily on Wikipedia, press releases, or news feeds without added analysis, Google treats it as replicated content.',
    fix: 'Rewrite flagged sections completely. Add original opinions, test results, and original commentary.',
    critical: true,
  },
  {
    title: '5. Missing E-E-A-T & Contact Information',
    problem: 'Sites that hide who runs them — no About page, no author names, no way to make contact — are harder to trust.',
    fix: 'Add author names and short bios, an About page, and a working contact email.',
    critical: true,
  },
  {
    title: '6. Broken Navigation or Empty Category Pages',
    problem: 'Empty tag pages or dead menu links trigger "Valuable Inventory: Under Construction" rejections.',
    fix: 'Remove empty category links and set tag pages to noindex.',
    critical: false,
  },
]

export default function WhyAdsenseKeepsRejectingMySite() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <ShieldAlert className="h-3.5 w-3.5" /> Troubleshooting Guide
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            Why AdSense Keeps Rejecting Your Site & How to Fix It (2026 Master Guide)
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Stuck in an endless loop of vague AdSense rejection emails? This guide decodes the exact reasons behind Google AdSense rejections and gives you step-by-step solutions to get approved.
          </p>
        </div>

        <AuthorBox slug="why-adsense-keeps-rejecting-my-site" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">
          
          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The Real Causes of AdSense Rejections</h2>
            <p>
              AdSense rejection emails name a category — “Low value content”, “Policy violations”, “Site down or unavailable” — but rarely point to specific pages. That leaves you to work out which part of the site caused it. The reasons below are the ones we see most often, with the fix for each.
            </p>
          </section>

          <section className="space-y-6">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Top Rejection Reasons & Step-by-Step Fixes</h2>
            
            <div className="space-y-6">
              {reasons.map((r) => (
                <div key={r.title} className="p-6 rounded-lg border border-border/70 bg-card space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-foreground">{r.title}</h3>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-md shrink-0 ${
                      r.critical ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                    }`}>
                      {r.critical ? 'Critical' : 'Recommended'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.problem}</p>
                  <div className="p-3 rounded-lg bg-muted/40 border border-border text-xs text-foreground font-medium flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>Fix:</strong> {r.fix}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <ArticleSection title="What Each Rejection Message Actually Means">
            <p>When a site is rejected, its status in AdSense changes to “Needs attention” with a reason. These are the messages publishers see most often:</p>
            <ArticleSubheading>Low value content</ArticleSubheading>
            <p>
              The site doesn’t yet offer enough original, useful content. This is about substance, not a single page: thin posts,
              rewritten material, and empty sections all count against you. Fix the weakest articles first, because a reviewer is
              likely to land on them.
            </p>
            <ArticleSubheading>Valuable inventory: Under construction / No content</ArticleSubheading>
            <p>
              The site looks unfinished. Menus lead to empty categories, the homepage shows placeholder text, or some pages have
              nothing on them. Remove or fill every empty page and make sure the homepage leads to real articles.
            </p>
            <ArticleSubheading>Site down or unavailable</ArticleSubheading>
            <p>
              Google couldn’t load the site. Check that the URL you registered is the one that actually serves (www or not, HTTP or
              HTTPS), that robots.txt doesn’t block Google, and that your host or firewall isn’t rejecting crawlers.
            </p>
            <ArticleSubheading>Policy violations</ArticleSubheading>
            <p>
              Something on the site breaks the AdSense Program Policies — for example copyrighted material, adult or shocking
              content, or misleading claims. Search the whole site, including old posts and comments, and remove the problem
              content rather than hiding it.
            </p>
          </ArticleSection>

          <ArticleSection title="A Step-by-Step Plan Before You Reapply">
            <ArticleList ordered>
              <li><strong className="text-foreground">Fix the named reason first.</strong> The email category tells you where to start, even if it isn’t the only problem.</li>
              <li><strong className="text-foreground">Audit every page a reviewer could reach.</strong> Click through the menus, footer, categories, and tag pages. Remove or fill anything empty, broken, or unfinished.</li>
              <li><strong className="text-foreground">Strengthen or remove the weakest posts.</strong> Expand thin articles, merge near-duplicates into one stronger post, and redirect what you remove so no links break.</li>
              <li><strong className="text-foreground">Check the basics.</strong> Privacy policy with the ad-cookie disclosures, About and Contact pages, and the AdSense code on the exact URL you registered.</li>
              <li><strong className="text-foreground">Let Google see the changes.</strong> Resubmit your sitemap in Search Console and inspect a few updated URLs before you request another review.</li>
            </ArticleList>
            <p>
              Reapplying the same day with no real changes rarely works. There is no fixed waiting period, but the fixes need to be
              live and crawlable before the next review starts.
            </p>
          </ArticleSection>

          <ArticleSection title="When the Problem Isn’t Your Content">
            <p>
              Sometimes the content is fine and the rejection comes from setup. The most common cases are a site registered as
              the non-www version while the code only loads on www, a security plugin that blocks Google’s crawler, or a cookie
              banner that covers the whole page and hides the content. Open the site in a private window from a different network
              and look at it the way a first-time visitor would.
            </p>
            <p>
              If you were rejected for “Policy violations” but can’t find anything, check pages you no longer link to, old
              comments, and embedded content from other sites. Those are easy to forget and still count.
            </p>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">Audit Your Site Before Reapplying</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Use our approval checklist to find policy risks on your pages before submitting your site for review again.
            </p>
            <Link href="/blog/adsense-approval-requirements">
              <Button size="lg" className="gap-2 rounded-lg">
                Open the Approval Checklist <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </section>

        </div>
      </article>

        <Sources slug="why-adsense-keeps-rejecting-my-site" />
      </main>
      <RelatedPosts slug="why-adsense-keeps-rejecting-my-site" />
      <SiteFooter />
    </div>
  )
}
