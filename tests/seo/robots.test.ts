import { describe, expect, it } from 'vitest'
import { isAllowed, parseRobots, robotsVerdict, type RobotsFile } from '@/lib/seo/robots'
import { robotsChecks } from '@/lib/seo/checks/robots'

const TXT = `# comment
User-agent: *
Disallow: /admin/
Allow: /admin/public/
Disallow: /*.pdf$
Disallow: /search

User-agent: Googlebot
User-agent: Bingbot
Disallow: /private
Allow: /private/ok

User-agent: GPTBot
Disallow: /

Sitemap: https://example.com/sitemap.xml
Crawl-delay: 5
Dissallow: /typo
Noindex: /old
nonsense line
`

const parsed = parseRobots(TXT)
const allowed = (agent: string, path: string) => isAllowed(parsed, agent, path).allowed

describe('robots.txt parsing', () => {
  it('groups agents and collects sitemaps', () => {
    expect(parsed.groups.map((g) => g.agents)).toEqual([['*'], ['googlebot', 'bingbot'], ['gptbot']])
    expect(parsed.sitemaps.map((s) => s.url)).toEqual(['https://example.com/sitemap.xml'])
  })

  it('reports typos, unsupported directives and bad lines', () => {
    const msgs = parsed.issues.map((i) => `${i.line}:${i.severity}`)
    expect(msgs).toContain('18:warning') // Dissallow typo
    expect(msgs).toContain('19:warning') // Noindex
    expect(msgs).toContain('20:warning') // no colon
    expect(msgs).toContain('17:notice') // Crawl-delay
  })
})

describe('robots.txt matching (Google rules)', () => {
  it('uses the most specific group, not * as well', () => {
    expect(allowed('Googlebot', '/admin/')).toBe(true) // googlebot group has no /admin rule
    expect(allowed('Googlebot', '/private/x')).toBe(false)
    expect(allowed('bingbot', '/private/x')).toBe(false)
    expect(allowed('SomeBot', '/admin/x')).toBe(false)
  })

  it('longest match wins and Allow wins ties', () => {
    expect(allowed('SomeBot', '/admin/public/page')).toBe(true)
    expect(allowed('Googlebot', '/private/ok/page')).toBe(true)
    const tie = parseRobots('User-agent: *\nDisallow: /page\nAllow: /page')
    expect(isAllowed(tie, 'x', '/page').allowed).toBe(true)
  })

  it('supports * and $ wildcards', () => {
    expect(allowed('SomeBot', '/files/report.pdf')).toBe(false)
    expect(allowed('SomeBot', '/files/report.pdf?x=1')).toBe(true)
    expect(allowed('SomeBot', '/search?q=1')).toBe(false)
  })

  it('blocks everything for a Disallow: / group', () => {
    expect(allowed('GPTBot', '/')).toBe(false)
    expect(isAllowed(parsed, 'GPTBot', '/').rule?.line).toBe(14)
  })

  it('treats empty Disallow as allow-all', () => {
    expect(isAllowed(parseRobots('User-agent: *\nDisallow:'), 'x', '/anything').allowed).toBe(true)
  })

  it('AdSense crawler ignores the * group; Googlebot-Image falls back to Googlebot', () => {
    const r = parseRobots('User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nDisallow: /nope')
    expect(isAllowed(r, 'Mediapartners-Google', '/page').allowed).toBe(true)
    expect(isAllowed(r, 'Googlebot-Image', '/nope').allowed).toBe(false)
    expect(isAllowed(r, 'Googlebot-Image', '/page').allowed).toBe(true)
  })

  it('handles missing and unreachable files like Google', () => {
    const base = { url: 'https://x.com/robots.txt', text: '', bytes: 0, parsed: parseRobots('') }
    expect(robotsVerdict({ ...base, status: 404, mode: 'missing' }, 'Googlebot', 'https://x.com/a').allowed).toBe(true)
    expect(robotsVerdict({ ...base, status: 503, mode: 'unreachable' }, 'Googlebot', 'https://x.com/a').allowed).toBe(false)
  })
})

describe('robotsChecks', () => {
  it('flags a site-wide block and a blocked tested URL', () => {
    const file: RobotsFile = { url: 'https://x.com/robots.txt', status: 200, mode: 'parsed', text: 'User-agent: *\nDisallow: /', bytes: 25, parsed: parseRobots('User-agent: *\nDisallow: /') }
    const r = Object.fromEntries(robotsChecks(file, 'https://x.com/page', 'Googlebot').map((c) => [c.id, c.severity]))
    expect(r['robots.block-all']).toBe('critical')
    expect(r['robots.test']).toBe('critical')
    expect(r['robots.sitemap']).toBe('notice')
    expect(r['robots.adsense']).toBe('passed') // AdSense ignores *
  })
})
