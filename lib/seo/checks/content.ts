import type { CheckResult, PageSnapshot } from '../types'
import { readabilityStats } from './readability'
import { check } from './helpers'

export const isArticle = (p: PageSnapshot) =>
  p.openGraph['og:type'] === 'article' || /"@type"\s*:\s*"(Article|BlogPosting|NewsArticle|Report|TechArticle|HowTo|Recipe)"/.test(p.jsonLd.join(' '))

/** Measurable content-quality signals. The AI review adds judgement on top; it never changes these. */
export function contentChecks(p: PageSnapshot): CheckResult[] {
  const out: CheckResult[] = []
  const article = isArticle(p) || p.mainWordCount >= 600

  if (p.counts.articles >= 3) {
    out.push(check({
      id: 'content.listing', category: 'content', impact: 'notice', effort: 'quick',
      why: 'This page shows several posts, like a blog index or category page. Content quality is best judged on an individual article.',
    }).fail('This looks like a list of posts', { fix: 'Run the analyzer on one of your articles for a meaningful review. Listing pages just need a clear heading and a short introduction.' }))
    return out
  }

  {
    const c = check({
      id: 'content.depth', category: 'content', impact: 'critical', effort: 'large',
      why: 'Pages with little original text rarely rank and are the most common reason for AdSense “low value content” rejections.',
    })
    out.push(
      p.mainWordCount < 300
        ? c.fail(`Thin content: ${p.mainWordCount} words`, { fix: 'Add genuinely useful detail: steps, examples, data, your own experience. Word count alone isn’t the goal; answering the reader’s question fully is.' })
        : p.mainWordCount < 600 && article
          ? c.fail(`Fairly short for an article: ${p.mainWordCount} words`, { severity: 'notice', fix: 'Check whether the topic is fully covered; the AI review below lists likely gaps.' })
          : c.pass(`${p.mainWordCount.toLocaleString()} words of main content`),
    )
  }

  if (article) {
    const c = check({
      id: 'content.author', category: 'content', impact: 'warning', effort: 'quick',
      why: 'Showing who wrote a page, and why they’re qualified, is a core part of Google’s E-E-A-T (experience, expertise, authoritativeness, trust).',
    })
    out.push(
      p.byline.author
        ? c.pass(`Author shown: ${p.byline.author}`)
        : c.fail('No author shown', { fix: 'Add a byline linking to an author page with the writer’s background, and include author in your structured data.' }),
    )

    const d = check({
      id: 'content.date', category: 'content', impact: 'notice', effort: 'quick',
      why: 'Readers and search engines use dates to judge whether information is current.',
    })
    const date = p.byline.modified ?? p.byline.published
    const age = date ? (Date.now() - new Date(date).getTime()) / (365 * 86_400_000) : null
    out.push(
      !date || Number.isNaN(age)
        ? d.fail('No published or updated date found', { fix: 'Show the published date, and an “updated” date when you revise the page.' })
        : age! > 2
          ? d.fail(`Last updated over ${Math.floor(age!)} years ago`, { fix: 'Review the page: update facts, screenshots and links, then change the updated date.' })
          : d.pass(`Dated ${new Date(date).toISOString().slice(0, 10)}`),
    )

    const e = check({
      id: 'content.sources', category: 'content', impact: 'notice', effort: 'medium',
      why: 'Linking to original sources (studies, official documentation) backs up claims and builds trust.',
    })
    const external = new Set(p.links.filter((l) => l.url && !l.internal).map((l) => l.url!)).size
    out.push(external === 0 ? e.fail('No links to outside sources', { fix: 'Cite the sources behind important facts and figures.' }) : e.pass(`${external} link${external === 1 ? '' : 's'} to outside sources`))
  }

  {
    const subs = p.headings.filter((h) => h.level === 2).length
    const c = check({
      id: 'content.structure', category: 'content', impact: 'warning', effort: 'medium',
      why: 'Clear sections make long content easy to scan and help search engines match parts of the page to specific questions.',
    })
    out.push(
      p.mainWordCount >= 500 && subs < 2
        ? c.fail('Long content with few sections', { found: `${subs} H2 heading${subs === 1 ? '' : 's'}`, fix: 'Break the content into sections with descriptive H2 headings.' })
        : c.pass(`${subs} main section${subs === 1 ? '' : 's'}`),
    )
  }

  if (p.mainWordCount >= 150 && (!p.lang || /^en\b/i.test(p.lang))) {
    const s = readabilityStats(p.mainText, p.paragraphs, p.blocks)
    const c = check({ id: 'content.readability', category: 'content', impact: 'notice', effort: 'medium', why: 'Content that’s easy to read keeps visitors engaged.' })
    out.push(s.readingEase < 40 ? c.fail(`Hard to read (reading ease ${s.readingEase})`, { fix: 'Shorten sentences and prefer everyday words. The Readability Checker shows the hardest sentences.' }) : c.pass(`Readable (reading ease ${s.readingEase})`))
  }

  {
    const c = check({ id: 'content.media', category: 'content', impact: 'notice', effort: 'medium', why: 'Original images, diagrams or tables make content clearer and show first-hand effort.' })
    const visuals = p.images.length + p.counts.tables
    out.push(article && p.mainWordCount >= 600 && visuals === 0 ? c.fail('No images or tables in a long article', { fix: 'Add original screenshots, photos, diagrams or a comparison table where they help.' }) : c.pass(`${p.images.length} images, ${p.counts.tables} tables`))
  }

  return out
}
