import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { AuthorBox } from '@/components/author-box'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('mandatory-pages-for-adsense-approval')

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'What pages are required for AdSense approval?', acceptedAnswer: { '@type': 'Answer', text: 'You must have 4 mandatory pages for AdSense approval: a Privacy Policy, an About Us page, a Contact Us page, and a Terms and Conditions (or Terms of Service) page.' } },
    { '@type': 'Question', name: 'Does missing privacy policy cause AdSense rejection?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. Missing a Privacy Policy is a guaranteed way to get rejected by AdSense. Google requires all publishers to disclose what data they collect and how they use it, including cookie usage.' } },
    { '@type': 'Question', name: 'Do I need an About page for AdSense?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, an About page is highly recommended. While the Privacy Policy is legally mandatory, an About page proves your site is run by a real person or organization, adding to your trustworthiness.' } },
  ],
}

export default function MandatoryPagesForAdsenseApproval() {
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
            Mandatory Pages Required for AdSense Approval (2026)
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            You can write the best articles in the world, but if your website is missing a few basic structural pages, Google AdSense is far more likely to reject your application. Here are the mandatory pages required for AdSense approval.
          </p>
          <AuthorBox slug="mandatory-pages-for-adsense-approval" />
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-foreground">
          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">The “Big Four” Pages Reviewers Expect</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              To prove to Google that your website is a legitimate, trustworthy business, you should have these 4 pages clearly accessible (usually in your site's footer):
            </p>
            <ol className="list-decimal pl-6 space-y-4 text-muted-foreground mb-6">
              <li><strong>Privacy Policy (Critical)</strong></li>
              <li><strong>About Us</strong></li>
              <li><strong>Contact Us</strong></li>
              <li><strong>Terms and Conditions</strong></li>
            </ol>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">Does Missing Privacy Policy Cause AdSense Rejection?</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              <strong>Yes. Absolutely.</strong> 
            </p>
            <p className="text-muted-foreground leading-relaxed mb-4">
              The AdSense Program Policies explicitly state that all publishers must have a Privacy Policy. Because AdSense uses cookies to serve personalized ads based on a user's prior visits, you must disclose this to your visitors — AdSense requires it, and privacy laws in many countries do too.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Your Privacy Policy must explicitly mention:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-6">
              <li>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to your website.</li>
              <li>Google's use of advertising cookies enables it and its partners to serve ads to your users based on their visit to your sites.</li>
              <li>Users may opt out of personalized advertising by visiting Google's Ads Settings.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">About Us Page</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Google values E-E-A-T (Experience, Expertise, Authoritativeness, and Trustworthiness). An "About Us" page is the easiest way to establish trust. It shows reviewers that there is a real human or organization behind the content.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Include your story, your credentials (why are you qualified to write about this topic?), and a photo if possible.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">Contact Us Page</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              A site without a way to contact the owner looks suspicious. Your Contact page doesn't need to be complex. A simple contact form or an email address (e.g., <code>hello@yoursite.com</code>) is enough.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">Terms and Conditions</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Also known as "Terms of Service" or "Terms of Use." This page outlines the rules visitors must agree to when using your site. While slightly less critical than the Privacy Policy, having it adds a layer of professionalism that reviewers look for.
            </p>
          </section>
        </div>
      
        <ArticleSection title="Which Pages Are Strictly Required?">
          <p>
            Only one item is a written AdSense requirement: privacy disclosures. The AdSense Program Policies say you must have a
            privacy policy that explains how third parties, including Google, use cookies to serve ads, and how visitors can opt
            out. About, Contact, and Terms pages are not named in the policies, but reviewers expect them because they show a
            real, accountable publisher stands behind the site.
          </p>
          <p>
            If you serve ads to visitors in the European Economic Area, the UK, or Switzerland, Google also requires a
            Google-certified consent management platform to show personalized ads there. AdSense offers its own consent message
            under Privacy &amp; messaging, which is the simplest way to meet that requirement.
          </p>
        </ArticleSection>

        <ArticleSection title="What to Put on Each Page">
          <ArticleSubheading>About Us</ArticleSubheading>
          <p>Who runs the site, why you write about this topic, and how your content is produced. Use real names where you can. A paragraph of generic mission statement says nothing a reviewer can trust.</p>
          <ArticleSubheading>Contact</ArticleSubheading>
          <p>A working email address that you actually read. A form is optional; if you use one, test that messages arrive.</p>
          <ArticleSubheading>Privacy Policy</ArticleSubheading>
          <p>What data you collect, which services you use (analytics, ads, comments), the Google advertising cookie disclosures, and how visitors can opt out or contact you about their data.</p>
          <ArticleSubheading>Terms and Disclaimer</ArticleSubheading>
          <p>Rules for using the site and who owns the content. If you earn affiliate commissions or write about money, health, or law, add a clear disclaimer as well.</p>
        </ArticleSection>

        <ArticleSection title="Common Mistakes With Legal Pages">
          <ArticleList>
            <li><strong className="text-foreground">Copying another site’s policy.</strong> Copied policies often mention services you don’t use, which makes the page obviously generic.</li>
            <li><strong className="text-foreground">Using a generator and never reading the result.</strong> Generators are a fine starting point, but edit the output so it describes your site.</li>
            <li><strong className="text-foreground">Hiding the pages.</strong> Link all four from the footer of every page so a reviewer finds them in one click.</li>
            <li><strong className="text-foreground">Letting them go stale.</strong> When you add a new analytics or ad service, update the privacy policy at the same time.</li>
          </ArticleList>
        </ArticleSection>

        <div className="mt-12 p-6 bg-muted/40 rounded-lg border border-border">
          <h3 className="text-xl font-semibold mb-2 text-foreground">Are You Missing Required Pages?</h3>
          <p className="text-muted-foreground mb-4">Our approval checklist lists every mandatory page and the legal clauses each one needs before you apply to AdSense.</p>
          <Link href="/blog/adsense-approval-requirements">
            <Button className="gap-2 rounded-lg">
              Open the Approval Checklist <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </article>
        <Sources slug="mandatory-pages-for-adsense-approval" />
      </main>
      <RelatedPosts slug="mandatory-pages-for-adsense-approval" />
      <SiteFooter />
    </div>
  )
}
