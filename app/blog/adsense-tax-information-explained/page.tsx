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
import { ArrowRight, Receipt, Info } from 'lucide-react'

export const metadata = postMetadata('adsense-tax-information-explained')

export default function AdsenseTaxInfo() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
      
      <article className="container mx-auto px-6 py-16 max-w-3xl">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary mb-4">
            Payments & Taxes
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold text-foreground mb-4 leading-tight">
            Google AdSense Tax Information Explained for Creators
          </h1>
          <AuthorBox slug="adsense-tax-information-explained" />
          <p className="text-lg text-muted-foreground leading-relaxed">
            Filling out tax forms is the most confusing part of getting paid by Google. If you don't submit your tax information correctly, Google may withhold up to 30% of your earnings worldwide. Let's simplify the process.
          </p>
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-foreground">
          <p>
            Hi, I'm Archit Karmakar. While I am not a certified accountant (please consult a local tax professional!), this guide walks through the red warning banner many publishers see in their AdSense account that reads: <em>"Important: Check if additional tax information is required from you."</em>
          </p>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Why Does Google Ask for Tax Info?</h2>
          <p>
            Google is a US-based company. US tax rules require Google to collect tax information from everyone it pays, and to withhold tax on certain US-source income — mainly YouTube earnings from viewers in the US. If you are a US creator, they just need your SSN or EIN for IRS reporting.
          </p>
          <div className="p-5 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50/50 dark:bg-red-900/10 mb-6">
            <h3 className="text-lg font-semibold text-red-700 dark:text-red-400 mb-2 flex items-center gap-2">
              <Receipt className="h-5 w-5 text-muted-foreground" /> The 30% Default Penalty
            </h3>
            <p className="text-muted-foreground mb-0">
              If you ignore the tax form, Google may withhold tax at the maximum rate. For YouTube income, Google has said this can apply to <strong>your total worldwide earnings</strong>. Submitting valid tax information limits withholding to what actually applies to you.
            </p>
          </div>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Form W-9: For US Creators</h2>
          <p>
            If you are a US citizen or resident alien, this is straightforward.
          </p>
          <ul>
            <li>Select <strong>Individual/Sole proprietor</strong> if you are running the blog yourself.</li>
            <li>Provide your Social Security Number (SSN) or Employer Identification Number (EIN).</li>
            <li>Google will not withhold taxes from your payouts, but they may send you a Form 1099 for the year to file your own taxes.</li>
          </ul>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Form W-8BEN: For Non-US Creators</h2>
          <p>
            If you live outside the US (e.g., India, UK, Australia, Nigeria), you must fill out the W-8BEN form. This tells the US government that you are not a US taxpayer.
          </p>
          <div className="space-y-4">
            <div className="p-4 bg-muted/20 border border-border/60 rounded-lg">
              <p className="font-semibold mb-2">Claiming Tax Treaty Benefits</p>
              <p className="text-sm text-muted-foreground mb-0">Many countries have a tax treaty with the US. Treaties mainly affect royalty income such as YouTube earnings from US viewers. AdSense earnings for services performed entirely outside the US are generally not subject to US withholding once your W-8BEN is on file.</p>
            </div>
            <div className="p-4 bg-muted/20 border border-border/60 rounded-lg">
              <p className="font-semibold mb-2">Foreign TIN (Taxpayer Identification Number)</p>
              <p className="text-sm text-muted-foreground mb-0">To claim the treaty benefit, you must provide your local tax ID. For example, in India, this is your PAN Card number. In the UK, it is your UTR or National Insurance Number.</p>
            </div>
          </div>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Step-by-Step Submission</h2>
          <ol className="space-y-2">
            <li>Go to AdSense &gt; Payments &gt; Payments info.</li>
            <li>Click <strong>Manage settings</strong>, scroll to "United States tax info", and click the pencil icon.</li>
            <li>Select "Individual" and "Non-US citizen".</li>
            <li>Select the W-8BEN form.</li>
            <li>Enter your name, country, and your Foreign TIN (local tax ID).</li>
            <li>Select "Yes" for the tax treaty and select your country.</li>
            <li>Check the boxes for Services (AdSense), Motion Picture/TV (YouTube), and Other Copyright (Play).</li>
            <li>Sign electronically by typing your full name.</li>
          </ol>

          <ArticleSection title="Which Form Do You Need?">
            <ArticleList>
              <li><strong className="text-foreground">W-9</strong> — US citizens, US residents, and US businesses.</li>
              <li><strong className="text-foreground">W-8BEN</strong> — individuals who are not US persons, such as a blogger living in India or the UK.</li>
              <li><strong className="text-foreground">W-8BEN-E</strong> — businesses registered outside the US, such as a private limited company.</li>
            </ArticleList>
            <p>
              The AdSense tax interview asks a series of questions and picks the form for you. Answer for the payee on the account:
              if the account is in your personal name, you are an individual even if you think of the blog as a business.
            </p>
          </ArticleSection>

          <ArticleSection title="Getting the Details Right">
            <ArticleList>
              <li>Use exactly the same name as the payee on your AdSense account and bank account.</li>
              <li>For a foreign tax ID, use the number your own country issues for income tax — in India, your PAN.</li>
              <li>If you performed any services while physically in the US, answer that question honestly; it affects withholding.</li>
              <li>Update the form whenever your name, address, or tax residence changes.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="Your Local Taxes Still Apply">
            <p>
              The US forms only deal with US withholding. AdSense income is normally taxable where you live, and Google doesn’t
              calculate or pay that for you. Keep your monthly payment reports, bank statements, and any withholding statements in
              one place, and ask a local tax professional how to report the income and whether any registration is needed.
            </p>
          </ArticleSection>

          <div className="p-6 rounded-lg bg-muted/40 border border-border my-8">
            <p className="font-semibold text-foreground mb-2 flex items-center gap-2">
              <Info className="h-5 w-5 text-muted-foreground" /> Before getting paid...
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              You only need to worry about taxes once you're approved and making money. If your site is still pending approval, use our approval checklist to make sure you meet the quality guidelines first.
            </p>
            <Link href="/blog/adsense-approval-requirements">
              <Button className="gap-2 rounded-lg">
                Open the Approval Checklist <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">Conclusion</h2>
          <p>
            Never ignore the AdSense tax warnings. Taking 5 minutes to submit your W-8BEN with your local tax ID ensures you get to keep all of the hard-earned money your blog generates. A W-8BEN generally stays valid until the end of the third calendar year after you sign it, unless your details change.
          </p>
        </div>
      
          <div className="mt-12 p-6 bg-muted/40 rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2 text-foreground">Ready to get approved?</h3>
            <p className="text-muted-foreground">Work through our <Link href="/blog/adsense-approval-requirements" className="text-primary hover:underline font-semibold">AdSense approval checklist</Link> to confirm your site meets every requirement before you apply.</p>
          </div>
  
      </article>
        <Sources slug="adsense-tax-information-explained" />
      </main>
      <RelatedPosts slug="adsense-tax-information-explained" />
      <SiteFooter />
    </div>
  )
}
