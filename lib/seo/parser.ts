import * as cheerio from 'cheerio'
import type { FetchResult, Heading, ImageInfo, LinkInfo, PageSnapshot } from './types'
import { resolveUrl, sameSite } from './url'

const BLOCKS =
  'address, article, aside, blockquote, dd, details, div, dl, dt, figcaption, figure, footer, form, h1, h2, h3, h4, h5, h6, header, hr, li, main, nav, ol, p, pre, section, summary, table, td, th, tr, ul, button, label, option'

const clean =(s: string | undefined | null) => (s ?? '').replace(/\s+/g, ' ').trim()

/** Parses a fetched page once into everything the checks need. */
export function parsePage(res: FetchResult): PageSnapshot {
  const $ = cheerio.load(res.body)
  const base = (() => {
    const href = $('base[href]').attr('href')
    return (href && resolveUrl(href, res.finalUrl)) || res.finalUrl
  })()

  const meta = (name: string) => $(`meta[name="${name}" i]`)
  const firstContent = (sel: ReturnType<typeof meta>) => {
    const v = sel.first().attr('content')
    return v === undefined ? null : clean(v)
  }

  const titles = $('head title, title').filter((_, el) => $(el).parents('svg').length === 0)
  const descriptions = meta('description')
  const canonicals = $('link[rel~="canonical" i]')

  const openGraph: Record<string, string> = {}
  $('meta[property^="og:" i]').each((_, el) => {
    const key = ($(el).attr('property') ?? '').toLowerCase()
    if (key && !(key in openGraph)) openGraph[key] = clean($(el).attr('content'))
  })
  const twitter: Record<string, string> = {}
  $('meta[name^="twitter:" i], meta[property^="twitter:" i]').each((_, el) => {
    const key = ($(el).attr('name') ?? $(el).attr('property') ?? '').toLowerCase()
    if (key && !(key in twitter)) twitter[key] = clean($(el).attr('content'))
  })

  const hreflang = $('link[rel~="alternate" i][hreflang]')
    .map((_, el) => ({ lang: clean($(el).attr('hreflang')), href: resolveUrl($(el).attr('href') ?? '', base) ?? clean($(el).attr('href')) }))
    .get()

  const jsonLd = $('script[type="application/ld+json" i]')
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean)

  const headings: Heading[] = $('h1, h2, h3, h4, h5, h6')
    .map((_, el) => ({ level: Number(el.tagName.slice(1)) as Heading['level'], text: clean($(el).text()) }))
    .get()

  const links: LinkInfo[] = $('a[href]')
    .map((_, el) => {
      const href = $(el).attr('href') ?? ''
      const url = resolveUrl(href, base)
      const text = clean($(el).text()) || clean($(el).attr('aria-label')) || clean($(el).find('img[alt]').first().attr('alt'))
      return {
        href,
        url,
        text,
        rel: clean($(el).attr('rel')).toLowerCase().split(' ').filter(Boolean),
        internal: url ? sameSite(url, res.finalUrl) : false,
      }
    })
    .get()

  const images: ImageInfo[] = $('img')
    .map((_, el) => {
      const src = $(el).attr('src') || $(el).attr('data-src') || ''
      const alt = $(el).attr('alt')
      return {
        src,
        url: src ? resolveUrl(src, base) : null,
        alt: alt === undefined ? null : clean(alt),
        width: $(el).attr('width'),
        height: $(el).attr('height'),
        loading: $(el).attr('loading'),
      }
    })
    .get()

  const iconHref = $('link[rel~="icon" i]').first().attr('href')

  // Visible text: drop non-content elements before reading the body.
  const body = $('body').clone()
  body.find('script, style, noscript, template, svg, iframe').remove()
  // Cheerio's text() glues adjacent blocks together ("TitleFirst paragraph"); pad block elements with spaces.
  body.find(BLOCKS).each((_, el) => {
    $(el).prepend(' ').append(' ')
  })
  body.find('br').replaceWith(' ')
  const text = clean(body.text())
  const wordCount = text ? text.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length : 0

  return {
    url: res.requestedUrl,
    finalUrl: res.finalUrl,
    status: res.status,
    headers: res.headers,
    hops: res.hops,
    timeMs: res.timeMs,
    bytes: res.bytes,
    lang: $('html').attr('lang')?.trim() || null,
    charset: $('meta[charset]').attr('charset') ?? /charset=([^;]+)/i.exec($('meta[http-equiv="content-type" i]').attr('content') ?? '')?.[1] ?? null,
    title: titles.length ? clean(titles.first().text()) : null,
    titleCount: titles.length,
    metaDescription: firstContent(descriptions),
    metaDescriptionCount: descriptions.length,
    metaRobots: firstContent(meta('robots')),
    viewport: firstContent(meta('viewport')),
    canonical: canonicals.length ? resolveUrl(canonicals.first().attr('href') ?? '', base) : null,
    canonicalCount: canonicals.length,
    hreflang,
    openGraph,
    twitter,
    favicon: iconHref ? resolveUrl(iconHref, base) : null,
    headings,
    links,
    images,
    jsonLd,
    text,
    wordCount,
  }
}
