import type { CheckResult, LinkInfo, PageSnapshot } from '../types'
import type { UrlStatus } from '../net'
import { check } from './helpers'

const GENERIC = /^(click here|here|read more|more|learn more|this|link|this link|go|continue|details|more info|see more|find out more|click)$/i

export interface LinkRow {
  url: string
  text: string
  internal: boolean
  rel: string[]
  count: number
  flags: ('empty-text' | 'generic-text' | 'insecure' | 'internal-nofollow')[]
}

/** Unique links on the page (same URL counted once), with anchor-text flags. */
export function linkRows(p: PageSnapshot): LinkRow[] {
  const map = new Map<string, LinkRow>()
  const pageHttps = p.finalUrl.startsWith('https:')
  for (const l of p.links) {
    if (!l.url) continue
    const existing = map.get(l.url)
    if (existing) {
      existing.count++
      if (!existing.text && l.text) existing.text = l.text
      continue
    }
    map.set(l.url, { url: l.url, text: l.text, internal: l.internal, rel: l.rel, count: 1, flags: [] })
  }
  for (const row of map.values()) {
    const all = p.links.filter((l) => l.url === row.url)
    if (all.every((l) => !l.text)) row.flags.push('empty-text')
    else if (all.every((l) => GENERIC.test(l.text.trim()))) row.flags.push('generic-text')
    if (pageHttps && row.url.startsWith('http:')) row.flags.push('insecure')
    if (row.internal && row.rel.includes('nofollow')) row.flags.push('internal-nofollow')
  }
  return [...map.values()]
}

export function linkChecks(p: PageSnapshot, rows: LinkRow[]): CheckResult[] {
  const out: CheckResult[] = []
  const internal = rows.filter((r) => r.internal)
  const show = (rs: LinkRow[]) => rs.slice(0, 15).map((r) => `${r.text ? `“${r.text}” → ` : ''}${r.url}`).join('\n') + (rs.length > 15 ? `\n…and ${rs.length - 15} more` : '')
  const flagged = (f: LinkRow['flags'][number]) => rows.filter((r) => r.flags.includes(f))

  {
    const c = check({
      id: 'links.internal', category: 'onpage', impact: 'warning', effort: 'medium', label: 'Pages with no internal links',
      why: 'Internal links help visitors find related pages and help search engines discover and rank the rest of your site.',
    })
    out.push(
      internal.length === 0
        ? c.fail('No internal links found', { fix: 'Link to related pages on your site from within the content, and make sure your menu uses normal <a href> links.' })
        : c.pass(`${internal.length} unique internal link${internal.length === 1 ? '' : 's'}`),
    )
  }

  {
    const c = check({
      id: 'links.empty-text', category: 'onpage', impact: 'warning', effort: 'quick', label: 'Links without anchor text',
      why: 'Links with no text give search engines no clue what the target page is about, and screen readers announce them as just “link”.',
    })
    const empty = flagged('empty-text')
    out.push(
      empty.length
        ? c.fail(`${empty.length} link${empty.length === 1 ? ' has' : 's have'} no anchor text`, {
            found: show(empty),
            fix: 'Add visible text, or an aria-label for icon links, or alt text on the image inside the link.',
            snippet: '<a href="https://twitter.com/yourname" aria-label="Follow us on X"><svg …/></a>',
          })
        : c.pass('Every link has anchor text'),
    )
  }

  {
    const c = check({
      id: 'links.generic-text', category: 'onpage', impact: 'notice', effort: 'quick', label: 'Links with generic anchor text',
      why: 'Anchor text like “click here” wastes a chance to describe the linked page, which helps both SEO and accessibility.',
    })
    const generic = flagged('generic-text')
    out.push(
      generic.length
        ? c.fail(`${generic.length} link${generic.length === 1 ? ' uses' : 's use'} generic text like “click here”`, {
            found: show(generic),
            fix: 'Use words that describe the destination, e.g. “see our AdSense approval checklist” instead of “click here”.',
          })
        : c.pass('Anchor text is descriptive'),
    )
  }

  {
    const c = check({
      id: 'links.insecure', category: 'technical', impact: 'notice', effort: 'quick', label: 'Links to http:// pages',
      why: 'Links to http:// pages send visitors to an unencrypted page, and browsers may warn them.',
    })
    const insecure = flagged('insecure')
    out.push(
      insecure.length
        ? c.fail(`${insecure.length} link${insecure.length === 1 ? ' points' : 's point'} to http:// pages`, {
            found: show(insecure),
            fix: 'Change the links to https:// where the target site supports it. For your own pages this should always be possible.',
          })
        : c.pass('Links use https'),
    )
  }

  {
    const c = check({
      id: 'links.internal-nofollow', category: 'technical', impact: 'warning', effort: 'quick', label: 'Internal links marked nofollow',
      why: 'nofollow on your own links tells Google not to follow them, which can stop it discovering or valuing those pages.',
    })
    const nf = flagged('internal-nofollow')
    out.push(
      nf.length
        ? c.fail(`${nf.length} internal link${nf.length === 1 ? ' is' : 's are'} nofollow`, {
            found: show(nf),
            fix: 'Remove rel="nofollow" from links to your own pages. To keep a page out of Google, use noindex on that page instead.',
          })
        : c.pass('Internal links are followed'),
    )
  }

  {
    const c = check({
      id: 'links.count', category: 'onpage', impact: 'notice', effort: 'medium', label: 'Pages with too many links',
      why: 'Pages with hundreds of links dilute the value passed to each and are hard for visitors to use.',
    })
    out.push(
      p.links.length > 300
        ? c.fail(`Page has ${p.links.length} links`, { fix: 'Trim navigation, tag clouds and footer links so the important links stand out.' })
        : c.pass(`${p.links.length} links in total`),
    )
  }

  return out
}

