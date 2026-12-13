import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'

/**
 * Wrapper for AI-written content: always labelled as AI and as something to check, and degrades to
 * a quiet one-line note when AI wasn't available. Never shows an empty box.
 */
export function AiPanel({ id, title, unavailable, children, note = 'Written by AI from the results above. Check suggestions before using them.' }: {
  id: string
  title: string
  unavailable?: string | null
  children?: ReactNode
  note?: string
}) {
  if (!children && !unavailable) return null
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 flex items-center gap-2 text-base font-semibold text-foreground">
        <Sparkles className="h-4 w-4 text-muted-foreground" aria-hidden />
        {title}
      </h2>
      {children ? (
        <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
          {children}
          <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">{note}</p>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">{unavailable}</p>
      )}
    </section>
  )
}
