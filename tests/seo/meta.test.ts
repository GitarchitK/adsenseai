import { describe, expect, it } from 'vitest'
import { parsePage } from '@/lib/seo/parser'
import { metaChecks } from '@/lib/seo/checks/meta'
import { scoreResults } from '@/lib/seo/scoring'
import type { FetchResult } from '@/lib/seo/types'

function page(html: string, extra: Partial<FetchResult> = {}): FetchResult {
  return {
    requestedUrl: 'https://example.com/guide',
    finalUrl: 'https://example.com/guide',
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    hops: [{ url: 'https://example.com/guide', status: 200 }],
    body: html,
    bytes: html.length,
    truncated: false,
    timeMs: 120,
    contentType: 'text/html; charset=utf-8',
    ...extra,
  }
}

const GOOD = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>How to Get AdSense Approval: A Step-by-Step Checklist</title>
<meta name="description" content="Everything Google checks before approving a site for AdSense, with the fixes for the most common rejection reasons and a printable checklist.">
<link rel="canonical" href="https://example.com/guide">
<link rel="icon" href="/favicon.png">
<meta property="og:title" content="AdSense checklist"><meta property="og:image" content="/og.png">
<script type="application/ld+json">{"@type":"Article"}</script>
</head><body><h1>AdSense approval checklist</h1><h2>Content</h2><p>Write <a href="/about">original</a> articles.</p>
<img src="/a.png" alt="Diagram"><img src="/b.png"><script>var x = 'not text'</script></body></html>`

const BAD = `<html><head><title>Home</title><title>Dup</title>
<meta name="robots" content="noindex, nofollow"><meta name="viewport" content="width=1024">
<link rel="canonical" href="/other"><link rel="canonical" href="/other2"></head><body><p>Hi</p></body></html>`

const ids = (html: string, extra?: Partial<FetchResult>) =>
  Object.fromEntries(metaChecks(parsePage(page(html, extra))).map((r) => [r.id, r.severity]))

describe('parsePage', () => {
  it('extracts head tags, headings, links, images, schema and visible text', () => {
    const p = parsePage(page(GOOD))
    expect(p.title).toBe('How to Get AdSense Approval: A Step-by-Step Checklist')
    expect(p.canonical).toBe('https://example.com/guide')
    expect(p.favicon).toBe('https://example.com/favicon.png')
    expect(p.lang).toBe('en')
    expect(p.openGraph['og:title']).toBe('AdSense checklist')
    expect(p.headings).toEqual([{ level: 1, text: 'AdSense approval checklist' }, { level: 2, text: 'Content' }])
    expect(p.links[0]).toMatchObject({ url: 'https://example.com/about', internal: true, text: 'original' })
    expect(p.images.map((i) => i.alt)).toEqual(['Diagram', null])
    expect(p.jsonLd).toHaveLength(1)
    expect(p.text).not.toContain('not text')
    expect(p.wordCount).toBeGreaterThan(5)
  })

  it('ignores <title> inside inline SVG', () => {
    const p = parsePage(page('<html><head><title>Real</title></head><body><svg><title>Icon</title></svg></body></html>'))
    expect(p.titleCount).toBe(1)
    expect(p.title).toBe('Real')
  })
})

describe('metaChecks', () => {
  it('passes a well-built page', () => {
    const results = metaChecks(parsePage(page(GOOD)))
    const failed = results.filter((r) => r.severity !== 'passed')
    expect(failed, JSON.stringify(failed, null, 2)).toHaveLength(0)
    expect(scoreResults(results)).toBe(100)
  })

  it('flags a broken page', () => {
    const r = ids(BAD)
    expect(r['meta.robots.noindex']).toBe('critical')
    expect(r['meta.robots.nofollow']).toBe('warning')
    expect(r['meta.title.multiple']).toBe('warning')
    expect(r['meta.title.length']).toBe('notice')
    expect(r['meta.description.present']).toBe('warning')
    expect(r['meta.canonical']).toBe('warning')
    expect(r['meta.viewport']).toBe('warning')
    expect(r['meta.lang']).toBe('warning')
    expect(r['meta.favicon']).toBe('notice')
  })

  it('flags missing title and viewport as critical', () => {
    const r = ids('<html><head></head><body></body></html>')
    expect(r['meta.title.present']).toBe('critical')
    expect(r['meta.viewport']).toBe('critical')
  })

  it('flags error status codes and noindex headers', () => {
    expect(ids(GOOD, { status: 404 })['meta.status']).toBe('critical')
    expect(ids(GOOD, { headers: { 'x-robots-tag': 'noindex' } })['meta.robots.noindex']).toBe('critical')
  })

  it('measures long titles by pixel width', () => {
    const long = GOOD.replace(/<title>.*<\/title>/, '<title>WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW Wide Title</title>')
    expect(ids(long)['meta.title.length']).toBe('warning')
  })

  it('treats a canonical to another URL as a notice', () => {
    const other = GOOD.replace('href="https://example.com/guide"', 'href="https://example.com/main"')
    expect(ids(other)['meta.canonical']).toBe('notice')
  })
})
