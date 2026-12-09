import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { CheckCircle2, XCircle, ArrowRight, ShieldCheck, FileCheck2, Zap, AlertTriangle, Layers, BookOpen } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('adsense-approval-requirements')

const requirements = [
  {
    category: '1. Content Depth & Originality',
    desc: 'Content is what reviewers judge first. Only originality and language are formal rules; the rest describes what approved sites typically have.',
    items: [
      { req: 'Enough original articles to show a real publication', critical: false, detail: 'Google sets no minimum. In practice, 20–30 substantial posts on one topic make a far stronger application than a handful.' },
      { req: 'Articles that fully answer the reader’s question', critical: false, detail: 'There is no official word count. Posts of a few hundred words rarely cover a topic well enough to count as valuable.' },
      { req: 'Zero plagiarized, scraped, or unedited AI text', critical: true, detail: 'Copied, scraped, or mass-produced pages break Google’s policies on replicated and low-value content.' },
      { req: 'Supported primary language', critical: true, detail: 'Must be written in an officially supported Google AdSense publisher language.' },
      { req: 'Consistent publishing history', critical: false, detail: 'Regular post updates show that the site is actively maintained.' },
    ],
  },
  {
    category: '2. Mandatory Trust & Legal Pages',
    desc: 'Only the privacy disclosures are a formal AdSense requirement. The other pages are trust signals reviewers expect to find.',
    items: [
      { req: 'Privacy Policy page with Google AdSense cookie clause', critical: true, detail: 'Must explain that third parties, including Google, use cookies to serve ads, and how visitors can opt out.' },
      { req: 'About Us page with team & business background', critical: false, detail: 'Explains who operates the site and your editorial mission.' },
      { req: 'Contact page with a working email address', critical: false, detail: 'A real way to reach the owner. A contact form is optional.' },
      { req: 'Terms of Service page', critical: false, detail: 'Establishes site usage rules and intellectual property ownership.' },
      { req: 'Disclaimer page (for Finance, Health, Legal niches)', critical: false, detail: 'Protects visitors and satisfies YMYL (Your Money Your Life) criteria.' },
    ],
  },
  {
    category: '3. Technical & SEO Infrastructure',
    desc: 'Your site must load securely and navigate seamlessly across all devices.',
    items: [
      { req: 'Active SSL/TLS Certificate (HTTPS)', critical: false, detail: 'Not a written AdSense rule, but browsers label HTTP sites “Not secure”, which undermines trust.' },
      { req: 'Mobile-responsive layout without overflow', critical: false, detail: 'Navigation and layout must adjust cleanly on mobile viewports.' },
      { req: 'Single H1 tag per page & semantic hierarchy', critical: false, detail: 'Structured H1, H2, H3 tags help crawler indexing.' },
      { req: 'Valid XML Sitemap & Robots.txt', critical: false, detail: 'Ensures Googlebot can crawl and index all your articles.' },
      { req: 'Zero broken links (404 errors)', critical: false, detail: 'All header and footer links must point to live, working URLs.' },
    ],
  },
  {
    category: '4. Domain & Policy Compliance',
    desc: 'AdSense enforces strict safety and niche restrictions.',
    items: [
      { req: 'Verified domain ownership & control', critical: true, detail: 'You need access to the site’s HTML source so you can add the AdSense code.' },
      { req: 'Site is live and publicly accessible', critical: true, detail: 'Not password protected, under construction, or behind a paywall.' },
      { req: 'Zero restricted niche violations', critical: true, detail: 'No adult content, dangerous products, hacking tools, or illegal downloads.' },
      { req: 'Clean ad-to-content balance', critical: true, detail: 'Must not be overloaded with popups, aggressive banners, or third-party ad networks.' },
    ],
  },
]

