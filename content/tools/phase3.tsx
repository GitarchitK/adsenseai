import Link from 'next/link'
import { ArticleList, ArticleSection } from '@/components/article'
import type { ToolContent } from './types'

const B = ({ children }: { children: React.ReactNode }) => <strong className="text-foreground">{children}</strong>
const A = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="text-primary hover:underline">{children}</Link>

const AI_NOTE = (
  <p>
    The measured checks and the score come from our own code, so they are exact and repeatable. The AI section is clearly labelled: it interprets those results
    and adds judgement, and it never changes the score. If AI is briefly unavailable, you still get the full measured report.
  </p>
)

export const adsenseReadiness: ToolContent = {
  title: 'AdSense Readiness Checker: is your site ready to apply?',
  description: 'Check your site against what AdSense reviewers look for: required pages, privacy policy wording, content depth, unfinished pages, ads.txt and policy risks.',
  body: (
    <>
      <ArticleSection title="What reviewers look for">
        <p>
          Google doesn’t publish a checklist, but its policies and rejection reasons point to the same things: a site with enough original, useful content; clear
          information about who runs it; a privacy policy that covers advertising; working navigation; and nothing that breaks the AdSense Program Policies. This
          tool checks each of those across up to 15 pages of your site.
        </p>
        <ArticleList>
          <li><B>Required pages</B>: privacy policy, About and Contact, found from your site’s own links, checked that they load and aren’t placeholders.</li>
          <li><B>Privacy policy wording</B>: whether it mentions cookies, Google and third-party advertising, and how visitors can opt out.</li>
          <li><B>Content depth</B>: how many substantial pages you have, and how many are thin.</li>
          <li><B>Unfinished content</B>: “coming soon”, sample pages and lorem ipsum, a frequent cause of “site not ready” rejections.</li>
          <li><B>Access</B>: whether Googlebot and the AdSense crawler can reach your pages, HTTPS and mobile setup.</li>
          <li><B>ads.txt</B> and <B>policy-risk words</B>, plus an AI review of content samples for policy problems.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="How to use the result">
        <p>
          The readiness verdict comes from the measured checks: any critical problem means “not ready yet”. Fix those first, then the warnings. The AI review adds a
          second opinion on content quality and policy risks, written like a reviewer would see it. Neither can promise approval; the decision is Google’s.
          For the full picture, read our <A href="/blog/adsense-approval-requirements">AdSense approval requirements</A> and{' '}
          <A href="/blog/adsense-low-value-content-fix">how to fix “low value content”</A>.
        </p>
        {AI_NOTE}
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'How many articles do I need for AdSense?', a: 'Google doesn’t set a number. Sites are approved on quality and originality, not count, but very small sites are often judged “low value content”. Many approved sites have 20–30 or more substantial articles.' },
    { q: 'Do I need ads.txt before applying?', a: 'No. ads.txt matters after approval, when AdSense will warn you until it exists. The tool checks it so you can have it ready.' },
    { q: 'Does passing this checker mean I’ll be approved?', a: 'No tool can guarantee approval. Passing means we found none of the common, checkable problems. Google’s reviewers also judge originality and value in ways no automated check fully captures.' },
    { q: 'Why does it flag words on my policy pages?', a: 'The word scan is a hint, not a verdict, and it’s only a notice. Sites that write about policies naturally mention restricted topics; the AI review is told that discussing policies isn’t a violation.' },
  ],
}

