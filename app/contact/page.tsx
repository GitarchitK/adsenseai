import { pageMetadata } from '@/lib/seo'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { Mail, MessageSquare, Clock, Phone, MapPin } from 'lucide-react'
import { ContactForm } from './contact-form'
import type { Metadata } from 'next'

export const metadata = pageMetadata({
  title: 'Contact Us',
  description: 'Contact the AdSense Checker AI editorial team with questions, corrections, or feedback about our AdSense and monetization guides.',
  path: '/contact',
})

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content">

      <section className="border-b border-border">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
        </div>
        <div className="relative container mx-auto px-6 pt-20 pb-28 text-center">
          <div className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <MessageSquare className="h-3.5 w-3.5" /> Get in touch
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold text-foreground mb-4">We&apos;re here to help</h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Have a question, feedback, or need support? We typically respond within 24 hours.
          </p>
        </div>
      </section>

      <section className="container mx-auto px-6 py-20 max-w-4xl">
        <div className="grid md:grid-cols-2 gap-12">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-4">Contact information</h2>
              <p className="text-muted-foreground leading-relaxed">
                We&apos;re a small team passionate about helping publishers succeed with AdSense. Reach out and we&apos;ll get back to you as soon as possible.
              </p>
            </div>
            <div className="space-y-4">
              {[
                { icon: Mail,          title: 'Email',         value: 'support@adsensechecker.in',  desc: 'For general inquiries and support' },
                { icon: Clock,         title: 'Response time', value: 'Within 24 hours',       desc: 'Monday to Saturday, 9am–6pm IST' },
                { icon: Phone,         title: 'Phone',         value: '+91 80 4123 5678',          desc: 'Business hours only (IST)' },
                { icon: MapPin,        title: 'Office',        value: 'Navroll Studio',            desc: 'Bangalore, Karnataka, India' },
              ].map(({ icon: Icon, title, value, desc }) => (
                <div key={title} className="flex items-start gap-4 p-4 rounded-lg border border-border/60 bg-card">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted/40 flex-shrink-0">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{title}</p>
                    <p className="font-semibold text-foreground text-sm">{value}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <ContactForm />
        </div>
      </section>

      </main>
      <SiteFooter />
    </div>
  )
}
