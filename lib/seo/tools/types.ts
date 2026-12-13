import type { CheckResult, ToolResult } from '../types'

export interface ToolInput {
  url: string
  /** Extra fields from the tool form (keyword, crawler…). */
  fields: Record<string, string>
}

export type Runner = (input: ToolInput) => Promise<Omit<ToolResult, 'tool' | 'scannedAt' | 'score' | 'counts'> & { results: CheckResult[] }>
