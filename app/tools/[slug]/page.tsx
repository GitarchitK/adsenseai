import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { ToolRunner } from '@/components/tools/tool-runner'
import { AuditRunner } from '@/components/tools/audit-runner'
import { GROUPS, getTool, liveTools } from '@/lib/seo/registry'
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
        <div className="container mx-auto max-w-4xl px-6 pb-16 pt-10 md:pt-14">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-1">
              <li><Link href="/tools" className="hover:text-foreground">SEO tools</Link></li>
              <li aria-hidden><ChevronRight className="h-3.5 w-3.5" /></li>
              <li>{group.name}</li>
            </ol>
          </nav>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{tool.name}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{tool.tagline}</p>

          <div className="mt-8">
            {tool.slug === 'seo-audit' ? <AuditRunner /> : <ToolRunner tool={{ slug: tool.slug, name: tool.name, fields: tool.fields, steps: tool.steps, inputLabel: tool.inputLabel, submitLabel: tool.submitLabel, ai: tool.ai, inputKind: tool.inputKind, resultKind: tool.resultKind, placeholder: tool.placeholder }} />}
          </div>

          {(related.length > 0 || guide) && (
            <aside aria-labelledby="next-steps" className="mt-14 border-t border-border pt-8">
              <h2 id="next-steps" className="text-lg font-semibold text-foreground">Next steps</h2>
              <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                {related.map((t) => (
                  <li key={t.slug}>
                    {t.status === 'live' ? (
                      <Link href={`/tools/${t.slug}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/60">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-foreground group-hover:text-primary">{t.name}</span>
                          <span className="mt-0.5 block text-[13px] text-muted-foreground">{t.tagline}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    ) : (
                      <div className="flex items-center gap-4 px-5 py-4">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-foreground">{t.name}</span>
                          <span className="mt-0.5 block text-[13px] text-muted-foreground">{t.tagline}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">Coming soon</span>
                      </div>
                    )}
                  </li>
                ))}
                {guide && (
                  <li>
                    <Link href={`/blog/${guide.slug}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/60">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] text-muted-foreground">Guide</span>
                        <span className="block font-medium text-foreground group-hover:text-primary">{guide.title}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                )}
              </ul>
            </aside>
          )}

          <article className="mt-6">{content.body}</article>

          <section aria-labelledby="faq-heading" className="mt-12">
            <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">Frequently asked questions</h2>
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
      </main>
      <SiteFooter />
    </div>
  )
}
