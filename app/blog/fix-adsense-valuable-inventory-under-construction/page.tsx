import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { AuthorBox } from '@/components/author-box'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import type { Metadata } from 'next'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react'

export const metadata = postMetadata('fix-adsense-valuable-inventory-under-construction')

export default function FixValuableInventory() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
      
      <article className="container mx-auto px-6 py-16 max-w-3xl">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary mb-4">
            AdSense Rejections
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold text-foreground mb-4 leading-tight">
            How to Fix AdSense Valuable Inventory: Under Construction Error
          </h1>
          <AuthorBox slug="fix-adsense-valuable-inventory-under-construction" />
          <p className="text-lg text-muted-foreground leading-relaxed">
            There is nothing more frustrating than waiting two weeks for an AdSense review only to receive the dreaded "Valuable Inventory: Under Construction" email. Here is exactly what this error means and how to fix it permanently.
          </p>
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-foreground">
          <p>
            Hi, I'm Archit Karmakar. Among AdSense rejection messages, "Valuable Inventory: Under Construction" is one of the most common. It sounds like Google thinks your website is literally showing an "under construction" banner, but usually, that's not the case.
          </p>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">What Does This Error Actually Mean?</h2>
          <p>
            When Google sends this rejection, they are essentially saying: <em>"Your website does not feel complete enough to provide a good user experience for visitors."</em>
          </p>
          <p>
            They want to serve ads on finished, polished websites. If their automated crawlers (or human reviewers) hit dead ends, empty categories, or broken links, they will flag the site as "under construction."
          </p>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Top Causes & How to Fix Them</h2>
          
          <div className="space-y-6">
            <div className="p-5 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50/50 dark:bg-red-900/10">
              <h3 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-muted-foreground" /> Empty Categories or Tags
              </h3>
              <p className="text-muted-foreground">
                <strong>The Issue:</strong> You have categories in your main menu (e.g., "Technology", "Health") but when a user clicks on them, there is only 1 article or nothing at all.
              </p>
              <p className="text-muted-foreground mt-2">
                <strong>The Fix:</strong> Remove any categories that have fewer than 3-4 articles. Hide them from your navigation menu until you've written enough content to fill them.
              </p>
            </div>

            <div className="p-5 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50/50 dark:bg-red-900/10">
              <h3 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-muted-foreground" /> Placeholder Text (Lorem Ipsum)
              </h3>
              <p className="text-muted-foreground">
                <strong>The Issue:</strong> You bought a premium theme and forgot to change the default "Lorem Ipsum" text in the footer, sidebar, or about page.
              </p>
              <p className="text-muted-foreground mt-2">
                <strong>The Fix:</strong> Search your entire site for placeholder text. Make sure your "About Us" and "Contact" pages are fully written out.
              </p>
            </div>

            <div className="p-5 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50/50 dark:bg-red-900/10">
              <h3 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-muted-foreground" /> Broken Links (404 Errors)
              </h3>
              <p className="text-muted-foreground">
                <strong>The Issue:</strong> Social media icons in the header that link to `#`, or internal links that go to 404 pages.
              </p>
              <p className="text-muted-foreground mt-2">
                <strong>The Fix:</strong> Run a broken link checker tool. Remove any social media icons if you haven't created the profiles yet. Update all `#` hrefs to actual URLs.
              </p>
            </div>
            
            <div className="p-5 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50/50 dark:bg-red-900/10">
              <h3 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-muted-foreground" /> Not Enough Total Content
              </h3>
              <p className="text-muted-foreground">
                <strong>The Issue:</strong> Applying with only 5 or 10 articles. The site feels "bare."
              </p>
              <p className="text-muted-foreground mt-2">
                <strong>The Fix:</strong> Write at least 20-30 high-quality, comprehensive articles before reapplying. Make sure each article is well-formatted and easy to navigate.
              </p>
            </div>
          </div>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">The Final Pre-Application Checklist</h2>
          <ul className="list-none space-y-2 pl-0">
            <li className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" /> All menu links go to pages with content.</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" /> No default theme data or placeholder text remains.</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" /> Essential pages (Privacy Policy, Contact, About) are active.</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" /> Site navigation is clear and intuitive.</li>
          </ul>

          <ArticleSection title="“Under Construction” vs “No Content”">
            <p>
              Google uses two related messages. <strong className="text-foreground">Valuable inventory: Under construction</strong> means the site looks
              unfinished — empty sections, placeholder text, or links that lead nowhere. <strong className="text-foreground">Valuable inventory: No content</strong> means
              Google found too little content to review at all, often because pages are blank, blocked, or load their text in a way
              the crawler couldn’t see. The fixes overlap, but for “No content” also check that your pages render text in the HTML
              and aren’t hidden behind a login or a full-screen pop-up.
            </p>
          </ArticleSection>

          <ArticleSection title="Theme and Platform Leftovers People Miss">
            <ArticleList>
              <li>The default “Hello world!” post and “Sample Page” that many platforms create on install.</li>
              <li>Demo widgets in the sidebar or footer: fake testimonials, “Lorem ipsum” about boxes, or sample contact details.</li>
              <li>Social media icons that point to # or to a platform’s homepage instead of your own profile.</li>
              <li>Author, date, tag, and attachment archive pages that list one item or nothing at all.</li>
              <li>A “Shop” or “Forum” menu item from the theme demo that leads to an empty page.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="A 20-Minute Navigation Audit">
            <ArticleList ordered>
              <li>Open the homepage on a phone and on a desktop. Click every item in the header, sidebar, and footer.</li>
              <li>Note any page that is empty, unfinished, or has fewer than three or four real articles.</li>
              <li>Remove those links, or fill the pages before you reapply. Don’t leave “coming soon” sections visible.</li>
              <li>Run a free broken-link checker over the whole site and fix every 404.</li>
              <li>Finally, search the site for “lorem”, “sample”, and “example.com” to catch anything the click-through missed.</li>
            </ArticleList>
          </ArticleSection>

          <div className="p-6 rounded-lg bg-muted/40 border border-border my-8">
            <p className="font-semibold text-foreground mb-2">Still struggling with rejections?</p>
            <p className="text-sm text-muted-foreground mb-4">
              Our approval checklist covers the empty categories, broken links, and missing essential pages that cause the "Under Construction" error.
            </p>
            <Link href="/blog/adsense-approval-requirements">
              <Button className="gap-2 rounded-lg">
                Open the Approval Checklist <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Conclusion</h2>
          <p>
            The "Valuable Inventory: Under Construction" error is completely fixable. Take a weekend to audit your site, remove dead links, fill out your categories, and present a professional, finished product. Once your site looks complete to a human, it will look complete to Google AdSense.
          </p>
        </div>
      
          <div className="mt-12 p-6 bg-muted/40 rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2 text-foreground">Ready to get approved?</h3>
            <p className="text-muted-foreground">Work through our <Link href="/blog/adsense-approval-requirements" className="text-primary hover:underline font-semibold">AdSense approval checklist</Link> to confirm your site meets every requirement before you apply.</p>
          </div>
  
      </article>
        <Sources slug="fix-adsense-valuable-inventory-under-construction" />
      </main>
      <RelatedPosts slug="fix-adsense-valuable-inventory-under-construction" />
      <SiteFooter />
    </div>
  )
}
