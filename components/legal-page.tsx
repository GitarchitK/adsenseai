import type { ReactNode } from 'react'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'

/** Shared layout for policy pages. */
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro?: ReactNode; sections: { title: string; content: ReactNode }[] }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">
        <div className="container mx-auto max-w-3xl px-6 py-16">
          <div className="mb-10">
            <h1 className="mb-2 text-3xl font-semibold text-foreground">{title}</h1>
            <p className="text-sm text-muted-foreground">Last updated: {updated}</p>
            {intro && <p className="mt-4 text-muted-foreground">{intro}</p>}
          </div>
          <div className="space-y-8">
            {sections.map((s) => (
              <section key={s.title}>
                <h2 className="mb-3 text-lg font-semibold text-foreground">{s.title}</h2>
                <div className="space-y-3 text-sm leading-relaxed text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">{s.content}</div>
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
