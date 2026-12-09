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

export const metadata = postMetadata('adsense-requirements-for-wordpress')

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'Can I use AdSense on WordPress?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, WordPress is fully compatible with Google AdSense. In fact, Google has an official plugin called Site Kit that makes integrating AdSense into WordPress incredibly easy.' } },
    { '@type': 'Question', name: 'What are the AdSense requirements for WordPress?', acceptedAnswer: { '@type': 'Answer', text: 'The requirements are the same as any other site: high-quality original content, clear navigation, mandatory legal pages (Privacy Policy, Contact), and compliance with AdSense program policies.' } },
    { '@type': 'Question', name: 'Does my WordPress theme affect AdSense approval?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. Slow, cluttered, or non-mobile-friendly WordPress themes can lead to rejection for poor user experience or navigation issues. Always use a clean, fast, and responsive theme.' } },
  ],
}

export default function AdsenseRequirementsForWordpress() {
  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <Navbar />
      <main id="main-content">
      <article className="container mx-auto px-6 py-16 max-w-3xl">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary mb-4">
            Platform Guides
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold text-foreground mb-4 leading-tight">
            Google AdSense Requirements for WordPress Sites (2026)
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            WordPress powers over 40% of the internet, making it the most popular platform for publishers. If you're running a WordPress blog, here are the specific AdSense requirements you need to meet to get approved on your first try.
          </p>
          <AuthorBox slug="adsense-requirements-for-wordpress" />
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-foreground">
          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">1. The Golden Rule: Use Self-Hosted WordPress (.org)</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              There is a big difference between WordPress.com and WordPress.org. You can’t add the AdSense code to a free WordPress.com site (e.g., <code>yourblog.wordpress.com</code>), and AdSense doesn’t accept most free hosting subdomains. 
            </p>
            <p className="text-muted-foreground leading-relaxed mb-4">
              To get approved, you must be using self-hosted WordPress (WordPress.org) with your own top-level custom domain (e.g., <code>yourblog.com</code>) and a reliable hosting provider.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">2. Clean and Mobile-Friendly Theme</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              AdSense reviewers manually check your site's navigation. If your WordPress theme is cluttered, broken on mobile devices, or lacks a clear menu, you will be rejected for "Site Navigation" issues.
            </p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-6">
              <li>Use lightweight themes like GeneratePress, Astra, or Kadence.</li>
              <li>Ensure your main menu (Header) links to all important categories.</li>
              <li>Include a footer menu containing links to your Privacy Policy, Terms, and Contact page.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">3. The Google Site Kit Plugin (Recommended)</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              You don't need to manually paste code into your <code>header.php</code> file anymore. Google offers an official WordPress plugin called <strong>Site Kit by Google</strong>.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Site Kit automatically connects your WordPress site to Search Console, Analytics, and AdSense. It securely places the verification code on your site, bypassing caching issues that often cause the "AdSense code not found" error during review.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">4. Watch Out for Caching Plugins</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              If you aren't using Site Kit and are manually pasting the AdSense code, be very careful with caching plugins like WP Rocket, Litespeed Cache, or W3 Total Cache.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Aggressive caching can minify or defer the AdSense JavaScript, making it impossible for Google's bots to verify your site. Always clear your cache after adding the code, and consider excluding the AdSense script from deferral settings during the review period.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-foreground mb-4">5. Content Quality and Structure</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              The core AdSense requirements remain the same for WordPress:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-6">
              <li><strong>Volume:</strong> Aim for 20-30 published posts.</li>
              <li><strong>Depth:</strong> Each post should fully answer its topic with original content.</li>
              <li><strong>Categories:</strong> Don't leave default WordPress categories like "Uncategorized". Organize your content into 3-4 clear categories.</li>
            </ul>
          </section>
        </div>
      
        <ArticleSection title="Clean Up WordPress Defaults Before You Apply">
          <ArticleList>
            <li><strong className="text-foreground">Delete the starter content.</strong> Remove the “Hello world!” post, the “Sample Page”, and the default comment.</li>
            <li><strong className="text-foreground">Rename “Uncategorized”.</strong> Give every post a real category and remove categories that hold only one post.</li>
            <li><strong className="text-foreground">Tidy thin archives.</strong> SEO plugins such as Yoast and Rank Math can redirect attachment pages and noindex thin tag or date archives.</li>
            <li><strong className="text-foreground">Check the theme demo.</strong> Remove demo widgets, placeholder social icons, and menu items that lead to empty pages.</li>
          </ArticleList>
        </ArticleSection>

        <ArticleSection title="Adding ads.txt on WordPress">
          <p>
            After you are approved, AdSense asks you to publish an ads.txt file at your domain’s root (for example,
            example.com/ads.txt) containing the line AdSense gives you. On WordPress you can upload the file through your host’s
            file manager or SFTP, or use a plugin that manages ads.txt. Open the URL in your browser afterwards to confirm it loads
            as plain text and isn’t redirected to a 404 page.
          </p>
        </ArticleSection>

        <ArticleSection title="Plugins That Commonly Cause AdSense Problems">
          <ArticleList>
            <li><strong className="text-foreground">Security and firewall plugins</strong> that block unfamiliar bots can stop Google from reviewing the site. Check their logs if your review stalls.</li>
            <li><strong className="text-foreground">Optimization plugins</strong> that delay or combine JavaScript can break the AdSense script. Exclude it from delay and minify settings.</li>
            <li><strong className="text-foreground">Full-screen cookie or newsletter pop-ups</strong> can hide the content a reviewer is supposed to see. Keep them small and dismissible.</li>
            <li><strong className="text-foreground">Other ad plugins</strong> left over from earlier experiments can inject ads from networks you no longer use. Remove them before you apply.</li>
          </ArticleList>
        </ArticleSection>

        <div className="mt-12 p-6 bg-muted/40 rounded-lg border border-border">
          <h3 className="text-xl font-semibold mb-2 text-foreground">Is Your WordPress Site Ready?</h3>
          <p className="text-muted-foreground mb-4">Use our approval checklist to catch theme errors and content issues on your WordPress site before applying.</p>
          <Link href="/blog/adsense-approval-requirements">
            <Button className="gap-2 rounded-lg">
              Open the Approval Checklist <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </article>
        <Sources slug="adsense-requirements-for-wordpress" />
      </main>
      <RelatedPosts slug="adsense-requirements-for-wordpress" />
      <SiteFooter />
    </div>
  )
}
