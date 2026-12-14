/**
 * Builds the advanced sections of a full audit: the pure site-wide analysis plus the network checks
 * (images, external links, speed by page type, AdSense readiness), each bounded in time so a slow
 * site can't stall the report. A check that fails is left out rather than failing the audit.
 */
import type { PageRecord } from './audit-types'
import type { AdsenseSection, AdvancedReport, ExternalLinkAudit, ImageAudit, TemplateSpeed } from './advanced-types'
import type { RobotsFile } from './robots'
import { anchorReport, hreflangReport, schemaCoverage, sectionOf, sectionScores } from './checks/advanced'
import { checkUrls, mapLimit } from './net'
import { hasPsiKey, runPsi } from './psi'
import { adsenseAudit } from './adsense-audit'
import { crawlKey } from './crawler'

const MAX_IMAGES = 500
const MAX_EXTERNAL = 300
const MAX_SPEED_PAGES = 5
const HEAVY_KB = 200

const loaded = (r: PageRecord) => !r.error && r.status < 400 && (r.fails.length || r.passes.length)

/** First page each URL was seen on, in crawl order. */
function firstSeen(records: PageRecord[], pick: (r: PageRecord) => string[]) {
  const map = new Map<string, string>()
  for (const r of records.filter(loaded)) for (const u of pick(r)) if (!map.has(u)) map.set(u, r.finalUrl)
  return map
}

async function imageAudit(records: PageRecord[]): Promise<ImageAudit> {
  const all = firstSeen(records, (r) => r.x?.img ?? [])
  const urls = [...all.keys()].slice(0, MAX_IMAGES)
  const res = await checkUrls(urls, { concurrency: 10, deadlineMs: 45_000, timeoutMs: 5000 })
  const done = res.filter((s) => s.outcome !== 'skipped')
  return {
    total: all.size,
    checked: done.length,
    broken: done.filter((s) => s.outcome === 'broken').slice(0, 50).map((s) => ({ url: s.url, from: all.get(s.url)! })),
    heavy: done
      .filter((s) => s.size && s.size > HEAVY_KB * 1024)
      .sort((a, b) => b.size! - a.size!)
      .slice(0, 50)
      .map((s) => ({ url: s.url, kb: Math.round(s.size! / 1024), from: all.get(s.url)! })),
    legacyFormat: done.filter((s) => /image\/(jpe?g|png|gif|bmp)/i.test(s.contentType)).length,
  }
}

async function externalAudit(records: PageRecord[]): Promise<ExternalLinkAudit> {
  const all = firstSeen(records, (r) => r.x?.ext ?? [])
  const urls = [...all.keys()].slice(0, MAX_EXTERNAL)
  const res = await checkUrls(urls, { concurrency: 8, deadlineMs: 45_000 })
  return {
    total: all.size,
    checked: res.filter((s) => s.outcome !== 'skipped').length,
    unverified: res.filter((s) => s.outcome === 'unverified').length,
    broken: res.filter((s) => s.outcome === 'broken').slice(0, 50).map((s) => ({ url: s.url, status: s.status, from: all.get(s.url)! })),
  }
}

/** One well-linked page from each of the largest sections (the homepage is tested separately). */
export function representativePages(records: PageRecord[], home: string): { url: string; section: string }[] {
  const inlinks = new Map<string, number>()
  for (const r of records) for (const t of r.outlinks) inlinks.set(t, (inlinks.get(t) ?? 0) + 1)
  const groups = new Map<string, PageRecord[]>()
  for (const r of records.filter(loaded)) {
    if (crawlKey(r.finalUrl) === crawlKey(home) || r.noindex) continue
    const s = sectionOf(r.finalUrl)
    groups.set(s, [...(groups.get(s) ?? []), r])
  }
  return [...groups]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, MAX_SPEED_PAGES)
    .map(([section, pages]) => {
      const best = [...pages].sort((a, b) => (inlinks.get(crawlKey(b.finalUrl)) ?? 0) - (inlinks.get(crawlKey(a.finalUrl)) ?? 0))[0]
      return { url: best.finalUrl, section }
    })
}

async function templateSpeed(records: PageRecord[], home: string): Promise<TemplateSpeed[] | null> {
  if (!hasPsiKey()) return null
  const rows = await mapLimit(representativePages(records, home), 3, async ({ url, section }) => {
    try {
      const r = await runPsi(url, 'mobile', { timeoutMs: 60_000 })
      const lab = (id: string) => r.lab.find((l) => l.id === id)?.value ?? null
      return { url, section, performance: r.scores.performance ?? null, lcpMs: lab('largest-contentful-paint'), cls: lab('cumulative-layout-shift'), tbtMs: lab('total-blocking-time') }
    } catch {
      return null
    }
  })
  const ok = rows.filter((r): r is TemplateSpeed => r !== null)
  return ok.length ? ok : null
}

async function adsenseSection(home: string, robots: RobotsFile, urls: string[]): Promise<AdsenseSection> {
  const r = await adsenseAudit(home, { robots, urls, deadlineMs: 30_000 })
  return { readiness: r.readiness, results: r.results }
}

/** Never throws: a failed check is null. */
async function attempt<T>(name: string, p: Promise<T>): Promise<T | null> {
  try {
    return await p
  } catch (err) {
    console.error(`[audit] advanced ${name} failed`, err)
    return null
  }
}

export async function buildAdvanced(records: PageRecord[], home: string, robots: RobotsFile): Promise<AdvancedReport> {
  const urls = records.filter(loaded).map((r) => r.finalUrl)
  const [images, external, speed, adsense] = await Promise.all([
    attempt('images', imageAudit(records)),
    attempt('external links', externalAudit(records)),
    attempt('speed', templateSpeed(records, home)),
    attempt('adsense', adsenseSection(home, robots, urls)),
  ])
  return {
    sections: sectionScores(records),
    anchors: anchorReport(records),
    hreflang: hreflangReport(records),
    schema: schemaCoverage(records),
    images,
    external,
    speed,
    adsense,
    ai: null,
  }
}
