import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, ChevronRight, Clock, Sparkles } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { ToolRunner } from '@/components/tools/tool-runner'
import { AuditRunner } from '@/components/tools/audit-runner'
import { GROUPS, estimatedTime, getTool, liveTools, shortName } from '@/lib/seo/registry'
import { WorkspaceShell } from '@/components/tools/workspace'
import { MAX_PAGES } from '@/lib/seo/audit'
import { SITE, pageMetadata, getPost } from '@/lib/seo'
import { TOOL_CONTENT } from '@/content/tools'
import type { Metadata } from 'next'

export const dynamicParams = false

export function generateStaticParams() {
  return liveTools().map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const content = TOOL_CONTENT[slug]
  if (!content) return {}
  return pageMetadata({ title: content.title, description: content.description, path: `/tools/${slug}` })
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const tool = getTool(slug)
  const content = TOOL_CONTENT[slug]
  if (!tool || tool.status !== 'live' || !content) notFound()

  const group = GROUPS.find((g) => g.id === tool.group)!
  const related = tool.related.map(getTool).filter((t) => t !== undefined)
  const guide = tool.guide ? getPost(tool.guide) : null
  const url = `${SITE.url}/tools/${slug}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: tool.name,
        url,
        description: content.description,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: { '@id': `${SITE.url}/#org` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: content.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.url },
          { '@type': 'ListItem', position: 2, name: 'SEO tools', item: `${SITE.url}/tools` },
          { '@type': 'ListItem', position: 3, name: tool.name, item: url },
        ],
      },
    ],
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main id="main-content">
        <WorkspaceShell active={tool.slug}>
          <div className="px-5 pb-16 pt-8 sm:px-8 lg:px-10 lg:pt-10">
            {/* Tool header */}
            <header className="mb-6">
              <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
                <ol className="flex flex-wrap items-center gap-1">
                  <li><Link href="/tools" className="hover:text-foreground">SEO tools</Link></li>
                  <li aria-hidden><ChevronRight className="h-3.5 w-3.5" /></li>
                  <li>{group.name}</li>
                </ol>
              </nav>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">{tool.name}</h1>
              <p className="mt-2 max-w-2xl text-muted-foreground">{tool.tagline}</p>
              <ul className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="About this tool">
                <li className="rounded-md border border-border px-2 py-0.5">Free</li>
                {tool.ai && <li className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5"><Sparkles className="h-3 w-3" aria-hidden />Uses AI</li>}
                <li className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5"><Clock className="h-3 w-3" aria-hidden />{estimatedTime(tool)}</li>
              </ul>
            </header>

            {tool.slug === 'seo-audit' ? (
              <AuditRunner maxPages={MAX_PAGES} />
            ) : (
              <ToolRunner tool={{ slug: tool.slug, name: tool.name, fields: tool.fields, steps: tool.steps, inputLabel: tool.inputLabel, submitLabel: tool.submitLabel, ai: tool.ai, psi: tool.psi, inputKind: tool.inputKind, resultKind: tool.resultKind, placeholder: tool.placeholder }} />
            )}

            {/* Guide: server-rendered explanation and FAQ, with related tools alongside */}
            <div className="mt-16 grid gap-10 border-t border-border pt-10 xl:grid-cols-[minmax(0,1fr)_17rem]">
              <div className="min-w-0 max-w-3xl">
                <p className="text-sm font-medium text-muted-foreground">Guide</p>
                <article>{content.body}</article>
                <section aria-labelledby="faq-heading" className="mt-12">
                  <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight text-foreground">Frequently asked questions</h2>
                  <dl className="mt-6 divide-y divide-border border-y border-border">
                    {content.faq.map((f) => (
                      <div key={f.q} className="py-5">
                        <dt className="font-medium text-foreground">{f.q}</dt>
                        <dd className="mt-2 leading-relaxed text-muted-foreground">{f.a}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>

              {(related.length > 0 || guide) && (
                <aside aria-labelledby="next-steps" className="xl:sticky xl:top-[calc(var(--ws-top,141px)+1.5rem)] xl:self-start">
                  <h2 id="next-steps" className="text-sm font-medium text-foreground">Related tools</h2>
                  <ul className="mt-3 space-y-2">
                    {related.filter((t) => t.status === 'live').map((t) => (
                      <li key={t.slug}>
                        <Link href={`/tools/${t.slug}`} className="group block rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:border-foreground/20 hover:bg-muted/40">
                          <span className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
                            {shortName(t)}
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
                          </span>
                          <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{t.tagline}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {guide && (
                    <>
                      <h2 className="mt-6 text-sm font-medium text-foreground">Read the guide</h2>
                      <Link href={`/blog/${guide.slug}`} className="mt-3 block rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground transition-colors hover:border-foreground/20 hover:bg-muted/40">
                        {guide.title}
                        <span className="mt-0.5 block text-xs text-muted-foreground">{guide.readMinutes} min read</span>
                      </Link>
                    </>
                  )}
                </aside>
              )}
            </div>
          </div>
        </WorkspaceShell>
      </main>
      <SiteFooter />
    </div>
  )
}
