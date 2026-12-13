/**
 * robots.txt parsing and matching per RFC 9309, as Google implements it:
 * - a crawler obeys the most specific matching user-agent group (all groups naming it are merged);
 *   if none names it, the "*" group; if there is none, everything is allowed
 * - among rules, the longest matching path wins; on a tie, Allow wins
 * - "*" matches any characters, "$" anchors the end
 */

import { safeFetch } from './fetcher'

export interface RobotsRule {
  type: 'allow' | 'disallow'
  path: string
  line: number
}

export interface RobotsGroup {
  agents: string[]
  rules: RobotsRule[]
  crawlDelay?: number
  line: number
}

export interface RobotsIssue {
  line: number
  message: string
  severity: 'warning' | 'notice'
}

export interface ParsedRobots {
  groups: RobotsGroup[]
  sitemaps: { url: string; line: number }[]
  issues: RobotsIssue[]
  lines: string[]
}

const KNOWN = new Set(['user-agent', 'allow', 'disallow', 'sitemap', 'crawl-delay', 'host', 'clean-param', 'noindex', 'request-rate', 'visit-time'])
const TYPOS: Record<string, string> = {
  'useragent': 'user-agent', 'user agent': 'user-agent', 'user-agents': 'user-agent',
  'dissallow': 'disallow', 'dissalow': 'disallow', 'disalow': 'disallow', 'disallowed': 'disallow',
  'site-map': 'sitemap', 'sitemaps': 'sitemap', 'allowed': 'allow',
}

