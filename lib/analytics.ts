'use client'

import { track } from '@vercel/analytics'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export type EventName =
  | 'tool_run'
  | 'tool_result'
  | 'tool_error'
  | 'audit_start'
  | 'audit_complete'
  | 'audit_error'
  | 'report_copy_link'
  | 'report_pdf'
  | 'copy_snippet'
  | 'checkout_start'
  | 'checkout_paid'
  | 'fix_report'

type Params = Record<string, string | number | boolean | null>

/**
 * Sends a product event to Google Analytics and Vercel Analytics. Only tool names, outcomes,
 * scores and timings: never the URL or keyword someone entered.
 */
export function trackEvent(name: EventName, params: Params = {}) {
  try {
    window.gtag?.('event', name, params)
  } catch {}
  try {
    track(name, params)
  } catch {}
}
