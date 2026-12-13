import type { CheckResult } from '../types'
import { robotsVerdict, type RobotsFile } from '../robots'
import { check } from './helpers'

/** Crawlers shown in the access table. */
export const CRAWLERS: { agent: string; name: string; purpose: string }[] = [
  { agent: 'Googlebot', name: 'Googlebot', purpose: 'Google Search' },
  { agent: 'Bingbot', name: 'Bingbot', purpose: 'Bing and Copilot search' },
  { agent: 'Mediapartners-Google', name: 'Mediapartners-Google', purpose: 'AdSense ad matching' },
  { agent: 'Googlebot-Image', name: 'Googlebot-Image', purpose: 'Google Images' },
  { agent: 'GPTBot', name: 'GPTBot', purpose: 'OpenAI model training' },
  { agent: 'OAI-SearchBot', name: 'OAI-SearchBot', purpose: 'ChatGPT search' },
  { agent: 'ClaudeBot', name: 'ClaudeBot', purpose: 'Anthropic (Claude)' },
  { agent: 'PerplexityBot', name: 'PerplexityBot', purpose: 'Perplexity search' },
  { agent: 'Google-Extended', name: 'Google-Extended', purpose: 'Gemini training (not Search)' },
]

const MAX_BYTES = 500 * 1024

