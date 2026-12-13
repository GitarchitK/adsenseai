import Link from 'next/link'
import { ArticleList, ArticleSection } from '@/components/article'
import type { ToolContent } from './types'

const B = ({ children }: { children: React.ReactNode }) => <strong className="text-foreground">{children}</strong>
const A = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="text-primary hover:underline">{children}</Link>

export const robotsTxt: ToolContent = {
  title: 'Robots.txt Tester: check rules and test any URL',
  description: 'Test whether Googlebot, Bingbot, AdSense or AI crawlers can access any URL. Finds robots.txt syntax errors, blocked CSS/JS, and missing sitemap lines.',
  body: (
    <>
      <ArticleSection title="What robots.txt does">
        <p>
          robots.txt is a plain-text file at the root of your site that tells crawlers which parts they may visit. It controls <B>crawling</B>, not indexing: a page
          blocked in robots.txt can still appear in Google as a bare link if other sites point to it. To keep a page out of results, allow crawling and add a{' '}
          <code>noindex</code> tag instead.
        </p>
      </ArticleSection>
      <ArticleSection title="How the tester works">
        <p>
          Enter any page on your site and choose a crawler. The tool loads your robots.txt and applies the same rules Google uses: the crawler follows the most
          specific group that names it (or the <code>*</code> group), the longest matching rule wins, and Allow wins a tie. You’ll see which line decides the result,
          highlighted in your file, plus an access table for Google, Bing, AdSense and the main AI crawlers.
        </p>
        <ArticleList>
          <li><B>Syntax problems</B>: missing colons, misspelled directives, and rules that appear before any User-agent line.</li>
          <li><B>Site-wide blocks</B>: <code>Disallow: /</code> left over from a staging site is one of the most damaging SEO mistakes.</li>
          <li><B>Blocked CSS and JavaScript</B>, which stops Google rendering your pages properly.</li>
          <li><B>Unsupported directives</B> like <code>Noindex</code> and <code>Crawl-delay</code>, which Google ignores.</li>
          <li><B>AdSense access</B>: the AdSense crawler (Mediapartners-Google) ignores <code>User-agent: *</code> rules, so it needs its own group if you restrict it.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="A safe default">
        <p>
          Most sites need very little: allow everything, block private areas like admin and cart pages, and list your sitemap. If you want to keep AI training crawlers
          out, add groups for GPTBot, ClaudeBot or Google-Extended; blocking Google-Extended does not affect Google Search. See our{' '}
          <A href="/blog/adsense-approval-requirements">AdSense approval checklist</A> for other technical basics.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'What happens if I don’t have a robots.txt?', a: 'If /robots.txt returns 404, crawlers assume everything is allowed. That is fine, though the file is also the easiest place to list your sitemap.' },
    { q: 'What if robots.txt returns a server error?', a: 'Google treats a 5xx error as “crawl nothing” and pauses crawling your site until the file loads again. Make sure it returns 200 or 404.' },
    { q: 'Does blocking a page in robots.txt remove it from Google?', a: 'No. It stops crawling, but the URL can still be listed if linked from elsewhere. Use a noindex meta tag on a crawlable page to remove it.' },
    { q: 'Can I block AI crawlers without hurting SEO?', a: 'Yes. GPTBot, ClaudeBot and Google-Extended are separate from Googlebot and Bingbot. Blocking them doesn’t affect regular search rankings.' },
  ],
}

export const sitemapValidator: ToolContent = {
  title: 'XML Sitemap Validator: find and check your sitemap',
  description: 'Find your XML sitemap, validate it, and test a sample of listed URLs for errors, redirects and noindex. Supports sitemap indexes and .xml.gz files.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <p>
          Enter your homepage and the tool looks for sitemaps the way search engines do: first in robots.txt, then at common addresses like{' '}
          <code>/sitemap.xml</code> and <code>/wp-sitemap.xml</code>. You can also enter a sitemap address directly. It then checks:
        </p>
        <ArticleList>
          <li><B>Valid XML</B> with the standard sitemap namespace, including compressed .xml.gz files and sitemap index files.</li>
          <li><B>Size limits</B>: at most 50,000 URLs and 50 MB per file.</li>
          <li><B>Correct URLs</B>: all on your own domain, using the same https and www version as your live site, with no duplicates.</li>
          <li><B>Valid lastmod dates</B>, which Google uses to decide what to recrawl.</li>
          <li><B>A sample of real pages</B>, loaded to confirm they return 200, don’t redirect, and aren’t set to noindex.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="What a good sitemap contains">
        <p>
          Only the pages you want in search results: live, canonical, indexable URLs. Leave out redirects, error pages, noindex pages, tag archives you don’t want
          indexed, and URLs with tracking parameters. Every URL in a sitemap is a promise to search engines that the page is worth crawling; broken promises make
          them trust the sitemap less.
        </p>
      </ArticleSection>
      <ArticleSection title="After you fix it">
        <p>
          List the sitemap in robots.txt and submit it in Google Search Console, then watch the “Pages” report to see how many listed URLs are indexed. For new sites,
          a clean sitemap is one of the quickest ways to get pages discovered; our guide on{' '}
          <A href="/blog/how-to-get-adsense-approved-first-time">getting approved first time</A> covers it alongside the other basics.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Do I need a sitemap?', a: 'Small, well-linked sites can be crawled without one, but a sitemap helps search engines find new and updated pages faster. It’s worth having on any site.' },
    { q: 'Should every page be in the sitemap?', a: 'No. Include only canonical pages you want indexed. Leave out redirects, noindex pages, duplicates and thin archive pages.' },
    { q: 'Does priority or changefreq matter?', a: 'Google ignores both. It does use lastmod, if the dates are accurate.' },
    { q: 'Why did only part of my sitemap get checked?', a: 'For large sitemap indexes we read the first few child sitemaps and sample 12 URLs, so the scan finishes quickly. The checks still catch site-wide problems.' },
  ],
}

