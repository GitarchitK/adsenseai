import type { CheckResult, PageSnapshot } from '../types'
import { check } from './helpers'

const STOP = new Set(
  `a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just let me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves also get got can't don't it's i'm you're we're they're isn't aren't wasn't weren't won't one two may might must use used using make made many much new like well way even still yet per via etc`.split(/\s+/),
)

const tokenize = (text: string) =>
  text
    // Screen-reader link hints ("opens in a new tab") aren't part of the content.
    .replace(/\(?\s*opens? in (a )?new (tab|window)\s*\)?/gi, ' ')
    .toLowerCase()
    .replace(/[’']/g, "'")
    .split(/[^\p{L}\p{N}'-]+/u)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ''))
    .filter(Boolean)

export interface Phrase {
  phrase: string
  count: number
  /** Share of words on the page, %. */
  density: number
}

/** Most frequent 1-, 2- and 3-word phrases, ignoring stop words at the edges of phrases. */
export function topPhrases(text: string, limit = 12): { one: Phrase[]; two: Phrase[]; three: Phrase[]; words: number } {
  const words = tokenize(text)
  const total = words.length || 1
  const count = (n: number) => {
    const m = new Map<string, number>()
    for (let i = 0; i + n <= words.length; i++) {
      const gram = words.slice(i, i + n)
      if (STOP.has(gram[0]) || STOP.has(gram[n - 1]) || gram.some((w) => w.length < 2 || /^\d+$/.test(w))) continue
      const k = gram.join(' ')
      m.set(k, (m.get(k) ?? 0) + 1)
    }
    return [...m]
      .filter(([, c]) => c >= (n === 1 ? 2 : 2))
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([phrase, c]) => ({ phrase, count: c, density: Math.round(((c * n) / total) * 1000) / 10 }))
  }
  return { one: count(1), two: count(2), three: count(3), words: words.length }
}

const has = (hay: string | null | undefined, kw: string) => !!hay && hay.toLowerCase().includes(kw)

export interface Placement {
  where: string
  found: boolean
  important: boolean
}

export function keywordPlacement(p: PageSnapshot, keyword: string): Placement[] {
  const kw = keyword.toLowerCase().trim()
  const slug = decodeURIComponent(new URL(p.finalUrl).pathname).toLowerCase().replace(/[-_/]+/g, ' ')
  const first100 = p.mainText.split(/\s+/).slice(0, 100).join(' ')
  return [
    { where: 'Title tag', found: has(p.title, kw), important: true },
    { where: 'H1 heading', found: p.headings.some((h) => h.level === 1 && has(h.text, kw)), important: true },
    { where: 'First 100 words', found: has(first100, kw), important: true },
    { where: 'Meta description', found: has(p.metaDescription, kw), important: false },
    { where: 'URL', found: slug.includes(kw), important: false },
    { where: 'A subheading (H2/H3)', found: p.headings.some((h) => (h.level === 2 || h.level === 3) && has(h.text, kw)), important: false },
    { where: 'Image alt text', found: p.images.some((i) => has(i.alt, kw)), important: false },
  ]
}

export function keywordChecks(p: PageSnapshot, keyword: string | null, phrases: ReturnType<typeof topPhrases>): CheckResult[] {
  const out: CheckResult[] = []
  if (phrases.words < 150) {
    out.push(check({ id: 'keywords.short', category: 'content', impact: 'warning', effort: 'large', why: 'There isn’t enough text to judge which topics the page covers.' })
      .fail(`Only ${phrases.words} words of main content`, { fix: 'Pages need enough useful text for search engines to understand what they’re about.' }))
    return out
  }
  if (!keyword) return out

  const kw = keyword.toLowerCase().trim()
  const placement = keywordPlacement(p, kw)
  const missingImportant = placement.filter((x) => x.important && !x.found)
  {
    const c = check({
      id: 'keywords.placement', category: 'onpage', impact: 'warning', effort: 'quick',
      why: 'Using the main phrase in the title, the H1 and the opening paragraph confirms to readers and search engines that the page answers their search.',
    })
    out.push(
      missingImportant.length
        ? c.fail(`“${keyword}” is missing from the ${missingImportant.map((m) => m.where.toLowerCase()).join(', ')}`, {
            fix: 'Work the phrase (or a close variant) naturally into those places. Don’t force exact repeats; clear wording matters more.',
          })
        : c.pass(`“${keyword}” appears in the title, H1 and opening`),
    )
  }
  {
    const occurrences = (p.mainText.toLowerCase().match(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) ?? []).length
    const density = Math.round(((occurrences * kw.split(/\s+/).length) / Math.max(1, phrases.words)) * 1000) / 10
    const c = check({
      id: 'keywords.density', category: 'content', impact: 'warning', effort: 'medium',
      why: 'Repeating a phrase unnaturally (keyword stuffing) reads badly and can be treated as spam. There is no ideal density; it should read naturally.',
    })
    out.push(
      occurrences === 0
        ? c.fail(`“${keyword}” doesn’t appear in the main content`, { fix: 'If this is the page’s topic, mention it naturally. If not, this page may not be the right one to target it.' })
        : density > 3
          ? c.fail(`“${keyword}” makes up ${density}% of the text (${occurrences} times)`, { fix: 'Use synonyms and related terms instead of repeating the exact phrase.' })
          : c.pass(`“${keyword}” appears ${occurrences} time${occurrences === 1 ? '' : 's'} (${density}% of words)`),
    )
  }
  {
    const stuffed = phrases.one.filter((x) => x.density > 4 && x.phrase.length > 3)
    if (stuffed.length) {
      out.push(check({ id: 'keywords.overused', category: 'content', impact: 'notice', effort: 'medium', why: 'A single word dominating the text can read as repetitive.' })
        .fail(`Overused word${stuffed.length === 1 ? '' : 's'}: ${stuffed.map((s) => `“${s.phrase}” (${s.density}%)`).join(', ')}`, { fix: 'Vary the wording with synonyms where it reads naturally.' }))
    }
  }
  return out
}
