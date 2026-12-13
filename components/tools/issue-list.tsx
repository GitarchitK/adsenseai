import { ChevronRight } from 'lucide-react'
import type { CheckResult, Severity } from '@/lib/seo/types'
import { CATEGORY_LABEL } from '@/lib/seo/scoring'
import { CodeSnippet } from './code-snippet'
import { EFFORT_LABEL, SEVERITY } from './status'

export function IssueRow({ r }: { r: CheckResult }) {
  const s = SEVERITY[r.severity]
  const Icon = s.icon
  const hasDetail = Boolean(r.found || r.why || r.fix || r.snippet || r.pages?.length)

  const summary = (
    <>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${s.text}`} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-foreground">{r.title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          <span className="sr-only">{s.label} · </span>
          {CATEGORY_LABEL[r.category]}
          {r.severity !== 'passed' && <> · {EFFORT_LABEL[r.effort]}</>}
          {r.pages && r.pages.length > 1 && <> · {r.pages.length} pages</>}
        </span>
      </span>
    </>
  )

  if (!hasDetail) return <li className="flex gap-3 px-4 py-3">{summary}</li>

  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none gap-3 px-4 py-3 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          {summary}
          <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90" aria-hidden />
        </summary>
        <div className="space-y-3 px-4 pb-4 pl-11 text-sm">
          {r.found && (
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Found</p>
              <p className="whitespace-pre-wrap break-words rounded-md bg-muted/50 px-3 py-2 font-mono text-[13px] text-foreground">{r.found}</p>
            </div>
          )}
          {r.why && (
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Why it matters</p>
              <p className="leading-relaxed text-foreground">{r.why}</p>
            </div>
          )}
          {r.fix && (
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">How to fix it</p>
              <p className="leading-relaxed text-foreground">{r.fix}</p>
            </div>
          )}
          {r.snippet && <CodeSnippet code={r.snippet} />}
          {r.pages && r.pages.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Affected pages</p>
              <ul className="space-y-0.5 text-[13px]">
                {r.pages.slice(0, 20).map((p) => (
                  <li key={p} className="truncate text-muted-foreground">{p}</li>
                ))}
                {r.pages.length > 20 && <li className="text-muted-foreground">and {r.pages.length - 20} more</li>}
              </ul>
            </div>
          )}
        </div>
      </details>
    </li>
  )
}

const GROUP_ORDER: Exclude<Severity, 'passed'>[] = ['critical', 'warning', 'notice']

/** Findings grouped Critical → Warnings → Notices, with passed checks collapsed at the end. */
export function IssueList({ results, emptyText = 'No problems found. Every check below passed.' }: { results: CheckResult[]; emptyText?: string }) {
  const passed = results.filter((r) => r.severity === 'passed')
  const issues = results.filter((r) => r.severity !== 'passed')

  return (
    <div className="space-y-6">
      {issues.length === 0 && (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
          {emptyText}
        </p>
      )}

      {GROUP_ORDER.map((sev) => {
        const list = issues.filter((r) => r.severity === sev)
        if (!list.length) return null
        return (
          <section key={sev} aria-labelledby={`group-${sev}`}>
            <h3 id={`group-${sev}`} className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <span className={`h-2 w-2 rounded-full ${SEVERITY[sev].dot}`} aria-hidden />
              {SEVERITY[sev].plural}
              <span className="font-normal text-muted-foreground tabular-nums">{list.length}</span>
            </h3>
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {list.map((r) => <IssueRow key={r.id + r.title} r={r} />)}
            </ul>
          </section>
        )
      })}

      {passed.length > 0 && (
        <details className="group rounded-lg border border-border bg-card">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            <span className={`h-2 w-2 rounded-full ${SEVERITY.passed.dot}`} aria-hidden />
            Passed checks
            <span className="font-normal text-muted-foreground tabular-nums">{passed.length}</span>
            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform duration-150 group-open:rotate-90" aria-hidden />
          </summary>
          <ul className="divide-y divide-border border-t border-border">
            {passed.map((r) => <IssueRow key={r.id + r.title} r={r} />)}
          </ul>
        </details>
      )}
    </div>
  )
}
