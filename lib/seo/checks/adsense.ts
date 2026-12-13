import type { CheckResult, PageSnapshot } from '../types'
import { robotsVerdict, type RobotsFile } from '../robots'
import { check } from './helpers'

/** Pages AdSense reviewers expect to find, with link text/URL patterns to find them. */
export const REQUIRED_PAGES: { key: 'privacy' | 'about' | 'contact' | 'terms'; label: string; pattern: RegExp; required: boolean }[] = [
  { key: 'privacy', label: 'Privacy policy', pattern: /privacy|datenschutz|privacidad|confidentialit/i, required: true },
  { key: 'about', label: 'About page', pattern: /\babout\b|who we are|our story|about-us/i, required: true },
  { key: 'contact', label: 'Contact page', pattern: /contact|get in touch|reach us/i, required: true },
  { key: 'terms', label: 'Terms or disclaimer', pattern: /terms|conditions|disclaimer|legal/i, required: false },
]

export interface FoundPage {
  key: (typeof REQUIRED_PAGES)[number]['key']
  label: string
  url: string | null
  status: number | null
  words: number | null
}

/** Finds the required pages from links on the homepage (and other crawled pages). */
export function findRequiredPages(pages: PageSnapshot[]): Record<FoundPage['key'], string | null> {
  const out: Record<FoundPage['key'], string | null> = { privacy: null, about: null, contact: null, terms: null }
  for (const req of REQUIRED_PAGES) {
    for (const p of pages) {
      const link = p.links.find((l) => l.url && l.internal && (req.pattern.test(l.text) || req.pattern.test(new URL(l.url).pathname)))
      if (link?.url) {
        out[req.key] = link.url
        break
      }
    }
  }
  return out
}

/** Below this, the page looks like a placeholder. Contact pages are naturally short. */
const MIN_WORDS: Record<FoundPage['key'], number> = { privacy: 300, about: 120, contact: 40, terms: 150 }

const PRIVACY_TERMS: { label: string; pattern: RegExp }[] = [
  { label: 'cookies', pattern: /cookie/i },
  { label: 'Google or third-party vendors', pattern: /google|third[- ]party vendor/i },
  { label: 'advertising / personalised ads', pattern: /advertis|personali[sz]ed ads|interest[- ]based/i },
  { label: 'how to opt out (Ads Settings)', pattern: /opt[- ]out|ads settings|adssettings|aboutads/i },
]

/** Always a sign of unfinished content, wherever it appears. */
const PLACEHOLDER_STRONG = /lorem ipsum|this is an example page|just another wordpress site|welcome to wordpress\. this is your first post/i
/** Only a sign when it's the page's headline, or the page has almost nothing else: articles may discuss these phrases. */
const PLACEHOLDER_WEAK = /^(coming soon|under construction|hello world!?|sample page|page not found)$|coming soon|under construction/i

export function placeholderReason(p: PageSnapshot): string | null {
  const strong = PLACEHOLDER_STRONG.exec(p.text)?.[0]
  if (strong) return strong
  const h1 = p.headings.find((h) => h.level === 1)?.text ?? ''
  for (const head of [h1, p.title ?? '']) {
    if (/^(coming soon|under construction|hello world!?|sample page)\b/i.test(head.trim())) return head.trim()
  }
  if (p.mainWordCount < 150) return PLACEHOLDER_WEAK.exec(p.mainText)?.[0] ?? null
  return null
}

/** Words that often indicate content AdSense doesn't allow. A hint for review, not a verdict. */
const RISK_TERMS: { topic: string; pattern: RegExp }[] = [
  { topic: 'Adult content', pattern: /\b(porn|xxx|nude|escort|sex cam)\b/i },
  { topic: 'Pirated or cracked software', pattern: /\b(cracked (software|apk|version|game)|crack download|keygen|serial key generator|nulled (theme|plugin)s?|mod apk|warez|torrent download)\b/i },
  { topic: 'Gambling', pattern: /\b(casino|betting tips|slot machine|sportsbook)\b/i },
  { topic: 'Hacking', pattern: /\b(hack (any|facebook|instagram|whatsapp)|password cracker|ddos tool)\b/i },
  { topic: 'Drugs', pattern: /\b(buy (weed|cannabis|cocaine|mdma)|recreational drugs)\b/i },
  { topic: 'Weapons', pattern: /\b(buy (guns|ammo|firearms)|gun parts for sale)\b/i },
]

export interface AdsTxt {
  status: number | null
  lines: string[]
  googleLines: string[]
}

