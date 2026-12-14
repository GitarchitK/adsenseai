import Link from 'next/link'
import { LegalPage } from '@/components/legal-page'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({
  title: 'Shipping and Delivery Policy',
  description: 'How AdSense Checker AI delivers paid audit reports and passes: digitally, straight after payment, with nothing shipped.',
  path: '/shipping-policy',
})

export default function ShippingPolicyPage() {
  return (
    <LegalPage
      title="Shipping and Delivery Policy"
      updated="December 13, 2026"
      sections={[
        {
          title: 'Digital delivery only',
          content: <p>Everything we sell is a digital service delivered on this website. Nothing is shipped, and there are no delivery charges.</p>,
        },
        {
          title: 'When you get access',
          content: (
            <>
              <p>Access starts immediately after your payment succeeds:</p>
              <ul>
                <li>a single report is unlocked on its report page;</li>
                <li>a 30-day pass becomes active on your account straight away.</li>
              </ul>
              <p>
                Both appear on your <Link href="/account">account page</Link>, and a receipt is emailed to the address you signed in with.
              </p>
            </>
          ),
        },
        {
          title: 'If you don’t get access',
          content: (
            <p>
              Payments occasionally take a few minutes to confirm. If your report or pass isn’t available within 1 hour of paying, email{' '}
              <a href="mailto:support@adsensechecker.in">support@adsensechecker.in</a> with your payment ID. We’ll either deliver it or refund you, as set out in our{' '}
              <Link href="/refund-policy">refund policy</Link>.
            </p>
          ),
        },
        {
          title: 'Where we serve',
          content: <p>The service is available online worldwide. Prices are charged in Indian rupees.</p>,
        },
      ]}
    />
  )
}
