import { fetchHtml, safeFetch } from '../fetcher'
import { parsePage } from '../parser'
import { checkUrls } from '../net'
import { imageSize } from '../image-size'
import { metaChecks } from '../checks/meta'
import { headingChecks, headingOutline } from '../checks/headings'
import { readabilityChecks } from '../checks/readability'
import { imageChecks, imageRows } from '../checks/images'
import { brokenLinkChecks, linkChecks, linkRows } from '../checks/links'
import { schemaChecks } from '../checks/schema'
import { headerRows, securityChecks } from '../checks/security'
import { socialChecks, socialData, type ShareImage } from '../checks/social'
import { DESC_FONT_PX, DESC_MAX_PX, TITLE_FONT_PX, TITLE_MAX_PX, descWidth, fitToWidth, titleWidth } from '../pixels'
import { check } from '../checks/helpers'
import type { PageSnapshot } from '../types'
import { tryAi } from '../ai'
import { suggestAltText, suggestSchema } from '../ai-features'
import type { Runner } from './types'

export async function loadPage(url: string): Promise<PageSnapshot> {
  return parsePage(await fetchHtml(url))
}

const MAX_LINKS = 150
const MAX_IMAGES = 40

export const PAGE_RUNNERS: Record<string, Runner> = {
  'meta-tags': async ({ url }) => {
    const page = await loadPage(url)
    const title = page.title ?? ''
    const description = page.metaDescription ?? ''
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results: metaChecks(page),
      data: {
        serp: {
          url: page.finalUrl,
          favicon: page.favicon,
          siteName: page.openGraph['og:site_name'] ?? new URL(page.finalUrl).hostname.replace(/^www\./, ''),
          title,
          titleShown: title ? fitToWidth(title, TITLE_FONT_PX, TITLE_MAX_PX) : '',
          titlePx: titleWidth(title),
          titleMaxPx: TITLE_MAX_PX,
          description,
          descriptionShown: description ? fitToWidth(description, DESC_FONT_PX, DESC_MAX_PX) : '',
          descriptionPx: descWidth(description),
          descriptionMaxPx: DESC_MAX_PX,
        },
        tags: [
          ['Title', page.title],
          ['Meta description', page.metaDescription],
          ['Canonical', page.canonical],
          ['Robots', page.metaRobots ?? page.headers['x-robots-tag'] ?? null],
          ['Viewport', page.viewport],
          ['Language', page.lang],
          ['Charset', page.charset],
          ['Open Graph title', page.openGraph['og:title'] ?? null],
          ['Open Graph image', page.openGraph['og:image'] ?? null],
          ['Twitter card', page.twitter['twitter:card'] ?? null],
        ],
      },
    }
  },

  'heading-structure': async ({ url }) => {
    const page = await loadPage(url)
    const outline = headingOutline(page.headings)
    const counts = [1, 2, 3, 4, 5, 6].map((l) => page.headings.filter((h) => h.level === l).length)
    return { url: page.url, finalUrl: page.finalUrl, results: headingChecks(page), data: { outline, counts, title: page.title } }
  },

  readability: async ({ url }) => {
    const page = await loadPage(url)
    const { results, stats } = readabilityChecks(page)
    return { url: page.url, finalUrl: page.finalUrl, results, data: { stats, lang: page.lang } }
  },

  'image-seo': async ({ url }) => {
    const page = await loadPage(url)
    const urls = [...new Set(page.images.map((i) => i.url).filter((u): u is string => !!u && !u.startsWith('data:')))]
    const statuses = await checkUrls(urls.slice(0, MAX_IMAGES), { concurrency: 8, deadlineMs: 30_000 })
    const rows = imageRows(page, new Map(statuses.map((s) => [s.url, s])))
    const results = imageChecks(rows)

    // AI: alt text for images with none or a file-name alt.
    const needAlt = page.images.filter((img, i) => img.url && (rows[i].flags.includes('no-alt') || rows[i].flags.includes('filename-alt')))
    const ai = needAlt.length
      ? await tryAi(() => suggestAltText(page, needAlt.map((i) => ({ url: i.url!, context: i.context }))))
      : { value: null, unavailable: null }
    if (ai.value?.length) {
      const altCheck = results.find((r) => r.id === 'images.alt' && r.severity !== 'passed')
      if (altCheck) {
        altCheck.snippet = ai.value
          .slice(0, 8)
          .map((s) => `<img src="${s.src}" alt="${s.alt.replace(/"/g, '&quot;')}">`)
          .join('\n')
        altCheck.fix = `${altCheck.fix} Suggested alt text (written by AI from the file names and nearby text; check each one) is below.`
      }
    }
    if (urls.length > MAX_IMAGES) {
      results.push(check({ id: 'images.limit', category: 'onpage', impact: 'notice', effort: 'quick', why: 'To keep scans fast, file sizes are checked for the first 40 images.' })
        .fail(`File sizes checked for ${MAX_IMAGES} of ${urls.length} images`, { fix: 'Other checks (alt text, dimensions, lazy loading) cover every image.' }))
    }
    return { url: page.url, finalUrl: page.finalUrl, results, data: { rows, ai: { alts: ai.value, unavailable: ai.unavailable } } }
  },

  'link-analyzer': async ({ url }) => {
    const page = await loadPage(url)
    const rows = linkRows(page)
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results: linkChecks(page, rows),
      data: {
        rows: rows.slice(0, 500),
        totals: {
          all: page.links.length,
          unique: rows.length,
          internal: rows.filter((r) => r.internal).length,
          external: rows.filter((r) => !r.internal).length,
          nofollow: rows.filter((r) => r.rel.some((x) => x === 'nofollow' || x === 'sponsored' || x === 'ugc')).length,
        },
      },
    }
  },

  'broken-links': async ({ url }) => {
    const page = await loadPage(url)
    const rows = linkRows(page)
    const toCheck = rows.slice(0, MAX_LINKS)
    const statuses = await checkUrls(toCheck.map((r) => r.url), { concurrency: 8, deadlineMs: 40_000 })
    const merged = statuses.map((s, i) => ({ ...s, internal: toCheck[i].internal, text: toCheck[i].text }))
    const results = brokenLinkChecks(merged)
    const skipped = merged.filter((m) => m.outcome === 'skipped' && /time limit/.test(m.note ?? '')).length
    if (rows.length > MAX_LINKS || skipped) {
      results.push(check({ id: 'broken.limit', category: 'technical', impact: 'notice', effort: 'quick', why: 'Each scan checks up to 150 links within 40 seconds so results come back quickly.' })
        .fail(`${Math.min(rows.length, MAX_LINKS) - skipped} of ${rows.length} links checked`, { fix: 'Run the scan on the individual pages with the most links, or use the Full Website SEO Audit when it’s available.' }))
    }
    return { url: page.url, finalUrl: page.finalUrl, results, data: { links: merged } }
  },

  'schema-validator': async ({ url }) => {
    const page = await loadPage(url)
    const { results, blocks, items } = schemaChecks(page)
    // AI: generate markup when there is none, or when existing items miss required properties.
    const needs = !blocks.length || items.some((i) => !i.nested && i.missingRequired.length)
    const ai = needs ? await tryAi(() => suggestSchema(page)) : { value: null, unavailable: null }
    const present = results.find((r) => r.id === 'schema.present' && r.severity !== 'passed')
    if (present && ai.value) {
      present.snippet = ai.value.code
      present.fix = `Add JSON-LD describing the page. Below is ${ai.value.type} markup written by AI from this page’s content; check every value${ai.value.hasTodo ? ' and replace the TODO placeholders' : ''} before publishing.`
    }
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results,
      data: { blocks: blocks.map((b) => ({ index: b.index, error: b.error ?? null, code: b.pretty ?? b.raw })), items, microdata: page.microdataTypes, ai: { suggestion: ai.value, unavailable: ai.unavailable } },
    }
  },

  'security-headers': async ({ url }) => {
    const page = await loadPage(url)
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results: securityChecks(page),
      data: { headers: headerRows(page), raw: Object.entries(page.headers).sort(([a], [b]) => a.localeCompare(b)), tls: page.tls ?? null, timeMs: page.timeMs },
    }
  },

  'social-preview': async ({ url }) => {
    const page = await loadPage(url)
    const d = socialData(page)
    let img: ShareImage | null = null
    if (d.image && /^https?:\/\//i.test(d.image)) {
      try {
        const res = await safeFetch(d.image, { binary: true, maxBytes: 512 * 1024, accept: 'image/*', timeoutMs: 8000 })
        const len = Number(res.headers['content-length'])
        img = {
          url: res.finalUrl,
          status: res.status,
          contentType: res.headers['content-type'] ?? null,
          bytes: Number.isFinite(len) && len > 0 ? len : res.truncated ? null : res.bytes,
          size: res.raw ? imageSize(res.raw) : null,
        }
      } catch (e) {
        img = { url: d.image, status: null, contentType: null, bytes: null, size: null, error: (e as Error).message }
      }
    }
    return { url: page.url, finalUrl: page.finalUrl, results: socialChecks(page, img), data: { social: d, image: img } }
  },
}
