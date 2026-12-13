import type { ToolContent } from './types'
import { metaTags } from './meta-tags'

/** Explainer content per tool slug. A live tool must have an entry here (checked in tests). */
export const TOOL_CONTENT: Record<string, ToolContent> = {
  'meta-tags': metaTags,
}
