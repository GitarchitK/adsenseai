import Link from 'next/link'

const footerLinks = {
  'Approval and policy': [
    { href: '/blog/adsense-approval-requirements', label: 'Approval checklist' },
    { href: '/blog/adsense-low-value-content-fix', label: 'Fix low value content' },
    { href: '/blog/why-adsense-keeps-rejecting-my-site', label: 'Why AdSense rejects sites' },
    { href: '/blog/thin-content-guide', label: 'Thin content guide' },
    { href: '/blog', label: 'All guides' },
  ],
  'Free SEO tools': [
    { href: '/tools/seo-audit', label: 'Full SEO audit' },
    { href: '/tools/adsense-readiness', label: 'AdSense readiness' },
    { href: '/tools/content-quality', label: 'Content quality' },
    { href: '/tools/page-speed', label: 'Page speed' },
    { href: '/tools', label: 'All tools' },
  ],
  Monetization: [
    { href: '/blog/adsense-high-cpc-niches-2026', label: 'High CPC niches 2026' },
    { href: '/blog/how-to-increase-adsense-cpc-rpm', label: 'Increase CPC and RPM' },
    { href: '/blog/adsense-vs-ezoic-vs-mediavine', label: 'AdSense vs Ezoic vs Mediavine' },
    { href: '/blog/website-monetization-strategies', label: 'Monetization strategies' },
  ],
  'Google resources': [
    { href: 'https://support.google.com/adsense/?hl=en#topic=16344192', label: 'AdSense Help Center' },
    { href: 'https://support.google.com/adsense/answer/48182?hl=en', label: 'Program policies' },
    { href: 'https://support.google.com/adsense/answer/9724?hl=en', label: 'AdSense eligibility' },
    { href: 'https://support.google.com/adsense/answer/1346295?hl=en', label: 'Ad placement policies' },
  ],
  'About this site': [
    { href: '/about', label: 'About us' },
    { href: '/contact', label: 'Contact' },
    { href: '/sitemap', label: 'Sitemap' },
    { href: '/privacy', label: 'Privacy policy' },
    { href: '/terms', label: 'Terms of service' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/refund-policy', label: 'Refunds and cancellations' },
    { href: '/shipping-policy', label: 'Delivery policy' },
    { href: '/disclaimer', label: 'Disclaimer' },
  ],
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-muted/40">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <img src="/icon.svg" alt="" className="h-7 w-7 rounded-md" width="28" height="28" loading="lazy" />
              <span className="text-[15px] font-semibold tracking-tight text-foreground">AdSense Checker AI</span>
            </Link>
            <p className="mt-3 max-w-[16rem] text-sm leading-relaxed text-muted-foreground">
              Independent guides on AdSense approval and monetization, published by Navroll Studio.
            </p>
          </div>

          {Object.entries(footerLinks).map(([section, links]) => (
            <div key={section}>
              <p className="text-sm font-medium text-foreground">{section}</p>
              <ul className="mt-3 space-y-2">
                {links.map(({ href, label }) => {
                  const isExternal = href.startsWith('http')
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                      >
                        {label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 space-y-2 border-t border-border pt-6 text-[13px] text-muted-foreground">
          <p>© {new Date().getFullYear()} AdSense Checker AI by Navroll Studio.</p>
          <p>
            This site uses Google AdSense. Google uses cookies to serve ads based on your prior visits.{' '}
            <Link href="/privacy" className="underline hover:text-foreground">Learn more</Link>. AdSense Checker AI is an
            independent publication and is not affiliated with Google LLC.
          </p>
        </div>
      </div>
    </footer>
  )
}
