import { describe, expect, it } from 'vitest'
import zlib from 'node:zlib'
import { renderToStaticMarkup } from 'react-dom/server'
import { parsePage } from '@/lib/seo/parser'
import { headingChecks, headingOutline } from '@/lib/seo/checks/headings'
import { readabilityChecks, readabilityStats, splitSentences, syllables } from '@/lib/seo/checks/readability'
import { imageChecks, imageRows } from '@/lib/seo/checks/images'
import { brokenLinkChecks, linkChecks, linkRows } from '@/lib/seo/checks/links'
import { parseSitemap, sitemapChecks } from '@/lib/seo/checks/sitemap'
import { redirectChecks } from '@/lib/seo/checks/redirects'
import { indexabilityVerdict } from '@/lib/seo/checks/indexability'
import { schemaChecks } from '@/lib/seo/checks/schema'
import { securityChecks } from '@/lib/seo/checks/security'
import { socialChecks } from '@/lib/seo/checks/social'
import { imageSize } from '@/lib/seo/image-size'
import { parseRobots } from '@/lib/seo/robots'
import { wwwAlternate } from '@/lib/seo/tools/site-tools'
import { TOOL_CONTENT } from '@/content/tools'
import { TOOLS } from '@/lib/seo/registry'
import { POSTS } from '@/lib/posts'
import type { FetchResult } from '@/lib/seo/types'

function fetched(body: string, extra: Partial<FetchResult> = {}): FetchResult {
  return {
    requestedUrl: 'https://example.com/post', finalUrl: 'https://example.com/post', status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' }, hops: [{ url: 'https://example.com/post', status: 200 }],
    body, bytes: body.length, truncated: false, timeMs: 100, contentType: 'text/html', ...extra,
  }
}
const page = (html: string, extra?: Partial<FetchResult>) => parsePage(fetched(html, extra))
const sev = (rs: { id: string; severity: string }[]) => Object.fromEntries(rs.map((r) => [r.id, r.severity]))

describe('parser main content', () => {
  it('uses the only <article>, but <main> on listing pages', () => {
    const one = page('<body><nav>Menu words here</nav><article><p>Alpha beta gamma.</p></article></body>')
    expect(one.mainText).toBe('Alpha beta gamma.')
    const listing = page('<body><main><article><p>One two</p></article><article><p>Three four five</p></article></main></body>')
    expect(listing.mainWordCount).toBe(5)
    const plain = page('<body><header>Site</header><p>Body text here</p><footer>Foot</footer></body>')
    expect(plain.mainText).toBe('Body text here')
  })

  it('only counts schema.org vocabularies as microdata', () => {
    const p = page('<body><div itemscope itemtype="https://schema.org/Product"></div><span typeof="mw:File"></span></body>')
    expect(p.microdataTypes).toEqual(['Product'])
  })
})

describe('headings', () => {
  it('flags missing H1, skipped levels and empty headings', () => {
    const p = page('<body><h2>A</h2><h4>B</h4><h3></h3></body>')
    const r = sev(headingChecks(p))
    expect(r['headings.h1']).toBe('critical')
    expect(r['headings.skipped']).toBe('notice')
    expect(r['headings.empty']).toBe('warning')
    expect(headingOutline(p.headings).map((h) => h.flags)).toEqual([[], ['skipped'], ['empty']])
  })

  it('passes a clean outline', () => {
    const r = sev(headingChecks(page('<head><title>Guide to sitemaps</title></head><body><h1>Sitemaps guide</h1><h2>Why</h2><h3>Detail</h3></body>')))
    expect(Object.values(r).every((s) => s === 'passed')).toBe(true)
  })
})