export const brokenLinks: ToolContent = {
  title: 'Broken Link Checker: find dead links on any page',
  description: 'Check every link on a page and find broken internal and external links, redirected links, and links that couldn’t be verified. Free, no sign-up.',
  body: (
    <>
      <ArticleSection title="How it works">
        <p>
          The checker collects every unique link on the page and requests each one, up to 150 links within about 40 seconds. Each link is marked as working,
          redirected, broken (a 4xx or 5xx error, or a domain that doesn’t exist), or couldn’t verify.
        </p>
        <p>
          We are careful not to cry wolf. Some servers answer quick checks with an error but load fine in a browser, so every error is confirmed with a full
          request before a link is called broken. Sites that block automated checkers or rate-limit (403, 429, LinkedIn’s 999) are listed as “couldn’t verify”
          rather than broken, so you can check those by hand.
        </p>
      </ArticleSection>
      <ArticleSection title="Why broken links matter">
        <ArticleList>
          <li><B>Visitors</B> hit dead ends and lose trust in the page.</li>
          <li><B>Search engines</B> waste crawl time on errors, and internal links to missing pages leave those pages’ value nowhere to go.</li>
          <li><B>Ad reviewers</B> treat broken navigation and dead links as a sign of a neglected site; see <A href="/blog/why-adsense-keeps-rejecting-my-site">why AdSense rejects sites</A>.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="Fixing what you find">
        <p>
          For internal links, update the link to the right page, or add a 301 redirect from the old address if the page moved. For external links, find the new
          location of the content, use a copy from the Internet Archive’s Wayback Machine, or remove the link. Internal links that go through a redirect still
          work, but pointing them straight at the final address saves a hop for every visitor.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Does this check my whole website?', a: 'It checks every link on the page you enter. To check many pages, run it on your most important pages; a full-site crawl is part of the upcoming Full Website SEO Audit.' },
    { q: 'Why is a link marked “couldn’t verify”?', a: 'The site blocked our checker, rate-limited it, or took too long to respond. Open the link in your browser; if it loads, there is nothing to fix.' },
    { q: 'Are redirected links a problem?', a: 'They still work, so they aren’t urgent. Updating internal links to the final address is a quick improvement.' },
    { q: 'How often should I check for broken links?', a: 'Every few months for most sites, and after any redesign, migration or change to your URL structure.' },
  ],
}

