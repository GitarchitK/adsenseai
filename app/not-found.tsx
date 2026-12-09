import Link from 'next/link'
import type { Metadata } from 'next'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { POSTS } from '@/lib/posts'

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
}

const SUGGESTED = ['adsense-approval-requirements', 'adsense-low-value-content-fix', 'why-adsense-keeps-rejecting-my-site']

export default function NotFound() {
  const suggestions = SUGGESTED.map((slug) => POSTS.find((p) => p.slug === slug)).filter((p) => p !== undefined)
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="container mx-auto max-w-2xl px-6 py-20">
        <p className="text-sm text-muted-foreground">Error 404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">We couldn’t find that page</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          It may have moved or been merged into another guide. Try one of these, or browse every guide.
        </p>
        <ul className="mt-8 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {suggestions.map((p) => (
            <li key={p.slug}>
              <Link href={`/blog/${p.slug}`} className="block px-5 py-4 font-medium transition-colors hover:bg-muted/60 hover:text-primary">
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/blog" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
            Browse all guides
          </Link>
          <Link href="/" className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium transition-colors hover:bg-muted">
            Go to the homepage
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
