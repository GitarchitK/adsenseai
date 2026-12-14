import { Redis } from '@upstash/redis'
import { Ratelimit } from '@upstash/ratelimit'
import { createHash } from 'node:crypto'

/**
 * Cache and rate limiting. Uses Upstash Redis when UPSTASH_REDIS_REST_URL/TOKEN are set
 * (production), otherwise an in-memory fallback that is fine for local development but
 * not shared between serverless instances.
 */

/**
 * Finds the Upstash REST credentials under Upstash's own names, the KV_* names the Vercel Marketplace
 * integration sets, or either of those behind a custom prefix the integration lets you choose
 * (e.g. STORAGE_KV_REST_API_URL). Exported for tests.
 */
export function findRedisEnv(env: Record<string, string | undefined>): { url: string; token: string; source: string } | null {
  const pairs: [string, string][] = [
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
  ]
  for (const [u, t] of pairs) if (env[u] && env[t]) return { url: env[u]!, token: env[t]!, source: u }
  for (const name of Object.keys(env).sort()) {
    for (const [u, t] of pairs) {
      if (name !== u && name.endsWith(`_${u}`)) {
        const token = env[name.slice(0, -u.length) + t]
        if (env[name] && token) return { url: env[name]!, token, source: name }
      }
    }
  }
  // Some integrations set only a connection string (REDIS_URL, KV_URL…). For an Upstash database the
  // REST endpoint is the same host over HTTPS, and the REST token is the connection password.
  for (const name of connectionUrlNames(env)) {
    const upstash = upstashFromConnectionUrl(env[name]!)
    if (upstash) return { ...upstash, source: name }
  }
  return null
}

/** Env names that hold a redis:// connection string. */
function connectionUrlNames(env: Record<string, string | undefined>): string[] {
  return Object.keys(env)
    .filter((n) => /(^|_)(REDIS|KV)_URL$/.test(n) && /^rediss?:\/\//.test(env[n] ?? ''))
    .sort()
}

export function upstashFromConnectionUrl(value: string): { url: string; token: string } | null {
  try {
    const u = new URL(value)
    if (!/^rediss?:$/.test(u.protocol) || !u.hostname.endsWith('.upstash.io') || !u.password) return null
    return { url: `https://${u.hostname}`, token: decodeURIComponent(u.password) }
  } catch {
    return null
  }
}

/** For the status check: names only (never values) of variables that look Redis-related. */
export function redisEnvNames(env: Record<string, string | undefined>): string[] {
  return Object.keys(env)
    .filter((n) => /REDIS|UPSTASH|(^|_)KV_/i.test(n) && !!env[n])
    .sort()
}

/** True when a redis:// connection string exists but points somewhere other than Upstash (no REST API). */
export function hasNonUpstashConnectionUrl(env: Record<string, string | undefined>): boolean {
  return connectionUrlNames(env).some((n) => !upstashFromConnectionUrl(env[n]!))
}

const redisEnv = findRedisEnv(process.env)
const redis = redisEnv ? new Redis({ url: redisEnv.url, token: redisEnv.token }) : null

/** On Vercel (and other serverless hosts) each request can run on a different instance. */
export const isServerless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY)

if (!redis && isServerless) {
  console.warn('[seo-store] No Upstash Redis configured: full audits can’t work across serverless instances.')
}

export const hasRedis = redis !== null

/** Thrown when audit progress couldn't be saved, so the audit stops with a clear message instead of losing work. */
export class StorageError extends Error {
  constructor(message = 'Audit progress couldn’t be saved.') {
    super(message)
    this.name = 'StorageError'
  }
}

/** Which storage this server uses, and whether it answers. No secrets. */
export interface StorageStatus {
  storage: 'redis' | 'memory'
  /** The env variable the credentials came from. */
  source: string | null
  reachable: boolean
  serverless: boolean
  /** Names (not values) of Redis-related variables this deployment can see. */
  envNames: string[]
  /** A redis:// URL to a non-Upstash server, which this app can't use. */
  nonUpstashUrl: boolean
  /** Vercel environment and commit, to confirm which deployment answered. */
  vercelEnv: string | null
  commit: string | null
  /** Node.js version the server runs (firebase-admin needs 22+). */
  node: string
  error?: string
}

/** Which storage this server uses, and whether it answers. No secrets. */
export async function storageStatus(): Promise<StorageStatus> {
  const base = {
    source: redisEnv?.source ?? null,
    serverless: isServerless,
    envNames: redisEnvNames(process.env),
    nonUpstashUrl: hasNonUpstashConnectionUrl(process.env),
    vercelEnv: process.env.VERCEL_ENV ?? null,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    node: process.version,
  }
  if (!redis) return { storage: 'memory', reachable: true, ...base }
  try {
    await redis.ping()
    return { storage: 'redis', reachable: true, ...base }
  } catch (err) {
    return { storage: 'redis', reachable: false, ...base, error: (err as Error).message.slice(0, 200) }
  }
}

// ── In-memory fallback ────────────────────────────────────────
// Kept on globalThis: Next.js can load route handlers and pages as separate module copies in one
// process (and reloads modules in dev), and they must share one store.
const g = globalThis as typeof globalThis & { __seoMemoryStore?: Map<string, { value: unknown; expires: number; pinned?: boolean }> }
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

function memSet(key: string, value: unknown, ttlSeconds: number, pinned = false) {
  // Evict the oldest ordinary cache entry when full; audit progress (pinned) is never evicted.
  if (memory.size > 500) {
    for (const [k, v] of memory) {
      if (!v.pinned) {
        memory.delete(k)
        break
      }
    }
  }
  memory.set(key, { value, expires: Date.now() + ttlSeconds * 1000, pinned })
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

/** Like cacheSet, but a failed write throws: for data that must not be lost (audit progress). */
export async function cacheSetStrict(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try {
    if (redis) await redis.set(key, value, { ex: ttlSeconds })
    else memSet(key, value, ttlSeconds, true)
  } catch (err) {
    console.error('[seo-cache] strict set failed', key, err)
    throw new StorageError()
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
