import type { CheckResult, PageSnapshot } from '../types'
import { robotsVerdict, type RobotsFile } from '../robots'
import { check } from './helpers'

/**
 * AI crawlers, split by what blocking them costs you. "Answer" bots fetch pages to cite them in
 * AI search answers (blocking them removes you from those answers). "Training" bots collect data
 * to train models (blocking them is a business choice with no effect on search).
 */
export const AI_BOTS: { agent: string; owner: string; role: 'answer' | 'training'; purpose: string }[] = [
  { agent: 'OAI-SearchBot', owner: 'OpenAI', role: 'answer', purpose: 'ChatGPT search results' },
  { agent: 'ChatGPT-User', owner: 'OpenAI', role: 'answer', purpose: 'Pages ChatGPT opens for a user' },
  { agent: 'PerplexityBot', owner: 'Perplexity', role: 'answer', purpose: 'Perplexity answers' },
  { agent: 'Claude-SearchBot', owner: 'Anthropic', role: 'answer', purpose: 'Claude search results' },
  { agent: 'Claude-User', owner: 'Anthropic', role: 'answer', purpose: 'Pages Claude opens for a user' },
  { agent: 'Bingbot', owner: 'Microsoft', role: 'answer', purpose: 'Bing and Copilot answers' },
  { agent: 'Googlebot', owner: 'Google', role: 'answer', purpose: 'Google Search and AI Overviews' },
  { agent: 'Applebot', owner: 'Apple', role: 'answer', purpose: 'Siri and Spotlight suggestions' },
  { agent: 'GPTBot', owner: 'OpenAI', role: 'training', purpose: 'Training OpenAI models' },
  { agent: 'ClaudeBot', owner: 'Anthropic', role: 'training', purpose: 'Training Anthropic models' },
  { agent: 'Google-Extended', owner: 'Google', role: 'training', purpose: 'Gemini training and grounding (not Search)' },
  { agent: 'Applebot-Extended', owner: 'Apple', role: 'training', purpose: 'Training Apple models' },
  { agent: 'CCBot', owner: 'Common Crawl', role: 'training', purpose: 'Open web dataset used to train many models' },
  { agent: 'meta-externalagent', owner: 'Meta', role: 'training', purpose: 'Training Meta AI models' },
]

export interface BotAccess {
  agent: string
  owner: string
  role: 'answer' | 'training'
  purpose: string
  allowed: boolean
  line: number | null
}

export interface AiVisibilityInput {
  page: PageSnapshot
  robots: RobotsFile
  /** HTTP status when fetching the page as an AI search crawler, or null if that request failed. */
  botStatus: number | null
  llmsTxt: { status: number; bytes: number } | null
}

export function botAccess(robots: RobotsFile, url: string): BotAccess[] {
  return AI_BOTS.map((b) => {
    const v = robotsVerdict(robots, b.agent, url)
    return { ...b, allowed: v.allowed, line: v.rule?.line ?? null }
  })
}

