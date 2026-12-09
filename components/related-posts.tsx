import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { POSTS } from '@/lib/posts'

/** Three related guides: same topic first, then the most recently updated from elsewhere. */
export function RelatedPosts({ slug }: { slug: string }) {
  const current = POSTS.find((p) => p.slug === slug)
  if (!current) return null
  const others = POSTS.filter((p) => p.slug !== slug)
  const sameTopic = others.filter((p) => p.category === current.category)
  const rest = others.filter((p) => p.category !== current.category).sort((a, b) => b.modified.localeCompare(a.modified))
  const picks = [...sameTopic, ...rest].slice(0, 3)

  return (
    <aside aria-labelledby="related-guides" className="container mx-auto max-w-4xl px-6 pb-16">
      <div className="border-t border-border pt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="related-guides" className="text-xl font-semibold tracking-tight">Related guides</h2>
          <Link href="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            All guides <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {picks.map((p) => (
            <li key={p.slug}>
              <Link href={`/blog/${p.slug}`} className="group block px-5 py-4 transition-colors hover:bg-muted/60">
                <span className="block font-medium leading-snug group-hover:text-primary">{p.title}</span>
                <span className="mt-1 block text-[13px] text-muted-foreground">
                  {p.category} · {p.readMinutes} min read
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
