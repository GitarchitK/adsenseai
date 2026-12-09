import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Activity, ArrowRight, CheckCircle2, AlertTriangle, Video, DollarSign } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('youtube-vs-adsense')

export default function YoutubeVsAdsensePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <Activity className="h-3.5 w-3.5" /> Platform Comparison
     </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            YouTube vs AdSense: Which Pays More and Which Should You Start?
     </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Both YouTube monetization and AdSense for blogs pay through the same Google platform. But the mechanics, time investment, and revenue potential are very different. This guide breaks down CPM, RPM, time to first dollar, and scalability so you can pick the right starting point — or do both.
     </p>
   </div>

        <AuthorBox slug="youtube-vs-adsense" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Head-to-Head Comparison</h2>
            <div className="space-y-3">
              {[
                { aspect: 'Time to first dollar', youtube: '3–6 months (1,000 subs + 4,000 watch hours)', adsense: '4–8 months (approval + $100 threshold)' },
                { aspect: 'Average CPM (2026)', youtube: '$3–$12 most niches; $20–$45 finance/insurance/tech', adsense: '$2–$8 most niches; $15–$35 finance/insurance/legal' },
                { aspect: 'Revenue per 1,000 views/visitors', youtube: '$3–$15 RPM', adsense: '$2–$10 RPM' },
                { aspect: 'Approval friction', youtube: 'Strict (1,000 subscribers plus 4,000 watch hours in 12 months, or 10M Shorts views in 90 days, then review)', adsense: 'Moderate (review usually takes a few days)' },
                { aspect: 'Content production time', youtube: '5–15 hours per video (script, shoot, edit)', adsense: '3–6 hours per article' },
                { aspect: 'Discoverability', youtube: 'Algorithm-driven, strong cold-start for new creators', adsense: 'SEO-driven, slow to gain traction' },
                { aspect: 'Content lifespan', youtube: 'Long (old videos keep earning)', adsense: 'Very long (evergreen articles earn for 5+ years)' },
                { aspect: 'Compounding effect', youtube: 'Moderate (back catalog of videos)', adsense: 'Strong (article library compounds into topical authority)' },
              ].map((row) => (
                <div key={row.aspect} className="p-4 rounded-lg border border-border/60 bg-card grid md:grid-cols-3 gap-2">
                  <div className="font-semibold text-sm text-foreground">{row.aspect}</div>
                  <div className="text-xs text-muted-foreground"><strong className="text-foreground">YouTube</strong> {row.youtube}</div>
                  <div className="text-xs text-muted-foreground"><strong className="text-foreground">AdSense Blog</strong> {row.adsense}</div>
              </div>
              ))}
          </div>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">When YouTube Wins</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {[
                'You are comfortable on camera and have strong verbal communication skills',
                'Your niche is highly visual (cooking, fitness, software tutorials, travel)',
                'You want faster time-to-first-dollar once the 1,000-subscriber threshold is crossed',
                'You can produce content with low overhead (smartphone footage, screen recordings)',
                'You want to leverage YouTube\'s recommendation algorithm for organic discovery',
              ].map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{p}</span>
              </li>
              ))}
          </ul>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">When a Blog Wins</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {[
                'You prefer writing to presenting on camera',
                'Your niche is research-heavy and benefits from references (finance, software, legal)',
                'You want truly passive income that compounds for years without re-recording',
                'You need monetization flexibility (affiliates, sponsored posts, digital products on top of ads)',
                'You want to build a defensible SEO asset rather than relying on a platform you do not control',
              ].map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{p}</span>
              </li>
              ))}
          </ul>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The Hidden Multiplier: Doing Both</h2>
            <p>
              The highest-earning creators use both platforms together. Write an article, embed the YouTube video inside it, and you get traffic from both YouTube search and Google search. The article improves YouTube watch time by driving embeds. The video improves the article's time-on-page. Both channels compound.
          </p>
            <p>
              The downside is doubled production time. Most solo creators pick one to start and add the second once they have a content engine running. If you are choosing, the deciding factor is your preferred medium — camera or keyboard.
          </p>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">A Realistic Earnings Comparison</h2>
            <p>
              At 50,000 monthly views on YouTube in a moderate-CPM niche ($5 RPM), you earn roughly $250/month from ads alone. At 50,000 monthly visitors on a blog with $4 RPM, you earn roughly $200/month. The numbers are similar at the same scale. The difference comes down to effort and enjoyment — pick the format you can sustain for years.
          </p>
        </section>

          <ArticleSection title="How the Revenue Split Works">
            <p>
              On YouTube, ad revenue from long-form videos is shared between the creator and YouTube, with creators receiving the
              majority. On a blog, AdSense also shares ad revenue with you, but you keep full control of the page, the layout, and
              any other income you add, such as affiliate links or your own products. YouTube income is paid through a linked
              AdSense account, so creators who do both see everything in one place.
            </p>
          </ArticleSection>

          <ArticleSection title="Questions to Ask Before You Choose">
            <ArticleList>
              <li>Do you enjoy writing or presenting more? You will do a lot of whichever you pick.</li>
              <li>Does your topic need to be seen — a recipe, a workout, a software walkthrough — or read and referenced later?</li>
              <li>How much time can you give each week? A good video usually takes longer to make than a good article.</li>
              <li>Do you want to own the platform? A blog on your own domain is yours; a channel depends on YouTube’s rules and algorithm.</li>
            </ArticleList>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">Starting With a Blog? Read This First</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Our beginner blueprint walks through setup, hosting, the first 30 articles, and the path to AdSense approval.
          </p>
            <Link href="/blog/start-a-blog-step-by-step">
              <Button size="lg" className="gap-2 rounded-lg">
                Start a Blog Blueprint <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </section>

      </div>
    </article>

        <Sources slug="youtube-vs-adsense" />
      </main>
      <RelatedPosts slug="youtube-vs-adsense" />
      <SiteFooter />
  </div>
  )
}
