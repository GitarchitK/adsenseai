import { describe, expect, it, vi } from 'vitest'
import { parsePsi } from '@/lib/seo/psi'
import { speedChecks, weightChecks, weightSummary, mobileChecks } from '@/lib/seo/checks/performance'
import { aiVisibilityChecks, botAccess } from '@/lib/seo/checks/ai-visibility'
import { crawlKey, shouldCrawl } from '@/lib/seo/crawler'
import { aggregate } from '@/lib/seo/audit'
import { parsePage } from '@/lib/seo/parser'
import { parseRobots, type RobotsFile } from '@/lib/seo/robots'
import type { CheckResult, FetchResult } from '@/lib/seo/types'

// ── A minimal PageSpeed Insights v5 response, shaped like the real one. ──
const PSI = {
  id: 'https://example.com/',
  loadingExperience: {
    overall_category: 'AVERAGE',
    metrics: {
      LARGEST_CONTENTFUL_PAINT_MS: { percentile: 3100, category: 'AVERAGE' },
      INTERACTION_TO_NEXT_PAINT: { percentile: 150, category: 'FAST' },
      CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 32, category: 'SLOW' },
    },
  },
  lighthouseResult: {
    lighthouseVersion: '13.0.0',
    finalDisplayedUrl: 'https://example.com/',
    fetchTime: '2026-12-13T10:00:00.000Z',
    categories: {
      performance: {
        score: 0.42,
        auditRefs: [
          { id: 'largest-contentful-paint', group: 'metrics' },
          { id: 'render-blocking-insight', group: 'insights' },
          { id: 'image-delivery-insight', group: 'insights' },
          { id: 'dom-size-insight', group: 'diagnostics' },
          { id: 'passing-audit', group: 'diagnostics' },
          { id: 'na-audit', group: 'diagnostics' },
        ],
      },
      seo: { score: 0.92, auditRefs: [{ id: 'viewport' }] },
      accessibility: { score: 0.81, auditRefs: [{ id: 'target-size' }, { id: 'color-contrast' }] },
      'best-practices': { score: 1, auditRefs: [] },
    },
    audits: {
      'largest-contentful-paint': { id: 'largest-contentful-paint', score: 0.3, numericValue: 4200, displayValue: '4.2 s' },
      'total-blocking-time': { id: 'total-blocking-time', score: 0.5, numericValue: 450, displayValue: '450 ms' },
      'render-blocking-insight': { id: 'render-blocking-insight', title: 'Render blocking requests', description: 'Requests are blocking the page’s initial render. [Learn more](https://x)', score: 0, metricSavings: { FCP: 1200, LCP: 1400 }, details: { type: 'table', items: [{ url: 'https://example.com/app.css', wastedMs: 900 }] } },
      'image-delivery-insight': { id: 'image-delivery-insight', title: 'Improve image delivery', description: 'Reduce image download time.', score: 0.5, metricSavings: { LCP: 300 }, details: { items: [{ url: 'https://example.com/hero.jpg', wastedBytes: 500000 }] } },
      'dom-size-insight': { id: 'dom-size-insight', title: 'Optimize DOM size', description: 'Large DOM.', score: 0, scoreDisplayMode: 'numeric', displayValue: '2,400 elements' },
      'passing-audit': { id: 'passing-audit', title: 'Fine', score: 1 },
      'na-audit': { id: 'na-audit', title: 'N/A', score: null, scoreDisplayMode: 'notApplicable' },
      viewport: { id: 'viewport', title: 'Has a viewport', score: 1 },
      'target-size': { id: 'target-size', title: 'Touch targets', description: 'Too small.', score: 0, scoreDisplayMode: 'binary' },
      'color-contrast': { id: 'color-contrast', title: 'Contrast', score: 1, scoreDisplayMode: 'binary' },
      'final-screenshot': { details: { data: 'data:image/jpeg;base64,AAAA' } },
      'network-requests': {
        details: {
          items: [
            { url: 'https://example.com/', resourceType: 'Document', transferSize: 40_000 },
            { url: 'https://www.example.com/app.js', resourceType: 'Script', transferSize: 1_500_000 },
            { url: 'https://example.com/hero.jpg', resourceType: 'Image', transferSize: 900_000 },
            { url: 'https://pagead2.googlesyndication.com/ads.js', resourceType: 'Script', transferSize: 2_000_000 },
          ],
        },
      },
    },
  },
}

