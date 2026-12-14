import { pageMetadata } from '@/lib/seo'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import type { Metadata } from 'next'

export const metadata = pageMetadata({
  title: 'Privacy Policy',
  description: 'How AdSense Checker AI collects and uses data, including Google AdSense advertising cookies, analytics, and your opt-out choices.',
  path: '/privacy',
})

export default function PrivacyPage() {
  const updated = 'December 13, 2026'
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
      <div className="container mx-auto px-6 py-16 max-w-3xl">
        <div className="mb-10">
          <h1 className="text-3xl font-semibold text-foreground mb-2">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: {updated}</p>
          <p className="text-sm text-muted-foreground mt-2">This Privacy Policy applies to <strong>AdSense Checker AI</strong>, an independent publisher blog operated at <strong>www.adsensechecker.in</strong> by Navroll Studio.</p>
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-foreground">
          {[
            {
              title: '1. Information We Collect',
              content: `When you visit AdSense Checker AI, we may collect:
• Usage data: anonymous page views, referrer, and device/browser information.
• Contact data: if you email us or submit the contact form, the name, email, and message you provide.
• SEO tool data: the web addresses you scan and the reports we generate from those public pages.
• Account data: if you sign in, your email address and name from Google or the email you use for a sign-in link.
• Payment records: for purchases, the product, amount, date and Razorpay order and payment IDs. Card, UPI and bank details are handled by Razorpay; we never see or store them.
• Cookies: as described in Section 3.

You don't need an account to read articles or use the free tools. An account is needed only to buy a report or pass.`,
            },
            {
              title: '2. How We Use Your Information',
              content: `We use the limited information we collect to:
• Publish and improve our editorial content
• Respond to inquiries sent via the contact form or email
• Run the SEO tools and audits you request, and keep the reports you unlock
• Provide your account, process payments, send receipts and, if you turn them on, audit alert emails
• Monitor site performance and prevent abuse
• Comply with legal obligations`,
            },
            {
              title: '3. Cookies & Tracking',
              content: `We use the following cookies and tracking technologies:
• Google Analytics (Google LLC), which uses cookies to measure page views, traffic sources, and how visitors use the site. Google Analytics reports are aggregated; we do not use them to identify you. You can opt out with the Google Analytics Opt-out Browser Add-on: https://tools.google.com/dlpage/gaoptout
• Vercel Web Analytics for anonymous, cookie-free usage statistics
• A sign-in cookie (__session), set only if you sign in, which keeps you signed in for up to 14 days. It is strictly necessary for your account and is not used for tracking.
• Google AdSense cookies: This website uses Google AdSense, a web advertising service provided by Google LLC. Google AdSense uses cookies to serve ads based on your prior visits to this website or other websites. You may opt out of personalized advertising by visiting Google's Ads Settings at https://www.google.com/settings/ads`,
            },
            {
              title: '4. Google AdSense & Third-Party Advertising',
              content: `This website uses Google AdSense to display advertisements. Google AdSense is a service provided by Google LLC ("Google").

Google uses cookies (including the DoubleClick cookie) to serve ads based on your prior visits to this website and other websites on the internet.

You may opt out of personalized advertising by:
• Visiting Google's Ads Settings: https://www.google.com/settings/ads
• Visiting the Network Advertising Initiative opt-out page: http://www.networkadvertising.org/managing/opt_out.asp

Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to our website. Google's use of advertising cookies enables it and its partners to serve ads based on your visit to our site and/or other sites on the internet.

You can also opt out of some third-party vendors' use of cookies for personalized advertising at https://www.aboutads.info/choices.

To learn how Google uses information from sites that use its services, visit: https://policies.google.com/technologies/partner-sites`,
            },
            {
              title: '5. Data Sharing',
              content: `We do not sell your personal data. We share data only with:
• Our hosting provider, which processes standard server logs (see Section 8)
• Google Analytics — audience measurement (see Section 3)
• Vercel Web Analytics — anonymous usage statistics
• Google AdSense — advertising (see Section 4)
• Google Firebase — sign-in and storage of account, purchase and report records
• Razorpay — payment processing for purchases (razorpay.com/privacy)
• Resend — sending receipts and account emails
• OpenAI — the text of public pages you ask us to analyse, for AI summaries and suggestions; never your account or payment details
• Upstash — temporary storage of audit progress and reports

We do not share your data with anyone else, except where required by law.`,
            },
            {
              title: '6. Data Retention',
              content: `We retain messages you send us for as long as needed to respond and maintain records. Free audit reports are kept for 30 days and unlocked reports for 12 months. Account data is kept while your account exists. Payment records are kept for 8 years, as Indian tax and accounting law requires, even if you delete your account. You may request deletion of your account or any data you submitted at any time by contacting privacy@adsensechecker.in.`,
            },
            {
              title: '7. Your Rights',
              content: `You have the right to:
• Access the personal data we hold about you
• Request correction of inaccurate data
• Request deletion of any data you submitted
• Opt out of personalized advertising (see Section 4)

Contact us at privacy@adsensechecker.in to exercise these rights.`,
            },
            {
              title: '8. Log Files',
              content: `Like many other websites, AdSense Checker AI makes use of log files. The information inside the log files includes internet protocol (IP) addresses, type of browser, Internet Service Provider (ISP), date/time stamp, referring/exit pages, and number of clicks to analyze trends and administer the site. IP addresses are not linked to any information that is personally identifiable.`,
            },
            {
              title: '9. CCPA Privacy Rights',
              content: `Under the CCPA, California consumers have the right to request that a business disclose the categories and specific pieces of personal data it has collected, and to request deletion of that data. To exercise these rights, please contact us at privacy@adsensechecker.in.`,
            },
            {
              title: '10. GDPR Data Protection Rights',
              content: `If you are in the EU/EEA, you have the right to access, rectify, erase, restrict processing of, object to processing of, and port your personal data. Contact us at privacy@adsensechecker.in to exercise these rights.`,
            },
            {
              title: "11. Children's Privacy",
              content: "AdSense Checker AI is not directed at children under 13 years of age. We do not knowingly collect personal information from children under 13.",
            },
            {
              title: '12. Security',
              content: 'We use industry-standard security measures including HTTPS encryption. However, no system is 100% secure.',
            },
            {
              title: '13. Changes to This Policy',
              content: 'We may update this Privacy Policy from time to time. The "Last updated" date at the top of this page indicates when this policy was last revised.',
            },
            {
              title: '14. Contact Us',
              content: `For privacy-related questions, contact us at:
Email: privacy@adsensechecker.in
Website: www.adsensechecker.in/contact
Company: Navroll Studio
Address: Bangalore, Karnataka, India`,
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
