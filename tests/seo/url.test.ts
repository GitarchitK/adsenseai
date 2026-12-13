import { describe, expect, it } from 'vitest'
import { isPublicIp, normalizeUrl, resolveUrl, sameSite } from '@/lib/seo/url'
import { ScanError } from '@/lib/seo/types'

const code = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    return e instanceof ScanError ? e.code : 'other'
  }
  return 'ok'
}

describe('normalizeUrl', () => {
  it('adds https:// and drops the fragment', () => {
    expect(normalizeUrl('example.com/page#top').toString()).toBe('https://example.com/page')
    expect(normalizeUrl('  http://Example.com  ').toString()).toBe('http://example.com/')
  })

  it('rejects empty, non-web and credentialed URLs', () => {
    expect(code(() => normalizeUrl(''))).toBe('invalid_url')
    expect(code(() => normalizeUrl('ftp://example.com'))).toBe('invalid_url')
    expect(code(() => normalizeUrl('javascript:alert(1)'))).toBe('invalid_url')
    expect(code(() => normalizeUrl('https://user:pass@example.com'))).toBe('invalid_url')
    expect(code(() => normalizeUrl('not a url'))).toBe('invalid_url')
  })

  it('blocks local and private hosts', () => {
    for (const u of [
      'localhost', 'http://localhost:3000', 'app.localhost', 'printer.local', 'metadata.google.internal',
      '127.0.0.1', 'http://10.0.0.5', '192.168.1.1', '172.16.0.1', '169.254.169.254', '100.64.0.1',
      'http://[::1]/', 'http://[::ffff:127.0.0.1]/', 'http://0.0.0.0/',
    ]) {
      expect(code(() => normalizeUrl(u)), u).toBe('blocked_host')
    }
  })

  it('blocks non-standard ports', () => {
    expect(code(() => normalizeUrl('example.com:22'))).toBe('blocked_host')
    expect(code(() => normalizeUrl('example.com:8443'))).toBe('ok')
  })

  it('rejects single-label hostnames', () => {
    expect(code(() => normalizeUrl('intranet'))).toBe('invalid_url')
  })
})

describe('isPublicIp', () => {
  it('accepts public addresses only', () => {
    expect(isPublicIp('8.8.8.8')).toBe(true)
    expect(isPublicIp('2606:4700:4700::1111')).toBe(true)
    for (const ip of ['127.0.0.1', '10.1.2.3', '172.31.255.255', '192.168.0.1', '169.254.169.254', '100.100.100.100', '0.0.0.0', '224.0.0.1', '::1', 'fe80::1', 'fc00::1', '::ffff:10.0.0.1', 'nonsense']) {
      expect(isPublicIp(ip), ip).toBe(false)
    }
  })
})

describe('resolveUrl / sameSite', () => {
  it('resolves relative links and skips non-web ones', () => {
    expect(resolveUrl('/a?b=1#c', 'https://x.com/dir/page')).toBe('https://x.com/a?b=1')
    expect(resolveUrl('../up', 'https://x.com/dir/page')).toBe('https://x.com/up')
    expect(resolveUrl('mailto:a@b.com', 'https://x.com')).toBeNull()
    expect(resolveUrl('#top', 'https://x.com')).toBeNull()
    expect(resolveUrl('javascript:void(0)', 'https://x.com')).toBeNull()
  })

  it('treats www and bare domain as the same site', () => {
    expect(sameSite('https://www.x.com/a', 'http://x.com/b')).toBe(true)
    expect(sameSite('https://blog.x.com', 'https://x.com')).toBe(false)
  })
})
