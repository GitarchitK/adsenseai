import type { CheckResult, PageSnapshot } from '../types'
import { check } from './helpers'

export interface HeaderRow {
  name: string
  value: string | null
  ok: boolean
  purpose: string
}

const SECURITY_HEADERS: { name: string; purpose: string }[] = [
  { name: 'strict-transport-security', purpose: 'Forces HTTPS on future visits' },
  { name: 'content-security-policy', purpose: 'Limits which scripts and resources can run' },
  { name: 'x-content-type-options', purpose: 'Stops browsers guessing file types' },
  { name: 'x-frame-options', purpose: 'Stops other sites framing your pages (clickjacking)' },
  { name: 'referrer-policy', purpose: 'Controls what your URLs reveal to other sites' },
  { name: 'permissions-policy', purpose: 'Turns off browser features you don’t use' },
]

export function headerRows(p: PageSnapshot): HeaderRow[] {
  const h = p.headers
  return SECURITY_HEADERS.map(({ name, purpose }) => {
    const value = h[name] ?? null
    let ok = value !== null
    if (name === 'x-frame-options' && !ok) ok = /frame-ancestors/i.test(h['content-security-policy'] ?? '')
    if (name === 'x-content-type-options') ok = /nosniff/i.test(value ?? '')
    return { name, value, ok, purpose }
  })
}

const days = (iso: string) => Math.floor((new Date(iso).getTime() - Date.now()) / 86_400_000)

