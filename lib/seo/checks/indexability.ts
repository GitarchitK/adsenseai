import type { CheckResult, PageSnapshot } from '../types'
import { robotsVerdict, type RobotsFile } from '../robots'
import { check } from './helpers'

export interface IndexSignal {
  label: string
  ok: boolean | null
  detail: string
}

export interface IndexVerdict {
  indexable: boolean
  summary: string
  signals: IndexSignal[]
}

const HREFLANG = /^(x-default|[a-z]{2,3}(-[a-z]{4})?(-([a-z]{2}|\d{3}))?)$/i

function robotsDirectives(p: PageSnapshot): string {
  const meta = [p.metaRobots].filter(Boolean)
  // X-Robots-Tag may target a specific bot: "googlebot: noindex".
  const header = (p.headers['x-robots-tag'] ?? '')
    .split(/,(?![^:]*:)/)
    .map((s) => s.trim())
    .filter((s) => !/^[\w-]+:/.test(s) || /^googlebot:/i.test(s))
    .map((s) => s.replace(/^googlebot:\s*/i, ''))
  return [...meta, ...header].join(', ').toLowerCase()
}

const stripSlash = (u: string) => u.replace(/\/+$/, '').toLowerCase()

export function indexabilityVerdict(p: PageSnapshot, robots: RobotsFile): IndexVerdict {
  const signals: IndexSignal[] = []
  const directives = robotsDirectives(p)
  const noindex = /\bnoindex\b|\bnone\b/.test(directives)
  const rv = robotsVerdict(robots, 'Googlebot', p.finalUrl)
  const canonicalElsewhere = !!p.canonical && stripSlash(p.canonical) !== stripSlash(p.finalUrl)

  signals.push({ label: 'HTTP status', ok: p.status >= 200 && p.status < 300, detail: `${p.status}${p.hops.length > 1 ? ` after ${p.hops.length - 1} redirect(s)` : ''}` })
  signals.push({
    label: 'robots.txt',
    ok: rv.allowed,
    detail: rv.allowed ? (robots.mode === 'missing' ? 'No robots.txt (allowed)' : 'Googlebot is allowed') : rv.rule ? `Blocked by line ${rv.rule.line}: Disallow: ${rv.rule.path}` : rv.reason ?? 'Blocked',
  })
  signals.push({ label: 'Robots meta tag and header', ok: !noindex, detail: directives || 'No directives (defaults to index, follow)' })
  signals.push({
    label: 'Canonical',
    ok: canonicalElsewhere ? false : p.canonical ? true : null,
    detail: !p.canonical ? 'Not set (Google chooses)' : canonicalElsewhere ? `Points to ${p.canonical}` : 'Points to this page',
  })
  signals.push({ label: 'Content', ok: p.mainWordCount >= 50 ? true : null, detail: `${p.mainWordCount} words of main content in the HTML` })

  let summary: string
  let indexable = true
  if (p.status >= 400 || p.status < 200) {
    indexable = false
    summary = `Not indexable: the page returns HTTP ${p.status}.`
  } else if (!rv.allowed) {
    indexable = false
    summary = 'Not indexable: robots.txt blocks Googlebot from this page, so Google can’t read it.'
  } else if (noindex) {
    indexable = false
    summary = 'Not indexable: a noindex directive tells Google to leave this page out.'
  } else if (canonicalElsewhere) {
    summary = 'Indexable, but the canonical tag tells Google another URL is the main version, so this one will probably not appear in results.'
  } else {
    summary = 'Indexable: nothing stops Google from crawling and indexing this page.'
  }
  return { indexable, summary, signals }
}

