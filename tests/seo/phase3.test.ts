import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { parsePage } from '@/lib/seo/parser'
import { parseRobots, type RobotsFile } from '@/lib/seo/robots'
import { keywordChecks, keywordPlacement, topPhrases } from '@/lib/seo/checks/keywords'
import { contentChecks } from '@/lib/seo/checks/content'
import { adsenseChecks, findRequiredPages, parseAdsTxt, type FoundPage } from '@/lib/seo/checks/adsense'
import { compareChecks, pageMetrics } from '@/lib/seo/checks/compare'
import type { FetchResult } from '@/lib/seo/types'

function fetched(body: string, url = 'https://example.com/post', extra: Partial<FetchResult> = {}): FetchResult {
  return {
    requestedUrl: url, finalUrl: url, status: 200, headers: { 'content-type': 'text/html' }, hops: [{ url, status: 200 }],
    body, bytes: body.length, truncated: false, timeMs: 100, contentType: 'text/html', ...extra,
  }
}
const page = (html: string, url?: string, extra?: Partial<FetchResult>) => parsePage(fetched(html, url, extra))
const robots = (txt: string): RobotsFile => ({ url: 'https://example.com/robots.txt', status: 200, mode: 'parsed', text: txt, bytes: txt.length, parsed: parseRobots(txt) })
const sev = (rs: { id: string; severity: string }[]) => Object.fromEntries(rs.map((r) => [r.id, r.severity]))
const words = (n: number, w = 'growth') => Array.from({ length: n }, (_, i) => (i % 7 === 0 ? w : `word${i % 50}`)).join(' ')

