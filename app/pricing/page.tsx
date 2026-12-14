import Link from 'next/link'
import { Check, Minus } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { Button } from '@/components/ui/button'
import { BuyButton } from '@/components/payments/buy-button'
import { pageMetadata } from '@/lib/seo'
import { MAX_PAGES } from '@/lib/seo/audit'
import { queueConfigured } from '@/lib/seo/queue'
import { MAX_SITES } from '@/lib/payments/sites'
import { PASS_AUDITS, PASS_DAYS, PASS_MAX_PAGES, PRODUCTS, formatInr } from '@/lib/payments/products'

export const metadata = pageMetadata({
  title: 'Pricing: full SEO audit reports',
  description: `Run a full site SEO audit free and see a preview. Unlock the full report for ${formatInr(PRODUCTS.report.amount)}, or get ${PASS_DAYS} days of full reports for ${formatInr(PRODUCTS.pass.amount)}, with no auto-renewal.`,
  path: '/pricing',
})

const REPORT = formatInr(PRODUCTS.report.amount)
const PASS = formatInr(PRODUCTS.pass.amount)
const n = (v: number) => v.toLocaleString('en-IN')
// Weekly re-audits need the server queue; don't offer them until it's set up.
const WEEKLY = queueConfigured()

type Cell = boolean | string
const ROWS: [string, Cell, Cell, Cell][] = [
  ['Overall score, category scores and summary', true, true, true],
  ['Site overview: pages, click depth, status codes', true, true, true],
  ['Top 3 problems to fix first, with fixes', true, true, true],
  ['Every finding, with every affected page', 'Counts only', true, true],
  ['Page explorer, CSV export and PDF', false, true, true],
  ['AI action plan and AI review of key pages', false, true, true],
  ['Advanced checks: speed by page type, images, external links, structured data, sections', false, true, true],
  ['Pages scanned per audit', `Up to ${n(MAX_PAGES)}`, `Up to ${n(MAX_PAGES)}`, `Up to ${n(PASS_MAX_PAGES)}`],
  ...(WEEKLY ? ([['Weekly re-audits of saved sites, with email alerts', false, false, true]] as [string, Cell, Cell, Cell][]) : []),
  ['Report history and comparison with your last audit', false, false, true],
]

const FAQ: [string, React.ReactNode][] = [
  ['Does the pass renew automatically?', `No. The pass is a single payment for ${PASS_DAYS} days and ends on its own. If you buy another while it’s active, the new ${PASS_DAYS} days and ${PASS_AUDITS} audits are added on top.`],
  ['What does “fair use” mean for the pass?', `The pass includes up to ${PASS_AUDITS} full audit reports per ${PASS_DAYS} days. After that you can still run audits and see previews, or unlock individual reports for ${REPORT}.`],
  ['How do I pay?', 'Through Razorpay, with UPI, debit or credit cards, net banking or wallets. We never see or store your card or bank details.'],
  ['Do I need an account?', 'Running an audit and seeing the preview needs no account. To pay, sign in with Google or an email link, so your reports and receipts stay in one place.'],
  ['How long can I see an unlocked report?', 'Unlocked reports stay in your account for 12 months. You can download the CSV or PDF at any time.'],
  [
    'Can I get a refund?',
    <>
      Yes, in the cases set out in our <Link href="/refund-policy" className="underline underline-offset-4">refund policy</Link>, for example if a report fails to generate or you were charged twice.
    </>,
  ],
  ['Are taxes included?', 'Yes. Prices are in Indian rupees and include all applicable taxes.'],
]

function Mark({ value }: { value: Cell }) {
  if (value === true) return <Check className="mx-auto size-4 text-foreground" aria-label="Included" />
  if (value === false) return <Minus className="mx-auto size-4 text-muted-foreground/60" aria-label="Not included" />
  return <span className="text-muted-foreground">{value}</span>
}

function Plan({ name, price, per, points, children }: { name: string; price: string; per: string; points: string[]; children: React.ReactNode }) {
  return (
    <section aria-label={name} className="flex flex-col rounded-lg border border-border p-6">
      <h2 className="text-base font-semibold text-foreground">{name}</h2>
      <p className="mt-3 flex items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-tight text-foreground">{price}</span>
        <span className="text-sm text-muted-foreground">{per}</span>
      </p>
      <ul className="mt-5 flex-1 space-y-2 text-sm text-muted-foreground">
        {points.map((p) => (
          <li key={p} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
            {p}
          </li>
        ))}
      </ul>
      <div className="mt-6">{children}</div>
    </section>
  )
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content" className="mx-auto max-w-5xl px-5 pb-20 pt-10 sm:px-8">
        <p className="text-sm text-muted-foreground">
          <Link href="/tools" className="hover:text-foreground">SEO tools</Link> / Pricing
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Pricing</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Every full site audit is free to run, with a preview of the results. Pay only when you want the complete report. All the single-page SEO tools stay free.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Plan
            name="Single report"
            price={REPORT}
            per="per report"
            points={[`Every finding for one audit of up to ${n(MAX_PAGES)} pages`, 'Page explorer, CSV export and PDF', 'AI action plan and advanced checks', 'Kept in your account for 12 months']}
          >
            <Button asChild variant="outline" className="h-10 w-full">
              <Link href="/tools/seo-audit">Run a free audit</Link>
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">Unlock it from the report page once the audit finishes.</p>
          </Plan>
          <Plan
            name={`${PASS_DAYS}-day pass`}
            price={PASS}
            per={`one payment for ${PASS_DAYS} days`}
            points={[`Up to ${PASS_AUDITS} full reports, sites up to ${n(PASS_MAX_PAGES)} pages`, ...(WEEKLY ? [`Weekly audits of up to ${MAX_SITES} saved sites, with email alerts`] : []), 'Report history and comparison with your last audit', 'No auto-renewal, nothing to cancel']}
          >
            <BuyButton product="pass" className="h-10 w-full">Buy the {PASS_DAYS}-day pass</BuyButton>
          </Plan>
        </div>

        <section aria-labelledby="compare-heading" className="mt-16">
          <h2 id="compare-heading" className="mb-4 text-lg font-semibold text-foreground">What each option includes</h2>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left font-medium"><span className="sr-only">Feature</span></th>
                  <th scope="col" className="w-32 px-4 py-2.5 text-center font-medium">Free preview</th>
                  <th scope="col" className="w-32 px-4 py-2.5 text-center font-medium">{REPORT} report</th>
                  <th scope="col" className="w-32 px-4 py-2.5 text-center font-medium">{PASS_DAYS}-day pass</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ROWS.map(([label, ...cells]) => (
                  <tr key={label}>
                    <th scope="row" className="px-4 py-2.5 text-left font-normal text-foreground">{label}</th>
                    {cells.map((c, i) => (
                      <td key={i} className="px-4 py-2.5 text-center">
                        <Mark value={c} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="faq-heading" className="mt-16 max-w-3xl">
          <h2 id="faq-heading" className="mb-4 text-lg font-semibold text-foreground">Questions</h2>
          <dl className="divide-y divide-border border-y border-border">
            {FAQ.map(([q, a]) => (
              <div key={q} className="py-4">
                <dt className="font-medium text-foreground">{q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="mt-10 text-xs text-muted-foreground">
          Prices in Indian rupees, inclusive of all taxes. Payments are processed by Razorpay. See our{' '}
          <Link href="/terms" className="underline underline-offset-4">terms</Link>, <Link href="/refund-policy" className="underline underline-offset-4">refund and cancellation policy</Link> and{' '}
          <Link href="/shipping-policy" className="underline underline-offset-4">delivery policy</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