/** Results for the Broken Link Checker, from link statuses. */
export function brokenLinkChecks(statuses: (UrlStatus & { internal: boolean; text: string })[]): CheckResult[] {
  const out: CheckResult[] = []
  const show = (rs: typeof statuses) =>
    rs.slice(0, 20).map((r) => `${r.status ? `HTTP ${r.status}` : r.note ?? 'Failed'} — ${r.url}${r.text ? ` (“${r.text}”)` : ''}`).join('\n') +
    (rs.length > 20 ? `\n…and ${rs.length - 20} more` : '')

  const brokenInt = statuses.filter((s) => s.outcome === 'broken' && s.internal)
  const brokenExt = statuses.filter((s) => s.outcome === 'broken' && !s.internal)
  const redirInt = statuses.filter((s) => s.outcome === 'redirect' && s.internal)
  const unverified = statuses.filter((s) => s.outcome === 'unverified')

  const ci = check({
    id: 'broken.internal', category: 'technical', impact: 'critical', effort: 'quick',
    why: 'Broken links to your own pages send visitors to errors and waste the crawl budget search engines spend on your site.',
  })
  out.push(
    brokenInt.length
      ? ci.fail(`${brokenInt.length} broken internal link${brokenInt.length === 1 ? '' : 's'}`, {
          found: show(brokenInt),
          fix: 'Update each link to the correct page, or restore the missing page. If a page moved, add a 301 redirect from the old address.',
        })
      : ci.pass('No broken internal links'),
  )

  const ce = check({
    id: 'broken.external', category: 'technical', impact: 'warning', effort: 'quick',
    why: 'Links to dead pages on other sites frustrate readers and make content look neglected.',
  })
  out.push(
    brokenExt.length
      ? ce.fail(`${brokenExt.length} broken external link${brokenExt.length === 1 ? '' : 's'}`, {
          found: show(brokenExt),
          fix: 'Replace each link with a working source (try the Internet Archive’s Wayback Machine for a copy), or remove it.',
        })
      : ce.pass('No broken external links'),
  )

  const cr = check({
    id: 'broken.redirects', category: 'technical', impact: 'notice', effort: 'quick',
    why: 'Internal links that go through redirects add a delay for visitors and an extra hop for crawlers.',
  })
  out.push(
    redirInt.length
      ? cr.fail(`${redirInt.length} internal link${redirInt.length === 1 ? ' goes' : 's go'} through a redirect`, {
          found: redirInt.slice(0, 20).map((r) => `${r.url} → ${r.finalUrl}`).join('\n'),
          fix: 'Point these links straight at the final address.',
        })
      : cr.pass('Internal links point straight at their pages'),
  )

  if (unverified.length) {
    out.push(check({
      id: 'broken.unverified', category: 'technical', impact: 'notice', effort: 'quick',
      why: 'Some sites block automated checkers or respond too slowly, so we can’t confirm these links either way.',
    }).fail(`${unverified.length} link${unverified.length === 1 ? '' : 's'} couldn’t be verified`, {
      found: show(unverified),
      fix: 'Open these links in your browser to confirm they work. No action is needed if they do.',
    }))
  }

  return out
}

export type { LinkInfo }