describe('PageSpeed parsing', () => {
  const r = parsePsi(PSI, 'mobile')

  it('reads scores, field data and lab metrics', () => {
    expect(r.scores).toEqual({ performance: 42, seo: 92, accessibility: 81, bestPractices: 100 })
    expect(r.field.scope).toBe('url')
    expect(r.field.metrics.map((m) => [m.id, m.value, m.rating])).toEqual([['lcp', 3100, 'needs-improvement'], ['inp', 150, 'good'], ['cls', 0.32, 'poor']])
    expect(r.lab.map((l) => l.id)).toEqual(['largest-contentful-paint', 'total-blocking-time'])
    expect(r.screenshot).toMatch(/^data:image/)
  })

  it('collects failing findings from the performance category, biggest savings first', () => {
    expect(r.findings.map((f) => f.id)).toEqual(['render-blocking-insight', 'image-delivery-insight', 'dom-size-insight'])
    expect(r.findings[0].savingsMs).toBe(1400)
    expect(r.findings[0].description).toBe('Requests are blocking the page’s initial render. Learn more')
    expect(r.otherAudits.accessibility.map((a) => a.id)).toEqual(['target-size'])
  })

  it('marks third-party requests by registrable domain', () => {
    expect(r.requests.filter((q) => q.thirdParty).map((q) => q.url)).toEqual(['https://pagead2.googlesyndication.com/ads.js'])
  })

  it('falls back to origin data and handles missing field data', () => {
    const origin = parsePsi({ ...PSI, loadingExperience: { origin_fallback: true, metrics: {} }, originLoadingExperience: PSI.loadingExperience }, 'mobile')
    expect(origin.field.scope).toBe('origin')
    const none = parsePsi({ lighthouseResult: PSI.lighthouseResult }, 'desktop')
    expect(none.field).toEqual({ scope: null, overall: null, metrics: [] })
  })

  it('turns results into findings', () => {
    const s = Object.fromEntries(speedChecks(r).map((c) => [c.id, c.severity]))
    expect(s['speed.field.lcp.mobile']).toBe('warning')
    expect(s['speed.field.cls.mobile']).toBe('critical')
    expect(s['speed.field.inp.mobile']).toBe('passed')
    expect(s['speed.lab.mobile']).toBe('critical')
    expect(s['speed.render-blocking-insight.mobile']).toBe('warning')

    const w = weightSummary(r)
    expect(w.totalBytes).toBe(4_440_000)
    const wc = Object.fromEntries(weightChecks(w, r).map((c) => [c.id, c.severity]))
    expect(wc['weight.total']).toBe('warning')
    expect(wc['weight.js']).toBe('warning')
    expect(wc['weight.third-party']).toBe('passed') // 45%
    expect(wc['weight.render-blocking']).toBe('warning')

    const page = parsePage(fetched('<head><meta name="viewport" content="width=device-width, maximum-scale=1"></head><body></body>'))
    const mc = Object.fromEntries(mobileChecks(page, r).map((c) => [c.id, c.severity]))
    expect(mc['mobile.viewport']).toBe('passed')
    expect(mc['mobile.zoom']).toBe('warning')
    expect(mc['mobile.target-size']).toBe('warning')
    expect(mc['mobile.color-contrast']).toBe('passed')
    expect(mc['mobile.speed']).toBe('warning')
  })
})

function fetched(body: string, extra: Partial<FetchResult> = {}): FetchResult {
  return {
    requestedUrl: 'https://example.com/post', finalUrl: 'https://example.com/post', status: 200,
    headers: { 'content-type': 'text/html' }, hops: [{ url: 'https://example.com/post', status: 200 }],
    body, bytes: body.length, truncated: false, timeMs: 100, contentType: 'text/html', ...extra,
  }
}
const robots = (txt: string): RobotsFile => ({ url: 'https://example.com/robots.txt', status: 200, mode: 'parsed', text: txt, bytes: txt.length, parsed: parseRobots(txt) })

describe('AI visibility', () => {
  const article = '<head><meta property="og:type" content="article"></head><body><article><h1>Guide</h1><p>' + 'word '.repeat(200) + '</p></article></body>'

  it('separates answer crawlers from training crawlers', () => {
    const r = robots('User-agent: GPTBot\nDisallow: /\n\nUser-agent: PerplexityBot\nDisallow: /')
    const access = botAccess(r, 'https://example.com/post')
    expect(access.find((a) => a.agent === 'GPTBot')?.allowed).toBe(false)
    const checks = Object.fromEntries(aiVisibilityChecks({ page: parsePage(fetched(article)), robots: r, botStatus: 200, llmsTxt: null }).map((c) => [c.id, c]))
    expect(checks['ai.answer-bots'].severity).toBe('warning')
    expect(checks['ai.answer-bots'].found).toContain('PerplexityBot')
    expect(checks['ai.answer-bots'].found).not.toContain('GPTBot')
    expect(checks['ai.training-bots'].severity).toBe('passed')
    expect(checks['ai.byline'].severity).toBe('notice')
    expect(checks['ai.llms-txt'].severity).toBe('notice')
  })

  it('flags nosnippet, firewall blocks and near-empty pages', () => {
    const page = parsePage(fetched('<head><meta name="robots" content="nosnippet"></head><body><div id="root"></div><script></script><script></script><script></script></body>'))
    const c = Object.fromEntries(aiVisibilityChecks({ page, robots: robots(''), botStatus: 403, llmsTxt: { status: 200, bytes: 100 } }).map((x) => [x.id, x.severity]))
    expect(c['ai.snippet']).toBe('critical')
    expect(c['ai.firewall']).toBe('warning')
    expect(c['ai.html-content']).toBe('critical')
    expect(c['ai.llms-txt']).toBe('passed')
    expect(c['ai.byline']).toBeUndefined() // not an article
  })
})

