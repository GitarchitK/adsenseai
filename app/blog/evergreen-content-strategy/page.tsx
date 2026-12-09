import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { BookOpen, ArrowRight, CheckCircle2, AlertTriangle, Layers, Activity } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('evergreen-content-strategy')

export default function EvergreenContentPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <BookOpen className="h-3.5 w-3.5" /> Content Strategy
      </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            Evergreen Content Strategy: Build Stable AdSense Revenue
      </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Most publishers chase trending topics and watch their traffic spike and crash. The blogs that build reliable income do the opposite: they invest 70% of their effort into evergreen content that earns steadily for years. This guide shows how to plan, write, and maintain an evergreen library that compounds.
      </p>
    </div>

        <AuthorBox slug="evergreen-content-strategy" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">What Makes Content "Evergreen"?</h2>
            <p>
              Evergreen content stays useful indefinitely. Someone searching for "how to write a resume" needs the same answer in 2026 as in 2020. Someone searching for "Taylor Swift net worth 2026" needs a fresh answer every year — that is news content, not evergreen.
           </p>
            <p>The traits of evergreen content</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {[
                'Solves a recurring problem that does not change with technology or trends',
                'Does not depend on a specific date, person, or event',
                'Becomes more authoritative as you update it over time',
                'Can be refreshed with new examples, screenshots, and statistics without rewriting the structure',
              ].map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{p}</span>
               </li>
              ))}
           </ul>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Evergreen vs. Trending Content: A Mix That Works</h2>
            <p>
              Pure evergreen blogs grow slowly but compound aggressively. Pure trending blogs spike and crash. The best publishers use a 70/30 split — 70% of new content is evergreen, 30% capitalizes on current trends.
           </p>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-5 rounded-lg border border-border/60 bg-card">
                <h3 className="font-semibold text-sm text-foreground mb-2">70% Evergreen</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">How-to guides. Best-of roundups. Definitive explainers. Tutorials. These build topical authority and earn for years</p>
             </div>
              <div className="p-5 rounded-lg border border-border/60 bg-card">
                <h3 className="font-semibold text-sm text-foreground mb-2">30% Trending</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">News commentary. Product launch reactions. Seasonal content. These spike traffic fast and attract backlinks from news outlets</p>
             </div>
           </div>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">How to Identify Evergreen Keyword Opportunities</h2>
            <ol className="list-decimal pl-6 space-y-3 text-sm text-muted-foreground">
              <li><strong>Check the SERP age</strong> If the top 10 results include articles published 3+ years ago, the topic is evergreen. If everything is from the past 60 days, it is trending</li>
              <li><strong>Look for stable search volume</strong> Use Google Trends to confirm the keyword has consistent monthly interest, not seasonal spikes</li>
              <li><strong>Prioritize "how," "what is," and "best" queries</strong> These phrasing patterns indicate informational or commercial intent, which rarely fades</li>
              <li><strong>Avoid year-specific queries</strong> "Best laptops 2026" is partly evergreen, partly trending. Strip the year to write a true evergreen piece</li>
              <li><strong>Test with the "5-year rule"</strong> Will this article still be useful in 5 years? If yes, prioritize it</li>
           </ol>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The Update Cycle That Keeps Evergreen Content Fresh</h2>
            <p>
              Evergreen content is not write-and-forget. The articles that rank highest for evergreen queries are the ones updated regularly. For topics where information changes, pages that are kept accurate and current tend to hold their rankings better.
           </p>
            <div className="space-y-3">
              {[
                { freq: 'Every 90 days', what: 'Update top 10 performing articles. Add 200–500 words of new content. Refresh statistics. Add 1–2 new internal links.' },
                { freq: 'Every 6 months', what: 'Audit the next 20 performing articles. Check for outdated screenshots. Verify all external links still work. Update the “last updated” date only if you made real changes.' },
                { freq: 'Annually', what: 'Comprehensive content audit. Identify evergreen articles that have dropped in rankings. Either refresh aggressively or merge with newer articles.' },
              ].map((u) => (
                <div key={u.freq} className="p-4 rounded-lg border border-border/60 bg-card">
                  <h3 className="font-semibold text-sm text-foreground mb-1">{u.freq}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{u.what}</p>
               </div>
              ))}
           </div>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The Compounding Math</h2>
            <p>
              Here is why evergreen content beats trending content for building AdSense income. Imagine you publish one evergreen article per week that earns $2/day. After 1 year you have 52 articles earning a combined $104/day, all without writing anything new. The next year, those same articles continue earning, plus you add another 52. After 3 years, your evergreen library generates $300/day in passive revenue with zero ongoing work.
           </p>
            <p>
              Trending articles might spike to $50/day during launch week, then drop to $0 within a month. They are useful for traffic spikes and link building, but they do not compound. The evergreen library does.
           </p>
         </section>

          <ArticleSection title="How to Update an Evergreen Article Properly">
            <ArticleList ordered>
              <li>Search the article’s main query again and read the current top results. Note anything readers now expect that your page lacks.</li>
              <li>Fix facts first: prices, rules, product names, screenshots, and links that have changed.</li>
              <li>Add genuinely new material — a new section, example, or answer to a question readers have asked since you published.</li>
              <li>Remove what no longer helps. Shorter and correct beats longer and stale.</li>
              <li>Only then change the “updated” date. Changing dates without real changes is misleading and doesn’t help rankings.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="Measuring Evergreen Performance">
            <p>
              In Search Console, compare each article’s clicks and impressions over the last three months with the same period a
              year earlier. Steady or growing numbers mean the page is doing its job. A slow decline usually means competitors
              have published something better or the topic has shifted — that is your cue to update. In AdSense, track Page RPM
              for your evergreen articles separately; they often become your most reliable earners.
            </p>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">Pair Evergreen With Pillar Content</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Evergreen articles rank highest when organized into topical pillar clusters. Learn the pillar content strategy.
           </p>
            <Link href="/blog/pillar-content-strategy">
              <Button size="lg" className="gap-2 rounded-lg">
                See the Pillar Strategy <ArrowRight className="h-4 w-4" />
             </Button>
           </Link>
         </section>

       </div>
     </article>

        <Sources slug="evergreen-content-strategy" />
      </main>
      <RelatedPosts slug="evergreen-content-strategy" />
      <SiteFooter />
   </div>
  )
}
