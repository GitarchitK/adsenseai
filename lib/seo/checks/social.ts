import type { CheckResult, PageSnapshot } from '../types'
import type { ImageSize } from '../image-size'
import { check, escapeAttr } from './helpers'

export interface ShareImage {
  url: string
  status: number | null
  contentType: string | null
  bytes: number | null
  size: ImageSize | null
  error?: string
}

export interface SocialData {
  title: string
  description: string
  image: string | null
  imageAlt: string | null
  url: string
  siteName: string
  domain: string
  card: string
  twitterTitle: string
  twitterDescription: string
  twitterImage: string | null
}

export function socialData(p: PageSnapshot): SocialData {
  const og = p.openGraph
  const tw = p.twitter
  const domain = new URL(p.finalUrl).hostname.replace(/^www\./, '')
  const title = og['og:title'] || p.title || ''
  const description = og['og:description'] || p.metaDescription || ''
  const image = og['og:image'] || og['og:image:url'] || og['og:image:secure_url'] || null
  return {
    title,
    description,
    image: image ? absolutize(image, p.finalUrl) : null,
    imageAlt: og['og:image:alt'] || null,
    url: og['og:url'] || p.canonical || p.finalUrl,
    siteName: og['og:site_name'] || domain,
    domain,
    card: tw['twitter:card'] || (image ? 'summary_large_image' : 'summary'),
    twitterTitle: tw['twitter:title'] || title,
    twitterDescription: tw['twitter:description'] || description,
    twitterImage: (tw['twitter:image'] || tw['twitter:image:src']) ? absolutize(tw['twitter:image'] || tw['twitter:image:src'], p.finalUrl) : image ? absolutize(image, p.finalUrl) : null,
  }
}

function absolutize(u: string, base: string): string {
  try {
    return new URL(u, base).toString()
  } catch {
    return u
  }
}

