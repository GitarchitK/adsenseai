import type { CheckResult, ImageInfo, PageSnapshot } from '../types'
import type { UrlStatus } from '../net'
import { check } from './helpers'

export interface ImageRow {
  src: string
  url: string | null
  alt: string | null
  width?: string
  height?: string
  lazy: boolean
  bytes: number | null
  status: number | null
  format: string | null
  flags: ('no-alt' | 'filename-alt' | 'long-alt' | 'no-size' | 'heavy' | 'old-format' | 'broken' | 'not-lazy')[]
}

const HEAVY_BYTES = 200 * 1024
const FILENAME_ALT = /^(img|image|dsc|photo|pic|screenshot)?[-_ ]?\d+|\.(jpe?g|png|gif|webp|avif|svg)$/i

function formatOf(img: ImageInfo, status?: UrlStatus): string | null {
  const ct = status?.contentType?.split(';')[0].trim().toLowerCase()
  if (ct?.startsWith('image/')) return ct.slice(6).replace('svg+xml', 'svg').replace('jpg', 'jpeg')
  const ext = /\.(jpe?g|png|gif|webp|avif|svg)(?:[?#]|$)/i.exec(img.url ?? img.src)?.[1]?.toLowerCase()
  return ext ? ext.replace('jpg', 'jpeg') : null
}

export function imageRows(p: PageSnapshot, statuses: Map<string, UrlStatus>): ImageRow[] {
  return p.images.map((img, i) => {
    const st = img.url ? statuses.get(img.url) : undefined
    const format = formatOf(img, st)
    const isData = img.src.startsWith('data:')
    const flags: ImageRow['flags'] = []
    if (img.alt === null) flags.push('no-alt')
    else if (img.alt && FILENAME_ALT.test(img.alt.trim())) flags.push('filename-alt')
    else if (img.alt && img.alt.length > 125) flags.push('long-alt')
    if (!img.width || !img.height) flags.push('no-size')
    if (st?.size && st.size > HEAVY_BYTES && format !== 'svg') flags.push('heavy')
    if ((format === 'jpeg' || format === 'png') && (st?.size ?? 0) > 50 * 1024) flags.push('old-format')
    if (st?.outcome === 'broken') flags.push('broken')
    if (i >= 3 && img.loading !== 'lazy' && !isData) flags.push('not-lazy')
    return {
      src: img.src,
      url: img.url,
      alt: img.alt,
      width: img.width,
      height: img.height,
      lazy: img.loading === 'lazy',
      bytes: st?.size ?? null,
      status: st ? st.status : null,
      format,
      flags,
    }
  })
}

const kb = (b: number) => `${Math.round(b / 1024)} KB`
const label = (r: ImageRow) => r.url ?? r.src.slice(0, 80)

export function imageChecks(rows: ImageRow[]): CheckResult[] {
  const out: CheckResult[] = []
  const list = (rs: ImageRow[], extra?: (r: ImageRow) => string) =>
    rs.slice(0, 15).map((r) => `${label(r)}${extra ? ` (${extra(r)})` : ''}`).join('\n') + (rs.length > 15 ? `\n…and ${rs.length - 15} more` : '')

  if (!rows.length) {
    out.push(check({
      id: 'images.none', category: 'onpage', impact: 'notice', effort: 'medium',
      why: 'Relevant images make pages more engaging and can bring traffic from Google Images.',
    }).fail('No images found on the page', {
      fix: 'Consider adding original images, diagrams or screenshots that help explain the content. If images load with JavaScript, they may not be visible to search engines.',
    }))
    return out
  }

  const by = (f: ImageRow['flags'][number]) => rows.filter((r) => r.flags.includes(f))

  {
    const c = check({
      id: 'images.alt', category: 'onpage', impact: 'warning', effort: 'quick', label: 'Images without alt text',
      why: 'Alt text describes an image to screen-reader users and to search engines, which use it to rank images and understand the page.',
    })
    const missing = by('no-alt')
    out.push(
      missing.length
        ? c.fail(`${missing.length} of ${rows.length} images have no alt attribute`, {
            found: list(missing),
            fix: 'Add alt text that describes what the image shows in context. For purely decorative images, use an empty alt="" so screen readers skip them.',
            snippet: '<img src="/chart.png" alt="Bar chart of AdSense RPM by niche, finance highest">',
          })
        : c.pass('Every image has an alt attribute'),
    )
  }

  {
    const bad = [...by('filename-alt'), ...by('long-alt')]
    const c = check({
      id: 'images.alt-quality', category: 'onpage', impact: 'notice', effort: 'quick', label: 'Images with unhelpful alt text',
      why: 'Alt text that is a file name says nothing; alt text that is very long is tiring to listen to.',
    })
    out.push(
      bad.length
        ? c.fail(`${bad.length} image${bad.length === 1 ? ' has' : 's have'} unhelpful alt text`, {
            found: bad.slice(0, 10).map((r) => `“${r.alt}” — ${label(r)}`).join('\n'),
            fix: 'Describe the image in one short sentence (under about 125 characters). Don’t use file names or stuff keywords.',
          })
        : c.pass('Alt text looks descriptive'),
    )
  }

  {
    const c = check({
      id: 'images.dimensions', category: 'performance', impact: 'warning', effort: 'quick', label: 'Images without width and height',
      why: 'Without width and height, the browser can’t reserve space, so content jumps as images load. That is layout shift, part of Core Web Vitals (CLS).',
    })
    const missing = by('no-size')
    out.push(
      missing.length
        ? c.fail(`${missing.length} image${missing.length === 1 ? ' has' : 's have'} no width and height`, {
            found: list(missing),
            fix: 'Set width and height attributes to the image’s real pixel size; CSS can still make it responsive with max-width: 100%; height: auto.',
            snippet: '<img src="/photo.jpg" width="1200" height="800" alt="…" style="max-width:100%;height:auto">',
          })
        : c.pass('Every image has width and height set'),
    )
  }

  {
    const c = check({
      id: 'images.weight', category: 'performance', impact: 'warning', effort: 'medium', label: 'Images over 200 KB',
      why: 'Large image files are the most common reason pages load slowly, especially on mobile data.',
    })
    const heavy = by('heavy')
    out.push(
      heavy.length
        ? c.fail(`${heavy.length} image${heavy.length === 1 ? ' is' : 's are'} over 200 KB`, {
            found: list(heavy, (r) => kb(r.bytes!)),
            fix: 'Resize images to the largest size they are displayed at and compress them. Most content images can be under 100–150 KB.',
          })
        : c.pass('No oversized image files found'),
    )
  }

  {
    const c = check({
      id: 'images.format', category: 'performance', impact: 'notice', effort: 'medium', label: 'Images that could be WebP or AVIF',
      why: 'WebP and AVIF files are typically 25–50% smaller than JPEG or PNG at the same quality.',
    })
    const old = by('old-format')
    out.push(
      old.length
        ? c.fail(`${old.length} JPEG/PNG image${old.length === 1 ? '' : 's'} could be WebP or AVIF`, {
            found: list(old, (r) => `${r.format}, ${r.bytes ? kb(r.bytes) : 'size unknown'}`),
            fix: 'Serve WebP or AVIF versions. Most CMSs and CDNs (WordPress plugins, Cloudflare, Next.js Image) can convert automatically.',
          })
        : c.pass('Images use efficient formats'),
    )
  }

  {
    const c = check({
      id: 'images.lazy', category: 'performance', impact: 'notice', effort: 'quick', label: 'Off-screen images not lazy-loaded',
      why: 'Lazy loading delays off-screen images until they’re needed, so the first screen loads faster.',
    })
    const eager = by('not-lazy')
    out.push(
      eager.length
        ? c.fail(`${eager.length} image${eager.length === 1 ? '' : 's'} further down the page load immediately`, {
            found: list(eager),
            fix: 'Add loading="lazy" to images below the first screen. Don’t lazy-load the main image at the top, which should load first.',
            snippet: '<img src="/diagram.png" loading="lazy" width="800" height="450" alt="…">',
          })
        : c.pass('Off-screen images are lazy-loaded'),
    )
  }

  {
    const c = check({
      id: 'images.broken', category: 'onpage', impact: 'critical', effort: 'quick', label: 'Broken images',
      why: 'Broken images look unprofessional, waste a request, and lose any image search traffic.',
    })
    const broken = by('broken')
    out.push(
      broken.length
        ? c.fail(`${broken.length} image${broken.length === 1 ? ' is' : 's are'} broken`, {
            found: list(broken, (r) => (r.status ? `HTTP ${r.status}` : 'failed')),
            fix: 'Fix the image path, re-upload the file, or remove the image tag.',
          })
        : c.pass('All checked images load'),
    )
  }

  return out
}
