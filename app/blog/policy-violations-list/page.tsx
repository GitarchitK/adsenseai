import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ShieldAlert, ArrowRight, AlertTriangle, FileText, CheckCircle2 } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('policy-violations-list')

const violations = [
  { name: 'Low Value Content (LVC)', severity: 'Critical', examples: 'Articles under 300 words with no original insight. Mass-produced listicles. AI-generated text without human editing. Affiliate pages with thin product descriptions.', fix: 'Audit every page. Expand or merge anything that only skims its topic, adding substantive analysis, original data, or first-hand experience.' },
  { name: 'Invalid Click Activity', severity: 'Critical', examples: 'Self-clicking ads. Asking friends to "support" your site. Buying traffic from click farms. Banner placements that trigger accidental clicks.', fix: 'Implement click fraud monitoring. Never click your own ads. Block high-risk countries via Cloudflare.' },
  { name: 'Copyright Infringement', severity: 'Critical', examples: 'Reposting full articles from other sites without permission. Using copyrighted images. Embedding paid courses or ebooks.', fix: 'Original images only (or licensed via Unsplash, Pexels). Quote with attribution. Run plagiarism checks quarterly.' },
  { name: 'Adult or Mature Content', severity: 'Critical', examples: 'Sexual or suggestive imagery. Discussions of explicit themes. NSFW product recommendations.', fix: 'Avoid the topic entirely. Google has zero tolerance — even borderline content gets flagged.' },
  { name: 'Dangerous or Harmful Content', severity: 'Critical', examples: 'Instructions for weapons, drugs, or self-harm. Promotion of unproven medical treatments. Hate speech or harassment.', fix: 'These sites do not belong on AdSense. Pivot to a different niche.' },
  { name: 'Misleading Health Claims', severity: 'High', examples: 'Guaranteed cure claims. Unverified supplement efficacy. Specific dosing for prescription medications.', fix: 'Add citations from peer-reviewed sources. Include disclaimers. Avoid promises of specific outcomes.' },
  { name: 'Deceptive Site Behavior', severity: 'High', examples: 'Fake download buttons. Hidden text or links. Auto-redirects. Pop-ups that mimic system alerts.', fix: 'Remove all dark patterns. Test your site from a fresh browser to spot anything deceptive.' },
  { name: 'Misrepresentation of Self or Products', severity: 'High', examples: 'False claims about credentials. Fake testimonials. Plagiarized About pages from other publications.', fix: 'Be honest. Use only verifiable claims. Add real photos and verifiable contact information.' },
  { name: 'Spammy Structured Data', severity: 'Medium', examples: 'Fake review markup. Recipe schema for non-recipe content. Job postings that do not exist.', fix: 'Audit your schema with Google Rich Results Test. Remove markup that does not match visible content.' },
  { name: 'Ad Placement Violations', severity: 'Medium', examples: 'Ads that obscure content. Ads near clickable elements. Pop-up ads without close buttons. Ads or paid links that outweigh the content.', fix: 'Follow the Better Ads Standards. Place ads away from navigation. Ensure 70%+ of the screen is content.' },
]

