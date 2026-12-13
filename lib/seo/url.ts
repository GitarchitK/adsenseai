import ipaddr from 'ipaddr.js'
import { ScanError } from './types'

const ALLOWED_PORTS = new Set(['', '80', '443', '8080', '8443'])
const BLOCKED_HOSTNAMES = [/^localhost$/i, /\.localhost$/i, /\.local$/i, /\.internal$/i, /^metadata\.google\.internal$/i]

/**
 * Turns what a user typed into an absolute http(s) URL, or throws a ScanError with a readable message.
 * "example.com/page" becomes "https://example.com/page".
 */
export function normalizeUrl(input: string): URL {
  const raw = (input ?? '').trim()
  if (!raw) throw new ScanError('Enter a website address to scan.', 'invalid_url')
  if (raw.length > 2048) throw new ScanError('That address is too long.', 'invalid_url')

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`
  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    throw new ScanError('That doesn’t look like a website address. Try something like example.com.', 'invalid_url')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ScanError('Only http:// and https:// addresses can be scanned.', 'invalid_url')
  }
  if (url.username || url.password) {
    throw new ScanError('Addresses with a username or password can’t be scanned.', 'invalid_url')
  }
  assertPublicHost(url)
  url.hash = ''
  return url
}

/** Rejects hostnames and ports that point at private infrastructure. DNS results are checked separately at connect time. */
export function assertPublicHost(url: URL) {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (BLOCKED_HOSTNAMES.some((re) => re.test(host))) {
    throw new ScanError('Local and internal addresses can’t be scanned.', 'blocked_host')
  }
  if (!ALLOWED_PORTS.has(url.port)) {
    throw new ScanError('Only standard web ports (80, 443, 8080, 8443) can be scanned.', 'blocked_host')
  }
  if (ipaddr.isValid(host)) {
    if (!isPublicIp(host)) throw new ScanError('Private and local IP addresses can’t be scanned.', 'blocked_host')
    return
  }
  // A real public hostname has at least one dot and a letter in its last label.
  if (!host.includes('.') || !/[a-z]/i.test(host.split('.').pop() ?? '')) {
    throw new ScanError('That doesn’t look like a public website address.', 'invalid_url')
  }
}

/** True only for globally routable unicast addresses. Covers loopback, private, link-local (cloud metadata), CGNAT, multicast, reserved and IPv4-mapped IPv6. */
export function isPublicIp(address: string): boolean {
  if (!ipaddr.isValid(address)) return false
  let ip = ipaddr.parse(address)
  if (ip.kind() === 'ipv6' && (ip as ipaddr.IPv6).isIPv4MappedAddress()) {
    ip = (ip as ipaddr.IPv6).toIPv4Address()
  }
  return ip.range() === 'unicast'
}

/** Resolves `href` against `base`, returning null for non-web links. */
export function resolveUrl(href: string, base: string): string | null {
  const h = href.trim()
  if (!h || /^(javascript|mailto|tel|data|sms|ftp):/i.test(h) || h.startsWith('#')) return null
  try {
    const u = new URL(h, base)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
    u.hash = ''
    return u.toString()
  } catch {
    return null
  }
}

/** Same site = same hostname ignoring a leading "www.". */
export function sameSite(a: string, b: string): boolean {
  try {
    const strip = (h: string) => h.toLowerCase().replace(/^www\./, '')
    return strip(new URL(a).hostname) === strip(new URL(b).hostname)
  } catch {
    return false
  }
}