export function parseRobots(text: string): ParsedRobots {
  const lines = text.replace(/^﻿/, '').split(/\r\n|\r|\n/)
  const groups: RobotsGroup[] = []
  const sitemaps: ParsedRobots['sitemaps'] = []
  const issues: RobotsIssue[] = []
  let current: RobotsGroup | null = null
  let lastWasAgent = false

  lines.forEach((raw, idx) => {
    const lineNo = idx + 1
    const line = raw.replace(/#.*$/, '').trim()
    if (!line) return
    const colon = line.indexOf(':')
    if (colon === -1) {
      issues.push({ line: lineNo, severity: 'warning', message: `Line has no colon, so crawlers ignore it: “${truncate(raw)}”` })
      return
    }
    let key = line.slice(0, colon).trim().toLowerCase()
    const value = line.slice(colon + 1).trim()
    if (TYPOS[key]) {
      issues.push({ line: lineNo, severity: 'warning', message: `“${line.slice(0, colon).trim()}” looks like a typo for “${TYPOS[key]}”. Google may still read it, but other crawlers won’t.` })
      key = TYPOS[key]
    } else if (!KNOWN.has(key)) {
      issues.push({ line: lineNo, severity: 'notice', message: `Unknown directive “${line.slice(0, colon).trim()}” is ignored.` })
      return
    }

    switch (key) {
      case 'user-agent': {
        if (!value) {
          issues.push({ line: lineNo, severity: 'warning', message: 'Empty user-agent line.' })
          return
        }
        if (!current || !lastWasAgent) {
          current = { agents: [], rules: [], line: lineNo }
          groups.push(current)
        }
        current.agents.push(value.toLowerCase())
        lastWasAgent = true
        return
      }
      case 'allow':
      case 'disallow': {
        lastWasAgent = false
        if (!current) {
          issues.push({ line: lineNo, severity: 'warning', message: `“${key}” appears before any user-agent line, so crawlers ignore it.` })
          return
        }
        if (value && !value.startsWith('/') && !value.startsWith('*')) {
          issues.push({ line: lineNo, severity: 'warning', message: `Path “${value}” should start with “/”. Crawlers may not match it as you expect.` })
        }
        // An empty Disallow means "allow everything" and is valid; an empty Allow does nothing.
        if (value || key === 'disallow') current.rules.push({ type: key, path: value, line: lineNo })
        return
      }
      case 'crawl-delay': {
        lastWasAgent = false
        if (current) current.crawlDelay = Number(value)
        issues.push({ line: lineNo, severity: 'notice', message: 'Google ignores Crawl-delay. Bing and Yandex respect it.' })
        return
      }
      case 'sitemap': {
        if (!/^https?:\/\//i.test(value)) {
          issues.push({ line: lineNo, severity: 'warning', message: `Sitemap URL must be absolute (start with https://): “${value}”.` })
        }
        sitemaps.push({ url: value, line: lineNo })
        return
      }
      case 'noindex':
        lastWasAgent = false
        issues.push({ line: lineNo, severity: 'warning', message: 'Google stopped supporting “Noindex” in robots.txt in 2019. Use a noindex meta tag or X-Robots-Tag header instead.' })
        return
      default:
        lastWasAgent = false
    }
  })

  return { groups, sitemaps, issues, lines }
}

/** The groups a crawler obeys. */
export function groupsFor(robots: ParsedRobots, agent: string): RobotsGroup[] {
  const ua = agent.toLowerCase()
  const named = (token: string) => robots.groups.filter((g) => g.agents.includes(token))
  let groups = ua === '*' ? [] : named(ua)
  // Google's special crawlers (Googlebot-Image, Googlebot-News…) fall back to Googlebot's rules.
  if (!groups.length && ua.startsWith('googlebot-')) groups = named('googlebot')
  if (groups.length) return groups
  // AdSense and Google Ads crawlers ignore the "*" group: only rules naming them apply.
  if (IGNORES_STAR.has(ua)) return []
  return named('*')
}

/** Google crawlers that don't obey "User-agent: *". */
export const IGNORES_STAR = new Set(['mediapartners-google', 'adsbot-google', 'adsbot-google-mobile'])

function patternToRegex(path: string): RegExp {
  const anchored = path.endsWith('$')
  const body = (anchored ? path.slice(0, -1) : path)
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*')
  return new RegExp(`^${body}${anchored ? '$' : ''}`)
}

/** Percent-encode the same way on both sides so "/café" and "/caf%C3%A9" match. */
function normalizePath(p: string): string {
  try {
    return encodeURI(decodeURI(p))
  } catch {
    return p
  }
}

export interface RobotsVerdict {
  allowed: boolean
  rule: RobotsRule | null
  /** Which group decided it, e.g. "googlebot" or "*". */
  group: string | null
}

/** Is `pathWithQuery` (e.g. "/blog/post?x=1") allowed for `agent`? */
export function isAllowed(robots: ParsedRobots, agent: string, pathWithQuery: string): RobotsVerdict {
  const groups = groupsFor(robots, agent)
  if (!groups.length) return { allowed: true, rule: null, group: null }
  const path = normalizePath(pathWithQuery || '/')
  let best: RobotsRule | null = null
  for (const g of groups) {
    for (const r of g.rules) {
      if (!r.path) continue // empty Disallow = allow all, matches nothing specific
      if (!patternToRegex(normalizePath(r.path)).test(path)) continue
      const len = r.path.length
      if (!best || len > best.path.length || (len === best.path.length && r.type === 'allow' && best.type === 'disallow')) best = r
    }
  }
  return { allowed: !best || best.type === 'allow', rule: best, group: groups[0].agents.find((a) => a !== '*') ?? '*' }
}

export interface RobotsFile {
  url: string
  status: number
  /** Google treats 4xx as "no robots.txt" (allow all) and 5xx/unreachable as "disallow all". */
  mode: 'parsed' | 'missing' | 'unreachable'
  text: string
  bytes: number
  parsed: ParsedRobots
  error?: string
}

/** Fetches /robots.txt for the origin of `url`. Follows up to 5 redirects like Google. */
export async function fetchRobots(url: string): Promise<RobotsFile> {
  const robotsUrl = new URL('/robots.txt', url).toString()
  try {
    const res = await safeFetch(robotsUrl, { maxRedirects: 5, maxBytes: 600 * 1024, accept: 'text/plain,*/*', timeoutMs: 8000 })
    if (res.status >= 200 && res.status < 300) {
      // Some sites serve their HTML homepage at /robots.txt; treat that as no rules.
      const looksHtml = /<html|<!doctype/i.test(res.body.slice(0, 500))
      const text = looksHtml ? '' : res.body
      return { url: res.finalUrl, status: res.status, mode: 'parsed', text, bytes: res.bytes, parsed: parseRobots(text), error: looksHtml ? 'html' : undefined }
    }
    if (res.status >= 400 && res.status < 500) {
      return { url: res.finalUrl, status: res.status, mode: 'missing', text: '', bytes: 0, parsed: parseRobots('') }
    }
    return { url: res.finalUrl, status: res.status, mode: 'unreachable', text: '', bytes: 0, parsed: parseRobots('') }
  } catch (e) {
    return { url: robotsUrl, status: 0, mode: 'unreachable', text: '', bytes: 0, parsed: parseRobots(''), error: (e as Error).message }
  }
}

/** Verdict that accounts for missing/unreachable files the way Google does. */
export function robotsVerdict(file: RobotsFile, agent: string, url: string): RobotsVerdict & { reason?: string } {
  if (file.mode === 'missing') return { allowed: true, rule: null, group: null, reason: 'No robots.txt, so everything is allowed.' }
  if (file.mode === 'unreachable') return { allowed: false, rule: null, group: null, reason: 'robots.txt could not be loaded, so Google pauses crawling the site.' }
  const u = new URL(url)
  return isAllowed(file.parsed, agent, u.pathname + u.search)
}

const truncate = (s: string) => (s.length > 60 ? `${s.slice(0, 59)}…` : s)

/** Crawl-delay (seconds) that applies to `agent`, if the site sets one. */
export function crawlDelayFor(robots: ParsedRobots, agent: string): number | null {
  for (const g of groupsFor(robots, agent)) if (g.crawlDelay && Number.isFinite(g.crawlDelay)) return g.crawlDelay
  return null
}
