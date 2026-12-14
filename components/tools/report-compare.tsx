'use client'

import Link from 'next/link'
import type { Comparison } from '@/lib/seo/compare-reports'
import type { Category } from '@/lib/seo/types'
import { CATEGORY_LABEL } from '@/lib/seo/scoring'
import { shortUrl } from './visuals/shared'

const delta = (before: number, after: number) => `${before} → ${after} (${after >= before ? '+' : ''}${after - before})`

function List({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      {items.length ? (
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{items.map((t) => <li key={t} className="break-words">{t}</li>)}</ul>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  )
}

export function ComparisonPanel({ c }: { c: Comparison }) {
  const when = new Date(c.previousDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section aria-labelledby="compare-heading" className="rounded-lg border border-border bg-card p-5">
      <h2 id="compare-heading" className="text-lg font-semibold text-foreground">Since your last audit</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Compared with <Link href={`/report/${c.previousId}`} className="underline underline-offset-4">the report from {when}</Link>. Score {delta(c.scoreBefore, c.scoreAfter)}.
      </p>
      {c.categories.length > 0 && <p className="mt-1 text-sm text-muted-foreground">{c.categories.map((x) => `${CATEGORY_LABEL[x.category as Category]} ${delta(x.before, x.after)}`).join(' · ')}</p>}
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <List title={`Fixed (${c.fixed.length})`} items={c.fixed} empty="Nothing from last time is fixed yet." />
        <List title={`New problems (${c.added.length})`} items={c.added} empty="No new problems." />
        {c.moved.length > 0 && <List title="Affecting more or fewer pages" items={c.moved.map((m) => `${m.title}: ${m.before} → ${m.after} pages`)} empty="" />}
        {(c.pagesAdded.length > 0 || c.pagesRemoved.length > 0) && (
          <List title="Pages added or removed" items={[...c.pagesAdded.map((u) => `Added ${shortUrl(u)}`), ...c.pagesRemoved.map((u) => `Removed ${shortUrl(u)}`)].slice(0, 15)} empty="" />
        )}
      </div>
    </section>
  )
}
