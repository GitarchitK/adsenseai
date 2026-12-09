'use client'

import { useState } from 'react'

const CONTACT_EMAIL = 'support@adsensechecker.in'

const inputClass =
  'w-full h-11 rounded-xl border border-border/80 bg-muted/30 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition-colors'

export function ContactForm() {
  const [opened, setOpened] = useState(false)

  // The site has no backend: open the visitor's email app with the message pre-filled.
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const subject = String(data.get('subject') ?? '')
    const body = `${data.get('message') ?? ''}\n\n— ${data.get('name') ?? ''} (${data.get('email') ?? ''})`
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setOpened(true)
  }

  return (
    <div className="rounded-lg border border-border/60 bg-card p-7">
      <h3 className="font-semibold text-foreground mb-2">Send us a message</h3>
      <p className="text-xs text-muted-foreground mb-5">
        This opens your email app with the message filled in. You can also write to{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-primary underline">{CONTACT_EMAIL}</a> directly.
      </p>
      {opened && (
        <p role="status" className="mb-5 rounded-lg border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-sm text-foreground">
          Your email app should now be open with this message. Press send there to reach us.
        </p>
      )}
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="text-sm font-medium text-foreground">Name</label>
          <input id="contact-name" name="name" required type="text" placeholder="Your name" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="text-sm font-medium text-foreground">Email</label>
          <input id="contact-email" name="email" required type="email" placeholder="you@example.com" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contact-subject" className="text-sm font-medium text-foreground">Subject</label>
          <input id="contact-subject" name="subject" required type="text" placeholder="How can we help?" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contact-message" className="text-sm font-medium text-foreground">Message</label>
          <textarea id="contact-message" name="message" required rows={4} placeholder="Tell us more..." className="w-full rounded-lg border border-border/80 bg-muted/30 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition-colors resize-none" />
        </div>
        <button type="submit" className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity">
          Open in email app
        </button>
      </form>
    </div>
  )
}
