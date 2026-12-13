import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { ToolDirectory } from '@/components/tools/tool-directory'
import { pageMetadata } from '@/lib/seo'
import { TOOLS, liveTools } from '@/lib/seo/registry'

export const metadata = pageMetadata({
  title: 'Free SEO Tools: audit and fix your website',
  description:
    'Free SEO tools that scan your website and explain what to fix: meta tags, headings, robots.txt, sitemaps, broken links, schema, page speed and more.',
  path: '/tools',
})

export default function ToolsPage() {
  const live = liveTools().length
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
        <div className="container mx-auto max-w-4xl px-6 pb-20 pt-10 md:pt-14">
          <header className="max-w-2xl">
            <p className="text-sm text-muted-foreground">
              {live} of {TOOLS.length} tools available · free, no sign-up
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">SEO tools</h1>
            <p className="mt-3 text-lg text-muted-foreground">
              Enter a page address and get a clear list of what to fix, why it matters, and how to fix it, most important first.
            </p>
          </header>
          <div className="mt-10">
            <ToolDirectory />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