describe('readability', () => {
  it('counts syllables and sentences sensibly', () => {
    expect(syllables('cat')).toBe(1)
    expect(syllables('readability')).toBeGreaterThanOrEqual(4)
    expect(splitSentences('Dr. Smith arrived. It was 3.5 km away! Was it? Yes.')).toHaveLength(4)
  })

  it('scores simple text as easy and long sentences as hard', () => {
    const easy = readabilityStats('The cat sat on the mat. It was a sunny day. We went out to play.', [])
    expect(easy.readingEase).toBeGreaterThan(80)
    const hard = readabilityStats('Notwithstanding the aforementioned considerations, organisational stakeholders must collaboratively operationalise multidimensional implementation frameworks, incorporating comprehensive evaluative methodologies and longitudinal assessment instruments throughout institutional transformation initiatives across numerous departments.', [])
    expect(hard.readingEase).toBeLessThan(30)
    expect(hard.longSentenceShare).toBe(1)
  })

  it('refuses to score very short pages', () => {
    const { results, stats } = readabilityChecks(page('<body><p>Too short.</p></body>'))
    expect(stats).toBeNull()
    expect(results[0].id).toBe('readability.too-short')
  })
})

describe('images', () => {
  it('flags alt, dimensions, weight, format and broken images', () => {
    const p = page(`<body>
      <img src="/a.jpg" alt="A chart" width="10" height="10">
      <img src="/b.png">
      <img src="/c.jpg" alt="IMG_1234.jpg" width="1" height="1">
      <img src="/d.jpg" alt="Photo" width="1" height="1">
      <img src="/e.jpg" alt="" width="1" height="1" loading="lazy"></body>`)
    const st = new Map([
      ['https://example.com/a.jpg', { url: '', finalUrl: '', status: 200, redirected: false, contentType: 'image/jpeg', size: 300 * 1024, outcome: 'ok' as const, timeMs: 1 }],
      ['https://example.com/d.jpg', { url: '', finalUrl: '', status: 404, redirected: false, contentType: '', size: null, outcome: 'broken' as const, timeMs: 1 }],
    ])
    const rows = imageRows(p, st)
    expect(rows.map((r) => r.flags)).toEqual([['heavy', 'old-format'], ['no-alt', 'no-size'], ['filename-alt'], ['broken', 'not-lazy'], []])
    const r = sev(imageChecks(rows))
    expect(r['images.alt']).toBe('warning')
    expect(r['images.broken']).toBe('critical')
    expect(r['images.weight']).toBe('warning')
  })
})

describe('links', () => {
  it('dedupes links and flags anchors, nofollow and http', () => {
    const p = page('<body><a href="/a">Guide</a><a href="/a">Guide again</a><a href="/b" rel="nofollow">click here</a><a href="http://other.com"><img src="x.png"></a><a href="mailto:x@y.z">Mail</a></body>')
    const rows = linkRows(p)
    expect(rows.map((r) => [r.url, r.count, r.flags])).toEqual([
      ['https://example.com/a', 2, []],
      ['https://example.com/b', 1, ['generic-text', 'internal-nofollow']],
      ['http://other.com/', 1, ['empty-text', 'insecure']],
    ])
    const r = sev(linkChecks(p, rows))
    expect(r['links.internal-nofollow']).toBe('warning')
    expect(r['links.empty-text']).toBe('warning')
  })

  it('separates broken, redirected and unverifiable links', () => {
    const base = { finalUrl: '', redirected: false, contentType: '', size: null, timeMs: 1, text: '' }
    const r = sev(brokenLinkChecks([
      { ...base, url: 'https://example.com/x', status: 404, outcome: 'broken', internal: true },
      { ...base, url: 'https://linkedin.com/in/x', status: 999, outcome: 'unverified', internal: false },
    ]))
    expect(r['broken.internal']).toBe('critical')
    expect(r['broken.external']).toBe('passed')
    expect(r['broken.unverified']).toBe('notice')
  })
})

