import type { CheckResult, PageSnapshot } from '../types'
import { check, escapeAttr, truncate } from './helpers'
import { DESC_MAX_PX, TITLE_MAX_PX, descWidth, titleWidth } from '../pixels'

const TITLE_MIN = 30
const DESC_MIN = 70
const DESC_MAX = 160

/** Head-tag checks used by the Meta Tags Analyzer and the full audit. */
export function metaChecks(p: PageSnapshot): CheckResult[] {
  const out: CheckResult[] = []

  // ── HTTP status ──
  {
    const c = check({
      id: 'meta.status', category: 'technical', impact: 'critical', effort: 'medium', label: 'Pages returning errors',
      why: 'Google only indexes pages that return 200 OK. Error pages drop out of search results.',
    })
    out.push(
      p.status >= 200 && p.status < 300
        ? c.pass(`Page returns ${p.status} OK`)
        : c.fail(`Page returns HTTP ${p.status}`, {
            found: `HTTP ${p.status} at ${p.finalUrl}`,
            fix: 'Make the page return 200 OK, or remove links to it and redirect it (301) to the closest live page.',
          }),
    )
  }

  // ── Title ──
  {
    const c = check({
      id: 'meta.title.present', category: 'onpage', impact: 'critical', effort: 'quick', label: 'Missing or empty title tag',
      why: 'The title is the clickable headline in Google results and one of the strongest on-page ranking signals.',
    })
    if (!p.title) {
      out.push(c.fail(p.titleCount ? 'Title tag is empty' : 'Title tag is missing', {
        fix: 'Add a unique, descriptive <title> inside <head> that includes the page’s main topic.',
        snippet: '<title>Primary keyword – what the page offers | Brand</title>',
      }))
    } else {
      out.push(c.pass('Title tag is present', p.title))

      const len = p.title.length
      const px = titleWidth(p.title)
      const lc = check({
        id: 'meta.title.length', category: 'onpage', impact: 'warning', effort: 'quick', label: 'Title length needs adjusting',
        why: 'Google cuts titles wider than about 600 pixels, and very short titles waste space you could use to earn the click.',
      })
      if (px > TITLE_MAX_PX) {
        out.push(lc.fail(`Title is too long (${len} characters, about ${px}px)`, {
          found: p.title,
          fix: `Shorten it to about 50–60 characters (under ${TITLE_MAX_PX}px) and put the main keyword near the start, so nothing important is cut off.`,
        }))
      } else if (len < TITLE_MIN) {
        out.push(lc.fail(`Title is short (${len} characters)`, {
          found: p.title,
          severity: 'notice',
          fix: 'Use 30–60 characters: add what makes the page useful (a benefit, the year, the audience, or your brand).',
        }))
      } else {
        out.push(lc.pass(`Title length is good (${len} characters, about ${px}px)`, p.title))
      }
    }

    if (p.titleCount > 1) {
      out.push(check({
        id: 'meta.title.multiple', category: 'onpage', impact: 'warning', effort: 'quick',
        why: 'With several title tags, Google has to guess which one you meant and may show the wrong one.',
      }).fail(`Page has ${p.titleCount} title tags`, { fix: 'Keep exactly one <title> in the <head> and remove the others (often added twice by a theme and an SEO plugin).' }))
    }
  }

  // ── Meta description ──
  {
    const c = check({
      id: 'meta.description.present', category: 'onpage', impact: 'warning', effort: 'quick', label: 'Missing or empty meta description',
      why: 'Google often uses the meta description as the text under your title. A good one raises click-through rate.',
    })
    const d = p.metaDescription
    if (!d) {
      out.push(c.fail(p.metaDescriptionCount ? 'Meta description is empty' : 'Meta description is missing', {
        fix: 'Add a 120–160 character summary that tells searchers what they will get and why to click.',
        snippet: '<meta name="description" content="A clear, specific summary of this page in about 150 characters.">',
      }))
    } else {
      out.push(c.pass('Meta description is present', d))
      const len = d.length
      const px = descWidth(d)
      const lc = check({
        id: 'meta.description.length', category: 'onpage', impact: 'notice', effort: 'quick', label: 'Meta description length needs adjusting',
        why: 'Google trims descriptions longer than about 920 pixels (roughly 155–160 characters) on desktop.',
      })
      if (px > DESC_MAX_PX || len > DESC_MAX) {
        out.push(lc.fail(`Meta description may be cut off (${len} characters, about ${px}px)`, {
          found: d,
          fix: `Keep it under about ${DESC_MAX_PX}px (usually 120–155 characters) and put the most important words first.`,
        }))
      } else if (len < DESC_MIN) {
        out.push(lc.fail(`Meta description is short (${len} characters)`, {
          found: d,
          fix: 'Expand it to 120–160 characters with a specific benefit or detail; short descriptions are often replaced by Google.',
        }))
      } else {
        out.push(lc.pass(`Meta description length is good (${len} characters)`, d))
      }
    }
    if (p.metaDescriptionCount > 1) {
      out.push(check({
        id: 'meta.description.multiple', category: 'onpage', impact: 'notice', effort: 'quick',
        why: 'Duplicate description tags send mixed signals; Google may ignore all of them.',
      }).fail(`Page has ${p.metaDescriptionCount} meta description tags`, { fix: 'Keep one meta description and remove the rest.' }))
    }
    if (p.title && d && p.title.toLowerCase() === d.toLowerCase()) {
      out.push(check({
        id: 'meta.description.same-as-title', category: 'onpage', impact: 'notice', effort: 'quick',
        why: 'Repeating the title wastes the description’s space to persuade searchers.',
      }).fail('Meta description is the same as the title', { found: d, fix: 'Write a description that adds information the title doesn’t.' }))
    }
  }

  // ── Robots meta ──
  {
    const c = check({
      id: 'meta.robots.noindex', category: 'technical', impact: 'critical', effort: 'quick',
      why: 'A noindex directive removes the page from Google entirely.',
    })
    const robots = [p.metaRobots, p.headers['x-robots-tag']].filter(Boolean).join(', ').toLowerCase()
    if (/\bnoindex\b|\bnone\b/.test(robots)) {
      out.push(c.fail('Page is set to noindex', {
        found: robots,
        fix: 'If this page should appear in Google, remove "noindex" from the robots meta tag or X-Robots-Tag header. Ignore this if hiding it is intentional.',
      }))
    } else {
      out.push(c.pass('Page can be indexed (no noindex directive)', robots || undefined))
    }
    if (/\bnofollow\b/.test(robots) && !/\bnone\b/.test(robots)) {
      out.push(check({
        id: 'meta.robots.nofollow', category: 'technical', impact: 'warning', effort: 'quick',
        why: 'nofollow on the whole page tells Google not to follow any of its links, which blocks discovery of your other pages.',
      }).fail('Page is set to nofollow', { found: robots, fix: 'Remove "nofollow" from the robots meta tag unless you deliberately want Google to ignore every link on this page.' }))
    }
  }

  // ── Canonical ──
  {
    const c = check({
      id: 'meta.canonical', category: 'technical', impact: 'warning', effort: 'quick', label: 'Canonical tag problems',
      why: 'A canonical tag tells Google which URL is the main version, preventing duplicates from ?query and http/www variants.',
    })
    if (!p.canonical) {
      out.push(c.fail(p.canonicalCount ? 'Canonical tag has an invalid URL' : 'Canonical tag is missing', {
        fix: 'Add a self-referencing canonical tag with the page’s full preferred URL.',
        snippet: `<link rel="canonical" href="${escapeAttr(p.finalUrl)}">`,
      }))
    } else if (p.canonicalCount > 1 && p.canonicals.length > 1) {
      out.push(c.fail(`Page has ${p.canonicalCount} conflicting canonical tags`, {
        found: p.canonicals.join('\n'),
        fix: 'Keep exactly one canonical tag. When they disagree, Google ignores all of them.',
      }))
    } else if (p.canonicalCount > 1) {
      out.push(c.fail(`Canonical tag appears ${p.canonicalCount} times`, {
        severity: 'notice',
        found: p.canonical,
        fix: 'The tags agree, so this is harmless, but keep just one (often a theme and an SEO plugin both add it).',
      }))
    } else if (stripSlash(p.canonical) !== stripSlash(p.finalUrl)) {
      out.push(c.fail('Canonical points to a different URL', {
        severity: 'notice',
        found: `Canonical: ${p.canonical}\nThis page: ${p.finalUrl}`,
        fix: 'This is fine if this page is a duplicate (e.g. a filtered or tracking URL). Otherwise, point the canonical to this page’s own URL, or Google may not index it.',
      }))
    } else {
      out.push(c.pass('Canonical tag points to this page', p.canonical))
    }
  }

  // ── Viewport ──
  {
    const c = check({
      id: 'meta.viewport', category: 'performance', impact: 'critical', effort: 'quick',
      why: 'Google indexes the mobile version of pages. Without a viewport tag, phones render the page as a tiny desktop page.',
    })
    if (!p.viewport) {
      out.push(c.fail('Viewport meta tag is missing', {
        fix: 'Add a responsive viewport tag to <head>.',
        snippet: '<meta name="viewport" content="width=device-width, initial-scale=1">',
      }))
    } else if (!/width\s*=\s*device-width/i.test(p.viewport)) {
      out.push(c.fail('Viewport doesn’t use device width', {
        severity: 'warning', found: p.viewport,
        fix: 'Use width=device-width so the page adapts to every screen size.',
        snippet: '<meta name="viewport" content="width=device-width, initial-scale=1">',
      }))
    } else {
      out.push(c.pass('Viewport is set for mobile', p.viewport))
      if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(p.viewport)) {
        out.push(check({
          id: 'meta.viewport.zoom', category: 'performance', impact: 'notice', effort: 'quick',
          why: 'Blocking zoom makes the page hard to read for people with low vision and fails accessibility audits.',
        }).fail('Viewport stops users from zooming', { found: p.viewport, fix: 'Remove user-scalable=no and maximum-scale=1 from the viewport tag.' }))
      }
    }
  }

  // ── Language, charset, favicon ──
  {
    const c = check({
      id: 'meta.lang', category: 'onpage', impact: 'warning', effort: 'quick',
      why: 'The lang attribute helps search engines serve the page to the right audience and lets screen readers pronounce it correctly.',
    })
    out.push(p.lang ? c.pass('Page language is declared', p.lang) : c.fail('Page language is not declared', { fix: 'Add a lang attribute to the <html> tag.', snippet: '<html lang="en">' }))
  }
  {
    const c = check({
      id: 'meta.charset', category: 'technical', impact: 'notice', effort: 'quick',
      why: 'Without a declared encoding, some characters (quotes, accents, emoji) can display as garbage.',
    })
    const header = /charset=/i.test(p.headers['content-type'] ?? '') ? p.headers['content-type'] : null
    out.push(
      p.charset || header
        ? c.pass('Character encoding is declared', p.charset ?? header ?? undefined)
        : c.fail('Character encoding is not declared', { fix: 'Add a charset meta tag as the first element in <head>.', snippet: '<meta charset="utf-8">' }),
    )
  }
  {
    const c = check({
      id: 'meta.favicon', category: 'social', impact: 'notice', effort: 'quick',
      why: 'Google shows your favicon next to your result; without one it shows a generic globe icon.',
    })
    out.push(
      p.favicon
        ? c.pass('Favicon is set', p.favicon)
        : c.fail('No favicon link found', { fix: 'Add a square icon (at least 48×48px) and link it in <head>.', snippet: '<link rel="icon" href="/favicon.png" sizes="48x48">' }),
    )
  }

  return out.map((r) => (r.found ? { ...r, found: truncate(r.found, 500) } : r))
}

const stripSlash = (u: string) => u.replace(/\/+$/, '').toLowerCase()
