import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Newspaper, ArrowRight, CheckCircle2, AlertTriangle, Globe, FileText } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('google-news-approval')

export default function GoogleNewsApprovalPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <Newspaper className="h-3.5 w-3.5" /> News SEO
     </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            Google News Approval: Step-by-Step Guide for Publishers (2026)
     </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Google News can send large bursts of traffic to publishers covering current events. There is no application form any more — Google decides automatically which sites appear — but you can make your site eligible and easy to understand. This guide covers Google’s News policies, transparency signals, technical setup, and how Publisher Center fits in.
     </p>
   </div>

        <AuthorBox slug="google-news-approval" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">What Google News Inclusion Actually Gets You</h2>
            <p>
              Google News operates as a separate vertical within Google Search. Approved publishers appear in the dedicated News tab, in the Top Stories carousel, and in mobile News app feeds. A single inclusion can drive thousands of clicks in a 24-hour news cycle.
          </p>
            <p>
              The monetization value depends on your niche. News traffic arrives in spikes, and many visitors read one story and leave, so it complements steady evergreen search traffic rather than replacing it.
          </p>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The 4 Eligibility Categories</h2>
            <p>Google doesn’t publish a scoring checklist, but its News policies and guidance point to four areas that matter most:</p>
            <div className="space-y-3">
              {[
                { req: 'Original reporting or aggregation with clear sourcing', detail: 'You must publish news content with named authors and verifiable sources. Rewriting wire copy without attribution is disqualified.' },
                { req: 'Consistent publishing history', detail: 'Regular, timely publishing on news topics. There is no published minimum, but a site that rarely posts gives Google little to surface.' },
                { req: 'Demonstrated editorial standards', detail: 'Corrections policy, editorial guidelines, and clear ownership information must be publicly accessible.' },
                { req: 'Technical compliance', detail: 'Article pages Google can crawl, clear dates and bylines, and no robots.txt rules blocking Googlebot-News. Structured data helps but isn’t required.' },
              ].map((r, i) => (
                <div key={r.req} className="p-4 rounded-lg border border-border/60 bg-card">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-primary font-semibold text-sm">{i + 1}.</span>
                    <strong className="text-sm text-foreground">{r.req}</strong>
                </div>
                  <p className="text-xs text-muted-foreground pl-6 leading-relaxed">{r.detail}</p>
              </div>
              ))}
          </div>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Content Standards That Win Approvals</h2>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                { topic: 'Timeliness', detail: 'News articles should cover current events and be clearly dated. Mixing in evergreen guides is fine; just keep dates honest and visible.' },
                { topic: 'Transparency', detail: 'Google’s News policies call for clear dates, bylines, information about the authors, and contact details for the publication.' },
                { topic: 'Source citation', detail: 'Cite primary sources inline. Link to original reports, court documents, official statements. Aggregators must credit original publishers prominently.' },
                { topic: 'Headline integrity', detail: 'No clickbait, sensationalism, or misleading framing. Misleading headlines can break Google News policies on deceptive practices.' },
                { topic: 'Niche focus', detail: 'Google News prefers specialists over generalists. A focused site is easier for Google to understand than one mixing unrelated topics.' },
              ].map((t, i) => (
                <li key={i} className="p-4 rounded-lg border border-border/60 bg-card">
                  <strong className="text-foreground text-sm">{t.topic}</strong>
                  <p className="text-xs text-muted-foreground mt-1">{t.detail}</p>
              </li>
              ))}
          </ul>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Technical Setup Checklist</h2>
            <ol className="list-decimal pl-6 space-y-3 text-sm text-muted-foreground">
              <li><strong>Add NewsArticle schema to every article</strong> Include headline, datePublished, dateModified, author, publisher, image, and articleSection</li>
              <li><strong>Create a dedicated News sitemap</strong> List articles from the last two days and submit the sitemap in Search Console. Any file name works</li>
              <li><strong>Skip AMP unless you already use it</strong> AMP is no longer required for Top Stories, and fast standard pages work just as well</li>
              <li><strong>Verify robots.txt allows Googlebot-News</strong> Check robots.txt for rules that block Googlebot or the Googlebot-News token, and use URL Inspection in Search Console to confirm Google can fetch your articles</li>
              <li><strong>Add structured author markup</strong> Each author should have a bio page linked from articles. Use Person schema with credentials and contact info</li>
              <li><strong>Optimize Core Web Vitals for news speed</strong> Many news readers arrive on phones, so fast mobile pages matter</li>
          </ol>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Is There an Application? How Publisher Center Fits In</h2>
            <p>
              Google no longer takes applications for Google News. Sites are considered automatically if they follow Google News policies. Publisher Center (publishercenter.google.com) lets you add your publication, verify ownership, and manage details such as your name, logo, and sections — but adding a publication there doesn’t guarantee it will appear.
          </p>
            <p>
              There is no review result and no reapplication waiting period. If your stories aren’t appearing, focus on the policies and transparency signals above, check for technical blocks, and keep publishing timely, original reporting.
          </p>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Common Reasons News Content Doesn’t Appear</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {[
                'Infrequent publishing — a site that rarely posts news has little to surface',
                'Mixed niche content — sports alongside financial news signals editorial weakness',
                'Missing corrections policy or editorial guidelines pages',
                'Very slow or broken mobile pages',
                'Use of AI-generated news content without human editorial oversight',
                'Reposting content from other outlets without significant original reporting',
              ].map((r, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{r}</span>
              </li>
              ))}
          </ul>
        </section>

          <ArticleSection title="Google News Policies in Brief">
            <p>
              Google News applies its own content policies on top of Google Search’s. They cover deceptive practices, manipulated
              media, harassment, hateful and violent content, sexually explicit material, and transparency. Transparency is the
              one most small publishers miss: readers should be able to see who wrote each story, when it was published, and how
              to contact the publication. A clear About page, author pages, and a corrections policy go a long way.
            </p>
          </ArticleSection>

          <ArticleSection title="Ads on News Content">
            <p>
              AdSense allows ads on news, but its policies restrict ads on content that exploits tragedies or sensitive events, and
              many advertisers avoid appearing next to violent or distressing stories. Expect lower earnings on hard news than on
              explainers and service journalism. Don’t use shocking headlines or images to drive clicks — that can break both
              Google News and AdSense policies.
            </p>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">News Sites Still Need AdSense Approval</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Google News traffic is valuable only if you can monetize it. Verify your site meets every AdSense requirement first.
          </p>
            <Link href="/blog/adsense-approval-requirements">
              <Button size="lg" className="gap-2 rounded-lg">
                AdSense Requirements Checklist <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </section>

      </div>
    </article>

        <Sources slug="google-news-approval" />
      </main>
      <RelatedPosts slug="google-news-approval" />
      <SiteFooter />
  </div>
  )
}
