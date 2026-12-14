import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh() {} }) }))

import { AdvancedSections } from '@/components/tools/report-advanced'
import { representativePages } from '@/lib/seo/advanced'
import type { PageExtras } from '@/lib/seo/advanced-types'
import type { AuditReport } from '@/lib/seo/audit'
import type { PageRecord } from '@/lib/seo/audit-types'
import { anchorReport, hreflangReport, schemaCoverage, sectionScores } from '@/lib/seo/checks/advanced'
import { compareReports } from '@/lib/seo/compare-reports'
import { crawlKey } from '@/lib/seo/crawler'
import { GET as cron } from '@/app/api/cron/daily/route'
import { POST as queue } from '@/app/api/queue/route'

const S = 'https://example.com'
const x = (over: Partial<PageExtras> = {}): PageExtras => ({ img: [], ext: [], anchors: [], alt: [], sd: [], ...over })
const rec = (path: string, over: Partial<PageRecord> = {}): PageRecord => ({
  url: S + path, finalUrl: S + path, firstStatus: 200, status: 200, source: 'sitemap', title: path, h1: null, description: null, canonical: null,
  noindex: false, words: 500, simhash: null, timeMs: 100, bytes: 1000, outlinks: [], score: 80, fails: [], passes: ['ok'], x: x(), ...over,
})

describe('advanced analysis', () => {
  const records = [
    rec('/'),
    rec('/blog/a', { score: 60, fails: [['meta.title', 'warning', 'Title too long']], x: x({ anchors: [[crawlKey(`${S}/blog/b`), 'click here']], sd: [['Article', false]] }) }),
    rec('/blog/b', { score: 90, x: x({ sd: [['Article', true]] }) }),
    rec('/shop/x', { status: 404 }),
  ]

  it('scores sections, ignoring pages that failed to load', () => {
    const s = sectionScores(records)
    expect(s[0]).toMatchObject({ name: '/blog/', pages: 2, score: 75, top: [{ title: 'Title too long', pages: 1 }] })
    expect(s.map((v) => v.name)).not.toContain('/shop/')
  })

  it('finds generic link text and pages only linked that way', () => {
    const a = anchorReport(records)
    expect(a.genericLinks).toBe(1)
    expect(a.weakOnly).toEqual([`${S}/blog/b`])
  })

  it('reports missing return links and bad language codes', () => {
    expect(hreflangReport(records)).toBeNull()
    const r = hreflangReport([
      rec('/en', { x: x({ alt: [['en', `${S}/en`], ['fr', `${S}/fr`]] }) }),
      rec('/fr', { x: x({ alt: [['french', `${S}/fr`]] }) }),
    ])!
    expect(r.issues.map((i) => i.problem).join(' ')).toContain('doesn’t link back')
    expect(r.issues.map((i) => i.problem).join(' ')).toContain('“french” isn’t a valid language code')
  })

  it('counts structured data coverage', () => {
    const c = schemaCoverage(records)
    expect(c).toMatchObject({ pagesWith: 2, pagesWithout: 1, types: [{ type: 'Article', pages: 2, incomplete: 1 }] })
  })

  it('picks one page per section for speed tests', () => {
    expect(representativePages(records, `${S}/`).map((p) => p.section)).toEqual(['/blog/'])
  })

  it('renders every advanced section', () => {
    const html = renderToString(
      createElement(AdvancedSections, {
        a: {
          sections: sectionScores(records), anchors: anchorReport(records), hreflang: null, schema: schemaCoverage(records),
          images: { checked: 2, total: 2, broken: [{ url: `${S}/missing.png`, from: `${S}/` }], heavy: [], legacyFormat: 1 },
          external: { checked: 1, total: 1, unverified: 0, broken: [] }, speed: [{ url: `${S}/blog/a`, section: '/blog/', performance: 50, lcpMs: 4000, cls: 0.2, tbtMs: 300 }],
          adsense: { readiness: 'almost', results: [] }, ai: null,
        },
      }),
    )
    for (const t of ['Scores by section', 'Speed by page type', 'Images across the site', 'missing.png', 'External links', 'Structured data', 'AdSense readiness']) expect(html).toContain(t)
  })
})

describe('compareReports', () => {
  const report = (over: Partial<AuditReport>) => ({ id: 'a', createdAt: '2026-12-01T00:00:00Z', score: 60, categories: { onpage: 60 }, results: [], pages: [], ...over }) as AuditReport
  const issue = (id: string, pages: string[]) => ({ id, category: 'onpage' as const, severity: 'warning' as const, title: id, why: '', effort: 'quick' as const, pages })

  it('lists fixed and new problems and pages', () => {
    const c = compareReports(
      report({ results: [issue('gone', ['1']), issue('same', ['1', '2'])], pages: [{ url: `${S}/old` }] as AuditReport['pages'] }),
      report({ score: 72, categories: { onpage: 75 }, results: [issue('same', ['1']), issue('fresh', ['1'])], pages: [{ url: `${S}/new` }] as AuditReport['pages'] }),
    )
    expect(c).toMatchObject({ scoreBefore: 60, scoreAfter: 72, fixed: ['gone'], added: ['fresh'], moved: [{ title: 'same', before: 2, after: 1 }], pagesAdded: [`${S}/new`], pagesRemoved: [`${S}/old`] })
  })
})

describe('server-only endpoints', () => {
  it('rejects unsigned queue calls and cron calls without the secret', async () => {
    expect((await queue(new Request(`${S}/api/queue`, { method: 'POST', body: '{"jobId":"x"}' }))).status).toBe(401)
    delete process.env.CRON_SECRET
    expect((await cron(new Request(`${S}/api/cron/daily`, { headers: { authorization: 'Bearer undefined' } }))).status).toBe(401)
    process.env.CRON_SECRET = 'right'
    expect((await cron(new Request(`${S}/api/cron/daily`, { headers: { authorization: 'Bearer wrong' } }))).status).toBe(401)
    delete process.env.CRON_SECRET
  })
})
