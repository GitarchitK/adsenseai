import Link from 'next/link'
import { LegalPage } from '@/components/legal-page'
import { pageMetadata } from '@/lib/seo'
import { PASS_DAYS, PRODUCTS, formatInr } from '@/lib/payments/products'

export const metadata = pageMetadata({
  title: 'Refund and Cancellation Policy',
  description: 'When you can get a refund for an AdSense Checker AI audit report or 30-day pass, how to ask for one, and how long it takes.',
  path: '/refund-policy',
})

const REPORT = formatInr(PRODUCTS.report.amount)
const PASS = formatInr(PRODUCTS.pass.amount)

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund and Cancellation Policy"
      updated="December 13, 2026"
      intro="Our paid reports are digital and delivered instantly. Every audit can be run and previewed free before you pay, so you can see what you’ll get first. If something goes wrong on our side, we’ll put it right or refund you."
      sections={[
        {
          title: `Single reports (${REPORT})`,
          content: (
            <>
              <p>You can get a full refund if:</p>
              <ul>
                <li>the report doesn’t unlock after your payment, and we can’t fix it within 48 hours;</li>
                <li>you were charged more than once for the same report;</li>
                <li>the report is substantially incomplete because of a fault on our side.</li>
              </ul>
              <p>Because the report is delivered as soon as you pay, other refunds are at our discretion.</p>
            </>
          ),
        },
        {
          title: `${PASS_DAYS}-day pass (${PASS})`,
          content: (
            <>
              <p>
                You can get a full refund within 7 days of buying the pass if you haven’t yet unlocked a full report with it. The same fault and duplicate-charge cases as single
                reports also apply.
              </p>
              <p>After a report has been unlocked with the pass, or after 7 days, the pass isn’t refundable, but you keep access until it ends.</p>
            </>
          ),
        },
        {
          title: 'Cancellation',
          content: (
            <p>
              Nothing we sell renews automatically. A pass ends by itself after {PASS_DAYS} days, so there is no subscription to cancel and you will never be charged again unless
              you choose to buy. You can ask us to delete your account at any time.
            </p>
          ),
        },
        {
          title: 'How to ask for a refund',
          content: (
            <>
              <p>
                Email <a href="mailto:support@adsensechecker.in">support@adsensechecker.in</a> from the address you signed in with, and include the payment ID from your receipt
                or <Link href="/account">account page</Link>. We reply within 2 working days.
              </p>
              <p>
                Approved refunds are sent to your original payment method through Razorpay. They usually reach you within 5 to 7 working days, depending on your bank. When a
                payment is refunded, the report or pass it paid for is removed from your account.
              </p>
            </>
          ),
        },
        {
          title: 'Contact',
          content: (
            <p>
              Navroll Studio, Bangalore, Karnataka, India. Email <a href="mailto:support@adsensechecker.in">support@adsensechecker.in</a>, or use the{' '}
              <Link href="/contact">contact page</Link>.
            </p>
          ),
        },
      ]}
    />
  )
}
