import { describe, expect, it } from 'vitest'
import { countBySeverity, overallScore, prioritize, scoreBand, scoreByCategory, scoreResults } from '@/lib/seo/scoring'
import { fitToWidth, titleWidth } from '@/lib/seo/pixels'
import { TOOLS, liveTools } from '@/lib/seo/registry'
import { hasRunner } from '@/lib/seo/tools'
import { TOOL_CONTENT } from '@/content/tools'
import { POSTS } from '@/lib/posts'
import type { CheckResult } from '@/lib/seo/types'

const r = (severity: CheckResult['severity'], extra: Partial<CheckResult> = {}): CheckResult => ({
  id: Math.random().toString(36), category: 'onpage', severity, title: 't', why: '', effort: 'quick', ...extra,
})

describe('scoring', () => {
  it('weights failures by severity and passed checks by impact', () => {
    expect(scoreResults([])).toBe(100)
    expect(scoreResults([r('passed', { impact: 'critical' }), r('critical')])).toBe(50)
    // 10 earned of 10 + 4.
    expect(scoreResults([r('passed', { impact: 'critical' }), r('warning')])).toBe(71)
    expect(scoreResults([r('notice')])).toBe(0)
  })

  it('counts, bands and category scores', () => {
    const list = [r('critical'), r('passed', { category: 'technical' }), r('warning')]
    expect(countBySeverity(list)).toEqual({ critical: 1, warning: 1, notice: 0, passed: 1 })
    expect(scoreByCategory(list)).toEqual({ onpage: 0, technical: 100 })
    expect(overallScore({ technical: 100, onpage: 0 })).toBe(56)
    expect([scoreBand(95), scoreBand(75), scoreBand(10)]).toEqual(['good', 'fair', 'poor'])
  })

  it('puts high-value, low-effort fixes first', () => {
    const order = prioritize([
      r('notice', { title: 'n' }),
      r('critical', { title: 'big', effort: 'large' }),
      r('critical', { title: 'quick' }),
      r('warning', { title: 'many', pages: ['a', 'b', 'c', 'd'] }),
      r('passed'),
    ]).map((x) => x.title)
    expect(order).toEqual(['many', 'quick', 'big', 'n'])
  })
})

describe('pixels', () => {
  it('measures and truncates like Google', () => {
    expect(titleWidth('WWWW')).toBeGreaterThan(titleWidth('iiii'))
    const cut = fitToWidth('word '.repeat(60), 20, 600)
    expect(cut.endsWith('…')).toBe(true)
    expect(titleWidth(cut)).toBeLessThanOrEqual(600)
  })
})

describe('registry', () => {
  it('has 24 tools with unique slugs', () => {
    expect(TOOLS.length).toBeGreaterThanOrEqual(24)
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(TOOLS.length)
  })

  it('links only to tools and guides that exist', () => {
    const slugs = new Set(TOOLS.map((t) => t.slug))
    const posts = new Set(POSTS.map((p) => p.slug))
    for (const t of TOOLS) {
      for (const rel of t.related) expect(slugs.has(rel), `${t.slug} → ${rel}`).toBe(true)
      if (t.guide) expect(posts.has(t.guide), `${t.slug} → guide ${t.guide}`).toBe(true)
      expect(t.steps.length).toBeGreaterThan(0)
    }
  })

  it('every live tool has a runner and page content', () => {
    for (const t of liveTools()) {
      expect(hasRunner(t.slug), `runner for ${t.slug}`).toBe(true)
      const c = TOOL_CONTENT[t.slug]
      expect(c, `content for ${t.slug}`).toBeDefined()
      expect(c.faq.length).toBeGreaterThanOrEqual(3)
      expect(c.description.length).toBeLessThanOrEqual(170)
    }
  })
})