export function indexabilityChecks(p: PageSnapshot, robots: RobotsFile): CheckResult[] {
  const out: CheckResult[] = []
  const rv = robotsVerdict(robots, 'Googlebot', p.finalUrl)
  const directives = robotsDirectives(p)

  {
    const c = check({
      id: 'index.status', category: 'technical', impact: 'critical', effort: 'medium',
      why: 'Only pages that return 200 OK can be indexed.',
    })
    out.push(
      p.status >= 200 && p.status < 300
        ? c.pass(`Returns ${p.status} OK`)
        : c.fail(`Returns HTTP ${p.status}`, { fix: 'Make the page return 200, or redirect it (301) to the right page.' }),
    )
  }

  {
    const c = check({
      id: 'index.robots-txt', category: 'technical', impact: 'critical', effort: 'quick',
      why: 'Google can’t crawl pages blocked by robots.txt, so it can’t see their content or a noindex tag on them.',
    })
    out.push(
      rv.allowed
        ? c.pass('robots.txt allows Googlebot')
        : c.fail('robots.txt blocks Googlebot', {
            found: rv.rule ? `Line ${rv.rule.line}: Disallow: ${rv.rule.path}` : rv.reason,
            fix: 'Remove or narrow the Disallow rule if this page should be in Google. To keep a page out of results, use noindex instead, which needs crawling to work.',
          }),
    )
  }

  {
    const c = check({
      id: 'index.noindex', category: 'technical', impact: 'critical', effort: 'quick',
      why: 'noindex in a robots meta tag or X-Robots-Tag header removes the page from Google.',
    })
    out.push(
      /\bnoindex\b|\bnone\b/.test(directives)
        ? c.fail('Page is set to noindex', { found: directives, fix: 'Remove noindex if this page should appear in Google. Some CMSs add it when “discourage search engines” is on.' })
        : c.pass('No noindex directive'),
    )
    if (!rv.allowed && /\bnoindex\b/.test(directives)) {
      out.push(check({
        id: 'index.blocked-noindex', category: 'technical', impact: 'warning', effort: 'quick',
        why: 'Google can’t see a noindex tag on a page it isn’t allowed to crawl, so the URL can still show up in results if other sites link to it.',
      }).fail('noindex is hidden behind a robots.txt block', { fix: 'To remove the page from Google, allow crawling in robots.txt so Google can see the noindex.' }))
    }
  }

  {
    const c = check({
      id: 'index.canonical', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'The canonical tag tells Google which URL to index when several show the same content.',
    })
    if (p.canonicals.length > 1) {
      out.push(c.fail(`${p.canonicals.length} conflicting canonical tags`, { found: p.canonicals.join('\n'), fix: 'Keep exactly one canonical tag. When they disagree, Google ignores them all.' }))
    } else if (!p.canonical) {
      out.push(c.fail('No canonical tag', { severity: 'notice', fix: 'Add a canonical tag pointing to this page’s preferred URL.', snippet: `<link rel="canonical" href="${p.finalUrl}">` }))
    } else if (stripSlash(p.canonical) !== stripSlash(p.finalUrl)) {
      out.push(c.fail('Canonical points to a different URL', {
        severity: 'notice',
        found: `This page: ${p.finalUrl}\nCanonical: ${p.canonical}`,
        fix: 'Correct if this page is a copy (e.g. a tracking or filtered URL). Otherwise point the canonical at this page.',
      }))
    } else {
      out.push(c.pass('Canonical points to this page'))
    }
  }

  if (p.hreflang.length) {
    const c = check({
      id: 'index.hreflang', category: 'technical', impact: 'warning', effort: 'medium',
      why: 'hreflang tells Google which language or country version to show. Errors make Google ignore the annotations.',
    })
    const bad = p.hreflang.filter((h) => !HREFLANG.test(h.lang) || !/^https?:\/\//.test(h.href))
    const self = p.hreflang.some((h) => stripSlash(h.href) === stripSlash(p.finalUrl) || (p.canonical && stripSlash(h.href) === stripSlash(p.canonical)))
    const problems = [
      ...bad.map((h) => `Invalid: hreflang="${h.lang}" href="${h.href}"`),
      ...(self ? [] : ['No hreflang entry points back to this page (each version must list itself).']),
    ]
    out.push(
      problems.length
        ? c.fail(`hreflang has ${problems.length} problem${problems.length === 1 ? '' : 's'}`, {
            found: problems.join('\n'),
            fix: 'Use ISO language codes (e.g. en, en-GB, x-default), absolute URLs, and include a self-referencing entry on every version.',
          })
        : c.pass(`${p.hreflang.length} hreflang tags look valid`),
    )
  }

  {
    const c = check({
      id: 'index.content', category: 'content', impact: 'warning', effort: 'large',
      why: 'Pages with almost no text in the HTML may be seen as thin, or as empty if the content only appears after JavaScript runs.',
    })
    out.push(
      p.mainWordCount < 50
        ? c.fail(`Only ${p.mainWordCount} words of content in the HTML`, {
            fix: 'If the page builds its content with JavaScript, render it on the server so search engines see it straight away. Otherwise add meaningful content.',
          })
        : c.pass(`${p.mainWordCount} words of content in the HTML`),
    )
  }

  return out
}
