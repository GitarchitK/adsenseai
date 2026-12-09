import { POSTS } from '@/lib/posts'
import { SITE } from '@/lib/seo'

// RSS 2.0 feed of every guide, newest update first.
export const dynamic = 'force-static'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

const rfc822 = (iso: string) => new Date(`${iso}T00:00:00Z`).toUTCString()

export function GET() {
  const posts = [...POSTS].sort((a, b) => b.modified.localeCompare(a.modified))
  const items = posts
    .map((p) => {
      const url = `${SITE.url}/blog/${p.slug}`
      return [
        '    <item>',
        `      <title>${esc(p.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <description>${esc(p.description)}</description>`,
        `      <category>${esc(p.category)}</category>`,
        `      <pubDate>${rfc822(p.published)}</pubDate>`,
        `      <dc:creator>${esc(SITE.author.name)}</dc:creator>`,
        '    </item>',
      ].join('\n')
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${esc(SITE.name)}</title>
    <link>${SITE.url}</link>
    <description>${esc(SITE.description)}</description>
    <language>en</language>
    <lastBuildDate>${rfc822(posts[0].modified)}</lastBuildDate>
    <atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`
  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}
