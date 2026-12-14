import { detectPlatform } from './platform'
import { notePlatform } from './scan-context'
import * as cheerio from 'cheerio'
import type { FetchResult, Heading, ImageInfo, LinkInfo, PageSnapshot, Resource } from './types'
import { resolveUrl, sameSite } from './url'

const BLOCKS =
  'address, article, aside, blockquote, dd, details, div, dl, dt, figcaption, figure, footer, form, h1, h2, h3, h4, h5, h6, header, hr, li, main, nav, ol, p, pre, section, summary, table, td, th, tr, ul, button, label, option'

const clean =(s: string | undefined | null) => (s ?? '').replace(/\s+/g, ' ').trim()

/** Parses a fetched page once into everything the checks need. */
export function parsePage(res: FetchResult): PageSnapshot {
  const $ = cheerio.load(res.body)
  const platform = detectPlatform({ generator: clean($('meta[name="generator" i]').first().attr('content') ?? '') || null, headers: res.headers, resourceUrls: [], html: res.body })
  notePlatform(platform)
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
        srcset: $(el).attr('srcset') || $(el).attr('data-srcset'),
        context: imageContext($, el),
      }
    })
    .get()

  const iconHref = $('link[rel~="icon" i]').first().attr('href')

  const resources: Resource[] = []
  const addRes = (kind: Resource['kind'], raw: string | undefined) => {
    const url = raw ? resolveUrl(raw, base) : null
    if (url) resources.push({ kind, url })
  }
  $('script[src]').each((_, el) => addRes('script', $(el).attr('src')))
  $('link[rel~="stylesheet" i][href]').each((_, el) => addRes('style', $(el).attr('href')))
  $('img[src]').each((_, el) => addRes('image', $(el).attr('src')))
  $('iframe[src]').each((_, el) => addRes('iframe', $(el).attr('src')))
  $('video[src], audio[src], source[src]').each((_, el) => addRes('media', $(el).attr('src')))
  $('form[action]').each((_, el) => addRes('form', $(el).attr('action')))

  // Only schema.org vocabularies: MediaWiki and others use typeof for their own (mw:File…).
  const microdataTypes = [
    ...$('[itemtype]').map((_, el) => clean($(el).attr('itemtype'))).get(),
    ...$('[vocab*="schema.org"] [typeof], [vocab*="schema.org"][typeof], [typeof^="schema:"]').map((_, el) => clean($(el).attr('typeof'))).get(),
  ]
    .flatMap((t) => t.split(' '))
    .filter((t) => /schema\.org\//i.test(t) || /^schema:/i.test(t) || /^[A-Z][A-Za-z]+$/.test(t))
    .map((t) => t.replace(/^https?:\/\/schema\.org\//i, '').replace(/^schema:/i, ''))
    .filter(Boolean)

  // Visible text: drop non-content elements before reading the body.
  const body = $('body').clone()
  body.find('script, style, noscript, template, svg, iframe').remove()
  // Cheerio's text() glues adjacent blocks together ("TitleFirst paragraph"); pad block elements with spaces.
  body.find(BLOCKS).each((_, el) => {
    $(el).prepend(' ').append(' ')
  })
  body.find('br').replaceWith(' ')
  const text = clean(body.text())
  const wordCount = countWords(text)

  // Main content: the largest <article>, else <main>/[role=main], else the body without page furniture.
  // One <article> is the content; several (a blog index or archive) means a listing, so use <main> or the body.
  const articles = body.find('article').toArray()
  const mainEl = (articles.length === 1 ? articles[0] : undefined) ?? body.find('main, [role="main"]').first().get(0)
  const main = mainEl ? $(mainEl) : body.clone()
  if (!mainEl) main.find('header, nav, footer, aside, form, [role="navigation"], [role="banner"], [role="contentinfo"]').remove()
  const mainText = clean(main.text())
  const paragraphs = main.find('p').map((_, el) => clean($(el).text())).get().filter((t) => t.length > 0)
  // Innermost text blocks: a link list or menu becomes many short items, not one endless "sentence".
  const BLOCK_SEL = 'p, li, h1, h2, h3, h4, h5, h6, td, th, dd, dt, blockquote, figcaption'
  const blocks = main.find(BLOCK_SEL).filter((_, el) => $(el).find(BLOCK_SEL).length === 0).map((_, el) => clean($(el).text())).get().filter((t) => t.length > 0)

  const counts = {
    lists: main.find('ul, ol').length,
    tables: main.find('table').length,
    scripts: $('script').length,
    articles: articles.length,
    questionHeadings: headings.filter((h) => h.level > 1 && /\?$|^(how|what|why|when|where|which|who|can|does|do|is|are|should)\b/i.test(h.text)).length,
  }

  const ldText = jsonLd.join(' ')
  const ldValue = (key: string) => new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`).exec(ldText)?.[1] ?? null
  const metaProp = (prop: string) => clean($(`meta[property="${prop}" i], meta[name="${prop}" i]`).first().attr('content')) || null
  const byline = {
    author:
      metaProp('author') ??
      metaProp('article:author') ??
      (/"author"\s*:\s*(?:\[\s*)?\{[^}]*?"name"\s*:\s*"([^"]+)"/.exec(ldText)?.[1] ?? null) ??
      (clean($('[rel~="author" i], .author, .byline, [itemprop="author"]').first().text()) || null),
    published: metaProp('article:published_time') ?? ldValue('datePublished') ?? $('time[datetime]').first().attr('datetime') ?? null,
    modified: metaProp('article:modified_time') ?? ldValue('dateModified') ?? null,
  }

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
    canonicals: [...new Set(canonicals.map((_, el) => resolveUrl($(el).attr('href') ?? '', base) ?? '').get().filter(Boolean))],
    hreflang,
    openGraph,
    twitter,
    favicon: iconHref ? resolveUrl(iconHref, base) : null,
    headings,
    links,
    images,
    jsonLd,
    microdataTypes: [...new Set(microdataTypes)],
    metaRefresh: firstContent($('meta[http-equiv="refresh" i]')),
    resources,
    text,
    wordCount,
    mainText,
    mainWordCount: countWords(mainText),
    paragraphs,
    blocks,
    counts,
    byline,
    platform,
    tls: res.tls,
  }
}

export function countWords(text: string): number {
  return text ? text.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length : 0
}

/** Caption, or the nearest paragraph/heading text, to describe an image's purpose. */
function imageContext($: cheerio.CheerioAPI, el: Parameters<cheerio.CheerioAPI>[0]): string | undefined {
  const img = $(el as never)
  const caption = clean(img.closest('figure').find('figcaption').first().text())
  if (caption) return caption.slice(0, 200)
  const near = img.closest('p, li, td, a, div').first()
  const own = clean(near.text())
  if (own && own.length > 15) return own.slice(0, 200)
  const prev = clean(img.parent().prevAll('p, h2, h3, h4').first().text())
  return prev ? prev.slice(0, 200) : undefined
}
