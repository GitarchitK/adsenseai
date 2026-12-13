import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hamming, simhash } from '@/lib/seo/simhash'
import { analyzeSite } from '@/lib/seo/checks/site'
import type { PageRecord } from '@/lib/seo/audit-types'

const article = (topic: string, n = 300) => Array.from({ length: n }, (_, i) => `${topic} sentence number ${i % 40} explains detail ${i % 13} clearly.`).join(' ')

describe('simhash', () => {
  it('gives near-identical texts close hashes and different texts distant ones', () => {
    const a = simhash(article('sourdough bread baking'))
    const b = simhash(article('sourdough bread baking') + ' One extra closing sentence here.')
    const c = simhash(article('electric car battery charging'))
    expect(hamming(a, a)).toBe(0)
    expect(hamming(a, b)).toBeLessThanOrEqual(3)
    expect(hamming(a, c)).toBeGreaterThan(10)
  })
})

const rec = (over: Partial<PageRecord> & { url: string }): PageRecord => ({
  finalUrl: over.url, firstStatus: 200, status: 200, source: 'sitemap', title: over.url, h1: null, description: null, canonical: null,
  noindex: false, words: 500, simhash: null, timeMs: 200, bytes: 20_000, outlinks: [], score: 90, fails: [], passes: [], ...over,
})

describe('analyzeSite', () => {
  const S = 'https://example.com'
  const dupText = simhash(article('duplicate topic'))
  const records: PageRecord[] = [
    rec({ url: `${S}/`, source: 'start', title: 'Home', outlinks: [`${S}/a`, `${S}/b`, `${S}/old`] }),
    rec({ url: `${S}/a`, title: 'How to bake sourdough bread at home', outlinks: [`${S}/c`], simhash: dupText }),
    rec({ url: `${S}/b`, title: 'How to bake sourdough bread at home easily', outlinks: [`${S}/d`], simhash: dupText, timeMs: 2400 }),
    rec({ url: `${S}/c`, outlinks: [`${S}/e`] }),
    rec({ url: `${S}/d`, outlinks: [] }),
    rec({ url: `${S}/e`, outlinks: [`${S}/f`] }),
    rec({ url: `${S}/f`, outlinks: [] }), // depth 4
    rec({ url: `${S}/orphan` }),
    rec({ url: `${S}/gone`, status: 404, firstStatus: 404, score: 0 }),
    rec({ url: `${S}/old`, finalUrl: `${S}/d`, firstStatus: 301, source: 'link' }),
    rec({ url: `${S}/hidden`, noindex: true }),
    rec({ url: `${S}/variant`, canonical: `${S}/gone` }),
    rec({ url: `${S}/found-by-link`, source: 'link' }),
  ]
  const sitemapKeys = new Set([`${S}/`, `${S}/a`, `${S}/b`, `${S}/c`, `${S}/d`, `${S}/e`, `${S}/f`, `${S}/orphan`, `${S}/gone`, `${S}/hidden`, `${S}/variant`])
  const { results, structure, depth } = analyzeSite(records, { home: `${S}/`, sitemapKeys, sitemapTruncated: false, hasSitemap: true })
  const r = Object.fromEntries(results.map((x) => [x.id, x]))

  it('computes click depth through redirects', () => {
    expect(depth.get(`${S}/f`)).toBe(4)
    expect(depth.get(`${S}/d`)).toBe(1) // via /old → /d from the homepage
    expect(r['site.depth'].severity).toBe('warning')
    expect(r['site.depth'].found).toContain('/f')
  })

  it('finds orphans, errors, redirects and duplicates', () => {
    expect(r['site.orphans'].found).toContain('/orphan')
    expect(r['site.errors'].found).toContain('/gone')
    expect(r['site.redirecting-urls'].found).toContain('/old → /d')
    expect(r['site.near-duplicates'].severity).toBe('warning')
    expect(r['site.cannibalization'].found).toContain('/a  ↔  /b')
    expect(structure.duplicateClusters).toHaveLength(1)
  })

  it('checks canonical targets and sitemap coverage from every entry', () => {
    expect(r['site.canonical-targets'].found).toContain('/variant → /gone (HTTP 404)')
    expect(r['site.sitemap-quality'].found).toContain('noindex — /hidden')
    expect(r['site.sitemap-quality'].found).toContain('HTTP 404 — /gone')
    expect(r['site.sitemap-missing'].found).toContain('/found-by-link')
    expect(r['site.slow-pages'].found).toContain('/b')
  })

  it('does not call pages orphans when the scan was partial', () => {
    const partial = analyzeSite(records, { home: `${S}/`, sitemapKeys, sitemapTruncated: true, hasSitemap: true, complete: false })
    const o = partial.results.find((x) => x.id === 'site.orphans')!
    expect(o.severity).toBe('notice')
    expect(o.title).toMatch(/linked from the pages we scanned/)
    expect(partial.structure.complete).toBe(false)
    expect(partial.structure.notInSitemap).toBe(0)
    expect(partial.results.some((x) => x.id === 'site.sitemap-missing')).toBe(false)
  })

  it('summarises structure', () => {
    expect(structure.statusCounts).toMatchObject({ '2xx': 11, '4xx': 1, '3xx': 1 })
    expect(structure.maxDepth).toBe(4)
    expect(structure.orphans).toBeGreaterThanOrEqual(1)
  })
})

