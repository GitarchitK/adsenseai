import type { CheckResult, PageSnapshot } from '../types'
import { THRESHOLDS, formatMetric, type PsiResult } from '../psi'
import { check, truncate } from './helpers'

const CORE = new Set(['lcp', 'inp', 'cls'])

const WHY: Record<string, string> = {
  lcp: 'Largest Contentful Paint is how long the main content takes to appear. It’s one of Google’s three Core Web Vitals.',
  inp: 'Interaction to Next Paint is how quickly the page responds when people tap or click. It’s one of Google’s three Core Web Vitals.',
  cls: 'Cumulative Layout Shift measures how much the page jumps around while loading. It’s one of Google’s three Core Web Vitals, and jumping ads cause accidental clicks.',
  fcp: 'First Contentful Paint is when anything first appears on screen.',
  ttfb: 'Time to First Byte is how long the server takes to start responding.',
}

const FIX: Record<string, string> = {
  lcp: 'Make the main image or heading load first: compress and resize the hero image, don’t lazy-load it, preload it, and cut render-blocking CSS and JavaScript. A faster server or CDN also helps.',
  inp: 'Reduce JavaScript that runs on the main thread: remove unused scripts, defer third-party tags, and break up long tasks. Heavy ad and tracking scripts are common causes.',
  cls: 'Give images, videos, embeds and ad slots fixed dimensions (width/height or a min-height), and don’t insert banners above existing content.',
  fcp: 'Remove render-blocking resources, inline critical CSS, and speed up the server response.',
  ttfb: 'Use page caching or a CDN, upgrade slow hosting, and reduce server-side work per request.',
}

/** Core Web Vitals and lab performance checks. */
export function speedChecks(psi: PsiResult): CheckResult[] {
  const out: CheckResult[] = []
  const device = psi.strategy === 'mobile' ? 'on mobile' : 'on desktop'

  if (psi.field.metrics.length) {
    for (const m of psi.field.metrics) {
      const core = CORE.has(m.id)
      const c = check({ id: `speed.field.${m.id}.${psi.strategy}`, category: 'performance', impact: core ? 'critical' : 'notice', effort: 'large', why: WHY[m.id] })
      const t = THRESHOLDS[m.id]
      const scope = psi.field.scope === 'origin' ? ' (whole-site data)' : ''
      if (m.rating === 'good') {
        out.push(c.pass(`${m.label} is good ${device}: ${formatMetric(m.id, m.value)}${scope}`))
      } else {
        out.push(c.fail(`${m.label} is ${m.rating === 'poor' ? 'poor' : 'slow'} ${device}: ${formatMetric(m.id, m.value)}${scope}`, {
          severity: core ? (m.rating === 'poor' ? 'critical' : 'warning') : 'notice',
          found: `75th percentile of real visits over the last 28 days. Good is under ${formatMetric(m.id, t.good)}${m.id === 'cls' ? '' : ''}.`,
          fix: FIX[m.id],
        }))
      }
    }
  } else {
    out.push(check({
      id: `speed.field.none.${psi.strategy}`, category: 'performance', impact: 'notice', effort: 'quick',
      why: 'Google only publishes real-user speed data (Chrome UX Report) for pages and sites with enough Chrome visitors.',
    }).fail('No real-user speed data yet', { fix: 'Use the lab results below as a guide. Real-user data appears once the site has enough traffic; Google uses it for rankings when it exists.' }))
  }

  if (psi.scores.performance !== null) {
    const s = psi.scores.performance
    const c = check({
      id: `speed.lab.${psi.strategy}`, category: 'performance', impact: 'warning', effort: 'large',
      why: 'The Lighthouse performance score is a lab test on a simulated device. It isn’t used for ranking directly, but it shows what slows the page down.',
    })
    out.push(
      s >= 90
        ? c.pass(`Lighthouse performance score ${s} ${device}`)
        : c.fail(`Lighthouse performance score ${s} ${device}`, {
            severity: s < 50 ? 'critical' : 'warning',
            found: psi.lab.map((l) => `${l.label}: ${l.display}`).join('\n'),
            fix: 'Work through the opportunities listed below, biggest savings first.',
          }),
    )
  }

  for (const f of psi.findings.slice(0, 8)) {
    const sev = f.savingsMs >= 1000 ? 'warning' : 'notice'
    out.push(check({ id: `speed.${f.id}.${psi.strategy}`, category: 'performance', impact: sev, effort: 'medium', why: truncate(f.description, 320) }).fail(
      `${f.title}${f.savingsMs ? ` (could save about ${formatMs(f.savingsMs)})` : f.display ? ` (${f.display})` : ''}`,
      {
        severity: sev,
        found: f.items.filter((i) => i.url || i.label).slice(0, 6).map((i) => `${i.label ?? i.url}${i.bytes ? ` · ${Math.round(i.bytes / 1024)} KB` : ''}${i.ms ? ` · ${Math.round(i.ms)} ms` : ''}`).join('\n') || undefined,
        fix: FINDING_FIX[f.id] ?? 'See the explanation above; Lighthouse lists the specific files involved.',
      },
    ))
  }
  return out
}

const formatMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`)

/** Plain-English fixes for common Lighthouse findings (old and new audit ids). */
const FINDING_FIX: Record<string, string> = {
  'render-blocking-resources': 'Defer non-critical JavaScript (add defer or async) and inline the CSS needed for the first screen.',
  'render-blocking-insight': 'Defer non-critical JavaScript (add defer or async) and inline the CSS needed for the first screen.',
  'unused-javascript': 'Remove scripts you don’t use, and load the rest only on pages that need them.',
  'unused-css-rules': 'Remove unused CSS, or split it so each page only loads what it uses.',
  'uses-optimized-images': 'Compress images and serve WebP or AVIF.',
  'modern-image-formats': 'Serve WebP or AVIF instead of JPEG and PNG.',
  'uses-responsive-images': 'Serve smaller image sizes to phones with srcset, so they don’t download desktop-sized images.',
  'image-delivery-insight': 'Resize, compress and convert images to WebP or AVIF, and serve phone-sized versions with srcset.',
  'offscreen-images': 'Add loading="lazy" to images below the first screen.',
  'server-response-time': 'Use page caching or a CDN, or move to faster hosting.',
  'document-latency-insight': 'Use page caching or a CDN, enable compression, and avoid redirects to the page.',
  'third-party-summary': 'Remove third-party scripts you don’t need and delay the rest until after the page loads.',
  'third-parties-insight': 'Remove third-party scripts you don’t need and delay the rest until after the page loads.',
  'bootup-time': 'Reduce, split or defer JavaScript so less of it runs while the page loads.',
  'mainthread-work-breakdown': 'Reduce JavaScript and complex CSS that keeps the browser busy.',
  'lcp-discovery-insight': 'Make the main image discoverable early: use a normal <img> in the HTML (not CSS or JavaScript), don’t lazy-load it, and add fetchpriority="high".',
  'largest-contentful-paint-element': 'Make the main content element load first: preload it and avoid lazy-loading it.',
  'layout-shifts': 'Reserve space for images, embeds and ads with fixed dimensions.',
  'cls-culprits-insight': 'Reserve space for images, embeds and ads with fixed dimensions, and load web fonts with font-display: swap plus matching fallbacks.',
  'font-display': 'Add font-display: swap to your @font-face rules so text shows while fonts load.',
  'font-display-insight': 'Add font-display: swap to your @font-face rules so text shows while fonts load.',
  'total-byte-weight': 'Reduce what the page downloads: compress images, remove unused scripts and fonts.',
  'dom-size': 'Simplify the page structure: fewer nested wrappers, paginate long lists and comment threads.',
  'dom-size-insight': 'Simplify the page structure: fewer nested wrappers, paginate long lists and comment threads.',
  'uses-long-cache-ttl': 'Set long cache lifetimes (e.g. one year) for static files with versioned names.',
  'cache-insight': 'Set long cache lifetimes (e.g. one year) for static files with versioned names.',
  'redirects': 'Link directly to the final address so the browser doesn’t have to follow redirects.',
  'uses-text-compression': 'Turn on gzip or Brotli compression on the server or CDN.',
  'legacy-javascript': 'Stop shipping old-browser polyfills to modern browsers; update your build target.',
  'legacy-javascript-insight': 'Stop shipping old-browser polyfills to modern browsers; update your build target.',
}

/** Mobile usability, from the HTML and Lighthouse's mobile run. */
export function mobileChecks(p: PageSnapshot, psi: PsiResult | null): CheckResult[] {
  const out: CheckResult[] = []
  {
    const c = check({
      id: 'mobile.viewport', category: 'performance', impact: 'critical', effort: 'quick',
      why: 'Without a responsive viewport tag, phones show a shrunken desktop page that people have to pinch and zoom.',
    })
    out.push(
      !p.viewport
        ? c.fail('No viewport meta tag', { fix: 'Add a responsive viewport tag to <head>.', snippet: '<meta name="viewport" content="width=device-width, initial-scale=1">' })
        : !/width\s*=\s*device-width/i.test(p.viewport)
          ? c.fail('Viewport doesn’t adapt to the screen', { severity: 'warning', found: p.viewport, fix: 'Use width=device-width.', snippet: '<meta name="viewport" content="width=device-width, initial-scale=1">' })
          : c.pass('Responsive viewport is set', p.viewport),
    )
    if (p.viewport && /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(p.viewport)) {
      out.push(check({ id: 'mobile.zoom', category: 'performance', impact: 'warning', effort: 'quick', why: 'People with low vision need to zoom. Blocking it fails accessibility guidelines.' })
        .fail('Zooming is disabled', { found: p.viewport, fix: 'Remove user-scalable=no and maximum-scale=1 from the viewport tag.' }))
    }
  }

  if (psi) {
    const relevant = new Map<string, string>([
      ['font-size', 'Text is too small to read on a phone'],
      ['tap-targets', 'Buttons and links are too small or too close together'],
      ['target-size', 'Buttons and links are too small or too close together'],
      ['content-width', 'Content is wider than the screen'],
      ['color-contrast', 'Some text has low contrast'],
      ['image-size-responsive', 'Images look blurry on high-resolution screens'],
      ['image-aspect-ratio', 'Images are stretched or squashed'],
      ['viewport', 'Viewport isn’t optimised for mobile'],
    ])
    const failing = [...psi.otherAudits.seo, ...psi.otherAudits.accessibility, ...psi.otherAudits.bestPractices].filter((a) => relevant.has(a.id))
    const seen = new Set<string>()
    for (const a of failing) {
      const title = relevant.get(a.id)!
      if (seen.has(title) || a.id === 'viewport') continue
      seen.add(title)
      const severe = a.id === 'content-width' || a.id === 'font-size' || a.id === 'tap-targets' || a.id === 'target-size'
      out.push(check({ id: `mobile.${a.id}`, category: 'performance', impact: severe ? 'warning' : 'notice', effort: 'medium', why: truncate(a.description, 320) })
        .fail(title, { found: a.display || undefined, fix: MOBILE_FIX[a.id] ?? 'See the explanation above.' }))
    }
    // Report passes for the main layout checks Lighthouse ran without failures.
    const ran = new Set([...psi.otherAudits.seo, ...psi.otherAudits.accessibility, ...psi.otherAudits.bestPractices].map((a) => a.id))
    const PASSES: [string, string, string][] = [
      ['content-width', 'Content fits the screen', 'Content wider than the screen forces sideways scrolling on phones.'],
      ['target-size', 'Buttons and links are a comfortable size to tap', 'Small, crowded tap targets cause mis-taps, which frustrates visitors and can trigger accidental ad clicks.'],
      ['color-contrast', 'Text has enough contrast', 'Low-contrast text is hard to read outdoors on a phone screen.'],
    ]
    for (const [id, title, why] of PASSES) {
      if (!ran.has(id)) out.push(check({ id: `mobile.${id}`, category: 'performance', impact: 'warning', effort: 'medium', why }).pass(title))
    }

    const s = psi.scores.performance
    if (s !== null) {
      const c = check({ id: 'mobile.speed', category: 'performance', impact: 'warning', effort: 'large', why: 'Most visitors arrive on phones over mobile networks; Google indexes and ranks the mobile version of your pages.' })
      out.push(s >= 50 ? c.pass(`Mobile performance score ${s}`) : c.fail(`Mobile performance score is ${s}`, { fix: 'Run the Page Speed tool for the full list of what slows the page down on phones.' }))
    }
  } else {
    out.push(check({ id: 'mobile.lab', category: 'performance', impact: 'notice', effort: 'quick', why: 'Text size, tap targets and layout are measured by loading the page on a simulated phone.' })
      .fail('Mobile rendering test unavailable', { fix: 'Google’s rendering test couldn’t run right now, so only the HTML was checked. Try again later.' }))
  }

  {
    const big = p.images.filter((i) => !i.srcset && i.width && Number(i.width) > 800)
    if (big.length) {
      out.push(check({ id: 'mobile.srcset', category: 'performance', impact: 'notice', effort: 'medium', why: 'Without srcset, phones download the same large image as desktops.' })
        .fail(`${big.length} large image${big.length === 1 ? ' has' : 's have'} no phone-sized versions`, { found: big.slice(0, 5).map((i) => i.url ?? i.src).join('\n'), fix: 'Add srcset and sizes so phones download smaller files. Most CMSs do this automatically for uploaded images.' }))
    }
  }
  return out
}

const MOBILE_FIX: Record<string, string> = {
  'font-size': 'Use at least 16px for body text on mobile, and avoid fixed small sizes in your theme CSS.',
  'tap-targets': 'Make buttons and links at least 48×48 px on mobile, with space between them.',
  'target-size': 'Make buttons and links at least 24×24 px (48 px is better), with space between them.',
  'content-width': 'Find elements with fixed widths (tables, images, embeds) and make them responsive with max-width: 100%.',
  'color-contrast': 'Darken light grey text or lighten dark backgrounds so text has at least 4.5:1 contrast.',
  'image-size-responsive': 'Serve images at least as large as their displayed size times the device pixel ratio, using srcset.',
  'image-aspect-ratio': 'Set width and height that match the image’s real proportions, or use object-fit.',
}

export interface WeightSummary {
  totalBytes: number
  requests: number
  byType: { type: string; bytes: number; count: number }[]
  largest: { url: string; type: string; bytes: number; thirdParty: boolean }[]
  thirdParty: { host: string; bytes: number; count: number }[]
  thirdPartyBytes: number
}

export function weightSummary(psi: PsiResult): WeightSummary {
  const by = new Map<string, { bytes: number; count: number }>()
  const tp = new Map<string, { bytes: number; count: number }>()
  for (const r of psi.requests) {
    const t = normalizeType(r.type)
    const e = by.get(t) ?? { bytes: 0, count: 0 }
    e.bytes += r.bytes
    e.count++
    by.set(t, e)
    if (r.thirdParty) {
      let host = r.url
      try {
        host = new URL(r.url).hostname
      } catch {}
      const h = tp.get(host) ?? { bytes: 0, count: 0 }
      h.bytes += r.bytes
      h.count++
      tp.set(host, h)
    }
  }
  return {
    totalBytes: psi.totalBytes ?? psi.requests.reduce((n, r) => n + r.bytes, 0),
    requests: psi.requests.length,
    byType: [...by].map(([type, v]) => ({ type, ...v })).sort((a, b) => b.bytes - a.bytes),
    largest: [...psi.requests].sort((a, b) => b.bytes - a.bytes).slice(0, 10),
    thirdParty: [...tp].map(([host, v]) => ({ host, ...v })).sort((a, b) => b.bytes - a.bytes).slice(0, 12),
    thirdPartyBytes: psi.requests.filter((r) => r.thirdParty).reduce((n, r) => n + r.bytes, 0),
  }
}

function normalizeType(t: string): string {
  const map: Record<string, string> = { Script: 'JavaScript', Stylesheet: 'CSS', Image: 'Images', Font: 'Fonts', Document: 'HTML', Media: 'Video and audio', XHR: 'Data (XHR)', Fetch: 'Data (XHR)' }
  return map[t] ?? 'Other'
}

const MB = 1024 * 1024
const kb = (b: number) => (b >= MB ? `${(b / MB).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`)

export function weightChecks(w: WeightSummary, psi: PsiResult): CheckResult[] {
  const out: CheckResult[] = []
  const type = (t: string) => w.byType.find((x) => x.type === t)

  {
    const c = check({ id: 'weight.total', category: 'performance', impact: 'warning', effort: 'large', why: 'Every megabyte costs load time on mobile networks, and real money for visitors on metered data.' })
    out.push(
      w.totalBytes > 5 * MB
        ? c.fail(`Page downloads ${kb(w.totalBytes)}`, { severity: 'critical', fix: 'Aim for under 2–3 MB. Start with the largest files listed below.' })
        : w.totalBytes > 2.5 * MB
          ? c.fail(`Page downloads ${kb(w.totalBytes)}`, { fix: 'Aim for under 2–3 MB. Start with the largest files listed below.' })
          : c.pass(`Page downloads ${kb(w.totalBytes)}`),
    )
  }
  {
    const c = check({ id: 'weight.requests', category: 'performance', impact: 'notice', effort: 'medium', why: 'Each request has overhead; pages with hundreds of files are slower, especially on mobile.' })
    out.push(w.requests > 120 ? c.fail(`${w.requests} requests`, { fix: 'Combine or remove small files, and cut third-party tags you don’t need.' }) : c.pass(`${w.requests} requests`))
  }
  {
    const js = type('JavaScript')
    const c = check({ id: 'weight.js', category: 'performance', impact: 'warning', effort: 'large', why: 'JavaScript is the most expensive kind of byte: it has to be downloaded, parsed and run, which delays interaction (INP).' })
    out.push(js && js.bytes > MB ? c.fail(`${kb(js.bytes)} of JavaScript`, { fix: 'Remove unused scripts and plugins, defer the rest, and load third-party widgets only when needed.' }) : c.pass(`${kb(js?.bytes ?? 0)} of JavaScript`))
  }
  {
    const img = type('Images')
    const c = check({ id: 'weight.images', category: 'performance', impact: 'warning', effort: 'medium', why: 'Images are usually the heaviest part of a page and the easiest to shrink.' })
    out.push(img && img.bytes > 1.5 * MB ? c.fail(`${kb(img.bytes)} of images`, { fix: 'Resize, compress and convert images to WebP or AVIF. Run the Image SEO Checker for a per-image list.' }) : c.pass(`${kb(img?.bytes ?? 0)} of images`))
  }
  {
    const f = type('Fonts')
    if (f && f.bytes > 300 * 1024) {
      out.push(check({ id: 'weight.fonts', category: 'performance', impact: 'notice', effort: 'medium', why: 'Web fonts block text from showing and add weight; most sites need two or three files.' })
        .fail(`${kb(f.bytes)} of web fonts (${f.count} files)`, { fix: 'Use fewer font weights, subset fonts to the characters you need, and serve WOFF2.' }))
    }
  }
  {
    const share = w.totalBytes ? w.thirdPartyBytes / w.totalBytes : 0
    const c = check({ id: 'weight.third-party', category: 'performance', impact: 'notice', effort: 'medium', why: 'Third-party scripts (ads, analytics, chat, embeds) are often the biggest drag on speed, and you don’t control them.' })
    out.push(
      share > 0.5
        ? c.fail(`${Math.round(share * 100)}% of the page comes from third parties`, { found: w.thirdParty.slice(0, 6).map((t) => `${t.host}: ${kb(t.bytes)}`).join('\n'), fix: 'Remove tags you don’t use, and delay chat widgets and embeds until people interact.' })
        : c.pass(`${Math.round(share * 100)}% of the page comes from third parties`),
    )
  }
  const rb = psi.findings.find((f) => /render-blocking/.test(f.id))
  if (rb) {
    out.push(check({ id: 'weight.render-blocking', category: 'performance', impact: 'warning', effort: 'medium', why: 'Render-blocking CSS and JavaScript must download before anything appears on screen.' })
      .fail(`Render-blocking resources${rb.savingsMs ? ` delay the page by about ${formatMs(rb.savingsMs)}` : ''}`, {
        found: rb.items.filter((i) => i.url).slice(0, 6).map((i) => i.url!).join('\n') || undefined,
        fix: FINDING_FIX['render-blocking-resources'],
      }))
  }
  return out
}
