import { Redis } from '@upstash/redis'
import { Ratelimit } from '@upstash/ratelimit'
import { createHash } from 'node:crypto'

/**
 * Cache and rate limiting. Uses Upstash Redis when UPSTASH_REDIS_REST_URL/TOKEN are set
 * (production), otherwise an in-memory fallback that is fine for local development but
 * not shared between serverless instances.
 */

// Upstash's own names, or the KV_* names the Vercel Marketplace integration sets.
const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN

const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null

if (!redis && process.env.NODE_ENV === 'production') {
  console.warn('[seo-store] No Upstash Redis configured: audits will fail across serverless instances.')
}

export const hasRedis = redis !== null

// ── In-memory fallback ────────────────────────────────────────
// Kept on globalThis: Next.js can load route handlers and pages as separate module copies in one
// process (and reloads modules in dev), and they must share one store.
const g = globalThis as typeof globalThis & { __seoMemoryStore?: Map<string, { value: unknown; expires: number }> }
const memory = (g.__seoMemoryStore ??= new Map())

function memGet<T>(key: string): T | null {
  const hit = memory.get(key)
  if (!hit) return null
  if (hit.expires < Date.now()) {
    memory.delete(key)
    return null
  }
  return hit.value as T
}

function memSet(key: string, value: unknown, ttlSeconds: number) {
  if (memory.size > 500) memory.delete(memory.keys().next().value as string)
  memory.set(key, { value, expires: Date.now() + ttlSeconds * 1000 })
}

// ── Cache ─────────────────────────────────────────────────────
export const hashKey = (...parts: string[]) => createHash('sha256').update(parts.join('\u0000')).digest('hex').slice(0, 32)

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    return redis ? ((await redis.get<T>(key)) ?? null) : memGet<T>(key)
  } catch (err) {
    console.error('[seo-cache] get failed', err)
    return null
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try {
    if (redis) await redis.set(key, value, { ex: ttlSeconds })
    else memSet(key, value, ttlSeconds)
  } catch (err) {
    console.error('[seo-cache] set failed', err)
  }
}

// ── Rate limits ───────────────────────────────────────────────
export type LimitKind = 'scan' | 'audit' | 'ai' | 'pay'

/** Requests per IP per day. */
export const DAILY_LIMITS: Record<LimitKind, number> = {
  scan: Number(process.env.LIMIT_SCANS_PER_DAY ?? 60),
  audit: Number(process.env.LIMIT_AUDITS_PER_DAY ?? 5),
  ai: Number(process.env.LIMIT_AI_PER_DAY ?? 20),
  // Checkout attempts; generous, only there to stop order spam.
  pay: Number(process.env.LIMIT_PAY_PER_DAY ?? 40),
}

const limiters = redis
  ? (Object.fromEntries(
      (Object.keys(DAILY_LIMITS) as LimitKind[]).map((kind) => [
        kind,
        new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(DAILY_LIMITS[kind], '1 d'), prefix: `seo-rl:${kind}`, analytics: false }),
      ]),
    ) as Record<LimitKind, Ratelimit>)
  : null

export interface LimitResult {
  ok: boolean
  remaining: number
  /** Unix ms when the oldest request falls out of the window. */
  reset: number
}

export async function checkLimit(kind: LimitKind, ip: string): Promise<LimitResult> {
  if (limiters) {
    try {
      const r = await limiters[kind].limit(ip)
      return { ok: r.success, remaining: r.remaining, reset: r.reset }
    } catch (err) {
      // Never block users because Redis is down; log and allow.
      console.error('[seo-ratelimit] failed', err)
      return { ok: true, remaining: DAILY_LIMITS[kind], reset: Date.now() }
    }
  }
  const key = `rl:${kind}:${ip}`
  const day = 24 * 60 * 60 * 1000
  const now = Date.now()
  const hits = (memGet<number[]>(key) ?? []).filter((t) => t > now - day)
  if (hits.length >= DAILY_LIMITS[kind]) return { ok: false, remaining: 0, reset: hits[0] + day }
  hits.push(now)
  memSet(key, hits, 24 * 60 * 60)
  return { ok: true, remaining: DAILY_LIMITS[kind] - hits.length, reset: hits[0] + day }
}

/** Client IP from Vercel / proxy headers. */
export function clientIp(headers: Headers): string {
  return (
    headers.get('x-real-ip') ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0'
  )
}

// ── Locks and deletes (audit jobs) ────────────────────────────
/** Sets the key only if it doesn't exist. Returns true when this caller got it (a lock). */
export async function cacheSetNX(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
  try {
    if (redis) return (await redis.set(key, value, { nx: true, ex: ttlSeconds })) === 'OK'
    if (memGet(key) !== null) return false
    memSet(key, value, ttlSeconds)
    return true
  } catch (err) {
    console.error('[seo-cache] setnx failed', err)
    return false
  }
}

export async function cacheDel(key: string): Promise<void> {
  try {
    if (redis) await redis.del(key)
    else memory.delete(key)
  } catch (err) {
    console.error('[seo-cache] del failed', err)
  }
}
