import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArticleList, ArticleSection } from '@/components/article'

/**
 * Practical extra sections and FAQs merged into each tool page (see ./index.ts), so every tool
 * page is a genuinely useful read on its own, not just a form.
 */
const B = ({ children }: { children: ReactNode }) => <strong className="text-foreground">{children}</strong>
const A = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="text-primary hover:underline">{children}</Link>

export interface Extra {
  section: ReactNode
  faq: { q: string; a: string }[]
}

export const EXTRA: Record<string, Extra> = {
  'heading-structure': {
    section: (
      <ArticleSection title="A good outline, by example">
        <p>Here is the outline of a well-structured guide. Notice that each heading says what the section covers, and the levels nest without gaps:</p>
        <ArticleList>
          <li><B>H1</B> How to start a food blog in 2026</li>
          <li><B>H2</B> Choose your niche · <B>H3</B> Cuisine or diet? · <B>H3</B> Check there’s an audience</li>
          <li><B>H2</B> Set up your site · <B>H3</B> Domain and hosting · <B>H3</B> Recipe plugin</li>
          <li><B>H2</B> Photograph your food · <B>H2</B> Grow your traffic · <B>H2</B> Frequently asked questions</li>
        </ArticleList>
        <p>
          Someone skimming those headings knows within seconds whether the page answers their question, and so does a search engine. Compare that with headings
          like “Introduction”, “Step 1” or “More”, which say nothing on their own. When you write, draft the headings first: if the outline reads like a useful
          table of contents, the page is usually well organised.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Can headings help me appear in featured snippets?', a: 'Yes. Question-style headings followed by a direct one- or two-sentence answer are a common pattern in featured snippets and AI answers.' }],
  },
  readability: {
    section: (
      <ArticleSection title="Before and after">
        <p>Long, abstract sentences are the main reason pages score low. A typical example and a rewrite:</p>
        <ArticleList>
          <li><B>Before</B> (34 words): “In order to ensure that your application is processed successfully, it is important that all required documentation is submitted in full prior to the deadline, as incomplete submissions may not be considered.”</li>
          <li><B>After</B> (19 words, two sentences): “Send every required document before the deadline. We can’t process incomplete applications.”</li>
        </ArticleList>
        <p>
          The rewrite cuts filler (“in order to”, “it is important that”), uses the active voice, and splits one idea per sentence. It also speaks directly to the
          reader. Apply the same three moves to the sentences this tool lists and your score usually rises quickly. Keep technical terms your readers expect; plain
          English is about removing needless difficulty, not dumbing down.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Should every page score above 60?', a: 'Not necessarily. Aim for 60+ on pages for a general audience. Legal pages, technical documentation and specialist guides often score lower and that’s acceptable if readers expect it.' }],
  },
  'image-seo': {
    section: (
      <ArticleSection title="A quick image checklist">
        <ArticleList>
          <li>Name files descriptively before uploading (<code>sourdough-starter-day-3.jpg</code>, not <code>IMG_4021.jpg</code>).</li>
          <li>Resize to the largest size the image is shown at; a 4000px photo in an 800px column wastes most of its weight.</li>
          <li>Export as WebP or AVIF, aiming for under 150 KB for content images.</li>
          <li>Set <code>width</code> and <code>height</code> attributes so the layout doesn’t jump.</li>
          <li>Write alt text that describes the image in context, or use <code>alt=""</code> for decoration.</li>
          <li>Lazy-load images below the first screen, but not the main image at the top.</li>
          <li>Use original photos and screenshots where you can; they show first-hand experience and can rank in Google Images.</li>
        </ArticleList>
        <p>
          For a whole-site view of image weight alongside scripts and fonts, use the <A href="/tools/page-weight">Page Weight Analyzer</A>.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Can the AI see my images?', a: 'No. Alt text suggestions are written from the file name, nearby text and the page topic. They are a starting point; check each one matches the picture.' }],
  },
  'link-analyzer': {
    section: (
      <ArticleSection title="Internal linking that works">
        <p>A simple routine for every new article:</p>
        <ArticleList>
          <li>Link to two to five related pages from within the text, where a reader would genuinely want to go next.</li>
          <li>Go back to two or three older, related articles and add a link to the new one, so it’s discovered quickly.</li>
          <li>Use anchor text that names the destination’s topic (“our sitemap guide”), not “here”.</li>
          <li>Link your most important pages from the homepage or main menu; pages more clicks away get crawled less.</li>
        </ArticleList>
        <p>
          Avoid stuffing footers with dozens of keyword links, and don’t link the same page repeatedly from one article. A handful of useful links beats many
          weak ones.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Do links in menus and footers count?', a: 'Yes, they help crawling. Links inside the main text, surrounded by relevant words, generally carry more meaning about the destination.' }],
  },
  'robots-txt': {
    section: (
      <ArticleSection title="Common mistakes">
        <ArticleList>
          <li><B>Staging leftovers</B>: <code>Disallow: /</code> copied from a development site blocks everything.</li>
          <li><B>Blocking pages you want removed</B>: Google can’t see a noindex tag on a blocked page, so the URL may stay in results.</li>
          <li><B>Blocking CSS, JavaScript or images</B> that pages need to render.</li>
          <li><B>Assuming robots.txt is private</B>: anyone can read it, so don’t list secret URLs in it.</li>
          <li><B>Restricting the AdSense crawler by accident</B>: it ignores <code>User-agent: *</code>, so it needs its own group if you limit it.</li>
          <li><B>Typos</B> like <code>Dissallow</code> or a missing colon, which crawlers silently ignore.</li>
        </ArticleList>
        <p>Test the specific pages that matter most, such as your homepage, a key article and a category page, after every change to the file.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'How quickly do robots.txt changes take effect?', a: 'Google usually refreshes its copy within a day. You can ask it to recrawl the file from the robots.txt report in Search Console.' }],
  },
  'sitemap-validator': {
    section: (
      <ArticleSection title="What a valid sitemap entry looks like">
        <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 text-[13px] text-foreground">{`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://www.example.com/blog/start-a-food-blog</loc>
    <lastmod>2026-12-01</lastmod>
  </url>
</urlset>`}</pre>
        <p>
          Each URL is the full, final address (https, the right www version, no tracking parameters). <code>lastmod</code> should change only when the content
          meaningfully changes; updating every date daily teaches Google to ignore it. Large sites split URLs across several sitemaps and list them in a sitemap
          index. Most CMSs build all this for you; your job is to make sure only the right pages are in it.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Where should my sitemap live?', a: 'Anywhere on your site, though /sitemap.xml is conventional. What matters is listing it in robots.txt and submitting it in Search Console.' }],
  },
  'broken-links': {
    section: (
      <ArticleSection title="Where broken links come from">
        <ArticleList>
          <li><B>Changed URLs</B>: renaming a post’s slug or moving to a new structure without redirects.</li>
          <li><B>Deleted pages</B> still linked from older articles.</li>
          <li><B>External sites</B> that reorganised, shut down or moved behind a login.</li>
          <li><B>Typos</B> in manually written links, such as a missing letter or an extra space.</li>
          <li><B>Migrations</B> from http to https or between domains that missed some links.</li>
        </ArticleList>
        <p>
          The fix is the same each time: point the link to the right place, or remove it. When you change a URL yourself, add a 301 redirect from the old address
          so links you don’t control keep working. Check your <A href="/tools/redirect-checker">redirects</A> point straight to the final page.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Are broken external links bad for SEO?', a: 'A few won’t hurt rankings directly, but they make content look neglected and frustrate readers. Fix them when you update a page.' }],
  },
  'redirect-checker': {
    section: (
      <ArticleSection title="Setting up redirects">
        <p>Where you add a redirect depends on your setup:</p>
        <ArticleList>
          <li><B>WordPress</B>: a redirection plugin, or your SEO plugin’s redirect manager.</li>
          <li><B>Apache</B>: <code>Redirect 301 /old-page /new-page</code> in <code>.htaccess</code>.</li>
          <li><B>Nginx</B>: <code>return 301 /new-page;</code> in the matching <code>location</code> block.</li>
          <li><B>Vercel, Netlify, Cloudflare</B>: redirect rules in the project or dashboard settings.</li>
          <li><B>Next.js</B>: the <code>redirects()</code> function in <code>next.config</code>.</li>
        </ArticleList>
        <p>After adding a redirect, run this checker on the old address to confirm it reaches the new page in one hop with a 301 or 308.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'How long should I keep redirects?', a: 'Google suggests at least a year; keeping them permanently is safest, because old links and bookmarks keep using the old address.' }],
  },
  indexability: {
    section: (
      <ArticleSection title="Diagnosing a page that won’t index">
        <ArticleList>
          <li>Run this checker. If any signal is red, fix that first; nothing else matters until Google is allowed to index the page.</li>
          <li>Inspect the URL in Search Console. It shows whether Google has crawled it, when, and the reason it chose not to index it.</li>
          <li>Check the page is linked from somewhere Google already crawls, such as your menu, a category page or the sitemap.</li>
          <li>Ask whether the page adds something new. Near-duplicate and thin pages are often crawled but not indexed.</li>
          <li>Request indexing in Search Console once you’ve fixed the cause.</li>
        </ArticleList>
        <p>Our guide on <A href="/blog/how-many-articles-for-adsense-approval">how many articles you need</A> covers the content side.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'How long does indexing take?', a: 'From hours to weeks. New sites and pages without internal links take longest; a clean sitemap and links from existing pages speed it up.' }],
  },
  'schema-validator': {
    section: (
      <ArticleSection title="A minimal article example">
        <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 text-[13px] text-foreground">{`<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": "How to start a food blog in 2026",
  "image": "https://example.com/images/food-blog.jpg",
  "datePublished": "2026-11-02",
  "dateModified": "2026-12-01",
  "author": { "@type": "Person", "name": "Jane Doe", "url": "https://example.com/about" }
}
</script>`}</pre>
        <p>
          Every value must match what visitors see on the page. Dates use ISO 8601 format, URLs are absolute, and the author should link to a page about them.
          Add <code>BreadcrumbList</code> if the page shows breadcrumbs.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Can structured data hurt my site?', a: 'Misleading markup, such as fake reviews or content that isn’t on the page, can lead to a manual action that removes rich results. Accurate markup carries no risk.' }],
  },
  'security-headers': {
    section: (
      <ArticleSection title="A sensible starting set">
        <p>For most content sites, these headers are safe to add straight away:</p>
        <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 text-[13px] text-foreground">{`Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()`}</pre>
        <p>
          Add HSTS only once every page and subdomain works over HTTPS, because browsers will refuse plain http for the whole max-age period. Leave
          Content-Security-Policy until last and test it in report-only mode, because ad and analytics scripts need their domains allowed.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Where do I add these headers?', a: 'In your host or CDN dashboard, in .htaccess on Apache, in your Nginx config, or in your framework’s config (for example the headers() function in Next.js).' }],
  },
  'social-preview': {
    section: (
      <ArticleSection title="Designing a good share image">
        <ArticleList>
          <li>Use 1200×630 pixels, saved as JPG or PNG under 1 MB.</li>
          <li>Keep text large and short, a few words at most, because previews are often shown small.</li>
          <li>Keep important content away from the edges; some apps crop to a square or a narrower ratio.</li>
          <li>Use one consistent template for your site so posts are recognisable in feeds.</li>
          <li>Make a specific image for each important page rather than repeating your logo everywhere.</li>
        </ArticleList>
        <p>Many CMSs and frameworks can generate share images automatically from the page title, which gives every page a unique image with no design work.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'Why does WhatsApp show a small image?', a: 'WhatsApp shows a thumbnail beside the title. It still needs og:image to show anything, and a square-safe design looks best there.' }],
  },
  'page-speed': {
    section: (
      <ArticleSection title="A fix order that works">
        <ArticleList>
          <li><B>Images first</B>: compress and resize them, and preload the main image. This often fixes LCP on its own.</li>
          <li><B>Then scripts</B>: remove unused plugins and tags, and defer the rest. This helps INP and total blocking time.</li>
          <li><B>Then layout shifts</B>: give images, embeds and ad slots fixed dimensions, which fixes CLS.</li>
          <li><B>Then the server</B>: add page caching or a CDN if the server response time is slow.</li>
        </ArticleList>
        <p>
          Re-test after each change rather than all at once, so you know what made the difference. Real-user data takes 28 days to fully reflect changes, while the
          lab test shows the effect straight away.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Does speed affect AdSense earnings?', a: 'Indirectly, yes. Faster pages keep more visitors and show more ads. Ads loading late can also cause layout shifts that hurt both experience and Core Web Vitals.' }],
  },
  'mobile-friendly': {
    section: (
      <ArticleSection title="Testing on a real phone">
        <p>Automated checks catch most problems, but a two-minute test on your own phone catches the rest:</p>
        <ArticleList>
          <li>Open your three most visited pages and scroll to the bottom. Does anything overflow sideways?</li>
          <li>Tap every menu item, button and link in the first screen. Do you ever hit the wrong one?</li>
          <li>Read a paragraph at arm’s length. Is the text comfortable without zooming?</li>
          <li>Check that ads, pop-ups and cookie banners don’t cover the content you came for.</li>
          <li>Fill in a form, such as search or contact, and check the keyboard doesn’t hide the field.</li>
        </ArticleList>
        <p>Intrusive pop-ups that cover content on mobile can also count against pages in Google Search.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'Does Google rank mobile and desktop separately?', a: 'Google indexes the mobile version of your pages for both. Speed signals are measured separately per device type.' }],
  },
  'page-weight': {
    section: (
      <ArticleSection title="Typical page budgets">
        <p>Rough targets for a content page on mobile. These are guidelines, not rules, but they make a useful budget:</p>
        <ArticleList>
          <li><B>HTML</B>: under 100 KB.</li>
          <li><B>CSS</B>: under 100 KB.</li>
          <li><B>JavaScript</B>: under 500 KB of your own; third-party scripts on top, kept to what you need.</li>
          <li><B>Images</B>: under 1 MB for a typical article.</li>
          <li><B>Fonts</B>: two or three WOFF2 files, under 150 KB in total.</li>
        </ArticleList>
        <p>When a type is far over budget, the “Largest files” list usually points to one or two culprits worth fixing first.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'Is compressed size or full size shown?', a: 'Transfer size: what actually travels over the network after compression. The browser still has to process the full, uncompressed size.' }],
  },
  'ai-visibility': {
    section: (
      <ArticleSection title="Writing content AI answers can quote">
        <ArticleList>
          <li>Answer the main question in the first two sentences, then expand.</li>
          <li>Use headings phrased like the questions people ask, each followed by a direct answer.</li>
          <li>Put steps in numbered lists and comparisons in tables.</li>
          <li>State facts with specifics, such as numbers, dates and names, and cite sources.</li>
          <li>Show who wrote it and when it was updated.</li>
          <li>Keep important text in the HTML, not inside images or scripts.</li>
        </ArticleList>
        <p>These are the same habits that make content helpful to people and to traditional search, so they never work against you.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'Can I see if AI search cites my site?', a: 'Some do in your analytics: ChatGPT and Perplexity send referral traffic you can filter by source. Search Console includes AI Overviews in its overall Search data.' }],
  },
  'content-quality': {
    section: (
      <ArticleSection title="Signs of first-hand experience">
        <p>Experience is the hardest signal to fake and often the easiest to add. Readers and reviewers notice:</p>
        <ArticleList>
          <li>Your own photos and screenshots, not stock images.</li>
          <li>Specific results: “after 30 days the starter doubled in 4 hours”, not “results may vary”.</li>
          <li>What went wrong and what you’d do differently.</li>
          <li>Comparisons from actually using several options.</li>
          <li>Details only someone who has done it would know.</li>
        </ArticleList>
        <p>One paragraph of genuine experience often does more for a page than a thousand generic words.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'Will fixing these guarantee better rankings?', a: 'No tool can promise rankings. Improving helpfulness and trust addresses what Google says it rewards, which is the most reliable long-term approach.' }],
  },
  'keyword-analyzer': {
    section: (
      <ArticleSection title="Turning gaps into sections">
        <p>When the analysis lists missing subtopics or questions, don’t bolt on a keyword-stuffed paragraph. For each gap:</p>
        <ArticleList>
          <li>Decide whether your reader genuinely needs it. If not, skip it.</li>
          <li>If yes, add a section with a clear heading, ideally phrased as the question.</li>
          <li>Answer it directly in the first sentence, then add detail or an example.</li>
          <li>Link to a deeper page on your site if one exists.</li>
        </ArticleList>
        <p>Re-run the analyzer afterwards: the page’s main topic should be unchanged, with fewer gaps.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'Where can I get real keyword data?', a: 'Google Search Console shows the searches your pages already appear for, for free. Google Ads’ Keyword Planner gives volume ranges for new ideas.' }],
  },
  'ai-meta-generator': {
    section: (
      <ArticleSection title="What makes a title earn the click">
        <ArticleList>
          <li><B>Specific</B>: “12 high CPC niches for AdSense in 2026” beats “Best AdSense niches”.</li>
          <li><B>Matched to intent</B>: a how-to search wants steps, a “best” search wants comparisons.</li>
          <li><B>Front-loaded</B>: the words people search for come first, before the brand.</li>
          <li><B>Honest</B>: it promises only what the page delivers, so visitors stay rather than bounce back.</li>
        </ArticleList>
        <p>
          After updating, give it a few weeks and compare click-through rate for that page in Search Console’s Performance report. If it doesn’t improve, try
          another option from the list.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'Should the title and H1 be the same?', a: 'They can be, but don’t need to be. A common approach is a click-focused title for search results and a slightly longer, descriptive H1 on the page.' }],
  },
  'content-brief': {
    section: (
      <ArticleSection title="From brief to published article">
        <ArticleList>
          <li>Read the intent and angle first, and adjust them to what you can uniquely offer.</li>
          <li>Reorder or cut outline sections that don’t serve your reader; the outline is a suggestion.</li>
          <li>Write each section from your own knowledge, adding examples, data and screenshots.</li>
          <li>Answer the listed questions directly, perhaps in an FAQ at the end.</li>
          <li>Fact-check anything specific, such as prices, dates and statistics, against original sources.</li>
          <li>Before publishing, run the <A href="/tools/content-quality">Content Quality Analyzer</A> and <A href="/tools/ai-meta-generator">Title Generator</A>.</li>
        </ArticleList>
      </ArticleSection>
    ),
    faq: [{ q: 'Does AdSense allow AI-assisted content?', a: 'Google judges quality, not the tool used. Content must be original, accurate and useful. Our guide on whether AdSense allows AI content explains the details.' }],
  },
  'competitor-compare': {
    section: (
      <ArticleSection title="Choosing which competitor to compare">
        <ArticleList>
          <li>Search your target phrase in a private window and pick the top organic result that isn’t a giant like Wikipedia or a forum.</li>
          <li>Prefer a page with a similar purpose: an article against an article, not against a shop category page.</li>
          <li>Compare against two or three different pages over time; patterns across them matter more than one page.</li>
          <li>Look at what all the top results share: that’s usually what searchers expect to find.</li>
        </ArticleList>
        <p>Then make your page the most useful version: same essentials, plus the experience and detail only you can add.</p>
      </ArticleSection>
    ),
    faq: [{ q: 'Why compare one page instead of a whole site?', a: 'Rankings are decided page by page for each search. Comparing the specific pages competing for the same search gives the most actionable result.' }],
  },
  'adsense-readiness': {
    section: (
      <ArticleSection title="If you’ve already been rejected">
        <p>
          Rejection emails are brief. Most map to problems this tool checks: “low value content” to thin or unoriginal pages, “site down or unavailable” to
          crawler or loading problems, and “policy violations” to content that breaks the Program Policies. Fix everything critical here, improve your weakest
          content, wait until the site has clearly changed, then reapply. Our guide to{' '}
          <A href="/blog/why-adsense-keeps-rejecting-my-site">why AdSense keeps rejecting sites</A> decodes each reason.
        </p>
      </ArticleSection>
    ),
    faq: [{ q: 'How long should I wait before reapplying?', a: 'There’s no official waiting period. Reapply once you’ve made substantial improvements, because reapplying unchanged usually gets the same result.' }],
  },
  'seo-audit': {
    section: null,
    faq: [],
  },
}
