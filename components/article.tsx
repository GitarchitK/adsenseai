import type { ReactNode } from 'react'

/** A titled section of article body copy, styled to match the existing posts. */
export function ArticleSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 my-10">
      <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground md:text-3xl">{title}</h2>
      <div className="space-y-4 text-muted-foreground leading-relaxed">{children}</div>
    </section>
  )
}

export function ArticleSubheading({ children }: { children: ReactNode }) {
  return <h3 className="text-lg font-semibold text-foreground pt-2">{children}</h3>
}

export function ArticleList({ ordered = false, children }: { ordered?: boolean; children: ReactNode }) {
  const className = `${ordered ? 'list-decimal' : 'list-disc'} pl-6 space-y-2 marker:text-muted-foreground`
  return ordered ? <ol className={className}>{children}</ol> : <ul className={className}>{children}</ul>
}