describe('crawler helpers', () => {
  const r = robots('User-agent: *\nDisallow: /private')
  it('normalises URLs for de-duplication', () => {
    expect(crawlKey('https://Example.com/a/#x')).toBe('https://example.com/a')
    expect(crawlKey('https://example.com/')).toBe('https://example.com/')
    expect(crawlKey('https://example.com//a//b/')).toBe('https://example.com/a/b')
  })
  it('stays on the site and skips files, private paths and filters', () => {
    const ok = (u: string) => shouldCrawl(u, 'https://example.com/', r)
    expect(ok('https://www.example.com/blog')).toBe(true)
    expect(ok('https://other.com/')).toBe(false)
    expect(ok('https://example.com/file.pdf')).toBe(false)
    expect(ok('https://example.com/wp-admin/')).toBe(false)
    expect(ok('https://example.com/private/page')).toBe(false)
    expect(ok('https://example.com/shop?orderby=price')).toBe(false)
    expect(ok('https://example.com/?p=123')).toBe(true)
  })
})

describe('crawlSite', () => {
  it('crawls links and sitemap URLs once each, without leaving the site or going over the limit', async () => {
    const site: Record<string, string> = {
      'https://example.com/': '<a href="/a">A</a><a href="/b">B</a><a href="/a#top">A again</a><a href="https://other.com/">x</a>',
      'https://example.com/a': '<a href="/c">C</a><a href="/">Home</a>',
      'https://example.com/b': '<p>B</p>',
      'https://example.com/c': '<p>C</p>',
      'https://example.com/from-sitemap': '<p>S</p>',
    }
    vi.resetModules()
    vi.doMock('@/lib/seo/fetcher', () => ({
      fetchHtml: async (u: string) => {
        const url = typeof u === 'string' ? u : String(u)
        const body = site[url]
        return { requestedUrl: url, finalUrl: url, status: body ? 200 : 404, headers: {}, hops: [{ url, status: 200 }], body: body ?? '', bytes: 1, truncated: false, timeMs: 1, contentType: 'text/html' }
      },
    }))
    const { crawlSite } = await import('@/lib/seo/crawler')
    const pages = await crawlSite('https://example.com/', { maxPages: 10, robots: robots(''), seeds: ['https://example.com/from-sitemap', 'https://example.com/b'] })
    // Workers run in parallel, so only the first page's position is fixed.
    expect(pages[0].url).toBe('https://example.com/')
    expect(pages.map((p) => p.url).sort()).toEqual(['https://example.com/', 'https://example.com/a', 'https://example.com/b', 'https://example.com/c', 'https://example.com/from-sitemap'])
    const limited = await crawlSite('https://example.com/', { maxPages: 2, robots: robots(''), seeds: [] })
    expect(limited).toHaveLength(2)
    vi.doUnmock('@/lib/seo/fetcher')
  })
})

describe('aggregate', () => {
  const r = (id: string, severity: CheckResult['severity'], title: string): CheckResult => ({ id, severity, title, category: 'onpage', why: '', effort: 'quick' })
  it('merges a problem across pages and keeps the worst severity', () => {
    const out = aggregate([
      { url: 'https://x.com/a', results: [r('t', 'warning', 'Title is too long (70 characters)'), r('h', 'passed', 'Has H1')] },
      { url: 'https://x.com/b', results: [r('t', 'critical', 'Title is missing'), r('h', 'passed', 'Has H1')] },
      { url: 'https://x.com/c', results: [r('t', 'passed', 'Title ok'), r('h', 'passed', 'Has H1')] },
    ])
    const t = out.find((x) => x.id === 't')!
    expect(t.severity).toBe('critical')
    expect(t.pages).toEqual(['https://x.com/a', 'https://x.com/b'])
    expect(t.found).toContain('/a — Title is too long (70 characters)')
    expect(out.find((x) => x.id === 'h')).toMatchObject({ severity: 'passed', title: 'Has H1 on every page checked' })
  })
})