describe('sitemap', () => {
  const XML = `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url><loc>https://example.com/a</loc><lastmod>2026-12-01</lastmod></url>
    <url><loc>https://example.com/a</loc></url>
    <url><loc>http://example.com/b</loc><lastmod>01/12/2026</lastmod></url>
    <url><loc>https://other.com/c</loc></url></urlset>`

  it('parses plain and gzipped sitemaps with the namespace', () => {
    const plain = parseSitemap(fetched(XML, { finalUrl: 'https://example.com/sitemap.xml' }))
    expect(plain.kind).toBe('urlset')
    expect(plain.namespaceOk).toBe(true)
    expect(plain.entries).toHaveLength(4)
    const gz = parseSitemap(fetched('', { raw: zlib.gzipSync(XML) }))
    expect(gz.compressed).toBe(true)
    expect(gz.entries).toHaveLength(4)
  })

  it('reports XML errors and HTML pages', () => {
    expect(parseSitemap(fetched('<urlset><url></urlset>')).error).toMatch(/XML error/)
    expect(parseSitemap(fetched('<!doctype html><html></html>')).error).toMatch(/web page/)
  })

  it('flags foreign hosts, http URLs, duplicates and bad dates', () => {
    const m = parseSitemap(fetched(XML))
    const r = sev(sitemapChecks({ site: 'https://example.com/', maps: [m], foundVia: 'guess', robotsListed: false, pageUrls: m.entries, sampled: [] }))
    expect(r['sitemap.hosts']).toBe('warning')
    expect(r['sitemap.canonical-urls']).toBe('warning')
    expect(r['sitemap.duplicates']).toBe('notice')
    expect(r['sitemap.lastmod']).toBe('notice')
    expect(r['sitemap.robots']).toBe('notice')
  })
})

describe('redirects', () => {
  it('flags chains, temporary redirects, missing https and split www', () => {
    const r = sev(redirectChecks([
      { start: 'https://example.com/', primary: true, finalUrl: 'https://example.com/home', finalStatus: 200, hops: [
        { url: 'https://example.com/', status: 302, location: '/x' }, { url: 'https://example.com/x', status: 301, location: '/home' }, { url: 'https://example.com/home', status: 200 }] },
      { start: 'http://example.com/', primary: false, finalUrl: 'http://example.com/', finalStatus: 200, hops: [{ url: 'http://example.com/', status: 200 }] },
      { start: 'https://www.example.com/', primary: false, finalUrl: 'https://www.example.com/', finalStatus: 200, hops: [{ url: 'https://www.example.com/', status: 200 }] },
    ]))
    expect(r['redirects.chain']).toBe('warning')
    expect(r['redirects.type']).toBe('notice')
    expect(r['redirects.https']).toBe('critical')
    expect(r['redirects.www']).toBe('warning')
  })

  it('only pairs www for main domains', () => {
    expect(wwwAlternate('example.com')).toBe('www.example.com')
    expect(wwwAlternate('www.example.com')).toBe('example.com')
    expect(wwwAlternate('example.co.uk')).toBe('www.example.co.uk')
    expect(wwwAlternate('en.wikipedia.org')).toBeNull()
  })
})

describe('indexability', () => {
  const robots = (txt: string) => ({ url: 'https://example.com/robots.txt', status: 200, mode: 'parsed' as const, text: txt, bytes: txt.length, parsed: parseRobots(txt) })

  it('explains the blocking reason', () => {
    expect(indexabilityVerdict(page('<body></body>', { status: 404 }), robots('')).summary).toMatch(/HTTP 404/)
    expect(indexabilityVerdict(page('<body></body>'), robots('User-agent: *\nDisallow: /post')).summary).toMatch(/robots\.txt/)
    expect(indexabilityVerdict(page('<head><meta name="robots" content="noindex"></head>'), robots('')).indexable).toBe(false)
    expect(indexabilityVerdict(page('<body></body>', { headers: { 'x-robots-tag': 'otherbot: noindex' } }), robots('')).indexable).toBe(true)
    expect(indexabilityVerdict(page('<head><link rel="canonical" href="/other"></head>'), robots('')).summary).toMatch(/canonical/)
  })
})

