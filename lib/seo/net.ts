import { safeFetch } from './fetcher'
import { ScanError } from './types'

export interface UrlStatus {
  url: string
  /** Final HTTP status, or 0 when the request failed. */
  status: number
  finalUrl: string
  redirected: boolean
  contentType: string
  /** Bytes from content-length, when the server sent it. */
  size: number | null
  /**
   * ok: 2xx · redirect: ended 2xx after redirects · broken: 4xx/5xx/DNS failure ·
   * unverified: blocked bots, rate-limited or timed out (we can't say it's broken) · skipped: not checked.
   */
  outcome: 'ok' | 'redirect' | 'broken' | 'unverified' | 'skipped'
  note?: string
  timeMs: number
}

/** Status codes that usually mean "this server blocks bots", not "this page is gone". */
const BOT_BLOCK = new Set([401, 403, 429, 999])

/** Checks one URL: HEAD first, GET (first 64 KB) when the server doesn't support HEAD properly. */
export async function checkUrl(url: string, timeoutMs = 6000): Promise<UrlStatus> {
  const start = Date.now()
  const base = { url, finalUrl: url, redirected: false, contentType: '', size: null as number | null }
  try {
    // Default (browser-style) Accept header: some servers, GitHub among them, answer "*/*" with 400.
    let res = await safeFetch(url, { method: 'HEAD', timeoutMs })
    // Some servers (support.google.com among them) answer HEAD with 404/405 but GET with 200,
    // so confirm every HEAD error with a real GET before calling a link broken.
    if (res.status >= 400) {
      res = await safeFetch(url, { method: 'GET', timeoutMs, maxBytes: 64 * 1024 })
    }
    const len = Number(res.headers['content-length'])
    const out: UrlStatus = {
      url,
      status: res.status,
      finalUrl: res.finalUrl,
      redirected: res.hops.length > 1,
      contentType: res.headers['content-type'] ?? '',
      size: Number.isFinite(len) && len > 0 ? len : null,
      outcome: 'ok',
      timeMs: Date.now() - start,
    }
    if (BOT_BLOCK.has(res.status)) {
      out.outcome = 'unverified'
      out.note = res.status === 429 ? 'The site is rate-limiting requests.' : 'The site blocks automated checks; open it in a browser to confirm.'
    } else if (res.status >= 400) {
      out.outcome = 'broken'
    } else if (res.status >= 300) {
      out.outcome = 'broken'
      out.note = 'Redirect without a valid destination.'
    } else if (out.redirected) {
      out.outcome = 'redirect'
    }
    return out
  } catch (e) {
    const err = e as ScanError
    const timeMs = Date.now() - start
    if (err?.code === 'timeout') return { ...base, status: 0, outcome: 'unverified', note: 'Timed out.', timeMs }
    if (err?.code === 'blocked_host') return { ...base, status: 0, outcome: 'skipped', note: 'Private address, not checked.', timeMs }
    if (err?.code === 'too_many_redirects') return { ...base, status: 0, outcome: 'broken', note: 'Redirect loop.', timeMs }
    if (err?.code === 'invalid_url') return { ...base, status: 0, outcome: 'broken', note: 'Invalid URL.', timeMs }
    const msg = err?.message ?? ''
    if (/couldn’t find/i.test(msg)) return { ...base, status: 0, outcome: 'broken', note: 'Domain does not exist.', timeMs }
    return { ...base, status: 0, outcome: 'unverified', note: msg || 'Could not connect.', timeMs }
  }
}

/**
 * Checks many URLs with limited concurrency and an overall deadline. URLs not reached before the
 * deadline come back as "skipped", so a slow site never makes the whole tool fail.
 */
export async function checkUrls(urls: string[], { concurrency = 8, deadlineMs = 40_000, timeoutMs = 6000 } = {}): Promise<UrlStatus[]> {
  const results: UrlStatus[] = new Array(urls.length)
  const stopAt = Date.now() + deadlineMs
  let next = 0

  async function worker() {
    while (next < urls.length) {
      const i = next++
      if (Date.now() > stopAt) {
        results[i] = { url: urls[i], finalUrl: urls[i], status: 0, redirected: false, contentType: '', size: null, outcome: 'skipped', note: 'Not checked: time limit reached.', timeMs: 0 }
        continue
      }
      results[i] = await checkUrl(urls[i], Math.min(timeoutMs, Math.max(1000, stopAt - Date.now())))
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker))
  return results
}

/** Runs async work over items with limited concurrency, preserving order. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        out[i] = await fn(items[i], i)
      }
    }),
  )
  return out
}