export default function PolicyViolationsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <ShieldAlert className="h-3.5 w-3.5" /> Compliance Audit
      </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            10 AdSense Policy Violations That Get Sites Banned (2026 Blacklist)
      </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Every AdSense disablement traces back to a policy violation. Some are obvious — adult content, click fraud — but most happen to publishers who thought they were playing by the rules. This guide catalogs the 10 most common reasons accounts get banned in 2026, with examples and fixes you can audit against your own site.
      </p>
    </div>

        <AuthorBox slug="policy-violations-list" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The 10 Most Common AdSense Policy Violations</h2>
            <div className="space-y-4">
              {violations.map((v, i) => (
                <div key={v.name} className="p-5 rounded-lg border border-border/60 bg-card">
                  <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
                    <h3 className="font-semibold text-base text-foreground flex items-center gap-2">
                      <span className="text-primary font-semibold">{i + 1}.</span> {v.name}
                   </h3>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${
                      v.severity === 'Critical' ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20' :
                      v.severity === 'High' ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20' :
                      'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                    }`}>{v.severity} severity</span>
                 </div>
                  <p className="text-xs text-muted-foreground mb-2"><strong className="text-foreground">Examples</strong> {v.examples}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed"><strong className="text-foreground">How to fix</strong> {v.fix}</p>
               </div>
              ))}
           </div>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The 30-Minute Self-Audit</h2>
            <p>Run through this checklist monthly to catch violations before Google does</p>
            <ol className="list-decimal pl-6 space-y-3 text-sm text-muted-foreground">
              <li><strong>Open Google Search Console → Manual Actions</strong> Any listed action is a violation flagged by Google already</li>
              <li><strong>Run AdSense Policy Center</strong> Available inside your AdSense dashboard. Lists pending warnings and reviews</li>
              <li><strong>Review your pages on a phone</strong> Look for ads next to buttons or menus, layouts that invite accidental clicks, and missing disclosures</li>
              <li><strong>Spot-check 10 random articles</strong> Do they fully answer their topic? Do they have original insights? Do they cite sources</li>
              <li><strong>Search your site for “guaranteed” and “cure”</strong> Absolute promises about money or health are a common source of misleading-claims problems</li>
              <li><strong>Review your analytics</strong> Sudden CTR spikes above 10% suggest click fraud or accidental click issues</li>
           </ol>
         </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">What to Do If You're Already in Violation</h2>
            <p>
              If AdSense has flagged your site, you often get a warning before further action. The warning appears in your AdSense dashboard with a specific violation cited. Fix it promptly — within any deadline the notice gives — by editing the offending content, then submit an appeal explaining what you changed.
           </p>
            <p>
              If your account is already disabled, an appeal is your only path to reinstatement. Some violations (adult content, repeated fraud) can lead to permanent account closure. Take the warning phase seriously — it is your last chance to fix things before permanent consequences.
           </p>
         </section>

          <ArticleSection title="Violations That Are Easy to Miss">
            <ArticleList>
              <li><strong className="text-foreground">Old posts.</strong> A post written years ago under looser standards still counts. Review your archive, not just recent work.</li>
              <li><strong className="text-foreground">Comments and user submissions.</strong> You are responsible for spam, hate speech, or adult links left by visitors. Moderate them or turn comments off.</li>
              <li><strong className="text-foreground">Embedded content.</strong> A video or image embedded from another site can contain material that breaks the policies.</li>
              <li><strong className="text-foreground">Download and streaming links.</strong> Linking to pirated software, films, or music is a copyright problem even if you don’t host the files.</li>
              <li><strong className="text-foreground">Misleading headlines.</strong> Titles that promise something the article doesn’t deliver fall under misrepresentative content.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="How to Prioritise Fixes">
            <p>
              If an audit turns up several problems, fix them in order of risk. First remove anything that could be prohibited
              outright — adult, dangerous, or copyright-infringing material. Next, fix anything that affects how people interact with
              ads, such as placements that invite accidental clicks. Then deal with quality issues like thin or misleading pages.
              Keep a short log of what you changed and when; if you ever need to appeal, a clear record of your fixes helps.
            </p>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">Already Disabled? Appeal Guide</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Step-by-step playbook for writing a winning AdSense appeal, with examples and timing recommendations.
           </p>
            <Link href="/blog/adsense-account-disabled-appeal-guide">
              <Button size="lg" className="gap-2 rounded-lg">
                Read the Appeal Playbook <ArrowRight className="h-4 w-4" />
             </Button>
           </Link>
         </section>

       </div>
     </article>

        <Sources slug="policy-violations-list" />
      </main>
      <RelatedPosts slug="policy-violations-list" />
      <SiteFooter />
   </div>
  )
}
