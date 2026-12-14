import { afterEach, describe, expect, it, vi } from 'vitest'
import { findRedisEnv } from '@/lib/seo/store'

describe('findRedisEnv', () => {
  it('finds Upstash and Vercel KV names, with or without a custom prefix', () => {
    expect(findRedisEnv({ UPSTASH_REDIS_REST_URL: 'u', UPSTASH_REDIS_REST_TOKEN: 't' })).toMatchObject({ url: 'u', token: 't', source: 'UPSTASH_REDIS_REST_URL' })
    expect(findRedisEnv({ KV_REST_API_URL: 'u', KV_REST_API_TOKEN: 't' })).toMatchObject({ source: 'KV_REST_API_URL' })
    expect(findRedisEnv({ STORAGE_KV_REST_API_URL: 'u', STORAGE_KV_REST_API_TOKEN: 't' })).toMatchObject({ url: 'u', token: 't', source: 'STORAGE_KV_REST_API_URL' })
    expect(findRedisEnv({ SEO_UPSTASH_REDIS_REST_URL: 'u', SEO_UPSTASH_REDIS_REST_TOKEN: 't' })).toMatchObject({ source: 'SEO_UPSTASH_REDIS_REST_URL' })
  })

  it('needs both the URL and the token', () => {
    expect(findRedisEnv({ KV_REST_API_URL: 'u' })).toBeNull()
    expect(findRedisEnv({ STORAGE_KV_REST_API_URL: 'u', OTHER_KV_REST_API_TOKEN: 't' })).toBeNull()
    expect(findRedisEnv({})).toBeNull()
  })
})

describe('audits on a serverless host without Redis', () => {
  afterEach(() => {
    delete process.env.VERCEL
    vi.resetModules()
  })

  it('refuses to start, and the status check explains why', async () => {
    process.env.VERCEL = '1'
    vi.resetModules()
    const route = await import('@/app/api/audit/route')
    const res = await route.POST(
      new Request('https://www.adsensechecker.in/api/audit', { method: 'POST', body: JSON.stringify({ url: 'example.com' }), headers: { origin: 'https://www.adsensechecker.in', host: 'www.adsensechecker.in' } }),
    )
    expect(res.status).toBe(503)
    expect((await res.json()).error.code).toBe('storage')

    const status = await (await route.GET()).json()
    expect(status).toMatchObject({ storage: 'memory', serverless: true, auditsWork: false })
    expect(status.advice).toContain('Upstash Redis')
  })
})
