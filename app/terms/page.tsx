import { pageMetadata } from '@/lib/seo'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import type { Metadata } from 'next'

export const metadata = pageMetadata({
  title: 'Terms of Service',
  description: 'The terms for using the AdSense Checker AI website and its free guides on AdSense approval and website monetization.',
  path: '/terms',
})

export default function TermsPage() {
  const updated = 'December 10, 2026'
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
              content: 'By accessing or using the AdSense Checker AI website ("the Service"), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service.',
            },
            {
              title: '2. Description of Service',
              content: 'AdSense Checker AI is a free publisher blog with guides and checklists that help publishers prepare their sites for Google AdSense and other monetization programs.',
            },
            {
              title: '3. No Accounts',
              content: 'The Service does not offer user accounts. You can read every page without signing in or providing personal information.',
            },
            {
              title: '4. Acceptable Use',
              content: `You agree not to:
• Republish our articles in full without permission
• Attempt to disrupt or overload the website
• Scrape the Service with automated tools in a way that degrades it for other readers
• Interfere with the ads displayed on the Service, including generating invalid clicks`,
            },
            {
              title: '5. Cost',
              content: 'AdSense Checker AI is free to read. The site is supported by advertising.',
            },
            {
              title: '6. Links to Other Websites',
              content: 'Our Service may contain links to third-party web sites or services that are not owned or controlled by AdSense Checker AI. We have no control over, and assume no responsibility for, the content, privacy policies, or practices of any third party web sites or services. You further acknowledge and agree that we shall not be responsible or liable, directly or indirectly, for any damage or loss caused or alleged to be caused by or in connection with the use of or reliance on any such content, goods or services available on or through any such web sites or services.',
            },
            {
              title: '7. Disclaimer of Warranties',
              content: 'AdSense Checker AI provides general information based on Google\'s published policies and our own experience. We do not guarantee AdSense approval. Google\'s approval decisions are made solely by Google and are subject to their policies, which may change at any time.',
            },
            {
              title: '8. Limitation of Liability',
              content: 'To the maximum extent permitted by law, AdSense Checker AI shall not be liable for any indirect, incidental, or consequential damages arising from your use of the Service, including but not limited to AdSense rejection or loss of revenue.',
            },
            {
              title: '9. Intellectual Property',
              content: 'The articles, graphics, and design of AdSense Checker AI are our intellectual property. You may quote short excerpts with a link back to the original article.',
            },
            {
              title: '10. Termination',
              content: 'We may block access to the Service for anyone who violates these Terms.',
            },
            {
              title: '11. Governing Law',
              content: 'These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in India.',
            },
            {
              title: '12. Contact',
              content: 'For questions about these Terms, contact us at: legal@adsensechecker.in',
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