export function socialChecks(p: PageSnapshot, img: ShareImage | null): CheckResult[] {
  const out: CheckResult[] = []
  const og = p.openGraph
  const d = socialData(p)

  {
    const c = check({
      id: 'social.og-title', category: 'social', impact: 'warning', effort: 'quick',
      why: 'og:title is the headline shown when your page is shared on Facebook, LinkedIn, WhatsApp and many chat apps.',
    })
    out.push(
      og['og:title']
        ? c.pass('og:title is set', og['og:title'])
        : c.fail('og:title is missing', {
            found: p.title ? `Apps will fall back to the title tag: ${p.title}` : undefined,
            fix: 'Add an og:title written for social feeds: clear and specific, without your brand name if space is tight.',
            snippet: `<meta property="og:title" content="${escapeAttr(p.title ?? 'Page headline')}">`,
          }),
    )
  }

  {
    const c = check({
      id: 'social.og-description', category: 'social', impact: 'notice', effort: 'quick',
      why: 'og:description is the short summary under the headline in share previews.',
    })
    out.push(
      og['og:description']
        ? c.pass('og:description is set', og['og:description'])
        : c.fail('og:description is missing', {
            fix: 'Add a one or two sentence summary.',
            snippet: `<meta property="og:description" content="${escapeAttr(p.metaDescription ?? 'A short summary of the page.')}">`,
          }),
    )
  }

  {
    const c = check({
      id: 'social.og-image', category: 'social', impact: 'critical', effort: 'medium',
      why: 'Posts with a large image get far more attention and clicks. Without og:image, most platforms show a small or blank preview.',
    })
    const raw = og['og:image'] || og['og:image:url'] || og['og:image:secure_url']
    if (!raw) {
      out.push(c.fail('og:image is missing', {
        fix: 'Add a 1200×630 px image (JPG or PNG, under 5 MB) that represents the page. Use a full https:// URL.',
        snippet: '<meta property="og:image" content="https://example.com/images/share.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">',
      }))
    } else if (!/^https?:\/\//i.test(raw)) {
      out.push(c.fail('og:image is a relative URL', {
        severity: 'warning',
        found: raw,
        fix: 'Use the full address including https:// and your domain. Facebook and LinkedIn don’t resolve relative image paths.',
      }))
    } else if (img && (img.error || (img.status && img.status >= 400))) {
      out.push(c.fail('og:image can’t be loaded', { found: `${img.url}: ${img.error ?? `HTTP ${img.status}`}`, fix: 'Fix the image URL or upload the image again. Platforms can’t show an image they can’t fetch.' }))
    } else if (img && img.contentType && !img.contentType.startsWith('image/')) {
      out.push(c.fail('og:image doesn’t point to an image file', { severity: 'warning', found: `${img.url} returns ${img.contentType}`, fix: 'Point og:image at the image file itself, not a page.' }))
    } else {
      out.push(c.pass('og:image is set and loads', raw))
    }
  }

  if (img?.size) {
    const { width, height } = img.size
    const ratio = width / height
    const c = check({
      id: 'social.image-size', category: 'social', impact: 'warning', effort: 'medium',
      why: 'Facebook and LinkedIn show large previews for images at least 600×315 and look best at 1200×630 (1.91:1). Other shapes get cropped.',
    })
    if (width < 600 || height < 315) {
      out.push(c.fail(`Share image is small (${width}×${height})`, { fix: 'Use an image of at least 1200×630 px so it shows as a large, sharp preview.' }))
    } else if (ratio < 1.6 || ratio > 2.2) {
      out.push(c.fail(`Share image will be cropped (${width}×${height})`, { severity: 'notice', fix: 'Use a 1.91:1 image such as 1200×630 and keep text away from the edges.' }))
    } else {
      out.push(c.pass(`Share image size is good (${width}×${height})`))
    }
  }

  if (img?.bytes && img.bytes > 5 * 1024 * 1024) {
    out.push(check({
      id: 'social.image-bytes', category: 'social', impact: 'warning', effort: 'quick',
      why: 'Some platforms skip share images over 5 MB, and large files load slowly in chat apps.',
    }).fail(`Share image is ${(img.bytes / 1024 / 1024).toFixed(1)} MB`, { fix: 'Compress it to under 1 MB; a 1200×630 JPG is usually 100–300 KB.' }))
  }

  {
    const c = check({
      id: 'social.twitter-card', category: 'social', impact: 'notice', effort: 'quick',
      why: 'twitter:card chooses the X (Twitter) preview layout. Without it, X shows a small card even when you have a big image.',
    })
    out.push(
      p.twitter['twitter:card']
        ? c.pass(`twitter:card is “${p.twitter['twitter:card']}”`)
        : c.fail('twitter:card is missing', { fix: 'Add a twitter:card tag. X falls back to your Open Graph title, description and image for the rest.', snippet: '<meta name="twitter:card" content="summary_large_image">' }),
    )
  }

  {
    const c = check({
      id: 'social.og-url', category: 'social', impact: 'notice', effort: 'quick',
      why: 'og:url groups shares, likes and comments under one address, even when people share a URL with tracking parameters.',
    })
    const ogUrl = og['og:url']
    const strip = (u: string) => u.replace(/\/+$/, '').toLowerCase()
    out.push(
      !ogUrl
        ? c.fail('og:url is missing', { fix: 'Set og:url to the page’s canonical URL.', snippet: `<meta property="og:url" content="${escapeAttr(p.canonical ?? p.finalUrl)}">` })
        : p.canonical && strip(ogUrl) !== strip(p.canonical)
          ? c.fail('og:url differs from the canonical URL', { found: `og:url: ${ogUrl}\ncanonical: ${p.canonical}`, fix: 'Make og:url match the canonical URL.' })
          : c.pass('og:url is set', ogUrl),
    )
  }

  {
    const c = check({ id: 'social.og-type', category: 'social', impact: 'notice', effort: 'quick', why: 'og:type tells platforms whether the page is an article, a website, a product and so on.' })
    out.push(og['og:type'] ? c.pass(`og:type is “${og['og:type']}”`) : c.fail('og:type is missing', { fix: 'Add og:type: “article” for posts, “website” for the homepage and other pages.', snippet: '<meta property="og:type" content="article">' }))
  }

  if (d.image && !d.imageAlt) {
    out.push(check({
      id: 'social.image-alt', category: 'social', impact: 'notice', effort: 'quick',
      why: 'og:image:alt describes the share image for people using screen readers.',
    }).fail('Share image has no alt text', { fix: 'Add og:image:alt describing the image.', snippet: '<meta property="og:image:alt" content="Short description of the image">' }))
  }

  return out
}