describe('schema', () => {
  it('validates required properties and reports syntax errors', () => {
    const p = page(`<head>
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Shoe"}</script>
      <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"BlogPosting","headline":"Hi","image":"x.png","datePublished":"13/12/2026","dateModified":"2026-12-13","author":{"@type":"Person","name":"A"}}]}</script>
      <script type="application/ld+json">{"@type": "Thing",}</script></head>`)
    const { results, items } = schemaChecks(p)
    const r = sev(results)
    expect(r['schema.json']).toBe('critical')
    expect(r['schema.required.Product']).toBe('warning')
    expect(r['schema.dates.BlogPosting']).toBe('warning')
    expect(items.find((i) => i.type === 'BlogPosting')?.eligible).toBe(true)
  })

  it('suggests JSON-LD when there is none', () => {
    const r = schemaChecks(page('<head><title>T</title></head><body><h1>Post</h1></body>')).results
    expect(r[0].snippet).toContain('"@type": "Article"')
  })
})

describe('security', () => {
  it('flags http, mixed content and missing headers', () => {
    const insecure = sev(securityChecks(page('<body></body>', { finalUrl: 'http://example.com/' })))
    expect(insecure['security.https']).toBe('critical')
    const mixed = sev(securityChecks(page('<body><script src="http://cdn.com/a.js"></script><img src="http://cdn.com/b.png"></body>', {
      tls: { validFrom: '2026-01-01', validTo: new Date(Date.now() + 5 * 86_400_000).toISOString(), issuer: 'R3', subject: 'x', protocol: 'TLSv1.3' },
    })))
    expect(mixed['security.mixed-content']).toBe('critical')
    expect(mixed['security.certificate']).toBe('warning')
    expect(mixed['security.hsts']).toBe('warning')
  })
})

describe('social', () => {
  it('flags missing and relative og:image, and small images', () => {
    expect(sev(socialChecks(page('<head></head>'), null))['social.og-image']).toBe('warning')
    expect(sev(socialChecks(page('<head><meta property="og:image" content="/x.png"></head>'), null))['social.og-image']).toBe('warning')
    const small = socialChecks(page('<head><meta property="og:image" content="https://x.com/a.png"></head>'), {
      url: 'https://x.com/a.png', status: 200, contentType: 'image/png', bytes: 1000, size: { width: 300, height: 200, format: 'png' },
    })
    expect(sev(small)['social.image-size']).toBe('warning')
  })
})

describe('imageSize', () => {
  it('reads PNG, GIF and JPEG headers', () => {
    const png = Buffer.alloc(24)
    png.writeUInt32BE(0x89504e47, 0)
    png.write('IHDR', 12, 'ascii')
    png.writeUInt32BE(1200, 16)
    png.writeUInt32BE(630, 20)
    expect(imageSize(png)).toEqual({ format: 'png', width: 1200, height: 630 })

    const gif = Buffer.alloc(24)
    gif.write('GIF89a', 0, 'ascii')
    gif.writeUInt16LE(40, 6)
    gif.writeUInt16LE(30, 8)
    expect(imageSize(gif)).toEqual({ format: 'gif', width: 40, height: 30 })

    // SOI, APP0 (length 4), SOF0 with height 480, width 640.
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0xe0, 0x02, 0x80, 0, 0, 0, 0, 0, 0, 0, 0])
    expect(imageSize(jpg)).toEqual({ format: 'jpeg', width: 640, height: 480 })
    expect(imageSize(Buffer.from('not an image at all, really'))).toBeNull()
  })
})

describe('tool page copy', () => {
  it('only links to pages that exist', () => {
    const valid = new Set(['/', '/blog', '/tools', ...POSTS.map((p) => `/blog/${p.slug}`), ...TOOLS.filter((t) => t.status === 'live').map((t) => `/tools/${t.slug}`)])
    for (const [slug, c] of Object.entries(TOOL_CONTENT)) {
      const html = renderToStaticMarkup(c.body)
      for (const [, href] of html.matchAll(/href="(\/[^"]*)"/g)) expect(valid.has(href), `${slug} links to ${href}`).toBe(true)
    }
  })
})