export const redirectChecker: ToolContent = {
  title: 'Redirect Checker: see every hop in a redirect chain',
  description: 'Follow a URL’s full redirect path, find chains, loops and temporary redirects, and check that http and www versions all lead to one secure address.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <p>
          The checker follows the address you enter hop by hop and shows each status code. It also tests the other versions people might type: the{' '}
          <code>http://</code> version and the version with or without <code>www</code>.
        </p>
        <ArticleList>
          <li><B>Final destination</B>: does the chain end on a working page, or an error or a loop?</li>
          <li><B>Chains</B>: two or more redirects in a row slow visitors down; send them straight to the final page.</li>
          <li><B>Permanent vs temporary</B>: 301 and 308 move rankings to the new address; 302 and 307 say the move is temporary.</li>
          <li><B>HTTPS</B>: the http version should redirect to https.</li>
          <li><B>One canonical host</B>: www and non-www should not both load separately.</li>
          <li><B>Meta refresh</B> redirects in the page, which are slower and less reliable than server redirects.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="Status codes at a glance">
        <ArticleList>
          <li><B>301 Moved Permanently / 308 Permanent Redirect</B>: use these when a page has moved for good.</li>
          <li><B>302 Found / 307 Temporary Redirect</B>: use only for genuinely temporary moves, like a sale page.</li>
          <li><B>200 OK</B>: the final page loaded.</li>
          <li><B>404 / 410</B>: the destination is gone; fix the redirect target.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="After a site move">
        <p>
          When you change domains, switch to https, or restructure URLs, map every old URL to its closest new page with a single 301. Avoid sending everything to the
          homepage, which Google treats much like a 404. Then update internal links so they point at the new addresses directly. The{' '}
          <A href="/tools/broken-links">Broken Link Checker</A> shows internal links that still go through redirects.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Do redirects lose SEO value?', a: 'Google has said 301, 302 and 308 redirects don’t lose ranking value. Long chains still slow visitors down and risk Google giving up after too many hops.' },
    { q: 'How many redirects is too many?', a: 'One is ideal. Google follows up to 10 hops, but every hop adds delay for visitors, so fix chains of two or more.' },
    { q: 'Should I use www or non-www?', a: 'Either works. Pick one, redirect the other to it with a 301, and use the same version in your canonical tags and sitemap.' },
    { q: 'What causes a redirect loop?', a: 'Usually two rules fighting: for example a CDN forcing https while the server forces http, or a CMS site address that doesn’t match the server’s redirect.' },
  ],
}

export const indexabilityContent: ToolContent = {
  title: 'Indexability Checker: can Google index this page?',
  description: 'Get one clear answer on whether Google can index a page, checking status code, robots.txt, noindex tags and headers, canonical tags and hreflang.',
  body: (
    <>
      <ArticleSection title="One answer from five signals">
        <p>
          Google can only show a page in results if it can reach it, read it, and is allowed to index it. This tool checks each condition and gives a single verdict
          with the reason, so you don’t have to piece it together yourself.
        </p>
        <ArticleList>
          <li><B>HTTP status</B>: the page must return 200 OK.</li>
          <li><B>robots.txt</B>: Googlebot must be allowed to crawl the URL.</li>
          <li><B>Robots meta tag and X-Robots-Tag header</B>: no <code>noindex</code> directive.</li>
          <li><B>Canonical tag</B>: if it points elsewhere, Google will usually index the other URL instead.</li>
          <li><B>Content in the HTML</B>: pages that only fill in their content with JavaScript can look empty.</li>
        </ArticleList>
        <p>If the page has hreflang tags for other languages, the tool also checks their codes, URLs and self-reference.</p>
      </ArticleSection>
      <ArticleSection title="Indexable doesn’t mean indexed">
        <p>
          Passing every check means nothing is <em>stopping</em> Google. Whether it chooses to index the page depends on quality, duplication and how easily it can
          find the page through links and your sitemap. Use Google Search Console’s URL Inspection tool to see the actual index status, and see our guide on{' '}
          <A href="/blog/thin-content-guide">thin content</A> if pages are crawled but not indexed.
        </p>
      </ArticleSection>
      <ArticleSection title="A common trap">
        <p>
          Blocking a page in robots.txt <em>and</em> adding noindex doesn’t work: Google can’t crawl the page, so it never sees the noindex. To remove a page from
          results, allow crawling and use noindex until it drops out.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Why is my page indexable but not in Google?', a: 'Google indexes pages it finds useful and unique. Check Search Console’s Pages report for reasons like “Crawled – currently not indexed” or “Duplicate without user-selected canonical”.' },
    { q: 'What does a canonical to another URL mean?', a: 'You are telling Google the other URL is the main version, so Google will usually index that one and treat this page as a duplicate.' },
    { q: 'Does this check X-Robots-Tag headers?', a: 'Yes, including directives aimed specifically at Googlebot.' },
    { q: 'Does the tool render JavaScript?', a: 'No, it reads the HTML your server sends, which is what Google processes first. If important content is missing from that HTML, consider server-side rendering.' },
  ],
}

