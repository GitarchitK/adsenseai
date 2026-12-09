import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { AuthorBox } from '@/components/author-box'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('how-to-check-adsense-approval')

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'How do I check if my website is AdSense ready?', acceptedAnswer: { '@type': 'Answer', text: 'work through a complete AdSense approval checklist: content depth, mandatory pages, policy compliance, navigation, and technical health. Fix every item before applying.' } },
    { '@type': 'Question', name: 'How do I know my site is ready for AdSense?', acceptedAnswer: { '@type': 'Answer', text: 'Your site is ready when every item on the approval checklist passes: enough original, in-depth articles, all mandatory pages, clear navigation, and no policy violations.' } },
    { '@type': 'Question', name: 'What does Google check for AdSense approval?', acceptedAnswer: { '@type': 'Answer', text: 'Google checks content quality, policy compliance, required pages (Privacy Policy, About, Contact), site structure, and SEO signals like H1 tags and meta descriptions.' } },
  ],
}

export default function HowToCheckAdsenseApproval() {
  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <Navbar />
      <main id="main-content">
      <article className="container mx-auto px-6 py-16 max-w-3xl">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary mb-4">
            AdSense Guide
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold text-foreground mb-4 leading-tight">
            How to Check AdSense Approval: The Complete Guide for 2026
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Getting approved for Google AdSense is one of the most important milestones for any blogger or publisher. But how do you know if your site is actually ready? This guide explains exactly how to check your AdSense approval readiness — and what to fix if you're not there yet.
          </p>
          <AuthorBox slug="how-to-check-adsense-approval" />
        </div>

        <div className="prose prose-sm max-w-none space-y-10 text-foreground">

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">What Does Google Check for AdSense Approval?</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Google's AdSense review team evaluates your website across several key areas before approving your application. Understanding these criteria is the first step to passing the AdSense approval check.
            </p>
            <div className="space-y-3">
              {[
                { title: 'Content Quality', desc: 'Your articles must be original, well-written, and provide genuine value to readers. Thin, copied, or keyword-stuffed pages are the usual cause of rejection.' },
                { title: 'Policy Compliance', desc: 'Your site must not contain adult content, dangerous content, or copyright violations. Google checks every page, not just your homepage.' },
                { title: 'Required Pages', desc: 'AdSense requires privacy disclosures. About and Contact pages are what reviewers expect to find.' },
                { title: 'Site Structure & SEO', desc: 'Clear headings and simple navigation help reviewers find your best content quickly.' },
                { title: 'Content Volume', desc: 'Most publishers need at least 20-30 quality articles before applying. A site with 5 posts is unlikely to get approved.' },
              ].map(item => (
                <div key={item.title} className="flex items-start gap-3 p-4 rounded-lg border border-border/60 bg-muted/20">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground text-sm">{item.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">How to Run Your Own AdSense Approval Check</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              The fastest way to check all of the criteria above is to go through them in a fixed order and write down every page that falls short. Use this routine:
            </p>
            <div className="space-y-3 mb-6">
              {[
                'List every published page: articles, categories, and legal pages',
                'Check each article for depth, originality, and a clear author',
                'Confirm Privacy Policy, About, Contact, and Terms pages exist and are linked',
                'Click through your menu on desktop and mobile to find broken or empty pages',
                'Fix everything you found, then re-check the list before applying',
              ].map((step, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-foreground">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold flex-shrink-0">{i + 1}</span>
                  {step}
                </div>
              ))}
            </div>
            <Link href="/blog/adsense-approval-requirements">
              <Button className="gap-2 rounded-lg">
                Open the Approval Checklist <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">Common Reasons AdSense Rejects Websites</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Understanding why AdSense rejects sites helps you fix issues before applying. Here are the most common rejection reasons:
            </p>
            <div className="space-y-3">
              {[
                { issue: 'Low Value Content', fix: 'Expand thin articles with original insights and examples until they fully answer the question.' },
                { issue: 'Missing Privacy Policy', fix: 'Create a Privacy Policy page and link it in your footer. Include the Google advertising cookie disclosure and opt-out instructions.' },
                { issue: 'Insufficient Content', fix: 'Build out the site first. Most approved blogs have 20–30 substantial articles when they apply.' },
                { issue: 'Copyright Violations', fix: 'Remove any copied content and replace with original writing.' },
                { issue: 'Navigation Issues', fix: 'Ensure every page is reachable from your homepage within 2 clicks.' },
              ].map(item => (
                <div key={item.issue} className="flex items-start gap-3 p-4 rounded-lg border border-red-200 dark:border-red-800/40 bg-red-50/50 dark:bg-red-950/20">
                  <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground text-sm">{item.issue}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed"><span className="font-semibold text-emerald-700 dark:text-emerald-400">Fix:</span> {item.fix}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">How Do You Know You're Ready to Apply?</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Once you have worked through the checklist, here is how to judge whether your site is ready:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { range: 'All items pass', label: 'Ready to Apply', color: 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20', text: 'text-emerald-700 dark:text-emerald-300', desc: 'Every checklist item is fixed. Apply now.' },
                { range: '1–3 items open', label: 'Almost Ready', color: 'border-amber-300 bg-amber-50/50 dark:bg-amber-950/20', text: 'text-amber-700 dark:text-amber-300', desc: 'Fix the remaining issues first, then apply.' },
                { range: '4+ items open', label: 'Not Ready', color: 'border-red-300 bg-red-50/50 dark:bg-red-950/20', text: 'text-red-700 dark:text-red-300', desc: 'Significant work needed. Work through the checklist.' },
              ].map(s => (
                <div key={s.range} className={`p-4 rounded-lg border-2 ${s.color}`}>
                  <p className={`text-2xl font-semibold ${s.text}`}>{s.range}</p>
                  <p className={`text-sm font-semibold ${s.text} mb-1`}>{s.label}</p>
                  <p className="text-xs text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <ArticleSection title="How to Check Your Application Status After You Apply">
            <p>
              Once you have requested a review, AdSense shows the result per site. Sign in, open <strong className="text-foreground">Sites</strong>
              from the menu, and look at the status next to your domain:
            </p>
            <ArticleList>
              <li><strong className="text-foreground">Requires review</strong> — the site is added but you haven’t requested a review yet, or Google needs you to confirm the code is in place.</li>
              <li><strong className="text-foreground">Getting ready</strong> — Google is reviewing the site. Most reviews finish within a few days; some take two to four weeks.</li>
              <li><strong className="text-foreground">Ready</strong> — the site is approved and ads can serve on it.</li>
              <li><strong className="text-foreground">Needs attention</strong> — the review found a problem. Click the site to see the reason, fix it, and request another review.</li>
            </ArticleList>
            <p>
              Google also emails the address on your account when a decision is made, so check your spam folder if the status has
              changed but you haven’t seen a message.
            </p>
          </ArticleSection>

          <ArticleSection title="How to Tell Whether Ads Are Actually Serving">
            <p>
              “Ready” means approved, but it doesn’t prove ads are showing. Open a few articles in a private browser window and look
              for ads, then check the AdSense home page for impressions over the next day or two. If nothing appears:
            </p>
            <ArticleList>
              <li>Confirm the AdSense code is still in the page source on every template, not only the homepage.</li>
              <li>If you use Auto ads, make sure they are switched on for that site in the Ads section.</li>
              <li>Check that ads.txt is live at your domain’s root and lists your publisher ID; a missing file can limit demand.</li>
              <li>Look for an ad-serving limit or policy message in the Policy center.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="Checking Whether Another Site Uses AdSense">
            <p>
              If you are researching competitors, you can usually tell whether a site runs AdSense without any special tool. View the
              page source and search for “adsbygoogle” or “pagead2.googlesyndication.com”, or open the site’s ads.txt file and look
              for a google.com line with a “pub-” ID. This only shows that the code is installed — it tells you nothing about the
              site’s earnings or how long its approval took.
            </p>
          </ArticleSection>

          <section className="p-6 rounded-lg bg-muted/40 border border-border">
            <h2 className="text-xl font-semibold text-foreground mb-2">Check Your Site Against Every Requirement</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Our master checklist covers every technical, content, and legal requirement Google evaluates, with fixes for each.
            </p>
            <Link href="/blog/adsense-approval-requirements">
              <Button className="gap-2 rounded-lg">
                Open the Approval Checklist <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </section>

        </div>
      
          <div className="mt-12 p-6 bg-muted/40 rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2 text-foreground">Ready to get approved?</h3>
            <p className="text-muted-foreground">Work through our <Link href="/blog/adsense-approval-requirements" className="text-primary hover:underline font-semibold">AdSense approval checklist</Link> to confirm your site meets every requirement before you apply.</p>
          </div>
  
      </article>
        <Sources slug="how-to-check-adsense-approval" />
      </main>
      <RelatedPosts slug="how-to-check-adsense-approval" />
      <SiteFooter />
    </div>
  )
}
