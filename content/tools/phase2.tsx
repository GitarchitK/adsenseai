import Link from 'next/link'
import { ArticleList, ArticleSection } from '@/components/article'
import type { ToolContent } from './types'

const B = ({ children }: { children: React.ReactNode }) => <strong className="text-foreground">{children}</strong>
const A = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="text-primary hover:underline">{children}</Link>

export const seoAudit: ToolContent = {
  title: 'Free Website SEO Audit: scan your site and get a fix list',
  description: 'Audit every page in your sitemap for technical, on-page, content, speed and AI search problems, plus site structure. Get a ranked fix list and a shareable report.',
  body: (
    <>
      <ArticleSection title="What the audit does">
        <p>
          The audit reads your sitemap and scans every page in it, then the pages it finds by following your internal links, up to 1,000 pages. Every page goes
          through the same checks as our individual tools; then the audit looks at the site as a whole: how pages link together, which are hard to reach, which
          duplicate each other, and whether your sitemap and canonical tags agree with what’s really there. You get a single report with:
        </p>
        <ArticleList>
          <li><B>An overall score</B> and scores for technical SEO, on-page SEO, content, performance, AI visibility and social sharing.</li>
          <li><B>A “fix these first” list</B> ranked by severity, how many pages each problem affects, and how much work it takes, with a checkbox to track progress.</li>
          <li><B>A site overview</B>: click depth from the homepage, orphan pages, status codes, near-duplicate content and sitemap coverage.</li>
          <li><B>A page explorer</B> to search, filter (errors, thin, orphans, deep, slow, not in sitemap) and export every page as CSV.</li>
          <li><B>Every finding</B>, with what we found, why it matters and how to fix it, grouped by category. Problems that repeat across pages appear once, with the list of affected pages.</li>
          <li><B>A page-by-page table</B> so you can see which pages need the most attention.</li>
          <li><B>Homepage speed</B> from Google PageSpeed Insights, including real-user Core Web Vitals when Google has them.</li>
        </ArticleList>
        <p>Reports get their own link, are kept for 30 days, and can be saved as a PDF from the report page.</p>
      </ArticleSection>
      <ArticleSection title="What we check across the site">
        <ArticleList>
          <li><B>Crawling and indexing</B>: robots.txt rules, XML sitemap, redirects (http, https, www), noindex tags, canonical tags and broken internal links.</li>
          <li><B>On-page</B>: titles and descriptions (including duplicates across pages), headings, images, links and structured data.</li>
          <li><B>Content</B>: thin pages and readability, two of the most common reasons sites are turned down for AdSense.</li>
          <li><B>Security and speed</B>: HTTPS, certificate, mixed content, security headers and Core Web Vitals.</li>
          <li><B>AI search</B>: whether ChatGPT, Perplexity, Claude and Google’s AI features can reach and quote your pages.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="Getting the most from it">
        <p>
          Work through the “fix these first” list from the top: critical problems can stop pages appearing in Google at all, so they come before everything else.
          Problems that appear on many pages usually come from your theme or CMS settings, so one change often fixes them everywhere. Run the audit again after making
          changes to see your score move. If you are preparing to apply for AdSense, pair it with our{' '}
          <A href="/blog/adsense-approval-requirements">approval requirements checklist</A>.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'How many pages does the audit check?', a: 'Every URL in your sitemap, then pages found only through links, up to 1,000 pages per audit. The limit keeps audits fast and avoids overloading your server; very large sites get a representative scan of their first 1,000 pages.' },
    { q: 'How long does it take?', a: 'About a minute for a small site and a few minutes for several hundred pages. The progress screen shows an estimate. Keep the tab open; if you close it, reopening the page link continues where it stopped. You can also finish early with the pages scanned so far.' },
    { q: 'Is my report private?', a: 'Each report has a long random link that isn’t listed anywhere or indexed by search engines. Anyone you share the link with can see it. Reports are deleted after 30 days.' },
    { q: 'Does a higher score mean better rankings?', a: 'Not directly. The score summarises how many problems we found and how serious they are. Fixing them removes obstacles, but rankings also depend on content quality, links and competition.' },
    { q: 'Will the audit affect my website?', a: 'No. It only reads public pages, like a visitor, respects robots.txt and Crawl-delay, loads at most six pages at a time, and slows down automatically if your server asks it to.' },
  ],
}

