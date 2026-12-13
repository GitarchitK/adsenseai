'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { GROUPS, TOOLS, type ToolDef } from '@/lib/seo/registry'

function ToolRow({ tool }: { tool: ToolDef }) {
  const live = tool.status === 'live'
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className={`block font-medium ${live ? 'text-foreground group-hover:text-primary' : 'text-foreground'}`}>{tool.name}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{tool.tagline}</span>
      </span>
      <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
        {tool.ai && <span className="rounded border border-border px-1.5 py-0.5">Uses AI</span>}
        {live ? <ArrowRight className="h-4 w-4" aria-hidden /> : <span>Coming soon</span>}
      </span>
    </>
  )
  return (
    <li>
      {live ? (
        <Link href={`/tools/${tool.slug}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/60">{inner}</Link>
      ) : (
        <div className="flex items-center gap-4 px-5 py-4" aria-disabled>{inner}</div>
      )}
    </li>
  )
}

/** All tools grouped by category, with a filter box. */
export function ToolDirectory() {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const matches = useMemo(
    () => (q ? TOOLS.filter((t) => `${t.name} ${t.tagline}`.toLowerCase().includes(q)) : TOOLS),
    [q],
  )

  return (
    <div>
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label htmlFor="tool-filter" className="sr-only">Find a tool</label>
        <input
          id="tool-filter"
          type="search"
          placeholder="Find a tool, e.g. sitemap"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 w-full rounded-md border border-input bg-background pl-9 pr-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:h-10 sm:text-sm"
        />
      </div>
      <p className="sr-only" aria-live="polite">{q ? `${matches.length} tools match` : ''}</p>

      {matches.length === 0 && (
        <p className="mt-8 text-sm text-muted-foreground">
          No tools match “{query}”. Try a broader word like “speed”, “links” or “schema”.
        </p>
      )}

      <div className="mt-8 space-y-10">
        {GROUPS.map((g) => {
          const list = matches.filter((t) => t.group === g.id)
          if (!list.length) return null
          return (
            <section key={g.id} aria-labelledby={`group-${g.id}`}>
              <h2 id={`group-${g.id}`} className="text-lg font-semibold text-foreground">{g.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{g.description}</p>
              <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                {list.map((t) => <ToolRow key={t.slug} tool={t} />)}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