describe('audit job (simulated site)', () => {
  const S = 'https://shop.example'
  const page = (title: string, body: string, links: string[] = [], head = '') =>
    `<html lang="en"><head><title>${title}</title><meta name="viewport" content="width=device-width">${head}</head><body><h1>${title}</h1><p>${body}</p>${links.map((l) => `<a href="${l}">${l}</a>`).join('')}</body></html>`
  const SITE: Record<string, { status: number; html: string; redirect?: string }> = {
    [`${S}/`]: { status: 200, html: page('Home', article('home intro', 60), ['/a', '/b', '/only-linked', '/missing']) },
    [`${S}/a`]: { status: 200, html: page('Guide A', article('alpha topic')) },
    [`${S}/b`]: { status: 200, html: page('Guide B', article('alpha topic')) }, // near-duplicate of A
    [`${S}/hidden`]: { status: 200, html: page('Hidden', article('hidden topic'), [], '<meta name="robots" content="noindex">') },
    [`${S}/orphan`]: { status: 200, html: page('Orphan', article('lonely topic')) },
    [`${S}/only-linked`]: { status: 200, html: page('Linked only', article('linked topic')) },
    [`${S}/missing`]: { status: 404, html: page('Not found', 'Gone') },
  }

  beforeEach(() => {
    vi.resetModules()
    ;(globalThis as any).__seoMemoryStore?.clear()
    vi.doMock('@/lib/seo/fetcher', async (orig) => {
      const real = (await orig()) as typeof import('@/lib/seo/fetcher')
      return {
        ...real,
        fetchHtml: async (u: string | URL) => {
          const url = String(u)
          const p = SITE[url] ?? { status: 404, html: '<html><body>404</body></html>' }
          return { requestedUrl: url, finalUrl: url, status: p.status, headers: { 'content-type': 'text/html' }, hops: [{ url, status: p.status }], body: p.html, bytes: p.html.length, truncated: false, timeMs: 50, contentType: 'text/html' }
        },
      }
    })
    vi.doMock('@/lib/seo/robots', async (orig) => {
      const real = (await orig()) as typeof import('@/lib/seo/robots')
      return { ...real, fetchRobots: async () => ({ url: `${S}/robots.txt`, status: 404, mode: 'missing', text: '', bytes: 0, parsed: real.parseRobots('') }) }
    })
    vi.doMock('@/lib/seo/tools/site-tools', async (orig) => {
      const real = (await orig()) as typeof import('@/lib/seo/tools/site-tools')
      const urls = [`${S}/`, `${S}/a`, `${S}/b`, `${S}/hidden`, `${S}/orphan`]
      return {
        ...real,
        discoverSitemaps: async () => ({
          site: `${S}/`, robots: null as never, robotsListed: false, foundVia: 'guess', distinctUrls: urls, childSitemapsTotal: 0, childSitemapsChecked: 0,
          maps: [{ url: `${S}/sitemap.xml`, status: 200, kind: 'urlset', entries: urls.map((loc) => ({ loc, lastmod: '2026-12-01' })), namespaceOk: true, bytes: 500, compressed: false }],
          all: [{ url: `${S}/sitemap.xml`, status: 200, kind: 'urlset', entries: urls.map((loc) => ({ loc, lastmod: '2026-12-01' })), namespaceOk: true, bytes: 500, compressed: false }],
          pageUrls: urls.map((loc) => ({ loc, lastmod: '2026-12-01' })),
        }),
        chain: async (start: string, primary: boolean) => ({ start, hops: [{ url: start, status: 200 }], finalUrl: start, finalStatus: 200, primary }),
        statusAs: async () => 200,
        fetchLlmsTxt: async () => null,
      }
    })
    vi.doMock('@/lib/seo/psi', async (orig) => ({ ...((await orig()) as object), runPsi: async () => { throw new Error('No key') } }))
    vi.doMock('@/lib/seo/net', async (orig) => ({ ...((await orig()) as object), checkUrls: async () => [] }))
  })

  it('scans every sitemap URL plus linked pages, then builds a site-wide report', async () => {
    const { createJob, runStep, finishJob, getJob } = await import('@/lib/seo/audit-job')
    const job = await createJob(`${S}/`)
    expect(job.queue.map((q) => q.url)).toEqual([`${S}/`, `${S}/a`, `${S}/b`, `${S}/hidden`, `${S}/orphan`])
    expect(job.sitemap.urls).toBe(5)

    let p = await runStep(job.id)
    for (let i = 0; i < 5 && p?.status === 'crawling'; i++) p = await runStep(job.id)
    expect(p?.status).toBe('finalizing')
    expect(p?.pagesDone).toBe(7) // 5 from the sitemap + /only-linked + /missing found through links

    const done = await finishJob(job.id)
    expect(done?.status).toBe('done')
    const { getReport } = await import('@/lib/seo/audit')
    const report = (await getReport(done!.reportId!))!
    expect(report.version).toBe(2)
    expect(report.pages).toHaveLength(7)
    const ids = Object.fromEntries(report.results.map((r) => [r.id, r]))
    expect(ids['site.orphans'].found).toContain('/orphan')
    expect(ids['site.near-duplicates'].severity).toBe('warning')
    expect(ids['site.sitemap-quality'].found).toContain('noindex — /hidden')
    expect(ids['site.sitemap-missing'].found).toContain('/only-linked')
    expect(ids['site.broken-internal'].found).toContain('/missing (HTTP 404)')
    expect(report.structure?.crawled).toBe(7)
    expect(report.speed).toBeNull()
    expect((await getJob(job.id))?.status).toBe('done')
  })

  it('stops at the page limit and can finish early', async () => {
    vi.stubEnv('AUDIT_MAX_PAGES', '3')
    const { createJob, runStep, finishJob } = await import('@/lib/seo/audit-job')
    const job = await createJob(`${S}/`)
    const p = await runStep(job.id)
    expect(p?.pagesDone).toBe(3)
    expect(p?.status).toBe('finalizing')
    const done = await finishJob(job.id)
    expect(done?.status).toBe('done')
    vi.unstubAllEnvs()
  })
})
