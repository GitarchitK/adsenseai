import { pageMetadata } from '@/lib/seo'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import { POSTS, type PostCategory } from '@/lib/posts'
import { liveTools } from '@/lib/seo/registry'

export const metadata = pageMetadata({
  title: 'Sitemap',
  description: 'Every page and guide published on AdSense Checker AI, grouped by topic.',
  path: '/sitemap',
})

const CATEGORY_ORDER: PostCategory[] = [
  'Approval', 'Rejections & Fixes', 'Policy & Account', 'Monetization', 'Content & SEO', 'Blogging Basics', 'AI Tools',
]

const sections = [
  {
    title: 'Main Pages',
    links: [
      { href: '/',        label: 'Home',      desc: 'Featured guides and publisher insights' },
      { href: '/blog',    label: 'All Guides', desc: 'Every article, newest first' },
      { href: '/about',   label: 'About Us',  desc: 'Who writes this blog and why' },
      { href: '/contact', label: 'Contact',   desc: 'Get in touch with the editor' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/privacy',    label: 'Privacy Policy',   desc: 'How we collect and use your data' },
      { href: '/terms',      label: 'Terms of Service', desc: 'Terms and conditions of use' },
      { href: '/pricing',    label: 'Pricing',          desc: 'Full audit reports and the 30-day pass' },
      { href: '/refund-policy', label: 'Refund and Cancellation Policy', desc: 'When and how refunds are made' },
      { href: '/shipping-policy', label: 'Shipping and Delivery Policy', desc: 'How paid reports are delivered' },
      { href: '/disclaimer', label: 'Disclaimer',       desc: 'Editorial and affiliation disclaimer' },
    ],
  },
  {
    title: 'SEO Tools',
    links: [
      { href: '/tools', label: 'All SEO tools', desc: 'Every free tool, grouped by category' },
      ...liveTools().map((t) => ({ href: `/tools/${t.slug}`, label: t.name, desc: t.tagline })),
    ],
  },
  ...CATEGORY_ORDER.map((category) => ({
    title: category,
    links: POSTS.filter((p) => p.category === category).map((p) => ({
      href: `/blog/${p.slug}`,
      label: p.title,
      desc: `${p.readMinutes} min read`,
    })),
  })),
]

export default function SitemapPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
      <div className="container mx-auto px-6 py-16 max-w-4xl">
        <div className="mb-10">
          <h1 className="text-3xl font-semibold text-foreground mb-2">Sitemap</h1>
          <p className="text-sm text-muted-foreground">All pages on AdSense Checker AI</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {sections.map(({ title, links }) => (
            <div key={title}>
              <h2 className="text-xs font-semibold text-primary mb-4">{title}</h2>
              <div className="space-y-2">
                {links.map(({ href, label, desc }) => (
                  <Link key={href} href={href} className="flex items-center gap-3 p-3 rounded-lg border border-border/60 bg-card hover:border-foreground/20 transition-colors group">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground">{label}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      </main>
      <SiteFooter />
    </div>
  )
}
