import http from 'node:http'
import https from 'node:https'
import dns from 'node:dns'
import zlib from 'node:zlib'
import type { TLSSocket } from 'node:tls'
import type { LookupFunction } from 'node:net'
import { assertPublicHost, isPublicIp, normalizeUrl } from './url'
import { ScanError, type FetchResult, type Hop, type TlsInfo } from './types'

export const USER_AGENT =
  'Mozilla/5.0 (compatible; AdSenseCheckerBot/1.0; +https://www.adsensechecker.in/tools)'

export interface FetchOptions {
  /** Whole-request timeout including redirects, ms. */
  timeoutMs?: number
  maxBytes?: number
  maxRedirects?: number
  /** HEAD skips the body: used for link and image checks. */
  method?: 'GET' | 'HEAD'
  /** Follow redirects (true) or return the first response (false). */
  followRedirects?: boolean
  accept?: string
  /** Keep the undecoded body bytes in `raw` (e.g. for .gz sitemaps). */
  keepRaw?: boolean
  /** Body is binary (images): skip text decoding, keep `raw`. */
  binary?: boolean
  /** Override the User-Agent, e.g. to see how a site treats a named crawler. */
  userAgent?: string
}

const DEFAULTS: Required<FetchOptions> = {
  timeoutMs: 10_000,
  maxBytes: 5 * 1024 * 1024,
  maxRedirects: 10,
  method: 'GET',
  followRedirects: true,
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  keepRaw: false,
  binary: false,
  userAgent: USER_AGENT,
}

/**
 * DNS lookup that refuses non-public addresses. It runs at connect time for every request and
 * redirect hop, so a hostname that resolves to a private IP (or is re-pointed after a check)
 * can never be reached.
 */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  lookupWithRetry(hostname, options as dns.LookupOptions, (err, addresses) => {
    if (err) return callback(err, '', 0)
    const list = addresses as dns.LookupAddress[]
    const bad = list.find((a) => !isPublicIp(a.address))
    if (bad || list.length === 0) {
      const e = new ScanError('This address points to a private network and can’t be scanned.', 'blocked_host')
      return callback(e as unknown as NodeJS.ErrnoException, '', 0)
    }
    if ((options as dns.LookupOptions).all) return (callback as any)(null, list)
    callback(null, list[0].address, list[0].family)
  })
}

/** DNS lookup with one retry: resolvers occasionally fail under load, and a retry usually succeeds. */
function lookupWithRetry(hostname: string, options: dns.LookupOptions, cb: (err: NodeJS.ErrnoException | null, addresses: dns.LookupAddress[]) => void, attempt = 0) {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err && attempt === 0 && ['ENOTFOUND', 'EAI_AGAIN', 'ETIMEOUT', 'ESERVFAIL'].includes(err.code ?? '')) {
      setTimeout(() => lookupWithRetry(hostname, options, cb, 1), 300)
      return
    }
    cb(err, (addresses as dns.LookupAddress[]) ?? [])
  })
}

interface RawResponse {
  status: number
  headers: Record<string, string>
  body: Buffer
  truncated: boolean
  tls?: TlsInfo
}

function tlsInfo(socket: unknown): TlsInfo | undefined {
  const sock = socket as Partial<TLSSocket> | null
  if (!sock?.getPeerCertificate) return undefined
  try {
    const cert = sock.getPeerCertificate()
    if (!cert || !cert.valid_to) return undefined
    const issuer = cert.issuer as unknown as Record<string, string> | undefined
    return {
      validFrom: new Date(cert.valid_from).toISOString(),
      validTo: new Date(cert.valid_to).toISOString(),
      issuer: issuer?.O ?? issuer?.CN ?? null,
      subject: (cert.subject as unknown as Record<string, string> | undefined)?.CN ?? null,
      protocol: sock.getProtocol?.() ?? null,
    }
  } catch {
    return undefined
  }
}

