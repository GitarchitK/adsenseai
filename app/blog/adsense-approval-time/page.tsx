import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { AuthorBox } from '@/components/author-box'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Clock, CheckCircle2, ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('adsense-approval-time')

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'How long does Google AdSense take to approve?', acceptedAnswer: { '@type': 'Answer', text: 'Google says most sites are reviewed within a few days, but some reviews take two to four weeks. A site that clearly meets the requirements avoids a rejection and a second wait.' } },
    { '@type': 'Question', name: 'How much time does AdSense take to approve in 2026?', acceptedAnswer: { '@type': 'Answer', text: 'Usually a few days, and occasionally two to four weeks. Google does not publish a breakdown by stage, so treat any day-by-day timeline as an estimate.' } },
    { '@type': 'Question', name: 'Google AdSense review time: how long does it take?', acceptedAnswer: { '@type': 'Answer', text: 'There is no published split between automated and manual review. While the review runs, your site shows as Getting ready in AdSense. If it is still in review after four weeks, check that the site is reachable and the AdSense code is still in place.' } },
  ],
}

const timeline = [
  { day: 'Step 1', event: 'Site added and code placed', detail: 'You add your site in AdSense and place the AdSense code, ads.txt snippet, or meta tag so Google can verify you control it.' },
  { day: 'Step 2', event: 'Review requested', detail: 'Google checks that it can reach the site and reviews it against the AdSense Program Policies.' },
  { day: 'Step 3', event: 'Getting ready', detail: 'The site shows as “Getting ready” in your Sites list. Most reviews finish within a few days; some take two to four weeks.' },
  { day: 'Step 4', event: 'Decision', detail: 'You get an email, and the site status changes to “Ready”, or to “Needs attention” with a reason.' },
  { day: 'After approval', event: 'Ad serving begins', detail: 'With the code in place, ads can start appearing. It is normal for ad fill to take a little time to ramp up.' },
]

