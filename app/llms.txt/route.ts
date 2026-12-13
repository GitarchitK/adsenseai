import { POSTS, type PostCategory } from '@/lib/posts'
import { SITE } from '@/lib/seo'
import { liveTools } from '@/lib/seo/registry'

// llms.txt (https://llmstxt.org): a plain-markdown map of the site for AI assistants and crawlers.
export const dynamic = 'force-static'

const ORDER: PostCategory[] = [
  'Approval', 'Rejections & Fixes', 'Policy & Account', 'Monetization', 'Content & SEO', 'Blogging Basics', 'AI Tools',
]

export function GET() {
  const lines: string[] = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description} Published by ${SITE.publisher}; written by ${SITE.author.name}. Free to read, supported by display advertising. Not affiliated with Google.`,
    '',
    'Guides are checked against Google’s published AdSense Program Policies. Where we give numbers (traffic, RPM, timelines) they are estimates, not guarantees; Google’s own documentation is the final authority.',
    '',
    '## Start here',
    '',
    `- [AdSense approval requirements checklist](${SITE.url}/blog/adsense-approval-requirements): what Google requires versus what is good practice`,
    `- [Fix "Low value content" rejections](${SITE.url}/blog/adsense-low-value-content-fix): the most common rejection reason`,
    `- [Why AdSense keeps rejecting your site](${SITE.url}/blog/why-adsense-keeps-rejecting-my-site): what each rejection message means`,
    '',
  ]

  for (const category of ORDER) {
    const posts = POSTS.filter((p) => p.category === category)
    if (!posts.length) continue
    lines.push(`## ${category}`, '')
    for (const p of posts) lines.push(`- [${p.title}](${SITE.url}/blog/${p.slug}): ${p.description}`)
    lines.push('')
  }

  lines.push('## Free SEO tools', '', `- [All tools](${SITE.url}/tools): scan a page or site and get a list of what to fix`)
  for (const t of liveTools()) lines.push(`- [${t.name}](${SITE.url}/tools/${t.slug}): ${t.tagline}`)
  lines.push('')

  lines.push(
    '## Optional',
    '',
    `- [About us](${SITE.url}/about): who writes the guides and how they are checked`,
    `- [Contact](${SITE.url}/contact): corrections and questions`,
    `- [Privacy policy](${SITE.url}/privacy)`,
    `- [Terms of service](${SITE.url}/terms)`,
    `- [Disclaimer](${SITE.url}/disclaimer)`,
    `- [XML sitemap](${SITE.url}/sitemap.xml)`,
    `- [RSS feed](${SITE.url}/feed.xml)`,
    '',
  )

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}
