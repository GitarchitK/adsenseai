import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { WorkspaceShell } from '@/components/tools/workspace'
import { QuickAudit, RecentScans, ToolGrid } from '@/components/tools/workspace-home'
import { pageMetadata } from '@/lib/seo'
import { liveTools } from '@/lib/seo/registry'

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
        <WorkspaceShell active={null}>
          <div className="space-y-12 px-5 pb-16 pt-8 sm:px-8 lg:px-10 lg:pt-10">
            <header className="max-w-3xl">
              <p className="text-sm text-muted-foreground">{live} tools · free, no sign-up</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">SEO workspace</h1>
              <p className="mt-2 text-muted-foreground">
                Scan a page or your whole site and get a clear list of what to fix, why it matters and how to fix it, most important first.
              </p>
            </header>

            <section aria-labelledby="start-heading" className="max-w-3xl">
              <h2 id="start-heading" className="mb-3 text-base font-semibold text-foreground">Start with a full audit</h2>
              <QuickAudit />
            </section>

            <div className="max-w-3xl">
              <RecentScans />
            </div>

            <ToolGrid />
          </div>
        </WorkspaceShell>
      </main>
      <SiteFooter />
    </div>
  )
}
