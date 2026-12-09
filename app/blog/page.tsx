import { pageMetadata } from '@/lib/seo'
import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { POSTS, type PostCategory } from '@/lib/posts'

export const metadata = pageMetadata({
  title: 'AdSense and Monetization Guides',
  description: 'All AdSense Checker AI guides: approval requirements, rejection fixes, policies, payments, SEO, and monetization for publishers.',
  path: '/blog',
})

const CATEGORIES: { name: PostCategory; id: string; blurb: string }[] = [
  { name: 'Approval', id: 'approval', blurb: 'What Google looks for, and how to get ready before you apply.' },
  { name: 'Rejections & Fixes', id: 'rejections', blurb: 'What each rejection message means and how to fix it.' },
  { name: 'Policy & Account', id: 'policy', blurb: 'Staying within the policies, payments, tax, and account security.' },
  { name: 'Monetization', id: 'monetization', blurb: 'Earning more from the traffic you have, with AdSense and beyond.' },
  { name: 'Content & SEO', id: 'content', blurb: 'Writing content that ranks, earns trust, and passes review.' },
  { name: 'Blogging Basics', id: 'basics', blurb: 'Starting a blog and choosing a niche and platform.' },
  { name: 'AI Tools', id: 'ai-tools', blurb: 'Using AI tools without breaking Google’s rules.' },
]

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export default function BlogPage() {
  const groups = CATEGORIES
    .map((c) => ({ ...c, posts: POSTS.filter((p) => p.category === c.name) }))
    .filter((g) => g.posts.length > 0)

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main id="main-content" className="container mx-auto px-6 py-14">
        <header className="max-w-2xl">
          <p className="text-sm text-muted-foreground">{POSTS.length} guides · free to read</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">AdSense and monetization guides</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Practical guides on getting approved, staying within the policies, and earning more from your site.
            New here? Start with the{' '}
            <Link href="/blog/adsense-approval-requirements" className="font-medium text-primary hover:underline">
              approval checklist
            </Link>
            .
          </p>
        </header>

        <nav aria-label="Topics" className="mt-8 flex flex-wrap gap-2">
          {groups.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              className="inline-flex h-9 items-center rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              {g.name}
              <span className="ml-1.5 text-xs tabular-nums text-muted-foreground">{g.posts.length}</span>
            </a>
          ))}
        </nav>

        <div className="mt-12 space-y-14">
          {groups.map((g) => (
            <section key={g.id} id={g.id} className="scroll-mt-32">
              <h2 className="text-xl font-semibold tracking-tight">{g.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{g.blurb}</p>
              <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                {g.posts.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/blog/${p.slug}`}
                      className="group grid gap-1 px-5 py-4 transition-colors hover:bg-muted/60 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-6"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium leading-snug group-hover:text-primary">{p.title}</span>
                        <span className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{p.description}</span>
                      </span>
                      <span className="whitespace-nowrap text-[13px] tabular-nums text-muted-foreground">
                        {formatDate(p.modified)} · {p.readMinutes} min
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-4 rounded-lg border border-border bg-muted/40 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            <span className="font-medium">Not sure where to start?</span>
            <span className="ml-1 text-muted-foreground">The approval checklist covers every requirement in one place.</span>
          </p>
          <Link
            href="/blog/adsense-approval-requirements"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Open the checklist <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
