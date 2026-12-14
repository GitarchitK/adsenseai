import { claimDueSites, sendExpiryReminders } from '@/lib/payments/sites'
import { firestoreAvailable } from '@/lib/firebase/admin'
import { publish, queueConfigured } from '@/lib/seo/queue'
import { SITE } from '@/lib/seo'
import { json } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Daily (vercel.json): queues due weekly audits and sends pass expiry reminders. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return json({ error: { message: 'Not allowed.' } }, 401)
  if (!firestoreAvailable()) return json({ ok: true, skipped: 'no database' })
  let queued = 0
  if (queueConfigured()) {
    for (const siteId of await claimDueSites()) {
      await publish({ siteId }, queued * 20) // spread the crawls out
      queued++
    }
  }
  const reminders = await sendExpiryReminders(SITE.url)
  return json({ ok: true, queued, reminders })
}
