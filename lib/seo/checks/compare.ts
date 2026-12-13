import type { CheckResult, PageSnapshot } from '../types'
import { readabilityStats } from './readability'
import { analyzeSchema } from './schema'
import { check } from './helpers'

export interface PageMetrics {
  url: string
  title: string | null
  words: number
  h2: number
  h3: number
  images: number
  imagesWithAlt: number
  internalLinks: number
  externalLinks: number
  lists: number
  tables: number
  questionHeadings: number
  schemaTypes: string[]
  readingEase: number | null
  responseMs: number
  author: boolean
  dated: boolean
}

export function pageMetrics(p: PageSnapshot): PageMetrics {
  const schema = analyzeSchema(p)
  return {
    url: p.finalUrl,
    title: p.title,
    words: p.mainWordCount,
    h2: p.headings.filter((h) => h.level === 2).length,
    h3: p.headings.filter((h) => h.level === 3).length,
    images: p.images.length,
    imagesWithAlt: p.images.filter((i) => i.alt).length,
    internalLinks: new Set(p.links.filter((l) => l.internal && l.url).map((l) => l.url)).size,
    externalLinks: new Set(p.links.filter((l) => !l.internal && l.url).map((l) => l.url)).size,
    lists: p.counts.lists,
    tables: p.counts.tables,
    questionHeadings: p.counts.questionHeadings,
    schemaTypes: [...new Set([...schema.items.filter((i) => !i.nested).map((i) => i.type), ...p.microdataTypes])],
    readingEase: p.mainWordCount >= 150 && (!p.lang || /^en\b/i.test(p.lang)) ? readabilityStats(p.mainText, p.paragraphs, p.blocks).readingEase : null,
    responseMs: p.timeMs,
    author: !!p.byline.author,
    dated: !!(p.byline.published || p.byline.modified),
  }
}

/** Where the competitor's page is measurably ahead. Judgement about topics comes from the AI review. */
export function compareChecks(you: PageMetrics, them: PageMetrics): CheckResult[] {
  const out: CheckResult[] = []

  {
    const c = check({ id: 'compare.depth', category: 'content', impact: 'warning', effort: 'large', why: 'When a competing page covers a topic in much more depth, it usually answers more of the questions searchers have.' })
    out.push(
      them.words > you.words * 1.5 && them.words - you.words > 400
        ? c.fail(`Their page is much longer (${them.words.toLocaleString()} vs ${you.words.toLocaleString()} words)`, { fix: 'Don’t pad; use the topic gaps in the AI review to add the sections readers are missing.' })
        : c.pass(`Similar or greater depth (${you.words.toLocaleString()} vs ${them.words.toLocaleString()} words)`),
    )
  }
  {
    const c = check({ id: 'compare.sections', category: 'content', impact: 'notice', effort: 'medium', why: 'More clearly labelled sections usually means more subtopics covered and easier scanning.' })
    out.push(them.h2 + them.h3 > (you.h2 + you.h3) * 1.5 + 2 ? c.fail(`They use more sections (${them.h2 + them.h3} vs ${you.h2 + you.h3} subheadings)`, { fix: 'Compare their outline with yours in the table below.' }) : c.pass('Comparable section structure'))
  }
  {
    const missing = them.schemaTypes.filter((t) => !you.schemaTypes.includes(t))
    const c = check({ id: 'compare.schema', category: 'onpage', impact: 'notice', effort: 'medium', why: 'Structured data can earn rich results that make a listing stand out.' })
    out.push(missing.length ? c.fail(`They have structured data you don’t: ${missing.join(', ')}`, { fix: 'Add the types that genuinely fit your page; the Schema Markup Validator can generate them.' }) : c.pass('No structured-data gap'))
  }
  {
    const c = check({ id: 'compare.media', category: 'content', impact: 'notice', effort: 'medium', why: 'Images, tables and lists make content easier to understand and are often pulled into search features.' })
    const yv = you.images + you.tables + you.lists
    const tv = them.images + them.tables + them.lists
    out.push(tv > yv * 2 && tv - yv >= 4 ? c.fail(`They use more images, tables and lists (${tv} vs ${yv})`, { fix: 'Add visuals or tables where they make the content clearer, such as comparisons or step-by-step screenshots.' }) : c.pass('Comparable use of visuals and lists'))
  }
  {
    const c = check({ id: 'compare.trust', category: 'content', impact: 'notice', effort: 'quick', why: 'Visible authorship and dates are trust signals for readers and search engines.' })
    const gaps = [!you.author && them.author && 'an author', !you.dated && them.dated && 'a date'].filter(Boolean)
    out.push(gaps.length ? c.fail(`They show ${gaps.join(' and ')}; you don’t`, { fix: 'Add a byline and published/updated date.' }) : c.pass('No authorship gap'))
  }
  if (you.readingEase !== null && them.readingEase !== null) {
    const c = check({ id: 'compare.readability', category: 'content', impact: 'notice', effort: 'medium', why: 'Easier text keeps readers on the page.' })
    out.push(them.readingEase - you.readingEase >= 15 ? c.fail(`Their text is easier to read (${them.readingEase} vs ${you.readingEase})`, { fix: 'Shorten sentences and simplify wording.' }) : c.pass(`Readability is comparable (${you.readingEase} vs ${them.readingEase})`))
  }
  {
    const c = check({ id: 'compare.speed', category: 'performance', impact: 'notice', effort: 'large', why: 'A faster server response makes the whole page load sooner.' })
    out.push(you.responseMs > them.responseMs * 2 && you.responseMs - them.responseMs > 500 ? c.fail(`Your server responded slower (${you.responseMs} vs ${them.responseMs} ms)`, { fix: 'Page caching or a CDN usually closes this gap. Run the Page Speed test for detail.' }) : c.pass(`Server response is comparable (${you.responseMs} vs ${them.responseMs} ms)`))
  }
  return out
}