export function robotsChecks(file: RobotsFile, testUrl: string, agent: string): CheckResult[] {
  const out: CheckResult[] = []

  {
    const c = check({
      id: 'robots.fetch', category: 'technical', impact: 'critical', effort: 'medium',
      why: 'Google reads robots.txt before crawling. If it can’t load the file (a server error or timeout), it stops crawling your whole site until it can.',
    })
    if (file.mode === 'unreachable') {
      out.push(c.fail(file.status ? `robots.txt returns HTTP ${file.status}` : 'robots.txt could not be loaded', {
        found: file.error ?? file.url,
        fix: 'Make /robots.txt return 200 with your rules, or 404 if you have none. Server errors (5xx) are the one response that blocks crawling.',
      }))
    } else if (file.mode === 'missing') {
      out.push(check({
        id: 'robots.fetch', category: 'technical', impact: 'notice', effort: 'quick',
        why: 'Without a robots.txt, crawlers may access everything. That is fine, but the file is also where you point crawlers to your sitemap.',
      }).fail(`No robots.txt (HTTP ${file.status})`, {
        fix: 'Add a robots.txt at the root of your site. A minimal one allows everything and lists your sitemap.',
        snippet: `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', file.url).toString()}`,
      }))
    } else if (file.error === 'html') {
      out.push(c.fail('robots.txt returns an HTML page instead of rules', {
        severity: 'warning',
        fix: 'Your server returns a web page at /robots.txt (often the homepage or a 404 page with status 200). Serve a plain-text robots.txt file instead.',
      }))
    } else {
      out.push(c.pass(`robots.txt found (${file.bytes.toLocaleString()} bytes)`, file.url))
    }
  }

  if (file.mode !== 'parsed') return out

  if (file.bytes > MAX_BYTES) {
    out.push(check({
      id: 'robots.size', category: 'technical', impact: 'warning', effort: 'medium',
      why: 'Google only reads the first 500 KiB of robots.txt; rules after that are ignored.',
    }).fail('robots.txt is larger than 500 KiB', { fix: 'Simplify the file with wildcard rules instead of listing many individual URLs.' }))
  }

  {
    const c = check({
      id: 'robots.syntax', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'Lines crawlers can’t understand are silently ignored, so the rule you meant to set may not exist.',
    })
    const warnings = file.parsed.issues.filter((i) => i.severity === 'warning')
    out.push(
      warnings.length
        ? c.fail(`${warnings.length} problem${warnings.length === 1 ? '' : 's'} in robots.txt`, {
            found: warnings.slice(0, 15).map((i) => `Line ${i.line}: ${i.message}`).join('\n'),
            fix: 'Fix each line listed. Every rule needs a “Directive: value” format and must come after a User-agent line.',
          })
        : c.pass('No syntax problems'),
    )
    const notices = file.parsed.issues.filter((i) => i.severity === 'notice')
    if (notices.length) {
      out.push(check({
        id: 'robots.ignored', category: 'technical', impact: 'notice', effort: 'quick',
        why: 'Some directives are ignored by Google, so they don’t do what you might expect.',
      }).fail(`${notices.length} line${notices.length === 1 ? ' is' : 's are'} ignored by Google`, {
        found: notices.slice(0, 10).map((i) => `Line ${i.line}: ${i.message}`).join('\n'),
        fix: 'Remove these lines or keep them only for the crawlers that support them.',
      }))
    }
  }

  {
    const c = check({
      id: 'robots.block-all', category: 'technical', impact: 'critical', effort: 'quick',
      why: '“Disallow: /” for all crawlers blocks your entire site from Google. This is often left over from a staging site.',
    })
    const home = new URL('/', testUrl).toString()
    const g = robotsVerdict(file, 'Googlebot', home)
    out.push(
      !g.allowed
        ? c.fail('Googlebot is blocked from your homepage', {
            found: g.rule ? `Line ${g.rule.line}: Disallow: ${g.rule.path}` : undefined,
            fix: 'Remove the Disallow rule that blocks the whole site, unless you really mean to hide it from Google.',
          })
        : c.pass('Googlebot can crawl your homepage'),
    )
  }

  {
    const c = check({
      id: 'robots.test', category: 'technical', impact: 'critical', effort: 'quick',
      why: 'A page blocked in robots.txt can’t be crawled, so Google can’t read its content (it may still list the bare URL if other sites link to it).',
    })
    const v = robotsVerdict(file, agent, testUrl)
    const who = agent === '*' ? 'Crawlers' : agent
    const path = new URL(testUrl).pathname + new URL(testUrl).search
    out.push(
      v.allowed
        ? c.pass(`${who} can crawl ${path}`, v.rule ? `Line ${v.rule.line}: Allow: ${v.rule.path}` : 'No rule blocks this URL')
        : c.fail(`${who} is blocked from ${path}`, {
            severity: agent === 'Googlebot' || agent === '*' ? 'critical' : 'warning',
            found: v.rule ? `Line ${v.rule.line}: Disallow: ${v.rule.path}` : v.reason,
            fix: `If ${who} should see this page, remove or narrow the rule on line ${v.rule?.line ?? '?'}, or add a more specific Allow rule for this path.`,
          }),
    )
  }

  {
    const c = check({
      id: 'robots.resources', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'Google renders pages like a browser. If CSS or JavaScript is blocked, it may see a broken page and misjudge it as not mobile-friendly.',
    })
    const blocked = file.parsed.groups
      .filter((g) => g.agents.includes('*') || g.agents.includes('googlebot'))
      .flatMap((g) => g.rules)
      .filter((r) => r.type === 'disallow' && /(\.css|\.js)(?![a-z0-9])|^\/(wp-includes|assets|static|_next)(\/|$)/i.test(r.path))
    out.push(
      blocked.length
        ? c.fail('CSS or JavaScript files may be blocked', {
            found: blocked.map((r) => `Line ${r.line}: Disallow: ${r.path}`).join('\n'),
            fix: 'Allow crawlers to fetch the CSS and JavaScript your pages need to render.',
          })
        : c.pass('CSS and JavaScript are not blocked'),
    )
  }

  {
    const c = check({
      id: 'robots.sitemap', category: 'technical', impact: 'notice', effort: 'quick',
      why: 'Listing your sitemap in robots.txt helps every search engine find it, not just the ones you submit it to.',
    })
    const sm = file.parsed.sitemaps
    out.push(
      sm.length
        ? c.pass(`${sm.length} sitemap${sm.length === 1 ? '' : 's'} listed`, sm.map((s) => s.url).join('\n'))
        : c.fail('No sitemap listed', {
            fix: 'Add a Sitemap line with the full URL of your XML sitemap.',
            snippet: `Sitemap: ${new URL('/sitemap.xml', file.url).toString()}`,
          }),
    )
  }

  {
    const v = robotsVerdict(file, 'Mediapartners-Google', testUrl)
    const c = check({
      id: 'robots.adsense', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'AdSense’s crawler (Mediapartners-Google) reads pages to show relevant ads. If it’s blocked, you get fewer or less relevant ads. It ignores “User-agent: *” rules.',
    })
    out.push(
      v.allowed
        ? c.pass('AdSense crawler can access this page')
        : c.fail('AdSense crawler is blocked', {
            found: v.rule ? `Line ${v.rule.line}: Disallow: ${v.rule.path}` : undefined,
            fix: 'Allow it explicitly.',
            snippet: 'User-agent: Mediapartners-Google\nAllow: /',
          }),
    )
  }

  return out
}
