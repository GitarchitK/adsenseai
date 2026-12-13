import Link from 'next/link'
import { ArticleList, ArticleSection } from '@/components/article'
import type { ToolContent } from './types'

const B = ({ children }: { children: React.ReactNode }) => <strong className="text-foreground">{children}</strong>
const A = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="text-primary hover:underline">{children}</Link>

export const headingStructure: ToolContent = {
  title: 'Heading Structure Checker: check your H1–H6 outline',
  description: 'See your page’s heading outline and find missing H1s, skipped levels, empty and overlong headings. Free H1–H6 checker with fixes for each problem.',
  body: (
    <>
      <ArticleSection title="Why headings matter">
        <p>
          Headings are the outline of a page. Readers scan them to decide whether to stay; screen-reader users jump between them like a table of contents;
          and search engines use them to understand what each section is about. A page with a clear H1 and well-ordered H2s and H3s is easier to read, easier
          to rank, and more likely to be pulled into featured snippets and AI answers.
        </p>
      </ArticleSection>
      <ArticleSection title="What this tool checks">
        <ArticleList>
          <li><B>One clear H1</B> that states the page’s topic. A missing H1 is the most serious heading problem; several H1s are allowed but rarely needed.</li>
          <li><B>Subheadings on long content</B>, so 300+ words aren’t one unbroken block.</li>
          <li><B>Levels in order</B>: an H2 followed by an H4 skips a level and breaks the outline.</li>
          <li><B>Empty and overlong headings</B>, often left behind by page builders and themes.</li>
          <li><B>H1 and title tag agree</B> on the topic, which makes Google less likely to rewrite your title.</li>
        </ArticleList>
        <p>The outline shows every heading indented by level, with problems marked next to the heading that has them.</p>
      </ArticleSection>
      <ArticleSection title="How to fix common problems">
        <p>
          Most heading problems come from choosing a level for its size. If an H4 looks right but belongs under an H2, make it an H3 and change its size with CSS.
          Themes often wrap the logo or widget titles in headings; change those to plain text or a <code>&lt;p&gt;</code> so the outline reflects your content.
          For long guides, an H2 every 200–300 words with a descriptive label (not “Introduction” or “More info”) works well. Our guide on{' '}
          <A href="/blog/pillar-content-strategy">pillar content</A> shows how to plan sections around what readers search for.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Is it bad to have more than one H1?', a: 'Not for Google, which has said several H1s are fine. One H1 is still clearer for readers and screen readers, so this tool flags extra H1s as a notice, not an error.' },
    { q: 'Do headings help SEO?', a: 'Yes, indirectly and directly. They help Google understand the topics on a page, and clear sections make content easier to quote in featured snippets and AI answers.' },
    { q: 'Should the H1 match the title tag?', a: 'They should describe the same topic but don’t need to be identical. The title is written for search results; the H1 is written for people already on the page.' },
    { q: 'Why are some of my headings missing from the outline?', a: 'This tool reads the HTML your server sends. Headings added later by JavaScript, or text styled to look like a heading without using an h1–h6 tag, won’t appear.' },
  ],
}

export const readability: ToolContent = {
  title: 'Readability Checker: Flesch reading ease and grade level',
  description: 'Check how easy your page is to read: Flesch reading ease, grade level, long sentences, long paragraphs and passive voice, with the hardest sentences highlighted.',
  body: (
    <>
      <ArticleSection title="What the scores mean">
        <p>
          The <B>Flesch reading ease</B> score runs from 0 to 100; higher is easier. It is based on two things: how long your sentences are and how many syllables
          your words have. Most popular websites score 60–70, which reads as plain English to most adults. The <B>grade level</B> (Flesch–Kincaid) turns the same
          measurements into a US school grade; grade 8 or below suits a general audience.
        </p>
        <ArticleList>
          <li><B>60 and above</B>: plain English, easy for most readers.</li>
          <li><B>50–60</B>: fairly difficult; fine for specialist or professional readers.</li>
          <li><B>Below 50</B>: difficult; most visitors will skim or leave.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="What this tool checks">
        <p>
          We measure only the main content, leaving out menus, headers, footers and sidebars, so navigation links don’t skew the result. Alongside the scores, the
          tool flags pages where more than a quarter of sentences run past 25 words, paragraphs over 150 words, and heavy use of the passive voice, and it lists
          the longest sentences so you know exactly where to start.
        </p>
      </ArticleSection>
      <ArticleSection title="Does readability affect rankings?">
        <p>
          Google doesn’t use a readability score as a ranking factor. It does reward pages that people find helpful, and people stay longer on pages they can follow.
          Clear writing also helps content get quoted in AI answers, which favour short, direct statements. For AdSense publishers, readable pages mean more page
          views per visit; see our guide to <A href="/blog/thin-content-guide">thin content</A> for what reviewers look for.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'What is a good Flesch reading ease score?', a: 'Aim for 60 or higher for a general audience. Technical, legal or academic content naturally scores lower, and that’s acceptable if your readers expect it.' },
    { q: 'Does the tool work for languages other than English?', a: 'Sentence and paragraph length checks work in any language. The Flesch formulas are designed for English, so treat those scores as a rough guide on other languages.' },
    { q: 'Why does the tool say my page is too short?', a: 'Readability scores need at least 100 words to be meaningful. If your content loads with JavaScript, we may only see the short version sent by the server, which is also what search engines see first.' },
    { q: 'How do I make text easier to read?', a: 'Split long sentences, prefer short everyday words, use one idea per paragraph, and write in the active voice (“you submit the form” rather than “the form is submitted”).' },
  ],
}