export const contentQuality: ToolContent = {
  title: 'Content Quality & E-E-A-T Analyzer: is your page helpful enough?',
  description: 'Check a page for thin content, missing authorship, outdated dates and missing sources, then get an AI review of helpfulness and E-E-A-T with specific improvements.',
  body: (
    <>
      <ArticleSection title="What “quality” means to Google">
        <p>
          Google’s ranking systems aim to reward content made to help people rather than to rank. Its guidance on <B>E-E-A-T</B> (experience, expertise,
          authoritativeness and trust) describes what that looks like: first-hand experience, accurate information from someone who knows the subject, and clear
          signals about who is behind it. Thin, generic pages are also the most common reason AdSense rejects sites.
        </p>
      </ArticleSection>
      <ArticleSection title="What this tool checks">
        <ArticleList>
          <li><B>Measured signals</B>: content depth, author byline, published or updated date, links to sources, section structure, readability and use of images or tables.</li>
          <li><B>AI review</B>: likely search intent, a strong/adequate/weak rating for helpfulness, experience, expertise and trust with the evidence behind each, specific improvements in priority order, and topics a thorough page would cover.</li>
        </ArticleList>
        <p>Add a target keyword if the page is meant to rank for something specific; the review then judges the page against that search.</p>
        {AI_NOTE}
      </ArticleSection>
      <ArticleSection title="Improving a page">
        <p>
          The changes that help most are rarely about word count. Add what only you can: your own results, screenshots, examples and opinions. Answer the follow-up
          questions a reader would have. Show who wrote it and why they’re qualified; our <A href="/blog/author-bio-best-practices">author bio guide</A> covers that.
          And keep it current: update facts and dates when things change.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Is E-E-A-T a ranking factor?', a: 'Not a single score. It’s how Google describes what its many ranking systems try to reward. Pages that show experience, expertise and trust tend to do better, especially on money and health topics.' },
    { q: 'Can AI-written content be high quality?', a: 'Google judges the content, not how it was made. Content that is accurate, original and genuinely helpful can rank; mass-produced pages with no added value can’t. See our guide on whether AdSense allows AI content.' },
    { q: 'Why are the AI ratings words and not numbers?', a: 'A number would suggest a precision that doesn’t exist. Strong, adequate and weak, each with evidence from the page, are more honest and more useful.' },
    { q: 'What’s a good word count?', a: 'As long as it takes to answer the question well. Thin pages under 300 words rarely do; beyond that, completeness matters more than length.' },
  ],
}

export const keywordAnalyzer: ToolContent = {
  title: 'Keyword & Topic Analyzer: density, placement and missing subtopics',
  description: 'See which phrases a page uses most, whether your target keyword is in the right places, signs of keyword stuffing, and the subtopics and questions it’s missing.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <ArticleList>
          <li><B>Most used phrases</B>: one-, two- and three-word phrases from the main content, with how often each appears.</li>
          <li><B>Keyword placement</B>: whether your target phrase is in the title, H1, opening paragraph, meta description, URL, a subheading and image alt text.</li>
          <li><B>Over-use</B>: phrases repeated so often the text reads unnaturally.</li>
          <li><B>Topic coverage</B> (AI): the page’s real main topic, subtopics and questions readers expect that are missing, and related terms that naturally belong.</li>
        </ArticleList>
        <p>
          The phrase counts and placement checks are measured. The topic ideas are AI suggestions from general knowledge of the subject; they aren’t search volume
          data, and the tool never shows invented numbers.
        </p>
      </ArticleSection>
      <ArticleSection title="Keywords in 2026">
        <p>
          Modern search understands topics, not just exact phrases. Repeating a keyword doesn’t help; covering the subject thoroughly does. Use your main phrase where
          it naturally belongs (title, heading, opening), then focus on answering the questions around it. To plan new content around a keyword, use the{' '}
          <A href="/tools/content-brief">AI Content Brief Generator</A>.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'What is the ideal keyword density?', a: 'There isn’t one. Google doesn’t use a density target. Use the phrase where it reads naturally; above about 3% it usually starts to sound forced.' },
    { q: 'Do you show search volume?', a: 'No. Search volume requires paid data from providers such as Google Ads or third-party tools. Rather than invent numbers, we focus on what’s on your page and what it’s missing.' },
    { q: 'What if I don’t enter a keyword?', a: 'You still get the phrase analysis and the AI’s view of the page’s main topic and gaps. Adding a keyword adds the placement and density checks.' },
    { q: 'Should every page target one keyword?', a: 'Each page should have one clear main topic. It will naturally rank for many related phrases if it covers that topic well.' },
  ],
}

export const aiMetaGenerator: ToolContent = {
  title: 'AI Title & Meta Description Generator from your page',
  description: 'Get five title tags and four meta descriptions written from your page’s actual content, measured against Google’s pixel limits, ready to copy.',
  body: (
    <>
      <ArticleSection title="How it works">
        <p>
          The tool reads your page, then asks AI to write title and description options that describe it accurately: five titles with different angles (benefit
          first, question, with the year, and so on) and four descriptions. We then measure every suggestion ourselves in pixels, the way Google truncates them, and
          mark any that may be cut off. Add a target keyword and the suggestions will include it naturally.
        </p>
        <p>Your current title and description are checked too, so you can see what you’re replacing.</p>
      </ArticleSection>
      <ArticleSection title="Choosing the right one">
        <ArticleList>
          <li>Pick the title that best matches what searchers want, not the cleverest one.</li>
          <li>Make sure every claim is true for your page. Google rewrites titles that don’t match the content.</li>
          <li>Keep each page’s title unique across your site.</li>
          <li>Preview your choice with the <A href="/tools/meta-tags">Meta Tags Analyzer</A> after publishing.</li>
        </ArticleList>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Will a new title improve my rankings?', a: 'A clearer title can improve click-through rate and helps Google understand the page. Rankings depend mostly on content quality and relevance, so treat titles as one part of the work.' },
    { q: 'Why do some suggestions say “may be cut off”?', a: 'Google truncates titles at about 600 pixels and descriptions at about 920. We measure each suggestion so you can pick ones that show in full.' },
    { q: 'Should I use the suggestions exactly?', a: 'Use them as a starting point. You know your page and readers best; edit them so they sound like you and promise only what the page delivers.' },
    { q: 'Is the generated text unique?', a: 'Each set is written fresh from your page’s content. Click “Write new versions” for different options.' },
  ],
}

