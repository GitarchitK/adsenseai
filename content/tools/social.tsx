import Link from 'next/link'
import { ArticleList, ArticleSection } from '@/components/article'
import type { ToolContent } from './types'

const B = ({ children }: { children: React.ReactNode }) => <strong className="text-foreground">{children}</strong>

export const socialPreview: ToolContent = {
  title: 'Open Graph & Social Preview: see how your links look when shared',
  description: 'Preview how a page looks when shared on Facebook, X, LinkedIn and WhatsApp. Checks og:image size and loading, Open Graph tags and Twitter Card tags.',
  body: (
    <>
      <ArticleSection title="What this tool checks">
        <p>
          When someone shares your link, the app builds a preview card from your page’s Open Graph tags. A large, sharp image with a clear headline gets far more
          clicks than a bare link. The tool shows the card for each platform and checks:
        </p>
        <ArticleList>
          <li><B>og:title, og:description, og:url and og:type</B>, the core Open Graph tags.</li>
          <li><B>og:image</B>: that it exists, uses a full https URL, loads, is really an image, and is a good size (1200×630, ratio 1.91:1).</li>
          <li><B>Share image file size</B>: some platforms skip images over 5 MB.</li>
          <li><B>twitter:card</B>, which decides whether X shows a large or small card.</li>
          <li><B>og:image:alt</B>, the image description for screen readers.</li>
        </ArticleList>
      </ArticleSection>
      <ArticleSection title="The tags you need">
        <p>Most pages need only these, placed in the page <code>&lt;head&gt;</code>:</p>
        <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 text-[13px] text-foreground">{`<meta property="og:title" content="Page headline">
<meta property="og:description" content="One or two sentence summary.">
<meta property="og:image" content="https://example.com/share.jpg">
<meta property="og:url" content="https://example.com/page">
<meta property="og:type" content="article">
<meta name="twitter:card" content="summary_large_image">`}</pre>
        <p>X reads your Open Graph tags when its own twitter:title, twitter:description and twitter:image tags are missing, so you don’t need to duplicate them.</p>
      </ArticleSection>
      <ArticleSection title="Updating a preview that’s already cached">
        <p>
          Platforms cache previews, sometimes for days. After fixing your tags, ask them to fetch the page again: Facebook’s Sharing Debugger and LinkedIn’s Post
          Inspector both have a “scrape again” option. WhatsApp and X refresh on their own over time. For search results rather than social feeds, use the{' '}
          <Link href="/tools/meta-tags" className="text-primary hover:underline">Meta Tags Analyzer</Link>.
        </p>
      </ArticleSection>
    </>
  ),
  faq: [
    { q: 'What size should an Open Graph image be?', a: '1200×630 pixels (a 1.91:1 ratio) works across Facebook, LinkedIn, X and WhatsApp. Keep important text away from the edges in case of cropping.' },
    { q: 'Why does Facebook show an old image?', a: 'Facebook caches previews. Use its Sharing Debugger to fetch the page again after changing your tags.' },
    { q: 'Do Open Graph tags affect SEO?', a: 'Not directly. They affect how your links look on social platforms and in chat apps, which affects how many people click them.' },
    { q: 'Do I need separate Twitter Card tags?', a: 'Only twitter:card. X falls back to your Open Graph title, description and image for the rest.' },
  ],
}