export const imageSeo: ToolContent = {
  title: 'Image SEO Checker: alt text, file size and lazy loading',
  description: 'Check every image on a page for missing alt text, oversized files, missing width and height, old formats and lazy loading. Free image SEO audit with fixes.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <ArticleList>
          <li><B>Alt text</B>: missing alt attributes, alt text that is just a file name, and alt text that is too long. An empty <code>alt=""</code> is correct for decorative images and is not flagged.</li>
          <li><B>File size</B>: images over 200 KB, usually the single biggest cause of slow pages.</li>
          <li><B>Format</B>: JPEG and PNG files that would be noticeably smaller as WebP or AVIF.</li>
          <li><B>Width and height</B>: without them the page jumps as images load, which hurts Core Web Vitals (CLS).</li>
          <li><B>Lazy loading</B>: images further down the page should load only when needed.</li>
          <li><B>Broken images</B> that fail to load.</li>
        </ArticleList>
        <p>File sizes come from each image’s server response, checked for up to 40 images per page.</p>
      </ArticleSection>
      <ArticleSection title="Writing good alt text">
        <p>
          Describe what the image shows and why it’s there, in one short sentence: “Bar chart showing finance has the highest AdSense RPM” is useful;
          “chart” or “IMG_2041.jpg” is not. Don’t stuff keywords; if the image is purely decorative, use an empty alt so screen readers skip it.
        </p>
      </ArticleSection>
      <ArticleSection title="Making images faster">
        <p>
          Resize images to the largest size they actually appear on screen, export them as WebP or AVIF, and set width and height attributes. Most CMSs can do this
          automatically with an image plugin or CDN. Keep the main image at the top of the page loading normally (not lazy), since it is often the page’s Largest
          Contentful Paint. Our guide to <A href="/blog/core-web-vitals-adsense">Core Web Vitals</A> explains why this matters for ad revenue too.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Do all images need alt text?', a: 'Every image needs an alt attribute. Meaningful images need a description; decorative ones should have alt="" so assistive technology ignores them.' },
    { q: 'What size should images be?', a: 'Most content images can be under 100–150 KB. Hero images may be larger, but anything over 200 KB is worth compressing or converting to WebP or AVIF.' },
    { q: 'Should I lazy-load every image?', a: 'No. Lazy-load images below the first screen, but not the main image at the top, which should load as early as possible.' },
    { q: 'Why can’t the tool see some of my images?', a: 'Images set as CSS backgrounds or inserted by JavaScript after the page loads aren’t in the HTML we read. Search engines also find these harder to index.' },
  ],
}

export const linkAnalyzer: ToolContent = {
  title: 'Link Analyzer: check internal and external links on a page',
  description: 'List every link on a page with its anchor text and rel attributes. Find empty anchors, “click here” links, internal nofollow and links to insecure http pages.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <p>The analyzer lists every unique link on the page, split into internal (your site) and external (other sites), and flags:</p>
        <ArticleList>
          <li><B>Links with no anchor text</B>, typically icons or images without a label.</li>
          <li><B>Generic anchor text</B> like “click here” or “read more”, which tells search engines nothing about the destination.</li>
          <li><B>Internal nofollow links</B>, which stop Google from following links to your own pages.</li>
          <li><B>Links to http:// pages</B> from an https page.</li>
          <li><B>Pages with no internal links</B>, or with so many links (300+) that each one counts for little.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="Why internal links matter">
        <p>
          Internal links are how search engines discover your pages and judge which ones are most important. A new article with no links pointing to it can take
          weeks to be found; one linked from your homepage and related posts is usually crawled within days. Descriptive anchor text also tells Google what the linked
          page is about. Our guide to <A href="/blog/ranking-without-backlinks">ranking without backlinks</A> covers internal linking in more depth.
        </p>
      </ArticleSection>
      <ArticleSection title="nofollow, sponsored and ugc">
        <p>
          Use <code>rel="sponsored"</code> for paid and affiliate links, <code>rel="ugc"</code> for links in comments and forum posts, and{' '}
          <code>rel="nofollow"</code> for other links you don’t want to vouch for. Don’t use any of them on links to your own pages. To check whether those links actually
          work, run the <A href="/tools/broken-links">Broken Link Checker</A>.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'How many internal links should a page have?', a: 'There’s no fixed number. Link wherever it genuinely helps the reader: typically a handful of contextual links in an article, plus your navigation.' },
    { q: 'Are external links bad for SEO?', a: 'No. Linking to useful, trustworthy sources helps readers and is normal on good pages. Just mark paid or affiliate links with rel="sponsored".' },
    { q: 'Why does the tool count fewer links than I expected?', a: 'Each URL is counted once, however many times it appears. Links added by JavaScript after the page loads aren’t in the HTML we read.' },
    { q: 'Does anchor text still matter?', a: 'Yes. It’s one of the clearest signals of what the linked page is about, and descriptive links are also better for accessibility.' },
  ],
}