export function adsenseChecks(input: {
  home: PageSnapshot
  pages: PageSnapshot[]
  required: FoundPage[]
  privacyText: string | null
  robots: RobotsFile
  adsTxt: AdsTxt
  sitemapUrls: number
  brokenInternal: string[]
}): CheckResult[] {
  const { home, pages, required, privacyText, robots, adsTxt } = input
  const out: CheckResult[] = []

  for (const r of required) {
    const def = REQUIRED_PAGES.find((d) => d.key === r.key)!
    const c = check({
      id: `adsense.page.${r.key}`, category: 'content', impact: def.required ? 'critical' : 'notice', effort: 'medium',
      why:
        r.key === 'privacy'
          ? 'AdSense requires a privacy policy that explains how ads and cookies use visitor data.'
          : r.key === 'about'
            ? 'Reviewers look for who runs the site. An About page with real details builds trust with them and with readers.'
            : r.key === 'contact'
              ? 'A way to contact the site owner is one of the first things reviewers check.'
              : 'Terms or a disclaimer aren’t required, but they make a site look complete and trustworthy.',
    })
    if (!r.url) {
      out.push(c.fail(`${r.label} not found`, { fix: `Create a ${r.label.toLowerCase()} and link it from your footer or menu on every page.` }))
    } else if (r.status !== null && (r.status >= 400 || r.status === 0)) {
      out.push(c.fail(`${r.label} link is broken`, { found: `${r.url} (HTTP ${r.status || 'error'})`, fix: 'Fix the link or restore the page.' }))
    } else if (r.words !== null && r.words < MIN_WORDS[r.key]) {
      out.push(c.fail(`${r.label} is very short (${r.words} words)`, { severity: 'warning', found: r.url, fix: 'Write a complete page. Short placeholder pages look unfinished to reviewers.' }))
    } else {
      out.push(c.pass(`${r.label} found`, r.url))
    }
  }

  if (privacyText) {
    const missing = PRIVACY_TERMS.filter((t) => !t.pattern.test(privacyText))
    const c = check({
      id: 'adsense.privacy-content', category: 'content', impact: 'warning', effort: 'quick',
      why: 'Google requires your privacy policy to disclose that third-party vendors, including Google, use cookies to serve ads, and how visitors can opt out of personalised ads.',
    })
    out.push(
      missing.length
        ? c.fail(`Privacy policy doesn’t mention ${missing.map((m) => m.label).join(', ')}`, {
            fix: 'Add a section on advertising: that Google and other vendors use cookies to show ads based on past visits, and that visitors can opt out at Google’s Ads Settings (adssettings.google.com).',
          })
        : c.pass('Privacy policy covers cookies, Google advertising and opt-out'),
    )
  }

  {
    const contentPages = pages.filter((p) => p.mainWordCount >= 300 && new URL(p.finalUrl).pathname !== '/').length
    const c = check({
      id: 'adsense.content-volume', category: 'content', impact: 'warning', effort: 'large',
      why: 'Google doesn’t publish a minimum, but sites with only a handful of substantial articles are often rejected as “low value content”. Many approved sites have 20–30 or more.',
    })
    const estimate = Math.max(input.sitemapUrls, contentPages)
    out.push(
      estimate < 15
        ? c.fail(`About ${estimate} content page${estimate === 1 ? '' : 's'} found`, { found: `${contentPages} of the pages we checked have 300+ words; your sitemap lists ${input.sitemapUrls}.`, fix: 'Publish more original, in-depth articles on your topic before applying.' })
        : c.pass(`${estimate}+ pages found (${contentPages} substantial pages among those checked)`),
    )
  }

  {
    const thin = pages.filter((p) => p.mainWordCount < 300 && new URL(p.finalUrl).pathname !== '/' && !REQUIRED_PAGES.some((r) => r.pattern.test(p.finalUrl)))
    const c = check({ id: 'adsense.thin', category: 'content', impact: 'warning', effort: 'large', why: 'Thin pages (category stubs, near-empty posts) drag down how reviewers judge the whole site.' })
    out.push(
      thin.length > Math.max(2, pages.length * 0.3)
        ? c.fail(`${thin.length} of ${pages.length} pages checked are thin (under 300 words)`, { found: thin.slice(0, 8).map((p) => new URL(p.finalUrl).pathname).join('\n'), fix: 'Expand, merge or noindex thin pages, and remove empty categories and tags from navigation.' })
        : c.pass('Most pages have substantial content'),
    )
  }

  {
    const placeholder = pages.map((p) => ({ p, why: placeholderReason(p) })).filter((x) => x.why)
    const c = check({ id: 'adsense.placeholder', category: 'content', impact: 'critical', effort: 'quick', why: 'Placeholder text or “coming soon” pages are a common reason for “site not ready” rejections.' })
    out.push(
      placeholder.length
        ? c.fail('Placeholder or unfinished content found', { found: placeholder.slice(0, 6).map((x) => `${new URL(x.p.finalUrl).pathname}: “${x.why}”`).join('\n'), fix: 'Remove sample pages and placeholder text, and finish or unpublish incomplete pages.' })
        : c.pass('No placeholder or unfinished content found'),
    )
  }

  {
    const c = check({ id: 'adsense.navigation', category: 'technical', impact: 'warning', effort: 'quick', why: 'Broken menu links and dead ends make a site look unfinished to reviewers.' })
    out.push(
      input.brokenInternal.length
        ? c.fail(`${input.brokenInternal.length} broken internal link${input.brokenInternal.length === 1 ? '' : 's'}`, { found: input.brokenInternal.slice(0, 8).join('\n'), fix: 'Fix or remove broken links, especially in menus and footers.' })
        : c.pass('Navigation links work'),
    )
  }

  {
    const v = robotsVerdict(robots, 'Mediapartners-Google', home.finalUrl)
    const g = robotsVerdict(robots, 'Googlebot', home.finalUrl)
    const c = check({ id: 'adsense.crawlers', category: 'technical', impact: 'critical', effort: 'quick', why: 'Google needs to crawl your site to review it and to match ads to your content. The AdSense crawler ignores “User-agent: *” rules.' })
    out.push(
      !g.allowed || !v.allowed
        ? c.fail(`${!g.allowed ? 'Googlebot' : 'The AdSense crawler'} is blocked in robots.txt`, { fix: 'Allow Googlebot and Mediapartners-Google to crawl your site.', snippet: 'User-agent: Mediapartners-Google\nAllow: /' })
        : c.pass('Google’s crawlers can access the site'),
    )
  }

  {
    const c = check({ id: 'adsense.https', category: 'technical', impact: 'warning', effort: 'medium', why: 'A secure (https) site is expected by visitors, browsers and reviewers.' })
    out.push(home.finalUrl.startsWith('https:') ? c.pass('Site uses HTTPS') : c.fail('Site isn’t served over HTTPS', { fix: 'Install a free TLS certificate and redirect http to https.' }))
  }

  {
    const c = check({ id: 'adsense.mobile', category: 'performance', impact: 'warning', effort: 'quick', why: 'Most ad impressions are on phones; the site must work well on a small screen.' })
    out.push(home.viewport && /device-width/.test(home.viewport) ? c.pass('Site is set up for mobile') : c.fail('No responsive viewport tag', { snippet: '<meta name="viewport" content="width=device-width, initial-scale=1">', fix: 'Add a responsive viewport and check the layout on a phone.' }))
  }

  {
    const c = check({
      id: 'adsense.ads-txt', category: 'technical', impact: 'notice', effort: 'quick',
      why: 'ads.txt lists who may sell ads on your site. It isn’t needed to apply, but once approved, AdSense warns you until it exists.',
    })
    if (adsTxt.status === 200 && adsTxt.googleLines.length) {
      const bad = adsTxt.googleLines.filter((l) => !/^google\.com\s*,\s*pub-\d{10,20}\s*,\s*DIRECT\s*,\s*f08c47fec0942fa0\s*$/i.test(l))
      out.push(bad.length ? c.fail('ads.txt has a malformed Google line', { found: bad.join('\n'), fix: 'Use the exact line from your AdSense account.', snippet: 'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0' }) : c.pass('ads.txt contains your Google line', adsTxt.googleLines.join('\n')))
    } else {
      out.push(c.fail(adsTxt.status === 200 ? 'ads.txt has no Google line' : 'No ads.txt file', { fix: 'After approval, add /ads.txt with the line AdSense gives you.', snippet: 'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0' }))
    }
  }

  {
    const articles = pages.filter((p) => p.mainWordCount >= 500)
    const withAuthor = articles.filter((p) => p.byline.author).length
    if (articles.length >= 3) {
      const c = check({ id: 'adsense.authors', category: 'content', impact: 'notice', effort: 'quick', why: 'Named authors show readers and reviewers that real people stand behind the content.' })
      out.push(withAuthor / articles.length < 0.5 ? c.fail(`Only ${withAuthor} of ${articles.length} articles show an author`, { fix: 'Add author names with a short bio to your articles.' }) : c.pass(`${withAuthor} of ${articles.length} articles show an author`))
    }
  }

  {
    const hits = new Map<string, string[]>()
    for (const p of pages) for (const r of RISK_TERMS) if (r.pattern.test(p.text)) hits.set(r.topic, [...(hits.get(r.topic) ?? []), new URL(p.finalUrl).pathname])
    // A notice only: sites that write about policies (like guides to AdSense rules) mention these words legitimately.
    const c = check({ id: 'adsense.policy-terms', category: 'content', impact: 'notice', effort: 'medium', why: 'Some topics aren’t allowed or are restricted under AdSense policies. Word matches are only a hint: check the pages and the AI review below.' })
    out.push(
      hits.size
        ? c.fail(`Words linked to restricted topics found: ${[...hits.keys()].join(', ')}`, { found: [...hits].map(([t, ps]) => `${t}: ${ps.slice(0, 4).join(', ')}`).join('\n'), fix: 'Review these pages against the AdSense Program Policies and remove content that breaks them.' })
        : c.pass('No words linked to restricted topics found'),
    )
  }

  return out
}

export function parseAdsTxt(status: number | null, body: string): AdsTxt {
  const lines = body.split(/\r?\n/).map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean)
  return { status, lines, googleLines: lines.filter((l) => /^google\.com\s*,/i.test(l)) }
}