// ── AI client ─────────────────────────────────────────────────
describe('AI client', () => {
  const Schema = z.object({ answer: z.string(), items: z.array(z.object({ a: z.number(), b: z.string().nullable() })) })

  beforeEach(() => {
    vi.resetModules()
    process.env.OPENAI_API_KEY = 'test-key'
    process.env.AI_DAILY_BUDGET_USD = '3'
    ;(globalThis as any).__seoMemoryStore?.clear()
    ;(globalThis as any).__seoAiSpend = undefined
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    delete process.env.OPENAI_API_KEY
  })

  const okResponse = (text: string, usage = { input_tokens: 1000, output_tokens: 200 }) =>
    new Response(JSON.stringify({ model: 'gpt-6-luna', status: 'completed', output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text }] }], usage }), { status: 200 })

  it('makes zod schemas strict for OpenAI', async () => {
    const { strictSchema } = await import('@/lib/seo/ai')
    const s = strictSchema(Schema) as any
    expect(s.$schema).toBeUndefined()
    expect(s.additionalProperties).toBe(false)
    expect(s.required).toEqual(['answer', 'items'])
    expect(s.properties.items.items.required).toEqual(['a', 'b'])
    expect(s.properties.items.items.properties.b.type).toEqual(['string', 'null'])
  })

  it('sends a strict json_schema request, parses output and caches it', async () => {
    const fetchMock = vi.fn(async () => okResponse(JSON.stringify({ answer: 'hi', items: [{ a: 1, b: null }] })))
    vi.stubGlobal('fetch', fetchMock)
    const { askAi } = await import('@/lib/seo/ai')
    const r = await askAi({ name: 'test', system: 's', user: 'u', schema: Schema })
    expect(r.data.answer).toBe('hi')
    expect(r.usage.usd).toBeCloseTo((1000 * 0.1 + 200 * 0.5) / 1e6)
    const body = JSON.parse((fetchMock.mock.calls[0] as any)[1].body)
    expect(body.text.format).toMatchObject({ type: 'json_schema', name: 'test', strict: true })
    expect(body.reasoning).toEqual({ effort: 'low' })
    expect(body.store).toBe(false)
    const again = await askAi({ name: 'test', system: 's', user: 'u', schema: Schema })
    expect(again.cached).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('retries once on invalid output, then gives up with AiUnavailable', async () => {
    const fetchMock = vi.fn(async () => okResponse('{"answer": 5}'))
    vi.stubGlobal('fetch', fetchMock)
    const { askAi, AiUnavailable } = await import('@/lib/seo/ai')
    await expect(askAi({ name: 'bad', system: 's', user: 'u', schema: Schema })).rejects.toBeInstanceOf(AiUnavailable)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not retry client errors such as a bad key', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ error: { message: 'Incorrect API key' } }), { status: 401 }))
    vi.stubGlobal('fetch', fetchMock)
    const { askAi } = await import('@/lib/seo/ai')
    await expect(askAi({ name: 'auth', system: 's', user: 'u', schema: Schema })).rejects.toMatchObject({ reason: 'failed' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports refusals and missing configuration', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'no' }] }] }), { status: 200 })))
    const { askAi, tryAi } = await import('@/lib/seo/ai')
    await expect(askAi({ name: 'refuse', system: 's', user: 'u', schema: Schema })).rejects.toMatchObject({ reason: 'refused' })
    delete process.env.OPENAI_API_KEY
    const r = await tryAi(() => askAi({ name: 'x', system: 's', user: 'u', schema: Schema }))
    expect(r.value).toBeNull()
    expect(r.unavailable).toMatch(/isn’t set up/)
  })

  it('stops calling the API once the daily budget is spent', async () => {
    process.env.AI_DAILY_BUDGET_USD = '0.0001'
    const fetchMock = vi.fn(async () => okResponse(JSON.stringify({ answer: 'a', items: [] }), { input_tokens: 10_000, output_tokens: 10_000 }))
    vi.stubGlobal('fetch', fetchMock)
    const { askAi } = await import('@/lib/seo/ai')
    await askAi({ name: 'b1', system: 's', user: 'one', schema: Schema })
    await expect(askAi({ name: 'b2', system: 's', user: 'two', schema: Schema })).rejects.toMatchObject({ reason: 'budget' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

// ── AI features keep us honest ────────────────────────────────
describe('AI feature guards', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env.OPENAI_API_KEY = 'test-key'
    ;(globalThis as any).__seoMemoryStore?.clear()
    ;(globalThis as any).__seoAiSpend = undefined
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    delete process.env.OPENAI_API_KEY
  })
  const reply = (obj: unknown) => vi.fn(async () => new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(obj) }] }], usage: { input_tokens: 1, output_tokens: 1 } }), { status: 200 }))

  it('drops finding IDs the model invented', async () => {
    vi.stubGlobal('fetch', reply({ summary: 's', plan: [{ title: 't', why: 'w', steps: ['x'], findingIds: ['meta.title.length', 'made.up'] }], quickWins: [] }))
    const { auditPlan } = await import('@/lib/seo/ai-features')
    const plan = await auditPlan({ site: 'x', score: 80, categories: {}, pagesChecked: 1, speed: null, findings: [{ id: 'meta.title.length', category: 'onpage', severity: 'warning', title: 't', why: '', effort: 'quick' }] })
    expect(plan.plan[0].findingIds).toEqual(['meta.title.length'])
  })

  it('measures generated titles itself instead of trusting the model', async () => {
    vi.stubGlobal('fetch', reply({ titles: [{ text: 'Short', angle: 'a' }, { text: 'W'.repeat(60), angle: 'b' }], descriptions: [{ text: 'x'.repeat(130) }] }))
    const { metaIdeas } = await import('@/lib/seo/ai-tools')
    const ideas = await metaIdeas(page('<title>T</title><body><p>Hello world</p></body>'), null)
    expect(ideas.titles[0]).toMatchObject({ chars: 5, fits: true })
    expect(ideas.titles[1].fits).toBe(false)
  })

  it('rejects generated schema that is not valid JSON', async () => {
    vi.stubGlobal('fetch', reply({ type: 'Article', reason: 'r', jsonLd: '{not json' }))
    const { suggestSchema } = await import('@/lib/seo/ai-features')
    expect(await suggestSchema(page('<title>T</title><body><h1>H</h1></body>'))).toBeNull()
  })

  it('keeps only alt suggestions for images that were asked about', async () => {
    vi.stubGlobal('fetch', reply({ images: [{ src: 'https://example.com/a.png', decorative: false, alt: 'A chart' }, { src: 'https://evil.example/x.png', decorative: false, alt: 'x' }] }))
    const { suggestAltText } = await import('@/lib/seo/ai-features')
    const out = await suggestAltText(page('<body></body>'), [{ url: 'https://example.com/a.png' }])
    expect(out.map((o) => o.src)).toEqual(['https://example.com/a.png'])
  })
})