describe('regressions from the real-site pass', () => {
  it('does not read .json rules as blocked JavaScript', async () => {
    const { robotsChecks } = await import('@/lib/seo/checks/robots')
    const file = (t: string) => ({ url: 'https://x.com/robots.txt', status: 200, mode: 'parsed' as const, text: t, bytes: t.length, parsed: parseRobots(t) })
    const ok = sev(robotsChecks(file('User-agent: *\nDisallow: /*/*/data.json$'), 'https://x.com/', 'Googlebot'))
    expect(ok['robots.resources']).toBe('passed')
    const bad = sev(robotsChecks(file('User-agent: *\nDisallow: /*.js$\nDisallow: /wp-includes/'), 'https://x.com/', 'Googlebot'))
    expect(bad['robots.resources']).toBe('warning')
  })

  it('treats agreeing duplicate canonical tags as a notice, conflicting ones as a warning', async () => {
    const { metaChecks } = await import('@/lib/seo/checks/meta')
    const same = sev(metaChecks(page('<head><link rel="canonical" href="https://example.com/post"><link rel="canonical" href="https://example.com/post"></head>')))
    expect(same['meta.canonical']).toBe('notice')
    const conflict = sev(metaChecks(page('<head><link rel="canonical" href="https://example.com/a"><link rel="canonical" href="https://example.com/b"></head>')))
    expect(conflict['meta.canonical']).toBe('warning')
  })

  it('recognises listing pages in the content analyzer', async () => {
    const { contentChecks } = await import('@/lib/seo/checks/content')
    const r = contentChecks(page('<body><main><article><h2>A</h2></article><article><h2>B</h2></article><article><h2>C</h2></article></main></body>'))
    expect(r.map((x) => x.id)).toEqual(['content.listing'])
  })
})

describe('regressions from the second real-site pass', () => {
  it('splits sentences per block so link lists are not one giant sentence', () => {
    const list = '<body><main><ul>' + Array.from({ length: 40 }, (_, i) => `<li><a href="/x${i}">Apply for a passport renewal online service ${i}</a></li>`).join('') + '</ul></main></body>'
    const s = readabilityStats(page(list).mainText, page(list).paragraphs, page(list).blocks)
    expect(s.sentences).toBe(40)
    expect(s.readingEase).toBeGreaterThan(20)
  })

  it('skips the English-only reading-ease score for other languages', () => {
    const fr = page(`<html lang="fr"><body><main><p>${'Le gouvernement a annoncé de nouvelles mesures économiques importantes pour les entreprises. '.repeat(20)}</p></main></body></html>`)
    const ids = readabilityChecks(fr).results.map((r) => r.id)
    expect(ids).toContain('readability.language')
    expect(ids).not.toContain('readability.ease')
  })

  it('never pairs www with a public suffix', () => {
    expect(wwwAlternate('www.gov.uk')).toBeNull()
    expect(wwwAlternate('www.example.co.uk')).toBe('example.co.uk')
  })

  it('reports sitemap download failures separately from broken files', () => {
    const fail = { url: 'https://example.com/s1.xml', status: 0, kind: 'unknown' as const, entries: [], namespaceOk: false, bytes: 0, compressed: false, error: 'timed out' }
    const good = parseSitemap(fetched('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://example.com/a</loc></url></urlset>'))
    const r = sev(sitemapChecks({ site: 'https://example.com/', maps: [good, fail], foundVia: 'robots', robotsListed: true, pageUrls: good.entries, sampled: [] }))
    expect(r['sitemap.unreachable']).toBe('notice')
    expect(r['sitemap.valid']).toBe('passed')
  })

  it('refuses to analyse a blocked or rate-limited response', async () => {
    const { assertNotBlocked } = await import('@/lib/seo/fetcher')
    expect(() => assertNotBlocked(fetched('', { status: 429 }))).toThrow(/limiting automated requests/)
    expect(() => assertNotBlocked(fetched('', { status: 403 }))).toThrow(/refused our scanner/)
    expect(() => assertNotBlocked(fetched('', { status: 404 }))).not.toThrow()
  })
})
