import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { AuthorBox } from '@/components/author-box'
import { POSTS } from '@/lib/posts'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Metadata } from 'next'
import Link from 'next/link'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle2, ArrowRight, Clock, Zap, Shield, AlertTriangle, BookOpen } from 'lucide-react'

export const metadata = postMetadata('adsense-policy-complete-guide')

export default function BlogPost() {
  const publishDate = 'May 7, 2026'
  const readTime = `${POSTS.find((p) => p.slug === 'adsense-policy-complete-guide')!.readMinutes} min read`
  
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
      
      {/* Hero */}
      <section className="border-b border-border/60 bg-muted/20">
        <div className="container mx-auto px-6 py-12 md:py-16">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-sm text-muted-foreground">
                Policy & Compliance
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-semibold text-foreground mb-4 leading-tight">
              Complete AdSense Policy Guide for Publishers
            </h1>
            <p className="text-lg text-muted-foreground">
              Understanding Google's policies is crucial for maintaining your account. Learn exactly what content triggers rejections and how to stay compliant for the long term.
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="container mx-auto px-6 py-12 md:py-16">
        <div className="max-w-3xl">
          <AuthorBox slug="adsense-policy-complete-guide" />
          <div className="prose prose-lg dark:prose-invert max-w-none">
            <p className="lead text-xl text-foreground/90 mb-8">
              Google AdSense policies exist to protect the user experience and ensure advertisers get quality placements. But for publishers, these policies can feel like a minefield. One misstep and your account gets suspended — sometimes without warning.
            </p>

            <p className="mb-6">
              This guide covers every policy you need to know, from obvious restrictions to lesser-known rules that catch publishers off guard. We'll also share strategies for building a policy-compliant site that thrives long-term.
            </p>

            {/* Quick Navigation */}
            <Card className="p-5 mb-10 border-border/60 rounded-lg bg-muted/20">
              <p className="font-semibold text-foreground mb-3">What You'll Learn</p>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-primary font-semibold">01</span>
                  <span>Prohibited content types</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-primary font-semibold">02</span>
                  <span>Restricted content rules</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-primary font-semibold">03</span>
                  <span>Ad placement requirements</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-primary font-semibold">04</span>
                  <span>Traffic quality guidelines</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-primary font-semibold">05</span>
                  <span>Copyright and IP rules</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-primary font-semibold">06</span>
                  <span>Account security requirements</span>
                </li>
              </ul>
            </Card>

            <h2 className="text-2xl font-semibold text-foreground mt-10 mb-4">1. Prohibited Content: What You Cannot Publish</h2>

            <p className="mb-4">
              These are absolute deal-breakers. If your site contains any of this content, you will not only be rejected from AdSense — you may be permanently banned.
            </p>

            <h3 className="text-xl font-semibold text-foreground mt-6 mb-3">Adult Content</h3>

            <p className="mb-4">
              Any sexually explicit content is strictly prohibited. This includes:
            </p>

            <ul className="space-y-2 mb-6">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Pornographic images or videos</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Sexually explicit written content</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Links to adult websites</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Sex toys or adult products (unless clearly not erotic)</span>
              </li>
            </ul>

            <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50 rounded-lg p-5 mb-8">
              <p className="font-semibold text-red-700 dark:text-red-400 mb-2 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-muted-foreground" /> Important Warning
              </p>
              <p className="text-sm text-red-800 dark:text-red-300">
                Google uses automated systems to scan for policy violations. Even if adult content is hidden behind a paywall or age gate, it may still be detected. Don't take chances.
              </p>
            </div>

            <h3 className="text-xl font-semibold text-foreground mt-6 mb-3">Dangerous Content</h3>

            <p className="mb-4">
              Content that promotes harm or illegal activities is strictly prohibited:
            </p>

            <ul className="space-y-2 mb-8">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Instructions for creating weapons or dangerous substances</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Promoting illegal drugs or substances</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Violence and graphic content</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Harassment, hate speech, or discrimination</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Scams, fraud, or deceptive practices</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Malware, viruses, phishing, or hacking content</span>
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-foreground mt-10 mb-4">2. Restricted Content: Proceed with Caution</h2>

            <p className="mb-4">
              These topics are allowed, but Google limits which ads can appear next to them, so they usually earn less. You don’t need special permission to publish about them:
            </p>

            <h3 className="text-xl font-semibold text-foreground mt-6 mb-3">Alcohol and Tobacco</h3>

            <p className="mb-4">
              Content about alcohol and tobacco is restricted. You can write about these products, but:
            </p>

            <ul className="space-y-2 mb-6">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>You must not promote the sale of alcohol/tobacco</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Content must include age-gating where legally required</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>You cannot target minors in any way</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Expect limited ad demand on these pages</span>
              </li>
            </ul>

            <h3 className="text-xl font-semibold text-foreground mt-6 mb-3">Gambling and Betting</h3>

            <p className="mb-4">
              Online gambling is one of the most restricted categories. Requirements include:
            </p>

            <ul className="space-y-2 mb-8">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Don’t promote unlicensed or illegal gambling services</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Never target or appeal to minors</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Follow the law in the countries where your readers live</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Expect fewer ads — many advertisers avoid gambling content</span>
              </li>
            </ul>

            <h3 className="text-xl font-semibold text-foreground mt-6 mb-3">Financial Products</h3>

            <p className="mb-4">
              If you publish content about finance, crypto, or investing, you must:
            </p>

            <ul className="space-y-2 mb-8">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Include prominent disclaimers about risk</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Not make unrealistic claims about returns</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Disclose affiliate relationships clearly</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
                <span>Follow local financial regulations</span>
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-foreground mt-10 mb-4">3. Ad Placement Policies</h2>

            <p className="mb-4">
              Even if your content is compliant, poor ad placement can get you in trouble:
            </p>

            <ul className="space-y-3 mb-8">
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <span className="text-primary font-semibold">01</span>
                <div>
                  <strong className="text-foreground">No accidental clicks</strong> — Don't place ads where users are likely to click by accident. This includes too close to navigation elements.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <span className="text-primary font-semibold">02</span>
                <div>
                  <strong className="text-foreground">No encouraging clicks</strong> — Never use phrases like "Click here to support us" or place ads under fake player controls.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <span className="text-primary font-semibold">03</span>
                <div>
                  <strong className="text-foreground">Ads must not outweigh content</strong> — Google dropped its old three-ads-per-page limit, but pages where ads or paid links outweigh the content are not allowed.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <span className="text-primary font-semibold">04</span>
                <div>
                  <strong className="text-foreground">No ads in pop-ups</strong> — Never place ads in pop-ups, pop-overs, or new browser windows.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <span className="text-primary font-semibold">05</span>
                <div>
                  <strong className="text-foreground">Maintain content ratio</strong> — Your ads should not exceed your content. Aim for 30% ad space maximum.
                </div>
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-foreground mt-10 mb-4">4. Copyright and Intellectual Property</h2>

            <p className="mb-4">
              Copyright violations are one of the most common reasons for AdSense account termination. Protect yourself:
            </p>

            <ul className="space-y-3 mb-8">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Only use images you have rights to (stock photo sites with commercial licenses, or your own)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Don't copy content from other websites, even with attribution</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Properly license all music, videos, and software</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Remove DMCA-violating content immediately when notified</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Include attribution where required by license</span>
              </li>
            </ul>

            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-lg p-5 mb-8">
              <p className="font-semibold text-amber-700 dark:text-amber-400 mb-2">Safe Stock Photo Sources</p>
              <p className="text-sm text-amber-800 dark:text-amber-300">
                These sources offer commercially safe images: Unsplash, Pexels, Pixabay, and Burst (by Shopify). Always verify the specific license terms.
              </p>
            </div>

            <h2 className="text-2xl font-semibold text-foreground mt-10 mb-4">5. Traffic Quality Requirements</h2>

            <p className="mb-4">
              Where your visitors come from matters. Google is extremely strict about traffic quality:
            </p>

            <h3 className="text-xl font-semibold text-foreground mt-6 mb-3">Prohibited Traffic Sources</h3>

            <ul className="space-y-2 mb-6">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Automated traffic (bots, click farms)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Paid traffic that doesn't comply with Google policies</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Traffic from doorways or gateway pages</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Reciprocal traffic exchanges</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-red-500 flex-shrink-0 mt-1" />
                <span>Encouraged clicks from your own visitors</span>
              </li>
            </ul>

            <h3 className="text-xl font-semibold text-foreground mt-6 mb-3">Allowed Traffic Sources</h3>

            <ul className="space-y-2 mb-8">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Organic search traffic (Google, Bing, Yahoo)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Direct traffic (users typing your URL directly)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Social media traffic (real engagement, not purchased)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <span>Referral traffic from legitimate websites</span>
              </li>
            </ul>

            <h2 className="text-2xl font-semibold text-foreground mt-10 mb-4">6. Building a Policy-Compliant Site for the Long Term</h2>

            <p className="mb-4">
              The best way to maintain AdSense compliance is to build a legitimate publishing business. Here's how:
            </p>

            <ul className="space-y-3 mb-8">
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground">Focus on Quality Content</strong> — Create genuinely useful content that serves your audience. This naturally keeps you compliant.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground">Stay Updated</strong> — Google updates policies regularly. Reread the AdSense Program policies and every policy email Google sends.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground">Audit Regularly</strong> — Check the Policy center in your AdSense account and recheck older posts against the policies.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground">Moderate User Content</strong> — If you allow comments or submissions, actively moderate to remove policy-violating content.
                </div>
              </li>
            </ul>

            <ArticleSection title="7. Account Security and Ownership Rules">
              <p>Policies cover the account as well as the content. These rules catch publishers out more often than you’d expect:</p>
              <ArticleList>
                <li><strong className="text-foreground">One account per payee.</strong> A single AdSense account can monetize many sites. Opening extra accounts for the same person or business is not allowed.</li>
                <li><strong className="text-foreground">Don’t sell, transfer, or share accounts.</strong> The account belongs to the payee who signed up. Buying an “approved AdSense account” is a fast way to lose it.</li>
                <li><strong className="text-foreground">Keep sign-in details private.</strong> Turn on 2-Step Verification for the Google Account that owns AdSense, and give team members their own access through user management rather than your password.</li>
                <li><strong className="text-foreground">Keep payee details accurate.</strong> The payee name must match your bank account and tax information, or payments will stall.</li>
              </ArticleList>
            </ArticleSection>

            <ArticleSection title="8. How to Read the Policy Center">
              <p>
                The Policy center in AdSense lists any issues Google has found on your sites, with the pages affected and what to
                do. Issues generally fall into three levels: a <strong className="text-foreground">must fix</strong> issue you need to resolve,
                <strong className="text-foreground"> restricted ad serving</strong>, where fewer advertisers can bid on the page, and
                <strong className="text-foreground"> disabled ad serving</strong>, where ads stop on the page or site until it is fixed.
              </p>
              <p>
                When you fix an issue, use the request-review option shown next to it. Fixing the specific page isn’t always enough —
                if the same problem appears elsewhere on the site, Google can flag it again, so search the whole site for similar
                content before asking for a review.
              </p>
            </ArticleSection>

            <h2 className="text-2xl font-semibold text-foreground mt-10 mb-4">Conclusion</h2>

            <p className="mb-6">
              AdSense policies may seem overwhelming, but they're fundamentally designed to ensure a quality ecosystem for publishers, advertisers, and users alike. By focusing on creating genuine value for your readers and maintaining professional publishing standards, compliance becomes natural rather than burdensome.
            </p>

            <p className="mb-8">
              Before applying to AdSense (or if you've been rejected), work through our AdSense approval checklist to identify any policy issues on your site and anything else that could jeopardize your application.
            </p>
          </div>

          {/* CTA */}
          <Card className="p-6 md:p-8 mt-10 border-border rounded-lg bg-muted/40">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted/40 flex-shrink-0">
                <Zap className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-foreground mb-2">Check for Policy Issues</h3>
                <p className="text-muted-foreground mb-4">
                  Our approval checklist walks you through every policy and quality requirement to verify before you apply.
                </p>
                <Link href="/blog/adsense-approval-requirements">
                  <Button className="gap-2 rounded-lg">
                    Open the Approval Checklist <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </Card>

          {/* Related Guides */}
          <div className="mt-12 pt-8 border-t border-border/60">
            <h3 className="text-lg font-semibold text-foreground mb-4">Related Guides</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link href="/blog/how-to-get-adsense-approved-first-time" className="group">
                <Card className="p-4 border-border/60 rounded-lg hover:border-foreground/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <Zap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="font-semibold text-foreground group-hover:text-primary transition-colors">Get Approved First Time</p>
                      <p className="text-xs text-muted-foreground">Complete preparation guide</p>
                    </div>
                  </div>
                </Card>
              </Link>
              <Link href="/blog/thin-content-guide" className="group">
                <Card className="p-4 border-border/60 rounded-lg hover:border-foreground/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-semibold text-foreground group-hover:text-primary transition-colors">Thin Content Guide</p>
                      <p className="text-xs text-muted-foreground">Create high-value articles</p>
                    </div>
                  </div>
                </Card>
              </Link>
            </div>
          </div>
        </div>
      </section>

        <Sources slug="adsense-policy-complete-guide" />
      </main>
      <RelatedPosts slug="adsense-policy-complete-guide" />
      <SiteFooter />
    </div>
  )
}