export function securityChecks(p: PageSnapshot): CheckResult[] {
  const out: CheckResult[] = []
  const h = p.headers
  const https = p.finalUrl.startsWith('https:')

  {
    const c = check({
      id: 'security.https', category: 'technical', impact: 'critical', effort: 'medium',
      why: 'HTTPS is a Google ranking signal, and browsers label plain http pages “Not secure”, which drives visitors away.',
    })
    out.push(
      https
        ? c.pass('Page is served over HTTPS', p.tls?.protocol ?? undefined)
        : c.fail('Page is not served over HTTPS', { fix: 'Install a TLS certificate (free from Let’s Encrypt or your host) and redirect all http:// traffic to https://.' }),
    )
  }

  if (https && p.tls) {
    const left = days(p.tls.validTo)
    const c = check({
      id: 'security.certificate', category: 'technical', impact: 'critical', effort: 'quick',
      why: 'When a certificate expires, browsers show a full-page security warning and almost every visitor leaves.',
    })
    out.push(
      left < 0
        ? c.fail('SSL certificate has expired', { found: `Expired ${p.tls.validTo.slice(0, 10)}`, fix: 'Renew the certificate now and turn on automatic renewal.' })
        : left < 14
          ? c.fail(`SSL certificate expires in ${left} day${left === 1 ? '' : 's'}`, {
              severity: 'warning',
              found: `Valid until ${p.tls.validTo.slice(0, 10)}${p.tls.issuer ? `, issued by ${p.tls.issuer}` : ''}`,
              fix: 'Renew the certificate, and check that automatic renewal is working.',
            })
          : c.pass(`SSL certificate valid for ${left} more days`, `Until ${p.tls.validTo.slice(0, 10)}${p.tls.issuer ? ` · ${p.tls.issuer}` : ''}`),
    )
    if (p.tls.protocol && /^TLSv1(\.[01])?$/.test(p.tls.protocol)) {
      out.push(check({
        id: 'security.tls-version', category: 'technical', impact: 'warning', effort: 'medium',
        why: 'TLS 1.0 and 1.1 are deprecated and blocked by modern browsers.',
      }).fail(`Server uses ${p.tls.protocol}`, { fix: 'Enable TLS 1.2 and 1.3 on your server or CDN and turn off older versions.' }))
    }
  }

  if (https) {
    const insecure = p.resources.filter((r) => r.url.startsWith('http:'))
    const active = insecure.filter((r) => r.kind === 'script' || r.kind === 'style' || r.kind === 'iframe' || r.kind === 'form')
    const c = check({
      id: 'security.mixed-content', category: 'technical', impact: 'critical', effort: 'quick',
      why: 'An https page that loads http:// files has mixed content. Browsers block insecure scripts and styles (breaking the page) and may show a warning for images.',
    })
    out.push(
      insecure.length
        ? c.fail(`${insecure.length} resource${insecure.length === 1 ? '' : 's'} loaded over http://`, {
            severity: active.length ? 'critical' : 'warning',
            found: insecure.slice(0, 15).map((r) => `${r.kind}: ${r.url}`).join('\n'),
            fix: 'Change these URLs to https:// (or to relative paths for your own files). In WordPress, a search-and-replace of http://yourdomain to https://yourdomain usually fixes it.',
          })
        : c.pass('No mixed content'),
    )
  }

  {
    const hsts = h['strict-transport-security']
    const maxAge = Number(/max-age=(\d+)/i.exec(hsts ?? '')?.[1] ?? 0)
    const c = check({
      id: 'security.hsts', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'HSTS tells browsers to always use HTTPS for your site, protecting visitors on the first click from being downgraded to http.',
    })
    if (!https) {
      // Covered by the HTTPS check.
    } else if (!hsts) {
      out.push(c.fail('No HSTS header', { fix: 'Add a Strict-Transport-Security header once HTTPS works across the whole site.', snippet: 'Strict-Transport-Security: max-age=31536000; includeSubDomains' }))
    } else if (maxAge < 15_552_000) {
      out.push(c.fail('HSTS max-age is under 6 months', { severity: 'notice', found: hsts, fix: 'Raise max-age to at least 15552000 (6 months); 31536000 (1 year) is typical.' }))
    } else {
      out.push(c.pass('HSTS is enabled', hsts))
    }
  }

  for (const row of headerRows(p).filter((r) => r.name !== 'strict-transport-security')) {
    const c = check({ id: `security.header.${row.name}`, category: 'technical', impact: 'notice', effort: 'quick', why: `${row.purpose}.` })
    const snippets: Record<string, string> = {
      'content-security-policy': "Content-Security-Policy: default-src 'self'; img-src 'self' https: data:; script-src 'self' https://pagead2.googlesyndication.com",
      'x-content-type-options': 'X-Content-Type-Options: nosniff',
      'x-frame-options': 'X-Frame-Options: SAMEORIGIN',
      'referrer-policy': 'Referrer-Policy: strict-origin-when-cross-origin',
      'permissions-policy': 'Permissions-Policy: camera=(), microphone=(), geolocation=()',
    }
    out.push(
      row.ok
        ? c.pass(row.value ? `${headerName(row.name)} is set` : 'Framing is restricted by CSP frame-ancestors', row.value ?? undefined)
        : c.fail(`${headerName(row.name)} is missing`, {
            fix: row.name === 'content-security-policy'
              ? 'Add a Content-Security-Policy. Start in report-only mode, because a strict policy can block ads and analytics scripts.'
              : `Add the ${headerName(row.name)} header in your server, CDN or hosting settings.`,
            snippet: snippets[row.name],
          }),
    )
  }

  {
    const enc = (h['content-encoding'] ?? '').toLowerCase()
    const c = check({
      id: 'security.compression', category: 'performance', impact: 'warning', effort: 'quick',
      why: 'Compressing HTML with gzip or Brotli typically makes it 70–80% smaller, so pages load faster.',
    })
    out.push(
      /br|gzip|deflate|zstd/.test(enc)
        ? c.pass(`HTML is compressed (${enc})`)
        : p.bytes < 2048
          ? c.pass('Page is too small to need compression')
          : c.fail('HTML is not compressed', { found: `${Math.round(p.bytes / 1024)} KB uncompressed`, fix: 'Turn on gzip or Brotli compression in your server or CDN.' }),
    )
  }

  {
    const c = check({
      id: 'security.response-time', category: 'performance', impact: 'warning', effort: 'large',
      why: 'A slow server delays everything else on the page. Google recommends the server respond in under about 800 ms.',
    })
    out.push(
      p.timeMs > 1800
        ? c.fail(`Server took ${(p.timeMs / 1000).toFixed(1)} s to respond`, {
            fix: 'Use page caching, a CDN, a faster host, or fewer database queries. Measured from our server, so it includes network distance.',
          })
        : p.timeMs > 800
          ? c.fail(`Server took ${p.timeMs} ms to respond`, { severity: 'notice', fix: 'Page caching or a CDN usually brings this under 800 ms. Measured from our server, so it includes network distance.' })
          : c.pass(`Server responded in ${p.timeMs} ms`),
    )
  }

  {
    const leaks = [h['server'], h['x-powered-by'], h['x-aspnet-version']].filter((v): v is string => !!v && /\d/.test(v))
    if (leaks.length) {
      out.push(check({
        id: 'security.version-leak', category: 'technical', impact: 'notice', effort: 'quick',
        why: 'Revealing exact software versions makes it easier for attackers to find known vulnerabilities.',
      }).fail('Headers reveal software versions', { found: leaks.join('\n'), fix: 'Hide version numbers in the Server and X-Powered-By headers.' }))
    }
  }

  {
    const cc = h['cache-control']
    const c = check({
      id: 'security.cache', category: 'performance', impact: 'notice', effort: 'quick',
      why: 'Cache-Control tells browsers and CDNs how long they may reuse the page, which speeds up repeat visits.',
    })
    out.push(cc ? c.pass('Cache-Control is set', cc) : c.fail('No Cache-Control header on the page', { fix: 'Set Cache-Control, e.g. a short max-age with stale-while-revalidate for HTML, and long cache times for static files.' }))
  }

  return out
}

const headerName = (n: string) => n.replace(/(^|-)([a-z])/g, (_, d, c) => `${d}${c.toUpperCase()}`)
