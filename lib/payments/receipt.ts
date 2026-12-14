/**
 * Payment receipts by email (Resend's REST API). Optional: without RESEND_API_KEY and RECEIPT_FROM,
 * nothing is sent and the account page still lists every purchase.
 */
import { PASS_AUDITS, PRODUCTS, formatInr } from './products'
import type { OrderDoc } from './orders'

const SITE = 'https://www.adsensechecker.in'

export const receiptsConfigured = () => !!(process.env.RESEND_API_KEY && process.env.RECEIPT_FROM)

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function receiptContent(order: OrderDoc, orderId: string) {
  const product = PRODUCTS[order.product]
  const paidAt = (order.paidAt?.toDate() ?? new Date()).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
  const until = order.grant?.passUntil?.toDate().toLocaleDateString('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' })
  const access =
    order.product === 'pass'
      ? `Your pass is active until ${until}. It includes ${PASS_AUDITS} full audit reports and doesn’t renew automatically.`
      : 'Your full audit report is unlocked and stays available in your account.'
  const link = order.product === 'report' && order.reportId ? `${SITE}/report/${order.reportId}` : `${SITE}/account`
  const rows: [string, string][] = [
    ['Item', product.name],
    ['Amount', `${formatInr(order.amount)} (inclusive of all taxes)`],
    ['Paid on', `${paidAt} IST`],
    ['Payment ID', order.razorpayPaymentId ?? '—'],
    ['Order ID', orderId],
  ]
  const subject = `Your receipt: ${product.name}, ${formatInr(order.amount)}`
  const text = [`Thank you for your payment.`, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', access, `Open it: ${link}`, '', `Questions or a refund request: support@adsensechecker.in`, 'AdSense Checker AI, Navroll Studio'].join('\n')
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:1.5;color:#1f2937;max-width:520px">
<p>Thank you for your payment.</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0">${rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#6b7280;width:120px">${esc(k)}</td><td style="padding:6px 0">${esc(v)}</td></tr>`).join('')}</table>
<p>${esc(access)}</p>
<p><a href="${link}" style="color:#b91c1c">${order.product === 'report' ? 'Open your report' : 'Go to your account'}</a></p>
<p style="color:#6b7280;font-size:12px;margin-top:24px">Questions or a refund request: support@adsensechecker.in<br>AdSense Checker AI, Navroll Studio</p></div>`
  return { subject, text, html }
}

export async function sendReceipt(order: OrderDoc, orderId: string): Promise<boolean> {
  if (!receiptsConfigured() || !order.email) return false
  const { subject, text, html } = receiptContent(order, orderId)
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `receipt-${orderId}` },
      body: JSON.stringify({ from: process.env.RECEIPT_FROM, to: [order.email], subject, text, html, reply_to: 'support@adsensechecker.in' }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) console.error('[receipt] send failed', res.status, await res.text().catch(() => ''))
    return res.ok
  } catch (err) {
    console.error('[receipt] send failed', err)
    return false
  }
}
