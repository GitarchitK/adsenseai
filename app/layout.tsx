import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import Script from 'next/script'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  metadataBase: new URL('https://www.adsensechecker.in'),
  title: {
    default: 'AdSense Approval & Monetization Blog — AdSense Checker AI',
    template: '%s | AdSense Checker AI',
  },
  description: 'Independent publisher blog covering Google AdSense approval, low value content fixes, high CPC niches, E-E-A-T, and website monetization strategies.',
  keywords: [
    'adsense approval',
    'adsense guides',
    'adsense low value content fix',
    'high cpc niches',
    'website monetization',
    'adsense policy',
    'publisher blog',
  ],
  authors: [{ name: 'Archit Karmakar', url: 'https://www.adsensechecker.in/about' }],
  creator: 'Archit Karmakar',
  publisher: 'AdSense Checker AI',
  category: 'technology',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'AdSense Checker AI',
    title: 'AdSense Approval & Monetization Blog — AdSense Checker AI',
    description: 'Independent publisher blog covering Google AdSense approval, low value content fixes, and monetization strategies.',
    url: 'https://www.adsensechecker.in',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'AdSense Checker AI Publisher Blog' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AdSense Approval & Monetization Blog',
    description: 'Independent publisher blog on Google AdSense approval and monetization.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/icon.svg',   type: 'image/svg+xml' },
      { url: '/icon.svg',   sizes: '32x32',  type: 'image/svg+xml' },
      { url: '/icon.svg',   sizes: '16x16',  type: 'image/svg+xml' },
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/icon.svg',
    apple:    '/apple-icon.png',
  },
  verification: {
    other: {
      'msvalidate.01': '29C7545485F5ABB5BD2957F43DD88E7B',
      'google-adsense-account': 'ca-pub-8903097794149189',
    },
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#11131c' },
  ],
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://www.adsensechecker.in/#website',
      url: 'https://www.adsensechecker.in',
      name: 'AdSense Checker AI',
      description: 'Independent publisher blog covering Google AdSense approval and website monetization.',
      inLanguage: 'en',
    },
    {
      '@type': 'Organization',
      '@id': 'https://www.adsensechecker.in/#org',
      name: 'Navroll Studio',
      alternateName: 'AdSense Checker AI',
      url: 'https://www.adsensechecker.in',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.adsensechecker.in/icon-512.png',
        width: 512,
        height: 512,
      },
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        url: 'https://www.adsensechecker.in/contact',
      },
    },
    {
      '@type': 'Blog',
      '@id': 'https://www.adsensechecker.in/#blog',
      url: 'https://www.adsensechecker.in/blog',
      name: 'AdSense Approval & Monetization Blog',
      description: 'Publisher guides on Google AdSense approval, low value content fixes, and website monetization.',
      publisher: { '@id': 'https://www.adsensechecker.in/#org' },
      inLanguage: 'en',
    },
  ],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head suppressHydrationWarning>
        {/* AdSense: rendered in the server HTML so Google's site review can find it */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8903097794149189"
          crossOrigin="anonymous"
        />
        <link rel="alternate" type="application/rss+xml" title="AdSense Checker AI guides" href="/feed.xml" />
        <link rel="dns-prefetch" href="https://www.google-analytics.com" />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body suppressHydrationWarning className={`${geist.variable} ${geistMono.variable} font-sans antialiased`}>
        <Script
          id="gtm-script"
          src="https://www.googletagmanager.com/gtag/js?id=G-RLS9PPGJ6W"
          strategy="lazyOnload"
        />
        <Script id="gtag-init" strategy="lazyOnload">
          {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-RLS9PPGJ6W');`}
        </Script>

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          {children}
        </ThemeProvider>
        {/* Vercel Web Analytics only exists on Vercel; elsewhere its script 404s */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  )
}
