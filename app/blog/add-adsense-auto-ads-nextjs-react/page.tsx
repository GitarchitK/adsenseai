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
import { ArrowRight, Code2 } from 'lucide-react'

export const metadata = postMetadata('add-adsense-auto-ads-nextjs-react')

export default function AdsenseNextjs() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
      
      <article className="container mx-auto px-6 py-16 max-w-3xl">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary mb-4">
            Developer Guides
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold text-foreground mb-4 leading-tight">
            How to Add AdSense Auto Ads to Next.js and React
          </h1>
          <AuthorBox slug="add-adsense-auto-ads-nextjs-react" />
          <p className="text-lg text-muted-foreground leading-relaxed">
            Integrating Google AdSense into a Single Page Application (SPA) like Next.js can be tricky. If done wrong, you will get hydration errors or the ads simply won't render on client-side navigation. Here is the correct way to do it in Next.js 16.
          </p>
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-foreground">
          <p>
            Hi, I'm Archit Karmakar. I build publishing sites with Next.js, and adding AdSense to a React app is a question I hear a lot from other developers. Let's look at the optimal approach using the Next.js `Script` component.
          </p>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">The Solution: Next.js Script Component</h2>
          <p>
            Google provides a single `&lt;script&gt;` tag for Auto Ads. You want this script to load efficiently without blocking your main thread. In the App Router (`app/layout.tsx`), you can use `next/script` to achieve this.
          </p>

          <div className="p-4 bg-muted/20 border border-border/60 rounded-lg overflow-x-auto mb-6">
            <pre className="text-xs text-foreground bg-transparent m-0 p-0">
{`import Script from 'next/script'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <Script
          id="adsense-init"
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  )
}`}
            </pre>
          </div>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Key Things to Notice</h2>
          <ul className="space-y-2">
            <li><strong>strategy="afterInteractive"</strong>: This tells Next.js to inject the script immediately after the page becomes interactive. It won't block the initial HTML render, which is great for your Core Web Vitals.</li>
            <li><strong>client=ca-pub-XXX</strong>: Remember to replace `ca-pub-XXXXXXXXXXXXXXXX` with your actual AdSense Publisher ID.</li>
          </ul>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Handling Client-Side Routing</h2>
          <p>
            Auto ads place themselves after the page loads, but how they behave across client-side route changes can vary, so test navigation carefully. However, if you are manually inserting specific Ad Units (display ads, in-feed ads) using a custom React component, you must call `(window.adsbygoogle = window.adsbygoogle || []).push({})` inside a `useEffect` hook to force AdSense to render the ad on route changes.
          </p>

          <div className="p-4 bg-muted/20 border border-border/60 rounded-lg overflow-x-auto mb-6">
            <pre className="text-xs text-foreground bg-transparent m-0 p-0">
{`'use client'

import { useEffect } from 'react'

export default function AdBanner() {
  useEffect(() => {
    try {
      // @ts-ignore
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.error(err);
    }
  }, []);

  return (
    <ins className="adsbygoogle"
         style={{ display: 'block' }}
         data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
         data-ad-slot="1234567890"
         data-ad-format="auto"
         data-full-width-responsive="true"></ins>
  )
}`}
            </pre>
          </div>

          <div className="p-6 rounded-lg bg-muted/40 border border-border my-8">
            <p className="font-semibold text-foreground mb-2 flex items-center gap-2">
              <Code2 className="h-5 w-5 text-muted-foreground" /> Is your Next.js site fully compliant?
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Even if the code is perfect, your content might still fail Google's review. Check your Next.js blog against our approval checklist for content and SEO issues.
            </p>
            <Link href="/blog/adsense-approval-requirements">
              <Button className="gap-2 rounded-lg">
                Open the Approval Checklist <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <ArticleSection title="Adding ads.txt in Next.js">
            <p>
              After approval, AdSense asks you to publish an ads.txt file. In Next.js, put a file named ads.txt in the public
              folder at the root of your project. It is then served at yourdomain.com/ads.txt with no extra configuration. Paste the
              exact line AdSense gives you, deploy, and open the URL in a browser to confirm it returns plain text rather than
              your 404 page.
            </p>
          </ArticleSection>

          <ArticleSection title="Common Next.js AdSense Errors and Fixes">
            <ArticleList>
              <li>
                <strong className="text-foreground">“All ins elements … already have ads in them.”</strong> In development, React Strict Mode runs
                effects twice, so the push call fires twice for the same slot. It usually disappears in a production build. If it
                happens in production, make sure each ad slot is pushed only once.
              </li>
              <li>
                <strong className="text-foreground">Ads don’t refresh on navigation.</strong> When a manual ad component stays mounted across routes, it
                won’t request a new ad. Giving the component a key based on the current path forces a fresh slot on each page.
              </li>
              <li>
                <strong className="text-foreground">“window is not defined”.</strong> Ad components need the browser, so mark them as client components
                and only touch window inside an effect.
              </li>
              <li>
                <strong className="text-foreground">Ads blocked by your own headers.</strong> If you set a Content Security Policy, allow Google’s ad
                domains, or the script and ad frames will be blocked silently.
              </li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="Testing Ads Without Risking Invalid Clicks">
            <p>
              Never click your own ads, even in development. While you build, you can add data-adtest=&quot;on&quot; to a manual
              ins element so requests are marked as tests, and remove it before you go live. Check layout and spacing on a real
              phone, since that is where ads most often push content around or sit too close to buttons.
            </p>
          </ArticleSection>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Conclusion</h2>
          <p>
            Adding AdSense to Next.js is straightforward if you leverage the built-in `&lt;Script&gt;` component. A plain async script tag in the root layout’s head works too. What matters is loading the script once, asynchronously, and pushing each manual ad unit when it mounts.
          </p>
        </div>
      
          <div className="mt-12 p-6 bg-muted/40 rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2 text-foreground">Ready to get approved?</h3>
            <p className="text-muted-foreground">Work through our <Link href="/blog/adsense-approval-requirements" className="text-primary hover:underline font-semibold">AdSense approval checklist</Link> to confirm your site meets every requirement before you apply.</p>
          </div>
  
      </article>
        <Sources slug="add-adsense-auto-ads-nextjs-react" />
      </main>
      <RelatedPosts slug="add-adsense-auto-ads-nextjs-react" />
      <SiteFooter />
    </div>
  )
}
