import { pageMetadata } from '@/lib/seo'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { Zap, Target, Users, Shield, TrendingUp } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata = pageMetadata({
  title: 'About Us',
  description: 'AdSense Checker AI is an independent publisher blog by Navroll Studio, writing practical guides on AdSense approval, policy, and monetization.',
  path: '/about',
})

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      {/* Hero */}
      <section className="border-b border-border">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
        </div>
        <div className="relative container mx-auto px-6 pt-20 pb-28 text-center">
          <div className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Zap className="h-3.5 w-3.5" /> Our story
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold text-foreground mb-4">
            Built for publishers who want to get paid
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            AdSense Checker AI was born out of frustration — vague rejection emails, no actionable feedback, and weeks of guesswork. We write the guides we wished existed.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="container mx-auto px-6 py-20 max-w-4xl">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="mb-2 text-sm text-muted-foreground">Our mission</p>
            <h2 className="text-3xl font-semibold text-foreground mb-4">Make AdSense approval predictable</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              Every day, thousands of publishers get rejected by Google AdSense with nothing but a generic email. They spend weeks guessing what went wrong, making random changes, and reapplying — only to get rejected again.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-6">
              We publish AdSense Checker AI to change that. Our guides break down the criteria Google publishes — content quality, policy compliance, SEO, trust signals — and explain what to fix, in what order.
            </p>
            <div className="pt-6 border-t border-border/60">
              <p className="mb-4 text-sm font-medium text-foreground">The team</p>
              <div className="flex items-center gap-8">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full flex items-center justify-center bg-muted text-sm font-semibold text-foreground">
                    AK
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Archit Karmakar</p>
                    <p className="text-xs text-muted-foreground">AdSense Expert & Editor</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full flex items-center justify-center bg-muted text-sm font-semibold text-foreground">
                    TD
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Tiyasha Dewan</p>
                    <p className="text-xs text-muted-foreground">Lead Strategy</p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-6 leading-relaxed">
                AdSense Checker AI is a product of <span className="font-medium text-foreground">Navroll Studio</span>, dedicated to practical, independent resources for the digital publishing economy.
              </p>
            </div>
          </div>
          <div className="space-y-4">
            {[
              { icon: Target,    title: 'Precision over guesswork',   desc: 'Specific, step-by-step fixes, not generic advice.' },
              { icon: TrendingUp, title: 'Kept up to date',           desc: 'Guides are reviewed when Google changes its policies.' },
              { icon: Users,     title: 'Written for publishers',     desc: 'From new bloggers to established news sites.' },
              { icon: Shield,    title: 'Policy-first approach',      desc: 'We cite Google\'s published policies, not rumours.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4 p-4 rounded-lg border border-border/60 bg-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted/40 flex-shrink-0">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-semibold text-foreground text-sm">{title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-muted/20 border-y border-border/60">
        <div className="container mx-auto px-6 py-20 max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-semibold text-foreground mb-3">What we believe</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: 'Transparency first', desc: 'We link to Google\'s own documentation so you can verify every claim.' },
              { title: 'Actionable always',  desc: 'Every insight comes with a specific action. We never say "improve content quality" without telling you how.' },
              { title: 'Free to read',       desc: 'Every guide is free. The site is supported by display advertising.' },
            ].map(({ title, desc }) => (
              <div key={title} className="rounded-lg border border-border/60 bg-card p-6">
                <h3 className="font-semibold text-foreground mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      </main>
      <SiteFooter />
    </div>
  )
}
