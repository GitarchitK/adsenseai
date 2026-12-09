import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Target, ArrowRight, CheckCircle2, AlertTriangle, Layers, BookOpen } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('blogging-niche-selection')

const scoringFactors = [
  { factor: 'Personal knowledge or genuine interest', weight: '25%', why: 'You will write 100+ articles. Without curiosity, burnout hits within 6 months.' },
  { factor: 'Advertiser demand (CPC)', weight: '25%', why: 'High-CPC niches include finance, insurance, B2B SaaS, and legal. Low-CPC niches include recipes and basic lifestyle.' },
  { factor: 'Search volume potential', weight: '20%', why: 'A niche with 5,000 monthly searches per topic can sustain a 100-article blog. Below 500 is too narrow.' },
  { factor: 'Competition intensity', weight: '15%', why: 'If every top-10 result is a household brand (WebMD, NerdWallet, Investopedia), you will struggle to rank.' },
  { factor: 'AdSense policy compatibility', weight: '10%', why: 'Adult, speculative health, gambling, and controversial topics either ban AdSense or restrict ad serving.' },
  { factor: 'Monetization diversity', weight: '5%', why: 'The best niches support ads, affiliates, digital products, and sponsorships — not just one income stream.' },
]

export default function BloggingNicheSelectionPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <Target className="h-3.5 w-3.5" /> Niche Strategy
         </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            How to Pick a Profitable Blog Niche for AdSense (2026 Framework)
         </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Most bloggers quit within 12 months — and the #1 reason is choosing a niche that is either too broad, too narrow, or completely unprofitable. This framework gives you a scoring system, evaluation checklist, and a list of niches to either pursue or avoid in 2026.
         </p>
       </div>

        <AuthorBox slug="blogging-niche-selection" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Why Niche Selection Determines Everything Else</h2>
            <p>
              A blog niche is not just a topic. It is the intersection of three forces: your interests, what advertisers pay for, and what people actually search for. Pick a niche dominated by hobbyists writing for other hobbyists, and you will publish 80 articles that earn $20/month. Pick a niche where every search signals purchase intent, and 30 well-written articles can outearn the hobby blog many times over.
           </p>
            <p>
              The good news: you don't need passion expertise to start. You need enough curiosity to write 100+ articles without quitting, and a willingness to research every claim. The bad news: most "passion" niches (food, travel, lifestyle) are saturated with deep-pocketed competitors. The path forward is sub-niching within them.
           </p>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The 6-Factor Niche Scoring System</h2>
            <p>Score each candidate niche from 1–10 on every factor, then compute the weighted average. Anything above 7.5 is worth pursuing.</p>
            <div className="space-y-3">
              {scoringFactors.map((f) => (
                <div key={f.factor} className="p-5 rounded-lg border border-border/60 bg-card">
                  <div className="flex items-center justify-between mb-2 gap-3 flex-wrap">
                    <h3 className="font-semibold text-sm text-foreground">{f.factor}</h3>
                    <span className="text-xs font-semibold text-muted-foreground bg-muted/40 border border-border px-2 py-0.5 rounded-md">Weight: {f.weight}</span>
                 </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{f.why}</p>
                </div>
              ))}
            </div>
            <div className="p-4 rounded-lg bg-muted/30 border border-border/50 text-xs text-muted-foreground">
              <strong className="text-foreground">Example:</strong> "Personal finance for freelancers" — Interest 8, CPC 9, Volume 7, Competition 5, AdSense-safe 10, Diversification 9. Score: <strong className="text-foreground">7.95</strong>. Worth pursuing.
           </div>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Profitable Niche Categories That Work in 2026</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { niche: 'Personal finance & investing', cpc: '$8–$25', vol: 'Very high', note: 'Sub-niches like freelance taxes, retirement planning for Gen Z, or real estate investing for beginners stand out.' },
                { niche: 'Health & wellness (non-medical)', cpc: '$4–$12', vol: 'High', note: 'Stick to fitness, mental wellness, and nutrition. Avoid diagnosing, treating, or guaranteeing outcomes.' },
                { niche: 'B2B & SaaS reviews', cpc: '$10–$22', vol: 'Medium', note: 'Software comparison content with hands-on testing converts to affiliate and ad revenue simultaneously.' },
                { niche: 'Home improvement & real estate', cpc: '$6–$15', vol: 'High', note: 'DIY, interior design, and first-time buyer content pulls consistent commercial-intent traffic.' },
                { niche: 'AI tools & automation', cpc: '$5–$14', vol: 'Very high', note: 'New tools ship weekly, creating evergreen content cycles around reviews, comparisons, and tutorials.' },
                { niche: 'Sustainable living & green tech', cpc: '$4–$10', vol: 'Growing', note: 'Consumer interest in solar, EVs, and zero-waste lifestyles keeps advertiser demand rising.' },
                { niche: 'Parenting (specific stages)', cpc: '$3–$8', vol: 'High', note: 'Narrow to "newborn sleep," "toddler tantrums," or "teen screen time" to escape generic parenting competition.' },
                { niche: 'Hobby niches with monetizable gear', cpc: '$3–$9', vol: 'Medium', note: 'Photography, woodworking, fishing, and gardening combine affiliate sales with strong ad RPMs.' },
              ].map((n) => (
                <div key={n.niche} className="p-5 rounded-lg border border-border/60 bg-card">
                  <h3 className="font-semibold text-sm text-foreground mb-2">{n.niche}</h3>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">{n.cpc} CPC</span>
                    <span className="text-xs font-semibold text-muted-foreground bg-muted/40 border border-border px-2 py-0.5 rounded-md">{n.vol} vol</span>
                 </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{n.note}</p>
               </div>
              ))}
           </div>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Niches to Avoid (or Approach Cautiously)</h2>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                { niche: 'Generic recipes', why: 'Competition from Allrecipes, Serious Eats, and Bon Appétit is unbeatable. RPMs are also very low ($1–$3).' },
                { niche: 'Personal lifestyle journals', why: 'AdSense needs informational or transactional content. Daily diary posts do not qualify under any policy.' },
                { niche: 'Adult content', why: 'Banned from AdSense entirely. Use a different network, but expect account instability.' },
                { niche: 'Crypto day-trading signals', why: 'AdSense restricts financial advice and speculative products. Plus, regulators increasingly target publishers.' },
                { niche: 'Medical diagnosis content', why: 'YMYL (Your Money Your Life) policies apply. One wrong claim and your account is disabled.' },
                { niche: 'News commentary without primary sources', why: 'AdSense requires originality and authorship. Aggregating rewrites of other outlets is a policy violation.' },
              ].map((n, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  <span><strong className="text-foreground">{n.niche}:</strong> {n.why}</span>
               </li>
              ))}
           </ul>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">A 30-Minute Validation Workflow</h2>
            <ol className="list-decimal pl-6 space-y-3 text-sm text-muted-foreground">
              <li><strong>Run a Google search for your top 10 keywords</strong> If the top results are all forums, your niche has low advertiser demand</li>
              <li><strong>Check the CPC estimate in Google Keyword Planner</strong> Below $1 means you will struggle to make meaningful ad revenue at any realistic traffic level</li>
              <li><strong>Look at the advertisers bidding on those keywords</strong> Search your keyword in incognito and count how many results are clearly ads. Five or more means strong demand</li>
              <li><strong>Audit the top 5 ranking sites</strong> If each has 100+ articles, a clear brand, and years of backlinks, you will need 18–24 months to compete</li>
              <li><strong>Validate policy safety</strong> Skim AdSense program policies and search your niche. If your topic is borderline, pick a safer alternative</li>
           </ol>
         </section>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">See the Highest-Paying Niches Right Now</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Once you understand the framework, dive into our 2026 ranking of niches with the strongest CPMs and traffic potential.
           </p>
            <Link href="/blog/adsense-high-cpc-niches-2026">
              <Button size="lg" className="gap-2 rounded-lg">
                View High CPC Niches <ArrowRight className="h-4 w-4" />
             </Button>
           </Link>
         </section>

       </div>
     </article>

        <Sources slug="blogging-niche-selection" />
      </main>
      <RelatedPosts slug="blogging-niche-selection" />
      <SiteFooter />
   </div>
  )
}