// ── Deterministic checks for the AI tools ─────────────────────
describe('keyword analysis', () => {
  const html = `<head><title>SEO growth guide</title><meta name="description" content="A guide to growth"></head>
    <body><article><h1>Growth for small sites</h1><p>${words(300)}</p><h2>Why growth matters</h2></article></body>`
  const p = page(html, 'https://example.com/growth-guide')

  it('counts phrases without stop words', () => {
    const ph = topPhrases('the cat and the cat sat on the mat with the cat')
    expect(ph.one[0]).toMatchObject({ phrase: 'cat', count: 3 })
    expect(ph.one.some((x) => x.phrase === 'the')).toBe(false)
  })

  it('checks placement of a keyword', () => {
    const pl = Object.fromEntries(keywordPlacement(p, 'growth').map((x) => [x.where, x.found]))
    expect(pl).toMatchObject({ 'Title tag': true, 'H1 heading': true, URL: true, 'Image alt text': false })
    const r = sev(keywordChecks(p, 'growth', topPhrases(p.mainText)))
    expect(r['keywords.placement']).toBe('passed')
    expect(r['keywords.density']).toBe('warning') // every 7th word: stuffed
  })

  it('flags a missing keyword', () => {
    const r = sev(keywordChecks(p, 'blue widgets', topPhrases(p.mainText)))
    expect(r['keywords.placement']).toBe('warning')
    expect(r['keywords.density']).toBe('warning')
  })
})

describe('content quality checks', () => {
  it('flags thin articles without author, date or sources', () => {
    const r = sev(contentChecks(page('<head><meta property="og:type" content="article"></head><body><article><p>Short post.</p></article></body>')))
    expect(r['content.depth']).toBe('critical')
    expect(r['content.author']).toBe('warning')
    expect(r['content.date']).toBe('notice')
    expect(r['content.sources']).toBe('notice')
  })

  it('passes a solid article', () => {
    const html = `<head><meta property="og:type" content="article"><meta name="author" content="Jane Doe"><meta property="article:modified_time" content="${new Date().toISOString()}"></head>
      <body><article><h2>One</h2><p>${'Plain clear words make good text. '.repeat(120)}</p><h2>Two</h2><img src="a.png" alt="A"><a href="https://source.org/x">source</a></article></body>`
    const failed = contentChecks(page(html)).filter((r) => r.severity !== 'passed')
    expect(failed.map((f) => f.id)).toEqual([])
  })
})

