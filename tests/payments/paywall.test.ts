import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { Timestamp } from 'firebase-admin/firestore'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ ready: false, reportDoc: {} as Record<string, unknown>, userDoc: {} as Record<string, unknown> }))

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => '/report/x' }))
vi.mock('@/components/auth/auth-provider', () => ({ useAuth: () => ({ user: null, configured: true, openSignIn() {}, signOut: async () => {}, setSignedIn() {} }) }))
vi.mock('@/lib/payments/complete', () => ({ paymentsReady: () => m.ready, completePayment: vi.fn() }))
vi.mock('@/lib/firebase/admin', () => ({
  adminConfigured: () => true,
  firestoreAvailable: () => true,
  adminBucket: () => null,
  adminAuth: () => ({}),
  adminDb: () => ({
    collection: (name: string) => ({ doc: () => ({ get: async () => ({ data: () => (name === 'reports' ? m.reportDoc : m.userDoc), exists: true }) }) }),
  }),
}))

import { ReportView } from '@/components/tools/report-view'
import { passOf, reportAccess } from '@/lib/payments/reports'
import { PREVIEW_TOP, previewReport } from '@/lib/seo/report-preview'
import type { AuditReport } from '@/lib/seo/audit'
import type { CheckResult } from '@/lib/seo/types'

const finding = (n: number, over: Partial<CheckResult> = {}): CheckResult => ({
  id: `check.${n}`,
  category: 'onpage',
  severity: 'warning',
  title: `Problem number ${n}`,
  why: `SECRET-WHY-${n}`,
  fix: `SECRET-FIX-${n}`,
  found: `SECRET-FOUND-${n}`,
  snippet: `<meta name="secret-${n}">`,
  pages: [`https://example.com/secret-page-${n}`],
  effort: 'quick',
  ...over,
})

const results = [...Array.from({ length: 6 }, (_, i) => finding(i + 1)), finding(99, { severity: 'passed', title: 'Passing check', why: 'ok', fix: undefined, found: undefined, snippet: undefined, pages: undefined })]
const report = {
  id: 'abcdef0123456789',
  version: 2,
  site: 'https://example.com',
  startUrl: 'https://example.com/',
  createdAt: '2026-12-15T10:00:00.000Z',
  score: 70,
  categories: { onpage: 70 },
  counts: { critical: 0, warning: 6, notice: 0, passed: 1 },
  results,
  top: results.slice(0, 5),
  pages: [{ url: 'https://example.com/secret-row', status: 200, score: 80, title: 'Secret row', words: 500, critical: 0, warnings: 1 }],
  summary: 'Summary text.',
  speed: null,
  speedError: 'No key.',
  ai: { summary: 'SECRET-AI-SUMMARY', plan: [{ title: 'SECRET-AI-STEP', why: 'w', steps: ['s'], findingIds: [] }], quickWins: [] },
  aiUnavailable: null,
  structure: {
    crawled: 1, sitemapUrls: 1, sitemapTruncated: false, statusCounts: { '2xx': 1 }, depthHistogram: [{ depth: '0', count: 1 }], maxDepth: 0, orphans: 0, complete: true,
    notInSitemap: 0, avgInlinks: 1, response: { p50: 100, p90: 200 }, wordsMedian: 500, duplicateClusters: [['https://example.com/secret-dupe-a', 'https://example.com/secret-dupe-b']], noindex: 0, canonicalised: 0,
  },
  limits: { maxPages: 1000, reachedLimit: false, sitemapUrls: 1 },
} as AuditReport

describe('previewReport', () => {
  const p = previewReport(report)

  it('keeps the top fixes in full and strips everything else', () => {
    expect(p.top).toHaveLength(PREVIEW_TOP)
    expect(p.top[0].fix).toBe('SECRET-FIX-1')
    const hidden = p.results.find((r) => r.id === 'check.5')!
    expect(hidden).toMatchObject({ title: 'Problem number 5', severity: 'warning', why: '' })
    expect(hidden.fix ?? hidden.found ?? hidden.snippet ?? hidden.pages).toBeUndefined()
    expect(p.pages).toEqual([])
    expect(p.ai).toBeNull()
    expect(p.structure!.duplicateClusters).toEqual([])
    expect(p.preview).toEqual({ hiddenFindings: 3, pagesChecked: 1, duplicateGroups: 1, hasAiPlan: true, advanced: [] })
  })

  it('never sends locked details to the browser', () => {
    const html = renderToString(createElement(ReportView, { report: p, access: { mode: 'preview', signedIn: false, pass: null } }))
    expect(html).toContain('This is a free preview')
    expect(html).toContain('Problem number 6') // titles stay visible
    expect(html).toContain('SECRET-FIX-1') // the top fixes are free
    for (const secret of ['SECRET-FIX-5', 'SECRET-WHY-6', 'SECRET-FOUND-4', 'secret-page-6', 'secret-row', 'secret-dupe', 'SECRET-AI']) expect(html).not.toContain(secret)
    expect(html).not.toContain('Save as PDF')
    expect(html).not.toContain('Download fix list')
  })

  it('shows everything once unlocked', () => {
    const html = renderToString(createElement(ReportView, { report, access: { mode: 'full', via: 'order' } }))
    expect(html).toContain('SECRET-AI-SUMMARY')
    expect(html).toContain('Download fix list')
    expect(html).toContain('kept for 12 months')
    expect(html).not.toContain('This is a free preview')
  })
})

describe('reportAccess', () => {
  const now = new Date()
  const days = (n: number) => Timestamp.fromDate(new Date(now.getTime() + n * 86_400_000))
  const user = { uid: 'u1', email: null, name: null, picture: null }

  beforeEach(() => {
    m.ready = true
    m.reportDoc = {}
    m.userDoc = {}
  })

  it('gives full reports to everyone while payments are not set up', async () => {
    m.ready = false
    expect(await reportAccess(report.id, null)).toEqual({ mode: 'full', via: 'free' })
  })

  it('shows a preview until the report is unlocked, then the full report to anyone', async () => {
    expect(await reportAccess(report.id, null)).toEqual({ mode: 'preview', signedIn: false, pass: null })
    m.reportDoc = { unlockedBy: 'order' }
    expect(await reportAccess(report.id, null)).toEqual({ mode: 'full', via: 'order' })
  })

  it('offers an active pass with audits left', async () => {
    m.userDoc = { pass: { activeUntil: days(10), auditLimit: 30 }, usage: { audits: 28 } }
    const a = await reportAccess(report.id, user)
    expect(a).toMatchObject({ mode: 'preview', signedIn: true, pass: { remaining: 2 } })
  })

  it('treats an expired pass as no pass', () => {
    expect(passOf({ pass: { activeUntil: days(-1), auditLimit: 30 }, usage: { audits: 0 } })).toMatchObject({ active: false, remaining: 0 })
    expect(passOf({ pass: { activeUntil: days(5), auditLimit: 30 }, usage: { audits: 31 } })).toMatchObject({ active: true, remaining: 0 })
  })
})