export function aiVisibilityChecks({ page: p, robots, botStatus, llmsTxt }: AiVisibilityInput): CheckResult[] {
  const out: CheckResult[] = []
  const access = botAccess(robots, p.finalUrl)
  const blockedAnswer = access.filter((a) => a.role === 'answer' && !a.allowed)
  const blockedTraining = access.filter((a) => a.role === 'training' && !a.allowed)

  {
    const c = check({
      id: 'ai.answer-bots', category: 'ai-visibility', impact: 'critical', effort: 'quick',
      why: 'AI search tools fetch pages live to answer questions and cite their sources. If their crawler is blocked, your page can’t be quoted or linked in those answers.',
    })
    out.push(
      blockedAnswer.length
        ? c.fail(`${blockedAnswer.length} AI search crawler${blockedAnswer.length === 1 ? ' is' : 's are'} blocked`, {
            severity: blockedAnswer.some((b) => b.agent === 'Googlebot' || b.agent === 'Bingbot') ? 'critical' : 'warning',
            found: blockedAnswer.map((b) => `${b.agent} (${b.purpose})${b.line ? ` — robots.txt line ${b.line}` : ''}`).join('\n'),
            fix: 'If you want to appear in AI answers, allow these crawlers in robots.txt. You can still block training crawlers separately.',
            snippet: blockedAnswer.map((b) => `User-agent: ${b.agent}\nAllow: /`).join('\n\n'),
          })
        : c.pass('AI search crawlers can access this page'),
    )
  }

  {
    const c = check({
      id: 'ai.training-bots', category: 'ai-visibility', impact: 'notice', effort: 'quick',
      why: 'Training crawlers collect content to train AI models. Allowing or blocking them is your choice; it doesn’t affect Google Search or AI search citations.',
    })
    out.push(c.pass(
      blockedTraining.length ? `${blockedTraining.length} of ${access.filter((a) => a.role === 'training').length} AI training crawlers are blocked (your choice)` : 'AI training crawlers are allowed (your choice)',
      access.filter((a) => a.role === 'training').map((a) => `${a.agent}: ${a.allowed ? 'allowed' : 'blocked'}`).join('\n'),
    ))
  }

  {
    const c = check({
      id: 'ai.snippet', category: 'ai-visibility', impact: 'critical', effort: 'quick',
      why: 'Google uses the same snippet controls for AI Overviews and AI Mode. nosnippet or max-snippet:0 keeps your text out of them, as well as out of normal result snippets.',
    })
    const directives = [p.metaRobots, p.headers['x-robots-tag']].filter(Boolean).join(', ').toLowerCase()
    out.push(
      /\bnosnippet\b|max-snippet\s*:\s*0\b/.test(directives)
        ? c.fail('Snippets are turned off for this page', { found: directives, fix: 'Remove nosnippet or max-snippet:0 unless you want to stay out of AI Overviews and text snippets. To hide only part of a page, use data-nosnippet on that element.' })
        : /\bnoai\b|\bnoimageai\b/.test(directives)
          ? c.pass('“noai” tag found (not a Google standard; Google ignores it)', directives)
          : c.pass('Google may quote this page in AI Overviews'),
    )
  }

  if (botStatus !== null && p.status < 400 && botStatus >= 400) {
    out.push(check({
      id: 'ai.firewall', category: 'ai-visibility', impact: 'warning', effort: 'quick',
      why: 'Some CDNs and security plugins block AI crawlers at the firewall, before robots.txt is even read. Cloudflare, for example, has a one-click setting that blocks them.',
    }).fail(`Your server answered HTTP ${botStatus} to an AI search crawler`, {
      found: `Normal request: HTTP ${p.status}. Request identifying as OAI-SearchBot: HTTP ${botStatus}.`,
      fix: 'Check your CDN or security plugin for “AI bot” or “bot fight” settings. Some CDNs verify crawlers by IP address, so real crawlers may still get through, but it’s worth confirming.',
    }))
  }

  {
    const c = check({
      id: 'ai.html-content', category: 'ai-visibility', impact: 'critical', effort: 'large',
      why: 'Most AI crawlers don’t run JavaScript. If your text only appears after scripts run, they see an empty page.',
    })
    // The whole page (navigation included) is nearly empty: a sign content is rendered by JavaScript.
    // Short pages like Contact still have navigation and footer text, so they don't trigger this.
    const looksJsOnly = p.wordCount < 80 && p.counts.scripts >= 3
    out.push(
      looksJsOnly
        ? c.fail(`Page is almost empty without JavaScript (${p.wordCount} words)`, { found: `${p.counts.scripts} script tags`, fix: 'Render content on the server (SSR or static generation) so it’s in the HTML. Most frameworks support this; client-only single-page apps are invisible to most AI crawlers.' })
        : c.pass(`${p.mainWordCount} words of content in the HTML`),
    )
  }

  {
    const c = check({
      id: 'ai.structure', category: 'ai-visibility', impact: 'notice', effort: 'medium',
      why: 'AI answers favour pages with clear, quotable structure: headings phrased like questions, short direct answers, lists and tables.',
    })
    const signals = [p.counts.questionHeadings > 0, p.counts.lists > 0, p.counts.tables > 0, p.headings.filter((h) => h.level === 2).length >= 2]
    const score = signals.filter(Boolean).length
    const found = `${p.counts.questionHeadings} question-style headings · ${p.counts.lists} lists · ${p.counts.tables} tables · ${p.headings.filter((h) => h.level === 2).length} H2 sections`
    out.push(
      p.mainWordCount >= 300 && score < 2
        ? c.fail('Content is hard for AI to quote', { found, fix: 'Break the page into sections with descriptive H2s (some phrased as the questions people ask), answer each in the first sentence or two, and use lists or tables for steps and comparisons.' })
        : c.pass('Content has clear, quotable structure', found),
    )
  }

  {
    const c = check({
      id: 'ai.schema', category: 'ai-visibility', impact: 'notice', effort: 'medium',
      why: 'Structured data spells out what the page is, who wrote it and when, which helps search and AI systems understand and trust it.',
    })
    out.push(p.jsonLd.length || p.microdataTypes.length ? c.pass('Structured data is present') : c.fail('No structured data', { fix: 'Add JSON-LD (Article, Organization, Product…). The Schema Markup Validator can generate a starting block for this page.' }))
  }

  // Bylines and dates matter on articles, not on About, Contact or legal pages.
  const isArticle = p.openGraph['og:type'] === 'article' || /"@type"\s*:\s*"(Article|BlogPosting|NewsArticle|Report|TechArticle)"/.test(p.jsonLd.join(' '))
  if (isArticle) {
    const c = check({
      id: 'ai.byline', category: 'ai-visibility', impact: 'notice', effort: 'quick',
      why: 'A named author and visible dates are trust signals for readers, Google’s quality systems and AI answers choosing sources.',
    })
    const missing = [!p.byline.author && 'author', !p.byline.published && !p.byline.modified && 'date'].filter(Boolean) as string[]
    out.push(
      missing.length
        ? c.fail(`No ${missing.join(' or ')} found`, { fix: 'Show the author’s name and the published or updated date on the page, and include them in your structured data (author, datePublished, dateModified).' })
        : c.pass('Author and date are present', [p.byline.author && `Author: ${p.byline.author}`, (p.byline.modified ?? p.byline.published) && `Date: ${p.byline.modified ?? p.byline.published}`].filter(Boolean).join('\n')),
    )
  }

  {
    const c = check({
      id: 'ai.llms-txt', category: 'ai-visibility', impact: 'notice', effort: 'quick',
      why: 'llms.txt is a proposed file that gives AI tools a short guide to your site. It’s optional: no major AI search engine has confirmed using it, so treat it as a small extra, not a ranking factor.',
    })
    out.push(
      llmsTxt && llmsTxt.status === 200 && llmsTxt.bytes > 0
        ? c.pass('llms.txt is present')
        : c.fail('No llms.txt file', {
            fix: 'Optional: add /llms.txt with a one-paragraph summary of your site and links to its most important pages.',
            snippet: `# ${new URL(p.finalUrl).hostname}\n\n> One or two sentences on what this site covers and who it is for.\n\n## Key pages\n\n- [Page title](${new URL('/', p.finalUrl).toString()}): what it covers`,
          }),
    )
  }

  return out
}
