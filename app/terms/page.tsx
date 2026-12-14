import { pageMetadata } from '@/lib/seo'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import type { Metadata } from 'next'

export const metadata = pageMetadata({
  title: 'Terms of Service',
  description: 'The terms for using AdSense Checker AI: its guides, free SEO tools and paid audit reports.',
  path: '/terms',
})

export default function TermsPage() {
  const updated = 'December 13, 2026'
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
      <div className="container mx-auto px-6 py-16 max-w-3xl">
        <div className="mb-10">
          <h1 className="text-3xl font-semibold text-foreground mb-2">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">Last updated: {updated}</p>
        </div>

        <div className="space-y-8 text-foreground">
          {[
            {
              title: '1. Acceptance of Terms',
              content: 'By accessing or using the AdSense Checker AI website and its tools ("the Service"), you agree to these Terms of Service. If you do not agree, do not use the Service. The Service is run by Navroll Studio, Bangalore, Karnataka, India.',
            },
            {
              title: '2. Description of Service',
              content: 'AdSense Checker AI publishes free guides on Google AdSense and website monetization, and offers SEO tools that scan public web pages. Most tools are free. Full site audit reports can be unlocked for a fee, as described in Section 5.',
            },
            {
              title: '3. Accounts',
              content: 'You can read the guides and use the free tools without an account. To buy a report or pass you must sign in with Google or an email link. You are responsible for activity on your account and for keeping access to your email secure. We may suspend accounts used to break these Terms.',
            },
            {
              title: '4. Acceptable Use',
              content: `You agree not to:
• Republish our articles in full without permission
• Attempt to disrupt or overload the website
• Use our tools to scan websites in a way that harms them, or to get around their access restrictions
• Scrape the Service with automated tools in a way that degrades it for other readers
• Interfere with the ads displayed on the Service, including generating invalid clicks
• Resell or share paid reports or passes as a service to others without our permission`,
            },
            {
              title: '5. Prices and Payment',
              content: `The guides and single-page SEO tools are free. Paid options:
• Single report: one full site audit report, unlocked for the price shown on the pricing page (currently ₹29).
• 30-day pass: full reports and pass features for 30 days from purchase, for a single payment (currently ₹299). It does not renew automatically. It includes up to 30 full audit reports per 30 days under fair use.

Prices are in Indian rupees and include all applicable taxes. Payments are processed by Razorpay; their terms also apply to the payment. We may change prices for future purchases; a change never affects something you have already bought.`,
            },
            {
              title: '6. Delivery, Cancellation and Refunds',
              content: 'Paid reports and passes are digital and delivered immediately after payment, as described in our Delivery Policy (/shipping-policy). Nothing renews automatically, so there is nothing to cancel. Refunds are covered by our Refund and Cancellation Policy (/refund-policy).',
            },
            {
              title: '7. Audit Results',
              content: 'Audit reports are produced automatically from public pages, and some sections are written by AI. They are guidance, not a guarantee, and may contain mistakes. We do not promise any search ranking, traffic or AdSense approval outcome. Unlocked reports are kept for 12 months.',
            },
            {
              title: '8. Links to Other Websites',
              content: 'Our Service may contain links to third-party websites or services that we do not own or control. We are not responsible for their content, privacy policies or practices, or for any loss caused by using them.',
            },
            {
              title: '9. Disclaimer of Warranties',
              content: 'AdSense Checker AI provides general information based on Google\'s published policies and our own experience. We do not guarantee AdSense approval. Google\'s approval decisions are made solely by Google and are subject to their policies, which may change at any time.',
            },
            {
              title: '10. Limitation of Liability',
              content: 'To the maximum extent permitted by law, AdSense Checker AI shall not be liable for any indirect, incidental, or consequential damages arising from your use of the Service, including AdSense rejection or loss of revenue. Our total liability for any claim about a paid purchase is limited to the amount you paid for it.',
            },
            {
              title: '11. Intellectual Property',
              content: 'The articles, graphics, tools and design of AdSense Checker AI are our intellectual property. You may quote short excerpts with a link back to the original article. Reports you unlock are yours to use for your own websites and clients.',
            },
            {
              title: '12. Termination',
              content: 'We may block access to the Service, or close an account, for anyone who violates these Terms. If we close your account without a breach on your part, we will refund the unused part of an active pass.',
            },
            {
              title: '13. Governing Law',
              content: 'These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in Bangalore, Karnataka.',
            },
            {
              title: '14. Contact',
              content: 'For questions about these Terms, contact us at legal@adsensechecker.in. For help with a purchase, contact support@adsensechecker.in.',
            },
          ].map(({ title, content }) => (
            <div key={title}>
              <h2 className="text-lg font-semibold text-foreground mb-3">{title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{content}</p>
            </div>
          ))}
        </div>
      </div>
      </main>
      <SiteFooter />
    </div>
  )
}
