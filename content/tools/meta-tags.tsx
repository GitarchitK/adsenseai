import Link from 'next/link'
import { ArticleList, ArticleSection } from '@/components/article'
import type { ToolContent } from './types'

export const metaTags: ToolContent = {
  title: 'Meta Tags Analyzer: check your title, description and head tags',
  description:
    'Free meta tag checker. See how your page looks in Google, check title and description width in pixels, and find missing canonical, robots, viewport and language tags.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <p>
          Meta tags live in the <code>&lt;head&gt;</code> of a page. Visitors never see most of them, but search engines
          read them to decide what a page is about, whether to index it, and how to show it in results. This tool loads
          the page the way a search engine does and checks:
        </p>
        <ArticleList>
          <li><strong className="text-foreground">Title tag</strong>: present, unique, and short enough to show in full. We measure the width in pixels, because Google cuts titles by width (about 600px), not by character count.</li>
          <li><strong className="text-foreground">Meta description</strong>: present, 120–160 characters, and different from the title.</li>
          <li><strong className="text-foreground">Robots directives</strong>: whether a <code>noindex</code> or <code>nofollow</code> in the meta tag or the <code>X-Robots-Tag</code> header keeps the page out of Google.</li>
          <li><strong className="text-foreground">Canonical tag</strong>: present once, and pointing at this page unless the page is a deliberate duplicate.</li>
          <li><strong className="text-foreground">Viewport, language and charset</strong>: the basics that make a page work on phones, reach the right audience and display characters correctly.</li>
          <li><strong className="text-foreground">Favicon</strong>: the small icon Google shows next to your result.</li>
        </ArticleList>
      </ArticleSection>

      <ArticleSection title="How to read your results">
        <p>
          Each finding is marked <strong className="text-foreground">Critical</strong>, <strong className="text-foreground">Warning</strong> or{' '}
          <strong className="text-foreground">Notice</strong>. Critical problems stop a page from being indexed or shown properly, so fix
          those first. Warnings cost you clicks or rankings. Notices are small improvements. Open any finding to see exactly what we found, why
          it matters, and how to fix it, with code you can copy.
        </p>
        <p>
          The score is the share of checks the page passed, weighted by how serious each check is. A page with one critical problem
          can score lower than a page with several small ones, which is intended.
        </p>
      </ArticleSection>

      <ArticleSection title="Writing a title and description that get clicked">
        <p>
          Put the main topic near the start of the title, then what makes your page worth choosing: a benefit, the year, or who it is for.
          Keep your brand at the end, if at all. For the description, write one or two plain sentences that answer “what will I get if I click?”.
          Google rewrites descriptions it thinks don’t match the search, so a specific, honest summary is the one most likely to be kept.
        </p>
        <p>
          Every page on your site should have its own title and description. Duplicate titles across many pages are one of the most common
          problems we see on new sites, and they make it harder for Google to tell your pages apart. If you are preparing for AdSense review, our{' '}
          <Link href="/blog/adsense-approval-requirements" className="text-primary hover:underline">approval requirements checklist</Link> covers
          the other basics reviewers look at.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    {
      q: 'What is the ideal title tag length?',
      a: 'About 50–60 characters, but what really matters is width: Google cuts titles at roughly 600 pixels on desktop. Wide letters like W and M use more space than i or l, which is why this tool measures pixels.',
    },
    {
      q: 'Do meta descriptions affect rankings?',
      a: 'Not directly. Google has said the meta description is not a ranking factor. It does affect how many people click your result, and more clicks from the same rankings means more traffic.',
    },
    {
      q: 'Why does Google show a different title from my title tag?',
      a: 'Google rewrites titles that are too long, stuffed with keywords, the same across many pages, or that don’t match the content. A clear, unique title that matches the main heading is the best way to keep yours.',
    },
    {
      q: 'Do I still need a meta keywords tag?',
      a: 'No. Google has ignored the meta keywords tag for over a decade, so this tool doesn’t check it.',
    },
    {
      q: 'Does this tool see what Google sees?',
      a: 'It reads the HTML your server sends, which is what Google reads first. If your site builds its head tags with JavaScript after the page loads, Google may see them later than we do, or not at all; server-rendered tags are safest.',
    },
  ],
}