export const pageSpeed: ToolContent = {
  title: 'Page Speed Test: Core Web Vitals explained in plain English',
  description: 'Test any page’s speed on mobile and desktop with Google PageSpeed Insights. See real-user Core Web Vitals (LCP, INP, CLS) and what to fix first.',
  body: (
    <>
      <ArticleSection title="Two kinds of speed data">
        <p>
          <B>Real-user data</B> comes from the Chrome UX Report: how fast the page actually loaded for Chrome visitors over the last 28 days. This is the data Google
          uses in rankings, but it only exists for pages and sites with enough visitors. <B>Lab data</B> comes from Lighthouse loading the page once on a simulated
          phone. It’s available for every page and shows exactly what slows it down.
        </p>
      </ArticleSection>
      <ArticleSection title="The three Core Web Vitals">
        <ArticleList>
          <li><B>Largest Contentful Paint (LCP)</B>: how long the main content takes to appear. Good is under 2.5 seconds.</li>
          <li><B>Interaction to Next Paint (INP)</B>: how quickly the page reacts to taps and clicks. Good is under 200 ms.</li>
          <li><B>Cumulative Layout Shift (CLS)</B>: how much the page jumps while loading. Good is under 0.1.</li>
        </ArticleList>
        <p>A page passes when at least 75% of visits are “good” on all three. We show each value against Google’s thresholds so you can see how far off you are.</p>
      </ArticleSection>
      <ArticleSection title="What usually fixes a slow page">
        <p>
          Most slow pages share the same handful of causes: oversized images, too much JavaScript (often from plugins, ads and tracking tags), render-blocking CSS,
          and a slow server. The findings list is sorted by estimated time saved, so start at the top. Ads deserve special attention: reserving space for ad slots
          fixes much of the layout shift on monetised sites. Our <A href="/blog/core-web-vitals-adsense">Core Web Vitals and AdSense guide</A> goes into detail.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Why is my mobile score so much lower than desktop?', a: 'The mobile test simulates a mid-range phone on a slow 4G connection, which is much slower than a desktop. Most visitors are on phones, so the mobile result matters more.' },
    { q: 'Why does my score change between tests?', a: 'Lab tests vary a little each run because of network and server conditions. Look at trends rather than a single number, and rely on real-user data when it’s available.' },
    { q: 'What if there’s no real-user data?', a: 'Google only publishes it for pages and sites with enough Chrome traffic. Until then, use the lab results to find problems; they predict what real users will experience.' },
    { q: 'Do I need a perfect 100?', a: 'No. Passing Core Web Vitals for real users is what counts. A lab score in the 80s or 90s with good real-user data is excellent.' },
  ],
}

export const mobileFriendly: ToolContent = {
  title: 'Mobile-Friendly Test: check your page on a phone',
  description: 'See how your page looks on a phone and check viewport, text size, tap targets, content width and mobile speed. Free mobile-friendly checker with fixes.',
  body: (
    <>
      <ArticleSection title="Why mobile comes first">
        <p>
          Google indexes the mobile version of every page, and most visitors arrive on phones. A page that works on desktop but is cramped, tiny or slow on a phone
          loses both rankings and readers. This tool loads your page on a simulated phone with Google’s Lighthouse and shows you a screenshot of what visitors see.
        </p>
      </ArticleSection>
      <ArticleSection title="What this tool checks">
        <ArticleList>
          <li><B>Responsive viewport</B>, so the page adapts to the screen instead of showing a shrunken desktop layout.</li>
          <li><B>Zoom</B> isn’t blocked, so people with low vision can enlarge text.</li>
          <li><B>Tap targets</B>: buttons and links big enough, with enough space between them, to tap accurately. Crowded links near ads also risk accidental clicks.</li>
          <li><B>Content width</B>: nothing wider than the screen forcing sideways scrolling.</li>
          <li><B>Readable text and contrast</B> on a small screen.</li>
          <li><B>Mobile speed</B> and whether large images have phone-sized versions.</li>
        </ArticleList>
        <p>If Google’s rendering test is unavailable, the tool still checks the page’s HTML and tells you which checks it couldn’t run.</p>
      </ArticleSection>
      <ArticleSection title="Common fixes">
        <p>
          Most mobile problems come from fixed widths: a table, an embedded video, a wide image or an ad slot set to a pixel width. Give them{' '}
          <code>max-width: 100%</code> or wrap tables in a scrollable container. Use at least 16px body text and make tap targets about 48px. For speed on phones,
          see the <A href="/tools/page-speed">Page Speed test</A>.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Did Google retire its Mobile-Friendly Test?', a: 'Yes, Google retired its standalone tool in 2023. Mobile usability still matters for rankings and visitors; this tool covers the same ground using Google’s Lighthouse.' },
    { q: 'Is responsive design required?', a: 'Not strictly, but it’s what Google recommends: one URL and one HTML for all devices, adapted with CSS. Separate mobile sites are harder to maintain.' },
    { q: 'Why is the screenshot cut off?', a: 'It shows the first screen a phone visitor sees. That first screen matters most: it should show your main content, not just a large banner or ad.' },
    { q: 'How big should buttons be on mobile?', a: 'About 48×48 pixels with some space around them. That’s roughly the size of a fingertip.' },
  ],
}