describe('AdSense readiness checks', () => {
  const home = page(`<body><a href="/privacy-policy">Privacy Policy</a><a href="/about">About us</a><a href="/contact">Contact</a><p>${words(400)}</p></body>`, 'https://example.com/')
  const required = (over: Partial<Record<string, Partial<FoundPage>>> = {}): FoundPage[] =>
    (['privacy', 'about', 'contact', 'terms'] as const).map((key) => ({ key, label: key, url: `https://example.com/${key}`, status: 200, words: 400, ...over[key] }))

  it('finds required pages from links', () => {
    expect(findRequiredPages([home])).toEqual({ privacy: 'https://example.com/privacy-policy', about: 'https://example.com/about', contact: 'https://example.com/contact', terms: null })
  })

  it('flags missing pages, weak privacy policies, placeholders and blocked crawlers', () => {
    const placeholder = page('<body><p>Lorem ipsum dolor sit amet</p></body>', 'https://example.com/draft')
    const r = sev(adsenseChecks({
      home,
      pages: [home, placeholder],
      required: required({ contact: { url: null, status: null, words: null }, about: { words: 40 } }),
      privacyText: 'We use cookies.',
      robots: robots('User-agent: Mediapartners-Google\nDisallow: /'),
      adsTxt: parseAdsTxt(null, ''),
      sitemapUrls: 3,
      brokenInternal: [],
    }))
    expect(r['adsense.page.contact']).toBe('critical')
    expect(r['adsense.page.about']).toBe('warning')
    expect(r['adsense.privacy-content']).toBe('warning')
    expect(r['adsense.placeholder']).toBe('critical')
    expect(r['adsense.crawlers']).toBe('critical')
    expect(r['adsense.content-volume']).toBe('warning')
    expect(r['adsense.ads-txt']).toBe('notice')
  })

  it('validates the ads.txt Google line', () => {
    const good = parseAdsTxt(200, '# comment\ngoogle.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n')
    const bad = parseAdsTxt(200, 'google.com, pub-123, RESELLER\n')
    const base = { home, pages: [home], required: required(), privacyText: null, robots: robots(''), sitemapUrls: 40, brokenInternal: [] }
    expect(sev(adsenseChecks({ ...base, adsTxt: good }))['adsense.ads-txt']).toBe('passed')
    expect(sev(adsenseChecks({ ...base, adsTxt: bad }))['adsense.ads-txt']).toBe('notice')
  })

  it('does not mistake articles about "under construction" for placeholder pages', () => {
    const article = page(`<head><title>Fix the under construction rejection</title></head><body><h1>How to fix “Valuable inventory: under construction”</h1><p>${words(600)}</p></body>`, 'https://example.com/guide')
    const stub = page('<head><title>Coming soon</title></head><body><h1>Coming soon</h1></body>', 'https://example.com/shop')
    const tiny = page('<body><p>Site under construction, check back later.</p></body>', 'https://example.com/x')
    const base = { home, required: required(), privacyText: null, robots: robots(''), adsTxt: parseAdsTxt(null, ''), sitemapUrls: 40, brokenInternal: [] }
    expect(sev(adsenseChecks({ ...base, pages: [home, article] }))['adsense.placeholder']).toBe('passed')
    expect(sev(adsenseChecks({ ...base, pages: [home, stub] }))['adsense.placeholder']).toBe('critical')
    expect(sev(adsenseChecks({ ...base, pages: [home, tiny] }))['adsense.placeholder']).toBe('critical')
  })

  it('treats restricted-topic words as a notice only', () => {
    const p = page('<body><p>Our guide explains why casino content is restricted.</p></body>', 'https://example.com/policies')
    const r = sev(adsenseChecks({ home, pages: [home, p], required: required(), privacyText: null, robots: robots(''), adsTxt: parseAdsTxt(null, ''), sitemapUrls: 40, brokenInternal: [] }))
    expect(r['adsense.policy-terms']).toBe('notice')
  })
})

describe('competitor comparison', () => {
  it('flags where the competitor is measurably ahead', () => {
    const you = pageMetrics(page(`<body><p>${words(300)}</p></body>`))
    const them = pageMetrics(page(`<head><meta name="author" content="A"><script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[]}</script></head><body><h2>a</h2><h2>b</h2><h3>c</h3><h3>d</h3><h2>e</h2><p>${words(1200)}</p><table></table><ul></ul><ul></ul><img src="1"><img src="2"></body>`, 'https://them.com/'))
    const r = sev(compareChecks(you, them))
    expect(r['compare.depth']).toBe('warning')
    expect(r['compare.sections']).toBe('notice')
    expect(r['compare.schema']).toBe('notice')
    expect(r['compare.trust']).toBe('notice')
  })
})
