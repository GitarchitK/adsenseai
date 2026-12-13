import type { CheckResult, Hop } from '../types'
import { check } from './helpers'

export interface ChainResult {
  /** The address we started from. */
  start: string
  hops: Hop[]
  finalUrl: string | null
  finalStatus: number | null
  error?: string
  /** Code of the error, e.g. too_many_redirects. */
  errorCode?: string
  /** meta refresh found on the final page. */
  metaRefresh?: string | null
  /** Is this the address the user typed. */
  primary: boolean
}

const TEMPORARY = new Set([302, 303, 307])

export function redirectChecks(chains: ChainResult[]): CheckResult[] {
  const out: CheckResult[] = []
  const main = chains.find((c) => c.primary)!
  const redirects = main.hops.filter((h) => h.status >= 300 && h.status < 400)

  {
    const c = check({
      id: 'redirects.final', category: 'technical', impact: 'critical', effort: 'medium',
      why: 'The address you checked has to end on a working page (200 OK) for visitors and search engines to reach it.',
    })
    if (main.errorCode === 'too_many_redirects') {
      out.push(c.fail('Redirect loop', {
        found: main.hops.slice(0, 10).map((h) => `${h.status} ${h.url}`).join('\n'),
        fix: 'The redirects send visitors around in a circle. Check your server, CDN and CMS redirect rules (often an http/https or www rule fighting another).',
      }))
    } else if (main.error) {
      out.push(c.fail('The address could not be loaded', { found: main.error, fix: 'Check the domain is correct and the site is online.' }))
    } else if (main.finalStatus && main.finalStatus >= 400) {
      out.push(c.fail(`Ends on an error page (HTTP ${main.finalStatus})`, {
        found: main.finalUrl ?? undefined,
        fix: 'Point the redirect at a live page, or restore the page it should land on.',
      }))
    } else {
      out.push(c.pass(`Ends on a working page (HTTP ${main.finalStatus})`, main.finalUrl ?? undefined))
    }
  }

  if (!main.error) {
    const c = check({
      id: 'redirects.chain', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'Every extra redirect adds a round trip for visitors. Google follows up to 10 hops but recommends going straight to the final page.',
    })
    out.push(
      redirects.length >= 2
        ? c.fail(`Redirect chain with ${redirects.length} hops`, {
            found: main.hops.map((h) => `${h.status} ${h.url}`).join('\n'),
            fix: `Redirect ${main.start} straight to ${main.finalUrl} in one step, and update links to use the final address.`,
          })
        : c.pass(redirects.length ? 'Single redirect' : 'No redirects'),
    )

    const temp = redirects.filter((h) => TEMPORARY.has(h.status))
    const ct = check({
      id: 'redirects.type', category: 'technical', impact: 'notice', effort: 'quick',
      why: '301 and 308 redirects say a page moved for good, so search engines move rankings to the new address. 302 and 307 say the move is temporary.',
    })
    out.push(
      temp.length
        ? ct.fail(`${temp.length} temporary redirect${temp.length === 1 ? '' : 's'} (${[...new Set(temp.map((h) => h.status))].join(', ')})`, {
            found: temp.map((h) => `${h.status} ${h.url} → ${h.location}`).join('\n'),
            fix: 'If the move is permanent, change these to 301 (or 308) redirects.',
          })
        : redirects.length
          ? ct.pass(`Redirect${redirects.length === 1 ? ' is' : 's are'} permanent (${[...new Set(redirects.map((h) => h.status))].join(', ')})`)
          : ct.pass('No redirects to check'),
    )

    if (main.metaRefresh) {
      out.push(check({
        id: 'redirects.meta-refresh', category: 'technical', impact: 'warning', effort: 'quick',
        why: 'Meta refresh redirects are slow, can break the back button, and search engines handle them less reliably than server redirects.',
      }).fail('Page uses a meta refresh', { found: main.metaRefresh, fix: 'Replace it with a 301 redirect on the server.' }))
    }
  }

  // HTTPS: does the http:// version end on https?
  const httpChain = chains.find((c) => c.start.startsWith('http:') && sameHost(c.start, main.start))
  if (httpChain && !httpChain.error) {
    const c = check({
      id: 'redirects.https', category: 'technical', impact: 'critical', effort: 'quick',
      why: 'Visitors who type your address without https should be sent to the secure version; otherwise browsers mark the site “Not secure” and you get duplicate pages.',
    })
    out.push(
      httpChain.finalUrl?.startsWith('https:')
        ? c.pass('http:// redirects to https://', `${httpChain.start} → ${httpChain.finalUrl}`)
        : c.fail('http:// does not redirect to https://', {
            found: `${httpChain.start} → ${httpChain.finalUrl}`,
            fix: 'Add a site-wide 301 redirect from http:// to https://. Most hosts and CDNs have an “Always use HTTPS” switch.',
          }),
    )
  }

  // www vs non-www: both should end on the same host.
  const alt = chains.find((c) => !sameHost(c.start, main.start) && c.start.startsWith('https:'))
  if (alt && main.finalUrl) {
    const c = check({
      id: 'redirects.www', category: 'technical', impact: 'warning', effort: 'quick',
      why: 'If both www and non-www versions load, search engines see two copies of every page and split ranking signals between them.',
    })
    const mainHost = new URL(main.finalUrl).hostname
    if (alt.error) {
      out.push(c.fail(`${new URL(alt.start).hostname} doesn’t load`, {
        severity: 'notice',
        found: alt.error,
        fix: `Visitors who type ${new URL(alt.start).hostname} get an error. Add a DNS record for it and redirect it to ${mainHost}.`,
      }))
    } else if (alt.finalUrl && new URL(alt.finalUrl).hostname !== mainHost) {
      out.push(c.fail('www and non-www both load separately', {
        found: `${alt.start} → ${alt.finalUrl}\n${main.start} → ${main.finalUrl}`,
        fix: `Pick one version and 301-redirect the other to it (e.g. ${new URL(alt.start).hostname} → ${mainHost}).`,
      }))
    } else {
      out.push(c.pass(`${new URL(alt.start).hostname} redirects to ${mainHost}`))
    }
  }

  return out
}

function sameHost(a: string, b: string) {
  try {
    return new URL(a).hostname === new URL(b).hostname
  } catch {
    return false
  }
}