export const pageWeight: ToolContent = {
  title: 'Page Weight Analyzer: what your page downloads',
  description: 'See how much your page downloads by type, its largest files, render-blocking resources and how much comes from third-party scripts like ads and analytics.',
  body: (
    <>
      <ArticleSection title="What this tool shows">
        <p>
          Every page is a bundle of files: HTML, CSS, JavaScript, images, fonts and anything third-party services add. This tool loads the page on a simulated phone and
          breaks down what it downloads:
        </p>
        <ArticleList>
          <li><B>Total size and number of requests</B>.</li>
          <li><B>Size by type</B>, so you can see whether images, scripts or fonts are the problem.</li>
          <li><B>The ten largest files</B>, usually the quickest wins.</li>
          <li><B>Third-party services</B> (ads, analytics, chat widgets, embeds) and how much each one adds.</li>
          <li><B>Render-blocking resources</B> that delay the first paint.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="How heavy is too heavy?">
        <p>
          There’s no hard limit, but lighter is faster. Under 2–3 MB is a reasonable target for content pages on mobile. JavaScript deserves the closest look:
          a megabyte of script costs far more than a megabyte of images, because the phone has to run it as well as download it, which slows down every tap.
        </p>
      </ArticleSection>
      <ArticleSection title="Trimming the fat">
        <p>
          Start with the largest files. Compress and convert images (the <A href="/tools/image-seo">Image SEO Checker</A> lists each one), remove plugins and
          scripts you no longer use, and load chat widgets and video embeds only when someone interacts with them. Ad scripts are necessary on monetised sites,
          but you can still limit the number of ad units per page and lazy-load those further down.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'What counts as third-party?', a: 'Any file from a domain other than yours: ad networks, analytics, fonts from Google Fonts, social widgets, video embeds, CDNs for libraries.' },
    { q: 'Do ads count in the page weight?', a: 'Yes. Ad scripts and the ads they load are part of what visitors download, and they’re often the largest third-party cost.' },
    { q: 'Why is the total different from my browser’s dev tools?', a: 'We measure one load on a simulated phone, without your browser cache or extensions. Sizes are transfer sizes, after compression.' },
    { q: 'Is a high number of requests a problem?', a: 'Less than it used to be, thanks to HTTP/2. Hundreds of requests still add overhead, so it’s worth cutting ones you don’t need.' },
  ],
}

export const aiVisibility: ToolContent = {
  title: 'AI Search Visibility Checker: can ChatGPT and Google AI cite you?',
  description: 'Check whether ChatGPT, Perplexity, Claude, Copilot and Google’s AI Overviews can access and quote your page, and how AI-ready your content structure is.',
  body: (
    <>
      <ArticleSection title="Why AI visibility matters now">
        <p>
          More and more searches are answered by AI: Google’s AI Overviews, ChatGPT search, Perplexity, Copilot and Claude. These answers cite and link to their sources.
          To be one of those sources, AI crawlers must be able to reach your page, read its content, and find clear answers worth quoting.
        </p>
      </ArticleSection>
      <ArticleSection title="What this tool checks">
        <ArticleList>
          <li><B>AI search crawlers</B> (OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, Bingbot, Googlebot): if any are blocked in robots.txt, you can’t be cited by that service.</li>
          <li><B>AI training crawlers</B> (GPTBot, ClaudeBot, Google-Extended, CCBot and others): shown for information only. Blocking them is your choice and doesn’t affect search.</li>
          <li><B>Firewall blocks</B>: whether your server or CDN rejects AI crawlers before they even read robots.txt.</li>
          <li><B>Snippet controls</B>: <code>nosnippet</code> or <code>max-snippet:0</code> keep your text out of Google’s AI Overviews.</li>
          <li><B>Content in the HTML</B>: most AI crawlers don’t run JavaScript.</li>
          <li><B>Quotable structure</B>, structured data, author and dates, and an optional <code>llms.txt</code> file.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="Training vs answering">
        <p>
          The most common mistake is blocking every AI bot at once. Blocking GPTBot stops OpenAI training on your content but doesn’t remove you from ChatGPT search,
          which uses OAI-SearchBot. Blocking Google-Extended opts you out of Gemini training without affecting Google Search or AI Overviews, which use Googlebot.
          Decide on each separately. Our guide on <A href="/blog/does-google-adsense-allow-ai-content">AI content and AdSense</A> covers the publisher side of AI.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Can I block AI training but still appear in AI answers?', a: 'Yes. Block training crawlers like GPTBot, ClaudeBot and Google-Extended, and allow search crawlers like OAI-SearchBot, PerplexityBot and Claude-SearchBot.' },
    { q: 'How do I keep my content out of Google’s AI Overviews?', a: 'Google uses the normal snippet controls. nosnippet or max-snippet removes text from both AI Overviews and regular snippets; blocking Google-Extended does not affect AI Overviews.' },
    { q: 'Is llms.txt required?', a: 'No. It’s a proposed convention that some tools read. No major AI search engine has confirmed using it, so it’s a small optional extra.' },
    { q: 'Do AI crawlers run JavaScript?', a: 'Most don’t. Google’s crawler does, but OpenAI’s, Anthropic’s and Perplexity’s mostly read the raw HTML, so content that only appears after scripts run is invisible to them.' },
  ],
}