export const schemaValidator: ToolContent = {
  title: 'Schema Markup Validator: check structured data and rich results',
  description: 'Validate JSON-LD structured data, see which Google rich results a page is eligible for, and get the missing properties for Article, Product, FAQ and more.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <p>
          Structured data is code that describes a page in a format search engines understand: this is an article by this author, this is a product at this
          price. When it’s complete, Google can show rich results such as breadcrumbs, review stars, prices and event dates. The validator:
        </p>
        <ArticleList>
          <li><B>Parses every JSON-LD block</B> and reports syntax errors with the message from the parser.</li>
          <li><B>Checks each item against Google’s requirements</B> for Article, Product, Breadcrumb, Organization, LocalBusiness, Recipe, Event, Video, Job posting, Review, Course, Software app and more.</li>
          <li><B>Shows rich result eligibility</B>: eligible, not eligible (with the missing required properties), or limited support.</li>
          <li><B>Flags dates</B> that aren’t in ISO 8601 format.</li>
          <li><B>Gives you a starting block</B> built from the page’s own title, description and image when there’s no structured data at all.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="Things to know">
        <p>
          Eligible doesn’t guarantee a rich result: Google decides when to show one. FAQ rich results are now limited to well-known government and health sites, and
          HowTo rich results were retired in 2023, so the tool marks those as limited. Structured data must match what’s visible on the page; marking up content
          visitors can’t see breaks Google’s guidelines.
        </p>
        <p>
          Microdata and RDFa are detected and listed, but validated in detail only in JSON-LD, the format Google recommends. For a final check before publishing, run
          the page through Google’s Rich Results Test as well.
        </p>
      </ArticleSection>
      <ArticleSection title="Where to start">
        <p>
          Most content sites need three types: <code>Organization</code> and <code>WebSite</code> on the homepage, <code>Article</code> or{' '}
          <code>BlogPosting</code> on posts, and <code>BreadcrumbList</code> on pages with breadcrumbs. Online stores add <code>Product</code> with offers. Our{' '}
          <A href="/blog/author-bio-best-practices">author bio guide</A> covers how author markup supports E-E-A-T.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Does structured data improve rankings?', a: 'Not directly. It helps Google understand the page and can earn rich results, which often get more clicks than plain listings.' },
    { q: 'Which format should I use?', a: 'JSON-LD. Google recommends it because it sits in one script block, separate from your HTML, and is easy to maintain.' },
    { q: 'Why am I not getting rich results when I’m eligible?', a: 'Google shows rich results at its discretion, based on the search, the device and its view of the site’s quality. It can also take a few weeks after you add markup.' },
    { q: 'Can I add schema without a plugin?', a: 'Yes. Paste a <script type="application/ld+json"> block into the page head or body. WordPress SEO plugins and most site builders also generate it automatically.' },
  ],
}

export const securityHeaders: ToolContent = {
  title: 'HTTP Headers & Security Checker: HTTPS, HSTS and more',
  description: 'Check HTTPS, SSL certificate expiry, mixed content, HSTS and security headers, plus compression, caching and server response time. Free header checker.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <ArticleList>
          <li><B>HTTPS and the certificate</B>: whether the page is secure, how many days the certificate has left, and the TLS version.</li>
          <li><B>Mixed content</B>: scripts, styles, images or frames loaded over http:// on an https page.</li>
          <li><B>HSTS</B>: whether browsers are told to always use HTTPS for your site.</li>
          <li><B>Security headers</B>: Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, Referrer-Policy and Permissions-Policy.</li>
          <li><B>Performance headers</B>: compression (gzip or Brotli), Cache-Control, and how quickly the server responded.</li>
          <li><B>Version leaks</B>: Server or X-Powered-By headers that reveal exact software versions.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="What matters most for SEO">
        <p>
          HTTPS is a confirmed Google ranking signal, and browsers mark http pages “Not secure”. An expired certificate is worse: visitors see a full-page warning. Mixed
          content can break your layout because browsers block insecure scripts and styles. These are the checks to fix first. The other security headers protect
          your visitors and your site’s reputation; they don’t change rankings directly but are good practice for any site that shows ads or takes sign-ups.
        </p>
      </ArticleSection>
      <ArticleSection title="Adding headers safely">
        <p>
          Most headers can be added in your host’s or CDN’s settings, in <code>.htaccess</code> on Apache, or in your framework’s config. Add Content-Security-Policy
          carefully: a strict policy can block AdSense and analytics scripts, so start with <code>Content-Security-Policy-Report-Only</code>, check the reports, and
          only then enforce it. Response time is measured from our server, so it includes network distance; use the{' '}
          <A href="/blog/core-web-vitals-adsense">Core Web Vitals guide</A> for the full picture of page speed.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Do security headers affect SEO?', a: 'HTTPS does. Most other security headers don’t affect rankings directly, but they protect visitors and prevent problems like clickjacking and content injection.' },
    { q: 'Will a Content-Security-Policy break my ads?', a: 'It can if it doesn’t allow the ad network’s domains. Test in report-only mode first and add the domains your ads and analytics need.' },
    { q: 'How do I fix mixed content?', a: 'Change http:// resource URLs to https:// or relative paths. On WordPress, a database search-and-replace of your old http address usually fixes most of it.' },
    { q: 'Why is my response time slower than in my browser?', a: 'We measure from our server, which may be far from yours, and without your browser’s cache. Compare results over time rather than reading one number in isolation.' },
  ],
}
