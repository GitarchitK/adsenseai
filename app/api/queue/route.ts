import { createJob, getJob, finishJob, runStep } from '@/lib/seo/audit-job'
import { MAX_PAGES, getReport } from '@/lib/seo/audit'
import { PASS_MAX_PAGES } from '@/lib/payments/products'
import { finishScheduledAudit, getSite, hasActivePass } from '@/lib/payments/sites'
import { publish, verifyQueueRequest, type QueueMessage } from '@/lib/seo/queue'
import { json } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

/** Called only by QStash: runs the next part of an audit, then queues the one after. */
export async function POST(req: Request) {
  const body = await req.text()
  if (!(await verifyQueueRequest(req.headers.get('upstash-signature'), body))) return json({ error: { message: 'Invalid signature.' } }, 401)
  const message = JSON.parse(body) as QueueMessage

  try {
    if ('siteId' in message) {
      const site = await getSite(message.siteId)
      if (!site || !site.weekly || !(await hasActivePass(site.uid))) return json({ ok: true, skipped: true })
      const job = await createJob(site.url, { ownerUid: site.uid, siteId: message.siteId, background: true, maxPages: Math.max(MAX_PAGES, PASS_MAX_PAGES) })
      await publish({ jobId: job.id })
      return json({ ok: true })
    }

    const job = await getJob(message.jobId)
    if (!job) return json({ ok: true, gone: true })
    const progress = job.status === 'crawling' ? await runStep(job.id) : job.status === 'finalizing' ? await finishJob(job.id) : null
    if (progress && (progress.status === 'crawling' || progress.status === 'finalizing')) {
      // Busy means another request holds the job (e.g. "finish now"): look again shortly.
      await publish({ jobId: job.id }, progress.busy ? 30 : 0)
    } else if (job.siteId) {
      const done = await getJob(job.id)
      const report = done?.reportId ? await getReport(done.reportId) : null
      if (report) await finishScheduledAudit(job.siteId, report)
    }
    return json({ ok: true })
  } catch (err) {
    console.error('[queue] failed', body, err)
    return json({ error: { message: 'Failed.' } }, 500) // QStash retries.
  }
}
