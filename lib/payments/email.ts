/** Account emails through Resend: weekly audit results and pass expiry. Optional, like receipts. */
import type { Comparison } from '@/lib/seo/compare-reports'
import { SITE } from '@/lib/seo'
import { receiptsConfigured } from './receipt'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function sendEmail(to: string, subject: string, lines: string[], link: { href: string; label: string }, idempotencyKey: string): Promise<boolean> {
  if (!receiptsConfigured()) return false
  const footer = 'Manage saved sites and weekly audits on your account page. AdSense Checker AI, Navroll Studio.'
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({
        from: process.env.RECEIPT_FROM,
        to: [to],
        subject,
        reply_to: 'support@adsensechecker.in',
        text: [...lines, '', `${link.label}: ${link.href}`, '', footer].join('\n'),
        html: `<div style="font-family:system-ui,sans-serif;font-size:14px;line-height:1.5;color:#1f2937;max-width:520px">${lines.map((l) => `<p>${esc(l)}</p>`).join('')}<p><a href="${esc(link.href)}" style="color:#b91c1c">${esc(link.label)}</a></p><p style="color:#6b7280;font-size:12px">${footer}</p></div>`,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) console.error('[email] send failed', res.status)
    return res.ok
  } catch (err) {
    console.error('[email] send failed', err)
    return false
  }
}

export function auditEmail(site: string, score: number, reportId: string, c: Comparison | null) {
  const host = new URL(site).hostname
  const lines = [`Your weekly audit of ${host} is ready.`, c ? `Score: ${score}/100 (last week ${c.scoreBefore}/100).` : `Score: ${score}/100.`]
  if (c) {
    lines.push(c.fixed.length ? `Fixed since last week: ${c.fixed.slice(0, 5).join('; ')}.` : 'Nothing from last week is fixed yet.')
    lines.push(c.added.length ? `New problems: ${c.added.slice(0, 5).join('; ')}.` : 'No new problems.')
  }
  const change = c ? score - c.scoreBefore : 0
  return {
    subject: `${host}: SEO score ${score}/100${change ? ` (${change > 0 ? '+' : ''}${change})` : ''}`,
    lines,
    link: { href: `${SITE.url}/report/${reportId}`, label: 'Open the report' },
  }
}