export const contentBriefContent: ToolContent = {
  title: 'AI Content Brief Generator: outline any article in seconds',
  description: 'Enter a keyword and get a content brief: search intent, audience, title, outline, questions to answer, terms to cover and ways to show experience. Copy as Markdown.',
  body: (
    <>
      <ArticleSection title="What you get">
        <ArticleList>
          <li><B>Search intent and audience</B>: what people searching this want, and the best format to give it to them.</li>
          <li><B>A title, meta description and angle</B>: a way to make your article different from the typical result.</li>
          <li><B>An outline</B> of H2 sections with key points and subsections.</li>
          <li><B>Questions to answer</B>, ideal for an FAQ section, and <B>terms to cover</B> for thorough topical coverage.</li>
          <li><B>Ways to show experience and trust</B>, the E-E-A-T signals that separate helpful content from generic content.</li>
        </ArticleList>
        <p>Copy the whole brief as Markdown and paste it into your editor or hand it to a writer.</p>
      </ArticleSection>
      <ArticleSection title="What it isn’t">
        <p>
          The brief is written by AI from general knowledge of the topic. It doesn’t look at today’s search results and doesn’t include search volume or keyword
          difficulty; we don’t show numbers we don’t have. Treat it as a strong first draft of a plan, then add what only you can bring: your experience, data and
          examples. Once the article is published, run the <A href="/tools/content-quality">Content Quality Analyzer</A> on it.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Can I publish the brief as an article?', a: 'No, it’s a plan, not an article. Write the article yourself (or with help), following the outline and adding your own experience and sources.' },
    { q: 'Does it check what currently ranks?', a: 'No. It’s based on general knowledge of the topic. To compare against a specific ranking page, use the Competitor Page Comparison tool.' },
    { q: 'Why add an audience?', a: 'The same topic needs a different article for beginners and experts, or for readers in different countries. The audience changes the outline, examples and tone.' },
    { q: 'Is there a limit?', a: 'Briefs count toward the daily limit for AI tools, which keeps the service free for everyone.' },
  ],
}

export const competitorCompare: ToolContent = {
  title: 'Competitor Page Comparison: see what a better-ranking page does',
  description: 'Compare your page with a competitor’s side by side: depth, structure, media, schema and trust signals, plus AI analysis of the topics they cover and you don’t.',
  body: (
    <>
      <ArticleSection title="How it works">
        <p>
          Enter your page and a competitor page that ranks for the search you want. The tool loads both, measures the same things on each, and shows them side by
          side with both outlines. It flags where theirs is measurably ahead, then the AI compares the content itself: topics they cover that you don’t, where your
          page is stronger, and the changes most likely to make yours the more useful result.
        </p>
        <ArticleList>
          <li><B>Measured</B>: word count, sections, images, tables and lists, question headings, links, structured data, readability, author and date, server response time.</li>
          <li><B>AI</B>: topic gaps, your advantages and specific recommendations. It never suggests copying their text.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="Using it well">
        <p>
          Compare against the page that ranks where you want to be, for the same search. Don’t chase length for its own sake: the goal is to be more useful, not
          longer. Usually the biggest gains come from covering a missing subtopic, adding first-hand evidence, or presenting steps and comparisons more clearly.
          The <A href="/tools/content-brief">Content Brief Generator</A> helps plan new sections.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'Is it allowed to analyse a competitor’s page?', a: 'Yes. The tool only reads the public page, like a visitor would, and never copies or republishes it.' },
    { q: 'Why is my page still behind with more words?', a: 'Length isn’t quality. Ranking also depends on how well the page matches intent, its links, the site’s reputation and many other factors this comparison doesn’t measure.' },
    { q: 'Can I compare pages on different topics?', a: 'You can, but the results only make sense when both pages target the same search.' },
    { q: 'Do you check backlinks?', a: 'No. Backlink data requires paid third-party databases. The comparison focuses on what’s on the page, which you control directly.' },
  ],
}
