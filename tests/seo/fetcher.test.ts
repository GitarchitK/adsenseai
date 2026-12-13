import { describe, expect, it, vi } from 'vitest'

// Make "rebind.example" resolve to loopback, as a malicious DNS record would.
vi.mock('node:dns', async (orig) => {
  const real = (await orig()) as typeof import('node:dns')
  const lookup = (host: string, opts: any, cb: any) => {
    if (host === 'rebind.example') return cb(null, [{ address: '127.0.0.1', family: 4 }])
    if (host === 'mixed.example') return cb(null, [{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.1', family: 4 }])
    return real.lookup(host, opts, cb)
  }
  return { ...real, default: { ...real, lookup }, lookup }
})

const safeFetch = async (url: string) => (await import('@/lib/seo/fetcher')).safeFetch(url)

async function errorCode(p: Promise<unknown>) {
  try {
    await p
    return 'ok'
  } catch (e: any) {
    return e?.code ?? 'other'
  }
}

describe('safeFetch', () => {
  it('refuses literal private IPs before connecting', async () => {
    expect(await errorCode(safeFetch('http://127.0.0.1/'))).toBe('blocked_host')
    expect(await errorCode(safeFetch('http://169.254.169.254/latest/meta-data/'))).toBe('blocked_host')
  })

  it('refuses hostnames that resolve to private IPs at connect time', async () => {
    expect(await errorCode(safeFetch('http://rebind.example/'))).toBe('blocked_host')
  })

  it('refuses when any resolved address is private', async () => {
    expect(await errorCode(safeFetch('http://mixed.example/'))).toBe('blocked_host')
  })
})