export default function AdsenseApprovalRequirements() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <FileCheck2 className="h-3.5 w-3.5" /> 2026 Publisher Blueprint
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            Google AdSense Approval Requirements 2026: Complete Master Checklist
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Before submitting your website to Google AdSense, verify that your site satisfies every requirement in this master checklist. Meeting these standards reduces approval time and prevents frustrating 2-week rejections.
          </p>
        </div>

        <AuthorBox slug="adsense-approval-requirements" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">
          
          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Overview: How Google Reviews Your Website</h2>
            <p>
              When you submit a site to Google AdSense, a two-stage evaluation process begins:
            </p>
            <ol className="list-decimal pl-6 space-y-2 text-sm text-muted-foreground">
              <li><strong>Automated checks:</strong> Google confirms the site can be reached, that your AdSense code or verification is in place, and screens for obvious policy problems.</li>
              <li><strong>Policy and quality review:</strong> Google reviews the site against the AdSense Program Policies — content quality, navigation, and whether visitors can tell who runs the site.</li>
            </ol>
          </section>

          <section className="space-y-8">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">The 2026 AdSense Master Checklist</h2>
            
            <div className="space-y-8">
              {requirements.map((section) => (
                <div key={section.category} className="overflow-hidden rounded-lg border border-border bg-card">
                  <div className="border-b border-border px-5 py-4">
                    <h3 className="text-lg font-semibold tracking-tight text-foreground">{section.category}</h3>
                    <p className="mt-1 text-[13px] text-muted-foreground">{section.desc}</p>
                  </div>
                  <ul className="divide-y divide-border">
                    {section.items.map((item) => (
                      <li key={item.req} className="flex gap-3 px-5 py-3.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                            <span className="text-sm font-medium text-foreground">{item.req}</span>
                            <span className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium ${
                              item.critical ? 'border-primary/30 text-primary' : 'border-border text-muted-foreground'
                            }`}>
                              {item.critical ? 'Google requirement' : 'Best practice'}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] text-muted-foreground">{item.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <ArticleSection title="Google’s Official Eligibility Rules">
            <p>
              The checklist above describes what approved sites have in common. Google’s own eligibility rules are much
              shorter, and it helps to know which items are non-negotiable. To use AdSense you need:
            </p>
            <ArticleList>
              <li><strong className="text-foreground">Content you own and control.</strong> A site or blog where you can edit the HTML source and add the AdSense code.</li>
              <li><strong className="text-foreground">Compliance with the AdSense Program Policies</strong>, which include the Google Publisher Policies and Publisher Restrictions.</li>
              <li><strong className="text-foreground">To be at least 18 years old.</strong> Younger publishers cannot hold an account in their own name.</li>
              <li><strong className="text-foreground">One account per payee.</strong> A single account can monetize many sites, so you never need a second one.</li>
            </ArticleList>
            <p>
              Everything else — article totals, word counts, About and Contact pages, HTTPS — is practical guidance rather than a
              written rule. That is why the checklist labels each row as a Google requirement or a best practice.
            </p>
          </ArticleSection>

          <ArticleSection title="How to Work Through This Checklist Before You Apply">
            <ArticleList ordered>
              <li>Open every menu item and footer link on a desktop, then on a phone. Note any page that is empty, broken, or still showing placeholder text.</li>
              <li>Pick five articles at random. For each one, ask whether it answers its title better than the pages already ranking for that topic. If not, expand it or merge it into a stronger post.</li>
              <li>Read your privacy policy for the three AdSense disclosures: third-party vendors including Google use cookies; Google’s advertising cookies serve ads based on visits to your site and other sites; visitors can opt out through Google’s Ads Settings.</li>
              <li>Confirm the site loads without a login and that robots.txt does not block Google. A password-protected site or a “coming soon” page cannot be reviewed.</li>
              <li>Add the site under Sites in AdSense, place the code or verification snippet, and request a review only when every “Google requirement” row is satisfied.</li>
            </ArticleList>
            <p>
              If you are reapplying after a rejection, fix the specific reason in the email first, then go through the whole list
              again. Rejections often have more than one cause, and the email only names one.
            </p>
          </ArticleSection>

          <ArticleSection title="Common Misconceptions About AdSense Requirements">
            <ArticleList>
              <li><strong className="text-foreground">“You need traffic first.”</strong> There is no traffic minimum. Some organic traffic is a good sign, but it is not a condition of approval.</li>
              <li><strong className="text-foreground">“Every post must hit a word count.”</strong> Length is a side effect of covering a topic properly, not a target. Padding a thin post does not make it valuable.</li>
              <li><strong className="text-foreground">“You need a .com domain.”</strong> Any domain works, as long as you control the site and can add the code.</li>
              <li><strong className="text-foreground">“A disclaimer or cookie policy page is mandatory.”</strong> Google requires the privacy disclosures; separate disclaimer and cookie pages are optional unless your niche or local law calls for them.</li>
            </ArticleList>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">Still Getting Rejected?</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              If your site meets every requirement above and still gets rejected, the cause is almost always content quality. Our step-by-step guide shows how to fix it.
            </p>
            <Link href="/blog/adsense-low-value-content-fix">
              <Button size="lg" className="gap-2 rounded-lg">
                Read the Low Value Content Fix <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </section>

        </div>
      </article>

        <Sources slug="adsense-approval-requirements" />
      </main>
      <RelatedPosts slug="adsense-approval-requirements" />
      <SiteFooter />
    </div>
  )
}
