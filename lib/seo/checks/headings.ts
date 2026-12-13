import type { CheckResult, Heading, PageSnapshot } from '../types'
import { check, truncate } from './helpers'

export interface HeadingNode extends Heading {
  /** Indexes into the issue codes below, for highlighting in the outline. */
  flags: ('empty' | 'skipped' | 'long' | 'extra-h1')[]
}

/** Heading outline with per-heading flags, for the visual tree. */
export function headingOutline(headings: Heading[]): HeadingNode[] {
  let prev = 0
  let h1Seen = false
  return headings.map((h) => {
    const flags: HeadingNode['flags'] = []
    if (!h.text) flags.push('empty')
    if (h.text.length > 70) flags.push('long')
    if (prev && h.level > prev + 1) flags.push('skipped')
    if (h.level === 1) {
      if (h1Seen) flags.push('extra-h1')
      h1Seen = true
    }
    prev = h.level
    return { ...h, flags }
  })
}

export function headingChecks(p: PageSnapshot): CheckResult[] {
  const out: CheckResult[] = []
  const hs = p.headings
  const h1s = hs.filter((h) => h.level === 1)

  {
    const c = check({
      id: 'headings.h1', category: 'onpage', impact: 'critical', effort: 'quick', label: 'Missing or empty H1',
      why: 'The H1 is the page’s main heading. It tells readers and search engines what the page is about at a glance.',
    })
    if (!h1s.length) {
      out.push(c.fail('Page has no H1 heading', {
        fix: 'Add one H1 near the top of the main content that states the page’s topic in plain words, usually close to the title tag.',
        snippet: '<h1>How to get AdSense approval in 2026</h1>',
      }))
    } else if (h1s.every((h) => !h.text)) {
      out.push(c.fail('H1 heading is empty', { fix: 'Put the page’s main topic as text inside the H1. If it only contains an image, give the image descriptive alt text or add visible text.' }))
    } else {
      out.push(c.pass('Page has an H1 heading', h1s.find((h) => h.text)?.text))
    }
  }

  if (h1s.length > 1) {
    out.push(check({
      id: 'headings.h1.multiple', category: 'onpage', impact: 'notice', effort: 'quick', label: 'Pages with more than one H1',
      why: 'Google handles several H1s fine, but one clear H1 makes the page’s main topic unmistakable for readers and screen readers.',
    }).fail(`Page has ${h1s.length} H1 headings`, {
      found: h1s.map((h) => h.text || '(empty)').join('\n'),
      fix: 'Keep one H1 for the main topic and turn the others into H2s. Logos and site names in the header usually shouldn’t be H1s.',
    }))
  }

  {
    const c = check({
      id: 'headings.structure', category: 'onpage', impact: 'warning', effort: 'medium',
      why: 'Subheadings break content into scannable sections. Pages without them are harder to read and harder for search engines to understand.',
    })
    const subs = hs.filter((h) => h.level > 1)
    if (p.mainWordCount >= 300 && subs.length === 0) {
      out.push(c.fail('Long content has no subheadings', {
        found: `${p.mainWordCount} words, 0 subheadings`,
        fix: 'Split the content into sections with H2 headings every 200–300 words, each describing what that section covers.',
      }))
    } else {
      out.push(c.pass(`Page has ${subs.length} subheading${subs.length === 1 ? '' : 's'}`))
    }
  }

  {
    const c = check({
      id: 'headings.skipped', category: 'onpage', impact: 'notice', effort: 'quick', label: 'Headings that skip a level',
      why: 'Jumping levels (an H2 followed by an H4) breaks the outline screen-reader users navigate by, and blurs which sections belong together.',
    })
    const outline = headingOutline(hs)
    const skipped = outline.filter((h, i) => h.flags.includes('skipped') && i > 0)
    if (skipped.length) {
      out.push(c.fail(`${skipped.length} heading${skipped.length === 1 ? ' skips' : 's skip'} a level`, {
        found: skipped.slice(0, 8).map((h) => `H${h.level}: ${h.text || '(empty)'}`).join('\n'),
        fix: 'Go down one level at a time (H2 → H3 → H4). If you chose a level for its size, change the styling with CSS instead.',
      }))
    } else {
      out.push(c.pass('Heading levels are in order'))
    }
  }

  {
    const c = check({
      id: 'headings.empty', category: 'onpage', impact: 'warning', effort: 'quick', label: 'Empty headings',
      why: 'Empty headings add noise to the outline and are announced as blank by screen readers.',
    })
    const empty = hs.filter((h) => !h.text)
    out.push(
      empty.length
        ? c.fail(`${empty.length} empty heading${empty.length === 1 ? '' : 's'}`, {
            found: empty.map((h) => `H${h.level}`).join(', '),
            fix: 'Remove empty heading tags, or put text in them. Themes often add them for spacing; use CSS margins instead.',
          })
        : c.pass('No empty headings'),
    )
  }

  {
    const c = check({
      id: 'headings.long', category: 'onpage', impact: 'notice', effort: 'quick', label: 'Headings over 70 characters',
      why: 'Headings work best as short labels. Very long ones read like paragraphs and dilute the section’s main topic.',
    })
    const long = hs.filter((h) => h.text.length > 70)
    out.push(
      long.length
        ? c.fail(`${long.length} heading${long.length === 1 ? ' is' : 's are'} over 70 characters`, {
            found: long.slice(0, 5).map((h) => `H${h.level}: ${truncate(h.text, 120)}`).join('\n'),
            fix: 'Shorten headings to the key idea and move detail into the paragraph below.',
          })
        : c.pass('Headings are a readable length'),
    )
  }

  if (p.title && h1s[0]?.text) {
    const c = check({
      id: 'headings.h1-title', category: 'onpage', impact: 'notice', effort: 'quick',
      why: 'When the H1 and title tag describe the same topic, Google is less likely to rewrite your title in results.',
    })
    const words = (s: string) => new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3))
    const t = words(p.title)
    const h = words(h1s[0].text)
    const shared = [...h].filter((w) => t.has(w)).length
    out.push(
      h.size && shared === 0
        ? c.fail('H1 and title tag share no keywords', {
            found: `Title: ${p.title}\nH1: ${h1s[0].text}`,
            fix: 'Make sure the H1 and the title describe the same main topic. They don’t need to be identical.',
          })
        : c.pass('H1 matches the title tag’s topic'),
    )
  }

  return out
}
