import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Zap, ArrowRight, CheckCircle2, AlertTriangle, Gauge, Activity } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('core-web-vitals-adsense')

export default function CoreWebVitalsAdsensePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <Zap className="h-3.5 w-3.5" /> Technical Performance
       </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            Core Web Vitals & AdSense: How Page Speed Affects Earnings
       </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Slow pages cost you AdSense revenue. The reason is simple: slow pages load fewer ads before visitors leave, and advertisers pay less for ads that never become visible. This guide shows you exactly which Core Web Vitals matter for monetization, how to measure them, and how to fix the worst offenders.
       </p>
     </div>

        <AuthorBox slug="core-web-vitals-adsense" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The 3 Core Web Vitals That Drive Ad Revenue</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { name: 'LCP', full: 'Largest Contentful Paint', good: '< 2.5s', why: 'Measures when the main content renders. Slow LCP means visitors leave before your ads load.' },
                { name: 'INP', full: 'Interaction to Next Paint', good: '< 200ms', why: 'Measures responsiveness. Laggy pages feel broken and reduce time-on-page.' },
                { name: 'CLS', full: 'Cumulative Layout Shift', good: '< 0.1', why: 'Measures visual stability. Layout shift pushes users into accidentally clicking ads — a policy violation.' },
              ].map((v) => (
                <div key={v.name} className="p-5 rounded-lg border border-border/60 bg-card">
                  <div className="flex items-center gap-2 mb-2">
                    <Gauge className="h-5 w-5 text-muted-foreground" />
                    <h3 className="font-semibold text-base text-foreground">{v.name}</h3>
               </div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">{v.full}</p>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md inline-block mb-2">{v.good} ( good )</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{v.why}</p>
             </div>
              ))}
         </div>
       </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Why Slow Sites Earn Less From AdSense</h2>
            <p>
              Many advertisers pay for <strong>viewable</strong> impressions — meaning at least 50% of the ad's pixels are visible in the browser viewport for at least 1 second. If a visitor lands on a page that takes 5 seconds to load, the user often scrolls past or clicks the back button before ads become viewable. Google tracks this and reduces your effective RPM accordingly.
         </p>
            <p>
              Slow pages also rank lower in Google Search, which means less organic traffic, which means fewer ad impressions overall. The effect compounds: fewer visitors, and fewer of the ads they load actually seen.
         </p>
       </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Free Tools to Measure Your Site Speed</h2>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                { tool: 'PageSpeed Insights ( pagespeed.web.dev )', use: 'Best for diagnosing Core Web Vitals field data and getting specific recommendations.' },
                { tool: 'GTmetrix', use: 'Best for waterfall charts showing exactly which scripts slow down your pages.' },
                { tool: 'WebPageTest', use: 'Best for testing from real devices on real connections, including 3G throttling.' },
                { tool: 'Chrome DevTools Lighthouse tab', use: 'Best for quick audits during development. Runs in any Chrome browser.' },
                { tool: 'Search Console → Core Web Vitals', use: 'Best for monitoring your site-wide performance over time, grouped by URL pattern.' },
              ].map((t, i) => (
                <li key={i} className="p-4 rounded-lg border border-border/60 bg-card">
                  <strong className="text-foreground text-sm">{t.tool}</strong>
                  <p className="text-xs text-muted-foreground mt-1">{t.use}</p>
             </li>
              ))}
         </ul>
       </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Concrete Fixes for Each Vital</h2>
            <div className="space-y-4">
              {[
                { vital: 'LCP fixes', fixes: ['Move from shared hosting to managed WordPress hosting (Cloudways, Kinsta, SiteGround)', 'Use a CDN (Cloudflare free tier works for most blogs)', 'Lazy-load all images below the fold using native loading="lazy"', 'Compress images to WebP format — typically 30% smaller than JPEG', 'Remove render-blocking JavaScript by deferring non-critical scripts'] },
                { vital: 'INP fixes', fixes: ['Break up long JavaScript tasks into smaller chunks', 'Reduce third-party script count — each tag costs 50–200ms', 'Use a lean theme like GeneratePress instead of heavy multipurpose themes', 'Defer non-essential scripts to fire after the page is interactive', 'Replace heavy plugins with lighter alternatives (e.g., Perfmatters)'] },
                { vital: 'CLS fixes', fixes: ['Always set width and height on every image and iframe', 'Reserve space for ad units with min-height CSS', 'Avoid inserting content above existing content dynamically', 'Use font-display: swap and preload critical fonts', 'Never use document.write() — it causes large layout shifts'] },
              ].map((cat) => (
                <div key={cat.vital} className="p-5 rounded-lg border border-border/60 bg-card">
                  <h3 className="font-semibold text-sm text-foreground mb-3">{cat.vital}</h3>
                  <ul className="space-y-2">
                    {cat.fixes.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                 </li>
                    ))}
               </ul>
             </div>
              ))}
         </div>
       </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The Ad Placement vs. Page Speed Trade-Off</h2>
            <p>
              Adding more ad units typically increases revenue — but each ad unit costs 50–150ms of page load time and risks layout shifts. The right balance depends on your niche. Long-form content (2,000+ word articles) can sustain 5–7 ad units without hurting UX. Short-form content (under 800 words) starts to feel overloaded at 3 ads.
         </p>
            <p>
              Test by adding one ad at a time and monitoring RPM, bounce rate, and time-on-page. If bounce rate jumps more than 5% after adding an ad, you've hit the threshold — remove or reposition it.
         </p>
       </section>

          <ArticleSection title="How AdSense Ads Affect Core Web Vitals">
            <ArticleList>
              <li><strong className="text-foreground">Layout shift (CLS).</strong> Ads that load into an empty gap push content down. Reserve space for in-content ad slots with a minimum height so the page doesn’t jump.</li>
              <li><strong className="text-foreground">Auto ads.</strong> Auto ads insert units into the page after it loads. If CLS rises after turning them on, lower the ad load or exclude formats that cause the most movement.</li>
              <li><strong className="text-foreground">Script loading.</strong> The AdSense script loads asynchronously, so it shouldn’t block your content. Problems usually come from other scripts loaded alongside it.</li>
              <li><strong className="text-foreground">Ads above the fold.</strong> A large ad at the top of a mobile page can become the largest element and slow LCP. Keep the first screen for content.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="A Simple Monthly Speed Routine">
            <ArticleList ordered>
              <li>Open the Core Web Vitals report in Search Console and note any URL groups marked “Poor” or “Needs improvement”.</li>
              <li>Test one example URL from each group in PageSpeed Insights and fix the top recommendation.</li>
              <li>Check your heaviest new images and any plugins or scripts added since last month.</li>
              <li>Compare Page RPM before and after any layout change to make sure speed fixes didn’t remove your best-earning slots.</li>
            </ArticleList>
            <p>Field data in Search Console updates slowly, so give a fix a few weeks before judging its effect.</p>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">Speed Up Your Site, Earn More</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Combine faster page speed with smart keyword research for compounding AdSense revenue. See our research workflow.
         </p>
            <Link href="/blog/cpc-keyword-research">
              <Button size="lg" className="gap-2 rounded-lg">
                Keyword Research Guide <ArrowRight className="h-4 w-4" />
           </Button>
         </Link>
       </section>

     </div>
   </article>

        <Sources slug="core-web-vitals-adsense" />
      </main>
      <RelatedPosts slug="core-web-vitals-adsense" />
      <SiteFooter />
 </div>
  )
}
