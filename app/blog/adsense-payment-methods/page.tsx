import { Sources } from '@/components/sources'
import { RelatedPosts } from '@/components/related-posts'
import { postMetadata } from '@/lib/seo'
import { ArticleSection, ArticleSubheading, ArticleList } from '@/components/article'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { AuthorBox } from '@/components/author-box'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { DollarSign, ArrowRight, CheckCircle2, AlertTriangle, CreditCard, Banknote } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = postMetadata('adsense-payment-methods')

export default function AdsensePaymentMethodsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <article className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-3 bg-muted/40 px-3 py-1 rounded-md border border-border">
            <DollarSign className="h-3.5 w-3.5" /> Publisher Finance
        </div>
          <h1 className="text-3xl md:text-5xl font-semibold text-foreground mb-4 leading-tight">
            AdSense Payment Methods, Minimum Payout & Withdrawal Guide
        </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Once your blog starts earning, you need to actually get paid. AdSense supports multiple payout methods, but the right choice depends on your country, balance, and tax situation. This guide covers every supported method, the minimum thresholds, and how to fix the most common payment failures.
        </p>
      </div>

        <AuthorBox slug="adsense-payment-methods" />

        <div className="prose prose-sm md:prose-base max-w-none space-y-10 text-foreground leading-relaxed">

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Minimum Payout Thresholds in 2026</h2>
            <p>AdSense pays monthly, but only once your unpaid balance crosses the threshold for your chosen method</p>
            <div className="space-y-3">
              {[
                { method: 'Bank transfer ( EFT / SEPA / local transfer )', threshold: '$100', note: 'The standard option in most countries. Paid straight into your bank account.' },
                { method: 'Wire transfer', threshold: '$100', note: 'Offered in some countries without local bank transfer. Your bank may charge a fee to receive it.' },
                { method: 'Check ( by mail )', threshold: '$100', note: 'Available only in some countries. Slow, and can be hard to cash outside the US.' },
                
                
              ].map((m) => (
                <div key={m.method} className="p-4 rounded-lg border border-border/60 bg-card">
                  <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
                    <h3 className="font-semibold text-sm text-foreground">{m.method}</h3>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">{m.threshold} minimum</span>
                </div>
                  <p className="text-xs text-muted-foreground">{m.note}</p>
              </div>
              ))}
          </div>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">When Does AdSense Actually Pay?</h2>
            <p>
              AdSense runs on a fixed monthly cycle. Earnings from January are finalized around February 3, then paid between February 21 and 26 if you crossed the threshold. The exact date depends on your payment method — EFT payments usually arrive 1–3 days after AdSense issues them, checks take 2–4 weeks by mail.
          </p>
            <p>
              You can view your estimated earnings in real time inside the AdSense dashboard, but these numbers shift until they are finalized on the 3rd of each month. Don’t worry if the final figure is a little lower than the running estimate — deductions for invalid traffic are normal.
          </p>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Choosing the Right Payment Method for Your Country</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { region: 'United States', best: 'EFT ( bank transfer )', why: 'Add your routing and account number in Payments. Checks may also be offered.' },
                { region: 'European Union / UK', best: 'Bank transfer', why: 'Double-check your IBAN and BIC (or UK sort code) when you add the account.' },
                { region: 'India', best: 'Transfer to your Indian bank account', why: 'Ask your bank what it charges for incoming international payments and what paperwork it needs.' },
                
                
                
                
                { region: 'Everywhere else', best: 'Whatever the Payments page offers', why: 'Options differ by country. Add a method before your balance reaches the threshold so the first payment isn’t delayed.' },
              ].map((r) => (
                <div key={r.region} className="p-4 rounded-lg border border-border/60 bg-card">
                  <h3 className="font-semibold text-sm text-foreground mb-1">{r.region}</h3>
                  <p className="text-xs font-semibold text-muted-foreground bg-muted/40 border border-border px-2 py-0.5 rounded-md inline-block mb-2">{r.best}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{r.why}</p>
              </div>
              ))}
          </div>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Common Payment Failures (and How to Fix Them)</h2>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                { problem: 'Payment issued but never arrived', fix: 'Wait 7 business days, then check with your bank using the SWIFT reference. Many banks hold incoming international wires pending compliance review.' },
                { problem: 'Payment on hold', fix: 'A hold usually means something is missing — an unverified address PIN, tax information, or a payment method. The Payments page shows which.' },
                { problem: 'Account disabled with an unpaid balance', fix: 'Appeal if you believe it is a mistake. Even if the account is reinstated, earnings already refunded to advertisers are generally not restored.' },
                { problem: 'Bank rejected the transfer', fix: 'Contact your bank — they often reject incoming payments for AML mismatches. Provide the SWIFT details and ask them to accept the payment.' },
                { problem: 'Currency conversion ate my earnings', fix: 'Open a USD-denominated account if available, or accept the conversion as a cost of doing business. Conversions typically cost 1.5–3.5%.' },
              ].map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span><strong className="text-foreground">{p.problem}:</strong> {p.fix}</span>
              </li>
              ))}
          </ul>
        </section>

          <section className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground">Tax Forms You Cannot Afford to Skip</h2>
            <p>
              Google collects US tax information from every publisher it pays. US publishers submit a W-9; non-US individuals submit a W-8BEN (non-US businesses use a W-8BEN-E). Without valid tax information, Google may withhold US tax from your payments. For most non-US publishers, AdSense earnings are for services performed outside the US and are generally not subject to US withholding once a valid W-8BEN is on file — treaty rates matter mainly for YouTube income. Check your own situation with a tax adviser.
          </p>
            <p>
              Submit your tax form immediately after creating your AdSense account — not when you reach payout. Tax withheld before you submit isn’t simply returned by Google; recovering it means claiming it from the tax authorities, which is slow.
          </p>
        </section>

          <ArticleSection title="Verifying Your Address Before the First Payment">
            <p>
              When your balance reaches the verification threshold (US$10 or the local equivalent), Google mails a PIN to the
              address on your account. Enter it on the Payments page when it arrives. If you don’t enter the PIN within the time
              Google allows, ads can stop showing until you do, so keep an eye on your post. If the letter never arrives, you can
              request a new PIN from the Payments page after waiting a few weeks. Google may also ask you to verify your identity
              before paying you.
            </p>
          </ArticleSection>

          <ArticleSection title="Controlling When You Get Paid">
            <ArticleList>
              <li><strong className="text-foreground">Raise your payment threshold.</strong> If your bank charges a fee for each incoming payment, a higher threshold means fewer, larger payments.</li>
              <li><strong className="text-foreground">Hold payments temporarily.</strong> You can put payments on hold in your payment settings, for example while you change banks.</li>
              <li><strong className="text-foreground">Keep the payee name consistent.</strong> The name on your AdSense account, your bank account, and your tax information should match exactly.</li>
            </ArticleList>
          </ArticleSection>

          <ArticleSection title="Currency and Bank Charges">
            <p>
              AdSense reports earnings in your account currency and converts payments where needed. The amount that lands in your
              account can differ slightly from your AdSense balance because of exchange rates and any fees your bank charges for
              receiving the payment. If the difference looks large, ask your bank for a breakdown of its charges before assuming a
              problem with AdSense.
            </p>
          </ArticleSection>

          <section className="p-8 rounded-lg border border-border text-center my-8 bg-muted/40">
            <h2 className="text-2xl font-semibold text-foreground mb-3">Understand Your Tax Obligations</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
              Tax forms, treaty rates, and country-specific rules — get the full breakdown of what publishers owe and how to claim treaty benefits.
          </p>
            <Link href="/blog/adsense-tax-information-explained">
              <Button size="lg" className="gap-2 rounded-lg">
                Read the Tax Guide <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </section>

      </div>
    </article>

        <Sources slug="adsense-payment-methods" />
      </main>
      <RelatedPosts slug="adsense-payment-methods" />
      <SiteFooter />
  </div>
  )
}
