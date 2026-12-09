import Link from 'next/link'
import { Calendar } from 'lucide-react'
import { POSTS } from '@/lib/posts'
import { articleJsonLd } from '@/lib/seo'

interface AuthorBoxProps {
  /** The post's slug; dates and read time come from lib/posts.ts. */
  slug: string
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  })
}

export function AuthorBox({ slug }: AuthorBoxProps) {
  const post = POSTS.find((p) => p.slug === slug)
  if (!post) throw new Error(`AuthorBox: no entry for "${slug}" in lib/posts.ts`)

  return (
    <div className="my-8 rounded-lg border border-border bg-card p-5">
      {/* Article + breadcrumb structured data for this post */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(slug)) }} />
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border/50 mb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-foreground" aria-hidden="true">
            AK
          </div>
          <div>
            <Link href="/about" className="font-semibold text-foreground text-sm sm:text-base hover:text-primary transition-colors">
              Archit Karmakar
            </Link>
            <p className="text-xs text-muted-foreground">Founder &amp; Editor, Navroll Studio</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground shrink-0">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Updated <time dateTime={post.modified}>{formatDate(post.modified)}</time></span>
          </div>
          <span>Published <time dateTime={post.published}>{formatDate(post.published)}</time></span>
          <span>{post.readMinutes} min read</span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Written and checked against Google&apos;s published{' '}
        <a href="https://support.google.com/adsense/answer/48182" target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
          AdSense Program Policies
        </a>
        . Spotted an error or an outdated detail?{' '}
        <Link href="/contact" className="underline hover:text-foreground">Tell us</Link>{' '}and we&apos;ll correct it.
      </p>
    </div>
  )
}
