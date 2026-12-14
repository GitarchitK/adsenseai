/** Site-wide advanced analysis (pure): sections, anchor text, hreflang, structured data. */
import type { PageRecord } from '../audit-types'
import type { AnchorReport, HreflangReport, PageExtras, SchemaCoverage, SectionScore } from '../advanced-types'
import type { PageSnapshot } from '../types'
import { analyzeSchema } from './schema'
import { crawlKey } from '../crawler'

const CAP = { img: 30, ext: 30, anchors: 40, alt: 30, sd: 20 }

export function pageExtras(p: PageSnapshot): PageExtras {
  const img = new Set<string>()
  for (const i of p.images) if (i.url?.startsWith('http') && img.size < CAP.img) img.add(i.url)
  const ext = new Set<string>()
  const anchors: [string, string][] = []
  const seenAnchor = new Set<string>()
  for (const l of p.links) {
    if (!l.url?.startsWith('http')) continue
    if (!l.internal) {
      if (ext.size < CAP.ext) ext.add(l.url.split('#')[0])
      continue
    }
    const key = crawlKey(l.url)
    const text = l.text.trim().slice(0, 60)
    const id = `${key}|${text.toLowerCase()}`
    if (anchors.length < CAP.anchors && !seenAnchor.has(id)) {
      seenAnchor.add(id)
      anchors.push([key, text])
    }
  }
  const { items } = analyzeSchema(p)
  return {
    img: [...img],
    ext: [...ext],
    anchors,
    alt: p.hreflang.slice(0, CAP.alt).map((h) => [h.lang, h.href] as [string, string]),
    sd: items.filter((i) => !i.nested).slice(0, CAP.sd).map((i) => [i.type, i.missingRequired.length === 0]),
  }
}

/** "/blog/post" → "/blog/"; top-level pages group as "Top-level pages". */
export function sectionOf(url: string): string {
  try {
    const parts = new URL(url).pathname.split('/').filter(Boolean)
    if (!parts.length) return 'Homepage'
    return parts.length === 1 ? 'Top-level pages' : `/${parts[0]}/`
  } catch {
    return 'Other'
  }
}

const median = (v: number[]) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : 0)
const ok = (r: PageRecord) => !r.error && r.status < 400 && (r.fails.length || r.passes.length)

function bySection(records: PageRecord[]) {
  const map = new Map<string, PageRecord[]>()
  for (const r of records.filter(ok)) {
    const s = sectionOf(r.finalUrl)
    map.set(s, [...(map.get(s) ?? []), r])
  }
  return [...map].sort((a, b) => b[1].length - a[1].length)
}

export function sectionScores(records: PageRecord[], max = 10): SectionScore[] {
  return bySection(records)
    .slice(0, max)
    .map(([name, pages]) => {
      const counts = new Map<string, number>()
      for (const p of pages) for (const f of p.fails) counts.set(f[2], (counts.get(f[2]) ?? 0) + 1)
      return {
        name,
        pages: pages.length,
        score: Math.round(pages.reduce((n, p) => n + p.score, 0) / pages.length),
        medianWords: median(pages.map((p) => p.words)),
        top: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([title, n]) => ({ title, pages: n })),
      }
    })
}

const GENERIC = /^(click here|here|read more|learn more|more|this|this page|link|view|see more|continue( reading)?|details|go|start here)[\s.»›→>]*$/i

export function anchorReport(records: PageRecord[]): AnchorReport {
  let genericLinks = 0
  const pagesWithGeneric = new Set<string>()
  const examples: AnchorReport['examples'] = []
  const inbound = new Map<string, { total: number; generic: number }>()
  for (const r of records.filter(ok)) {
    for (const [to, text] of r.x?.anchors ?? []) {
      if (!text || to === crawlKey(r.finalUrl)) continue
      const generic = GENERIC.test(text)
      const t = inbound.get(to) ?? { total: 0, generic: 0 }
      t.total++
      if (generic) {
        t.generic++
        genericLinks++
        pagesWithGeneric.add(r.finalUrl)
        if (examples.length < 20) examples.push({ from: r.finalUrl, to, text })
      }
      inbound.set(to, t)
    }
  }
  const known = new Map(records.filter(ok).map((r) => [crawlKey(r.finalUrl), r.finalUrl]))
  const weakOnly = [...inbound].filter(([k, v]) => v.generic === v.total && known.has(k)).map(([k]) => known.get(k)!)
  return { genericLinks, pagesWithGeneric: pagesWithGeneric.size, examples, weakOnly: weakOnly.slice(0, 30) }
}

const LANG = /^(x-default|[a-z]{2,3}(-[a-z]{4})?(-([a-z]{2}|\d{3}))?)$/i

/** Every alternate must be a valid code, list itself, and link back. Null when the site uses no hreflang. */
export function hreflangReport(records: PageRecord[]): HreflangReport | null {
  const pages = records.filter((r) => ok(r) && r.x?.alt.length)
  if (!pages.length) return null
  const byKey = new Map(records.map((r) => [crawlKey(r.finalUrl), r]))
  const issues: HreflangReport['issues'] = []
  const add = (page: string, problem: string) => issues.length < 40 && issues.push({ page, problem })
  for (const r of pages) {
    const self = crawlKey(r.finalUrl)
    const alts = r.x!.alt
    for (const [lang] of alts) if (!LANG.test(lang)) add(r.finalUrl, `“${lang}” isn’t a valid language code.`)
    if (!alts.some(([, u]) => crawlKey(u) === self)) add(r.finalUrl, 'The page doesn’t list itself in its hreflang tags.')
    for (const [lang, u] of alts) {
      const key = crawlKey(u)
      if (key === self) continue
      const target = byKey.get(key)
      if (!target) continue
      if (target.status >= 400 || target.error) add(r.finalUrl, `The ${lang} alternate returns an error: ${u}`)
      else if (!target.x?.alt.some(([, back]) => crawlKey(back) === self)) add(r.finalUrl, `The ${lang} alternate doesn’t link back: ${u}`)
    }
  }
  return { pages: pages.length, issues }
}

export function schemaCoverage(records: PageRecord[]): SchemaCoverage {
  const pages = records.filter(ok)
  const types = new Map<string, { pages: number; incomplete: number }>()
  let pagesWith = 0
  for (const r of pages) {
    const items = r.x?.sd ?? []
    if (items.length) pagesWith++
    const perPage = new Map<string, boolean>()
    for (const [t, complete] of items) perPage.set(t, (perPage.get(t) ?? true) && complete)
    for (const [t, complete] of perPage) {
      const e = types.get(t) ?? { pages: 0, incomplete: 0 }
      e.pages++
      if (!complete) e.incomplete++
      types.set(t, e)
    }
  }
  return {
    pagesWith,
    pagesWithout: pages.length - pagesWith,
    types: [...types].sort((a, b) => b[1].pages - a[1].pages).slice(0, 20).map(([type, v]) => ({ type, ...v })),
    sections: bySection(records)
      .slice(0, 10)
      .map(([name, list]) => ({
        name,
        types: [...new Set(list.flatMap((r) => (r.x?.sd ?? []).map(([t]) => t)))].slice(0, 6),
        without: list.filter((r) => !r.x?.sd.length).length,
      })),
  }
}