export default function AdsenseApprovalTime() {
  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <Navbar />
      <main id="main-content">
      <article className="container mx-auto px-6 py-16 max-w-3xl">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary mb-4">AdSense Guide</div>
          <h1 className="text-3xl md:text-4xl font-semibold text-foreground mb-4 leading-tight">
            How Long Does AdSense Approval Take? Timeline and “Getting Ready” Status
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            After submitting your AdSense application, the waiting is the hardest part. Here's the real timeline of what happens during the review process — and how to make sure you get approved on the first try.
          </p>
          <AuthorBox slug="adsense-approval-time" />
        </div>

        <div className="prose prose-sm max-w-none space-y-10 text-foreground">

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-2">How Much Time AdSense Takes to Approve: The Short Answer</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Google says most sites are reviewed within <strong>a few days</strong>, but some reviews take <strong>two to four weeks</strong>. Google does not publish a stage-by-stage timeline, so the ranges below are what publishers commonly see, not guarantees.
            </p>
            <div className="grid grid-cols-3 gap-4">
              {[
                { time: 'A few days', label: 'Most reviews', color: 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300' },
                { time: '1–2 weeks', label: 'Not unusual', color: 'border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300' },
                { time: '2–4 weeks', label: 'Longer reviews', color: 'border-red-300 bg-red-50/50 dark:bg-red-950/20 text-red-700 dark:text-red-300' },
              ].map(s => (
                <div key={s.time} className={`p-4 rounded-lg border-2 text-center ${s.color}`}>
                  <p className="text-xl font-semibold">{s.time}</p>
                  <p className="text-xs font-semibold mt-1">{s.label}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">The AdSense Review Timeline</h2>
            <div className="space-y-3">
              {timeline.map((step, i) => (
                <div key={i} className="flex items-start gap-4 p-4 rounded-lg border border-border/60 bg-muted/20">
                  <div className="flex items-center justify-center h-10 w-20 rounded-lg bg-muted/40 text-muted-foreground text-xs font-semibold flex-shrink-0 text-center">{step.day}</div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">{step.event}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">How to Get Approved Faster</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              The single best way to speed up AdSense approval is to make sure your site passes all requirements <em>before</em> you apply. A site that is not ready simply gets rejected, and you lose more time fixing it and waiting again.
            </p>
            <div className="space-y-3">
              {[
                { tip: 'Work through an approval checklist first', detail: 'Go through every requirement before applying and fix what you find, so the first review is the only one you need.' },
                { tip: 'Make sure Google has indexed your site', detail: 'Check Google Search Console to confirm your pages are indexed. Unindexed sites can\'t be reviewed.' },
                { tip: 'Give a new site time to fill out', detail: 'Google sets no general minimum domain age, but a site launched last week rarely has enough content to judge. Build the site first, then apply.' },
                { tip: 'Have all required pages ready', detail: 'The privacy disclosures are required, and reviewers expect About and Contact pages. Have all three live before you apply.' },
              ].map(item => (
                <div key={item.tip} className="flex items-start gap-3 p-4 rounded-lg border border-border/60 bg-muted/20">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground text-sm">{item.tip}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <ArticleSection title="What the “Getting Ready” Status Means">
            <p>
              “Getting ready” is the status AdSense shows next to your site while Google reviews it. It means the review has
              started and no decision has been made yet. Ads won’t serve on the site until the status changes, even if the code is
              already in place. Every site in your account has its own status:
            </p>
            <ArticleList>
              <li><strong className="text-foreground">Requires review</strong> — the site is added, but you haven’t requested a review, or Google needs you to confirm the code is in place.</li>
              <li><strong className="text-foreground">Getting ready</strong> — Google is reviewing the site. Ads won’t serve yet.</li>
              <li><strong className="text-foreground">Ready</strong> — approved. Ads can serve on this site.</li>
              <li><strong className="text-foreground">Needs attention</strong> — the review found a problem. Open the site in the Sites list to see the reason.</li>
            </ArticleList>
            <p>
              A long “Getting ready” period isn’t a bad sign in itself. It usually means the review hasn’t reached your site yet, or
              that Google couldn’t complete it because of a technical problem — which is why the checks below are worth doing.
            </p>
          </ArticleSection>

          <ArticleSection title="What Can Slow a Review Down">
            <p>Most delays have a mechanical cause rather than a quality one. Check these before assuming Google has forgotten you:</p>
            <ArticleList>
              <li><strong className="text-foreground">Google can’t reach the site.</strong> Downtime, a robots.txt rule that blocks Google, a login wall, or a firewall that blocks unfamiliar crawlers all stall the review.</li>
              <li><strong className="text-foreground">The code is on a different URL.</strong> If you registered example.com but the code only loads on www.example.com, or a caching plugin stripped the script, Google can’t verify the site.</li>
              <li><strong className="text-foreground">There isn’t enough to review.</strong> A very new site with a handful of posts usually comes back as “Low value content” rather than staying in review.</li>
              <li><strong className="text-foreground">The niche needs a closer look.</strong> Sites that touch restricted topics such as alcohol, gambling, or health claims can take longer.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="What to Do While You Wait">
            <p>
              Keep publishing on your normal schedule, but don’t restructure the site mid-review. Changing your menus, deleting
              sections, or switching themes while Google is looking at the site makes it harder to judge.
            </p>
            <ArticleList>
              <li>Check the Sites page in AdSense every few days for a status change, and look for email from AdSense in your spam folder.</li>
              <li>Make sure ads.txt is live at your domain’s root and contains your publisher ID.</li>
              <li>Use the URL Inspection tool in Search Console to confirm Google can fetch your homepage and a few articles.</li>
              <li>If the review passes four weeks, confirm the code is still present on the exact URL you registered, then ask in the AdSense Help Community.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="Stuck on “Getting Ready” for More Than Four Weeks?">
            <ArticleList ordered>
              <li>Open the exact URL you registered in a private window. Does it load, without a login or a “coming soon” page?</li>
              <li>View the page source and search for your publisher ID. The code must be on the URL you registered — www and non-www count as different sites.</li>
              <li>Check robots.txt for rules that block Google, and ask your host whether a firewall or bot-protection service is blocking crawlers.</li>
              <li>Confirm ads.txt is live at your domain’s root and contains your publisher ID.</li>
              <li>If everything checks out, post the details in the AdSense Help Community. Product experts there can often spot the issue.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="What Not to Do While You Wait">
            <ArticleList>
              <li>Don’t remove the AdSense code — Google needs it on the site throughout the review.</li>
              <li>Don’t open a second AdSense account to “start fresh”. Google allows one account per payee, and duplicates are closed.</li>
              <li>Don’t buy traffic to look busy. Paid or incentivized visits are invalid traffic and can sink the application.</li>
              <li>Don’t rebuild the site mid-review. Finish publishing changes first, then let the review run.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="After a Rejection: When Can You Reapply?">
            <p>
              Google doesn’t publish a mandatory waiting period. Once you have fixed the problem named in the email, you can
              request another review from the Sites page. Reapplying without real changes almost always produces the same result,
              so make the fixes, give Google a little time to recrawl the updated pages, and then request the review.
            </p>
            <p>
              If the email names “Low value content”, read our guide to fixing it before you resubmit — it is the most common reason
              and usually needs more than a few small edits.
            </p>
          </ArticleSection>

          <section className="p-6 rounded-lg bg-muted/40 border border-border">
            <div className="flex items-start gap-3 mb-4">
              <Clock className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">Check Your Site Before Applying</p>
                <p className="text-sm text-muted-foreground mt-0.5">Work through our approval checklist to find and fix issues before submitting your application. Fixing problems first avoids another review wait.</p>
              </div>
            </div>
            <Link href="/blog/adsense-approval-requirements">
              <Button className="gap-2 rounded-lg">Open the Approval Checklist <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {faqSchema.mainEntity.map((faq: { name: string; acceptedAnswer: { text: string } }) => (
                <div key={faq.name} className="p-4 rounded-lg border border-border/60 bg-muted/20">
                  <p className="font-semibold text-foreground text-sm mb-1">{faq.name}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{faq.acceptedAnswer.text}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="flex gap-4 pt-4 border-t border-border/60 flex-wrap">
            <Link href="/blog/how-to-check-adsense-approval" className="text-sm text-primary hover:underline">← How to Check Approval</Link>
            <Link href="/blog/why-adsense-keeps-rejecting-my-site" className="text-sm text-primary hover:underline ml-auto">Why AdSense Rejects Sites →</Link>
          </div>
        </div>
      
          <div className="mt-12 p-6 bg-muted/40 rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2 text-foreground">Ready to get approved?</h3>
            <p className="text-muted-foreground">Work through our <Link href="/blog/adsense-approval-requirements" className="text-primary hover:underline font-semibold">AdSense approval checklist</Link> to confirm your site meets every requirement before you apply.</p>
          </div>
  
      </article>
        <Sources slug="adsense-approval-time" />
      </main>
      <RelatedPosts slug="adsense-approval-time" />
      <SiteFooter />
    </div>
  )
}
