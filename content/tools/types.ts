import type { ReactNode } from 'react'

/** Server-rendered copy for a tool page: SEO title/description, explainer and FAQ. */
export interface ToolContent {
  /** <title> and Open Graph title. */
  title: string
  /** Meta description. */
  description: string
  /** Explainer shown under the tool (600–1,000 words). */
  body: ReactNode
  faq: { q: string; a: string }[]
}