function requestOnce(url: URL, opts: Required<FetchOptions>, signal: AbortSignal): Promise<RawResponse> {
  const lib = url.protocol === 'https:' ? https : http
  return new Promise((resolve, reject) => {
    const req = lib.request(
      url,
      {
        method: opts.method,
        lookup: safeLookup,
        signal,
        headers: {
          'User-Agent': opts.userAgent,
          Accept: opts.accept,
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
        },
      },
      (res) => {
        const headers: Record<string, string> = {}
        for (const [k, v] of Object.entries(res.headers)) {
          if (v !== undefined) headers[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : String(v)
        }
        const status = res.statusCode ?? 0
        const tls = url.protocol === 'https:' ? tlsInfo(res.socket) : undefined
        const isRedirect = status >= 300 && status < 400 && headers.location
        if (opts.method === 'HEAD' || isRedirect) {
          res.resume()
          return resolve({ status, headers, body: Buffer.alloc(0), truncated: false, tls })
        }

        const enc = (headers['content-encoding'] ?? '').toLowerCase()
        let stream: NodeJS.ReadableStream = res
        if (enc.includes('br')) stream = res.pipe(zlib.createBrotliDecompress())
        else if (enc.includes('gzip')) stream = res.pipe(zlib.createGunzip())
        else if (enc.includes('deflate')) stream = res.pipe(zlib.createInflate())

        const chunks: Buffer[] = []
        let size = 0
        let truncated = false
        stream.on('data', (chunk: Buffer) => {
          if (truncated) return
          size += chunk.length
          if (size > opts.maxBytes) {
            truncated = true
            chunks.push(chunk.subarray(0, chunk.length - (size - opts.maxBytes)))
            res.destroy()
            return resolve({ status, headers, body: Buffer.concat(chunks), truncated, tls })
          }
          chunks.push(chunk)
        })
        stream.on('end', () => resolve({ status, headers, body: Buffer.concat(chunks), truncated, tls }))
        stream.on('error', (e) => (truncated ? undefined : reject(e)))
      },
    )
    req.on('error', reject)
    req.end()
  })
}

function decode(body: Buffer, contentType: string): string {
  let charset = /charset=([^;]+)/i.exec(contentType)?.[1]?.trim().replace(/["']/g, '')
  if (!charset) {
    const head = body.subarray(0, 2048).toString('latin1')
    charset = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1]
  }
  try {
    return new TextDecoder(charset || 'utf-8').decode(body)
  } catch {
    return new TextDecoder('utf-8').decode(body)
  }
}

function friendlyError(err: unknown, url: URL): ScanError {
  if (err instanceof ScanError) return err
  const e = err as NodeJS.ErrnoException & { cause?: unknown }
  if (e?.name === 'AbortError' || e?.code === 'ABORT_ERR') {
    return new ScanError(`${url.hostname} took too long to respond. Try again, or check the site is online.`, 'timeout', 504)
  }
  if (e?.cause instanceof ScanError) return e.cause
  switch (e?.code) {
    case 'ENOTFOUND':
      return new ScanError(`We couldn’t find ${url.hostname}. Check the spelling of the address.`, 'fetch_failed', 502)
    case 'EAI_AGAIN':
      // Temporary DNS failure: the name may well be right, so don't blame the spelling.
      return new ScanError(`We couldn’t look up ${url.hostname} just now (a temporary DNS problem). Please try again in a moment.`, 'fetch_failed', 503)
    case 'ECONNREFUSED':
      return new ScanError(`${url.hostname} refused the connection. The site may be down.`, 'fetch_failed', 502)
    case 'ECONNRESET':
      return new ScanError(`${url.hostname} closed the connection. It may be blocking automated scanners.`, 'fetch_failed', 502)
    case 'CERT_HAS_EXPIRED':
    case 'DEPTH_ZERO_SELF_SIGNED_CERT':
    case 'UNABLE_TO_VERIFY_LEAF_SIGNATURE':
    case 'ERR_TLS_CERT_ALTNAME_INVALID':
      return new ScanError(`${url.hostname} has an invalid SSL certificate (${e.code}). Browsers will show a security warning.`, 'fetch_failed', 502)
  }
  return new ScanError(`We couldn’t load ${url.hostname}. ${e?.message ?? ''}`.trim(), 'fetch_failed', 502)
}

/**
 * Fetches a public URL safely: http(s) only, public IPs only (checked on every hop at connect time),
 * capped size, overall timeout, manual redirects with every hop recorded.
 */
export async function safeFetch(input: string | URL, options: FetchOptions = {}): Promise<FetchResult> {
  const opts = { ...DEFAULTS, ...options }
  const start = Date.now()
  const requestedUrl = typeof input === 'string' ? normalizeUrl(input) : input
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs)

  const hops: Hop[] = []
  let current = requestedUrl
  try {
    for (let i = 0; ; i++) {
      assertPublicHost(current)
      let res: RawResponse
      try {
        res = await requestOnce(current, opts, controller.signal)
      } catch (err) {
        throw friendlyError(err, current)
      }
      const location = res.headers.location
      const isRedirect = res.status >= 300 && res.status < 400 && !!location
      hops.push({ url: current.toString(), status: res.status, location })

      if (isRedirect && opts.followRedirects) {
        if (i >= opts.maxRedirects) {
          throw new ScanError(`Too many redirects (more than ${opts.maxRedirects}). The site may have a redirect loop.`, 'too_many_redirects', 502)
        }
        let next: URL
        try {
          next = new URL(location!, current)
        } catch {
          throw new ScanError(`The site redirected to an invalid address: ${location}`, 'fetch_failed', 502)
        }
        if (next.protocol !== 'http:' && next.protocol !== 'https:') {
          throw new ScanError(`The site redirected to a non-web address: ${next.protocol}`, 'fetch_failed', 502)
        }
        next.hash = ''
        current = next
        continue
      }

      const contentType = res.headers['content-type'] ?? ''
      return {
        requestedUrl: requestedUrl.toString(),
        finalUrl: current.toString(),
        status: res.status,
        headers: res.headers,
        hops,
        body: res.body.length && !opts.binary ? decode(res.body, contentType) : '',
        raw: opts.keepRaw || opts.binary ? res.body : undefined,
        tls: res.tls,
        bytes: res.body.length,
        truncated: res.truncated,
        timeMs: Date.now() - start,
        contentType,
      }
    }
  } finally {
    clearTimeout(timer)
  }
}

/** 403 and 429 almost always mean the site is refusing automated tools, not that the page is broken. */
export function assertNotBlocked(res: FetchResult) {
  const host = new URL(res.finalUrl).hostname
  if (res.status === 429) {
    throw new ScanError(`${host} is limiting automated requests right now (HTTP 429). Wait a few minutes and try again.`, 'fetch_failed', 503)
  }
  if (res.status === 403) {
    throw new ScanError(`${host} refused our scanner (HTTP 403). If the page opens in your browser, a firewall or bot protection is blocking automated tools; search engines may be treated differently.`, 'fetch_failed', 502)
  }
}

/** Fetches a page and insists it is HTML. */
export async function fetchHtml(input: string | URL, options?: FetchOptions): Promise<FetchResult> {
  const res = await safeFetch(input, options)
  assertNotBlocked(res)
  const isHtml = /html|xml/i.test(res.contentType) || (!res.contentType && /<html|<!doctype html/i.test(res.body.slice(0, 1000)))
  if (res.status < 400 && !isHtml) {
    throw new ScanError(`That address returns ${res.contentType || 'a non-HTML file'}, not a web page.`, 'not_html', 422)
  }
  return res
}
