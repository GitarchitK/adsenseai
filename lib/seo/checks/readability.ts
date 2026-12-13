import type { CheckResult, PageSnapshot } from '../types'
import { check, truncate } from './helpers'
import { countWords } from '../parser'

/** Rough English syllable count; accurate enough for Flesch scores. */
export function syllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return 0
  if (w.length <= 3) return 1
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '')
  const groups = w.match(/[aeiouy]{1,2}/g)
  return Math.max(1, groups?.length ?? 1)
}

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    // Don't split on common abbreviations and decimals.
    .replace(/\b(e\.g|i\.e|etc|vs|Mr|Mrs|Ms|Dr|St|No|U\.S)\./gi, (m) => m.replace(/\./g, '․'))
    .replace(/(\d)\.(\d)/g, '$1․$2')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9“"'(])/)
    .map((s) => s.replace(/․/g, '.').trim())
    .filter((s) => countWords(s) > 0)
}

export interface ReadabilityStats {
  words: number
  sentences: number
  avgSentenceLength: number
  readingEase: number
  gradeLevel: number
  longSentenceShare: number
  passiveShare: number
  readingMinutes: number
  hardest: string[]
  longParagraphs: number
}

const PASSIVE = /\b(am|is|are|was|were|be|been|being)\s+(\w+ly\s+)?\w+(ed|en)\b/i

export function readabilityStats(text: string, paragraphs: string[], blocks: string[] = []): ReadabilityStats {
  // Split within blocks when we have them, so text without full stops (lists, menus) isn't one giant sentence.
  const sentences = blocks.length ? blocks.flatMap((b) => splitSentences(b)) : splitSentences(text)
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w))
  const syl = words.reduce((n, w) => n + syllables(w), 0)
  const wc = words.length || 1
  const sc = sentences.length || 1
  const wps = wc / sc
  const spw = syl / wc
  const lengths = sentences.map((s) => ({ s, n: countWords(s) }))
  return {
    words: words.length,
    sentences: sentences.length,
    avgSentenceLength: Math.round(wps * 10) / 10,
    readingEase: Math.round(Math.max(0, Math.min(100, 206.835 - 1.015 * wps - 84.6 * spw))),
    gradeLevel: Math.max(0, Math.round((0.39 * wps + 11.8 * spw - 15.59) * 10) / 10),
    longSentenceShare: lengths.filter((l) => l.n > 25).length / sc,
    passiveShare: sentences.filter((s) => PASSIVE.test(s)).length / sc,
    readingMinutes: Math.max(1, Math.round(words.length / 230)),
    hardest: lengths.filter((l) => l.n > 25).sort((a, b) => b.n - a.n).slice(0, 5).map((l) => truncate(l.s, 400)),
    longParagraphs: paragraphs.filter((p) => countWords(p) > 150).length,
  }
}

export function easeLabel(score: number): string {
  if (score >= 80) return 'Very easy'
  if (score >= 60) return 'Plain English'
  if (score >= 50) return 'Fairly difficult'
  if (score >= 30) return 'Difficult'
  return 'Very difficult'
}

export function readabilityChecks(p: PageSnapshot): { results: CheckResult[]; stats: ReadabilityStats | null } {
  const text = p.mainText
  const out: CheckResult[] = []

  if (p.mainWordCount < 100) {
    out.push(check({
      id: 'readability.too-short', category: 'content', impact: 'warning', effort: 'large',
      why: 'Readability scores need at least 100 words of text to mean anything, and pages this short often count as thin content.',
    }).fail(`Only ${p.mainWordCount} words of main content`, {
      fix: 'If this page should rank, expand it with useful detail. If the content loads with JavaScript, search engines may see the same short version we did.',
    }))
    return { results: out, stats: null }
  }

  const s = readabilityStats(text, p.paragraphs, p.blocks)
  const english = !p.lang || /^en\b/i.test(p.lang)

  if (!english) {
    out.push(check({
      id: 'readability.language', category: 'content', impact: 'notice', effort: 'quick',
      why: 'Flesch scores are calibrated for English and are less reliable for other languages.',
    }).fail(`Page language is “${p.lang}”`, { fix: 'Treat the reading-ease score as a rough guide; sentence and paragraph length checks still apply.' }))
  }

  // The reading-ease formula only works for English; other languages get the sentence and paragraph checks.
  if (english) {
    const c = check({
      id: 'readability.ease', category: 'content', impact: 'warning', effort: 'medium', label: 'Text is hard to read',
      why: 'Most people read online at about a grade 8 level. Hard-to-read pages lose readers early, which hurts engagement.',
    })
    out.push(
      s.readingEase < 50
        ? c.fail(`Text is ${easeLabel(s.readingEase).toLowerCase()} to read (reading ease ${s.readingEase})`, {
            found: `Flesch reading ease ${s.readingEase} · grade level ${s.gradeLevel}`,
            fix: 'Use shorter sentences and everyday words. Aim for a reading ease of 60 or more for a general audience. Technical audiences can go lower.',
          })
        : c.pass(`Reading ease ${s.readingEase}: ${easeLabel(s.readingEase).toLowerCase()}`),
    )
  }

  {
    const c = check({
      id: 'readability.sentences', category: 'content', impact: 'warning', effort: 'medium', label: 'Many sentences over 25 words',
      why: 'Sentences over 25 words are much harder to follow, especially on a phone.',
    })
    const pct = Math.round(s.longSentenceShare * 100)
    out.push(
      pct > 25
        ? c.fail(`${pct}% of sentences are over 25 words`, {
            found: s.hardest.slice(0, 3).join('\n\n'),
            fix: 'Split long sentences at “and”, “but”, “which” and commas. Keep most sentences under 20 words.',
          })
        : c.pass(`Average sentence is ${s.avgSentenceLength} words`),
    )
  }

  {
    const c = check({
      id: 'readability.paragraphs', category: 'content', impact: 'notice', effort: 'quick', label: 'Paragraphs over 150 words',
      why: 'Walls of text drive readers away. Short paragraphs are easier to scan, especially on mobile.',
    })
    out.push(
      s.longParagraphs
        ? c.fail(`${s.longParagraphs} paragraph${s.longParagraphs === 1 ? ' is' : 's are'} over 150 words`, {
            fix: 'Break long paragraphs into 2–4 sentence chunks, one idea each.',
          })
        : c.pass('Paragraphs are a comfortable length'),
    )
  }

  if (english) {
    const c = check({
      id: 'readability.passive', category: 'content', impact: 'notice', effort: 'medium', label: 'Heavy use of the passive voice',
      why: 'Passive sentences (“the form was submitted”) are wordier and vaguer than active ones (“you submit the form”).',
    })
    const pct = Math.round(s.passiveShare * 100)
    out.push(
      pct > 15
        ? c.fail(`About ${pct}% of sentences use the passive voice`, { fix: 'Rewrite some sentences so the subject does the action. Aim for under 10–15%.' })
        : c.pass(`Passive voice is low (about ${pct}%)`),
    )
  }

  return { results: out, stats: s }
}
