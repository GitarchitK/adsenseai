import { getCurrentUser } from '@/lib/auth/session'
import { fail, ok } from '@/lib/payments/http'
import { reportAccess, saveReport } from '@/lib/payments/reports'
import { getReport } from '@/lib/seo/audit'
import { enrichReport, needsEnrichment } from '@/lib/seo/enrich'
import { sameOrigin } from '@/lib/seo/http'
import { cacheDel, cacheSetNX, checkLimit, clientIp } from '@/lib/seo/store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

/** Writes the AI sections of an unlocked report. Safe to call repeatedly: it only ever writes once. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail('Requests must come from this website.', 403)
  const { id } = await params
  const report = await getReport(id)
  if (!report) return fail('This report has expired or doesn’t exist.', 404)
  const access = await reportAccess(id, await getCurrentUser())
  if (access.mode !== 'full') return fail('Unlock the report first.', 403)
  if (!needsEnrichment(report)) return ok({ ok: true, changed: false })
  const limit = await checkLimit('ai', clientIp(req.headers))
  if (!limit.ok) return fail('You’ve reached today’s limit for AI reviews. Please try again tomorrow.', 429)

  const lock = `seo:report:${id}:enrich`
  if (!(await cacheSetNX(lock, 1, 300))) return ok({ ok: true, busy: true })
  try {
    const next = await enrichReport(report)
    const changed = next.ai !== report.ai || next.advanced?.ai !== report.advanced?.ai
    if (changed) await saveReport(next, access.via !== 'free')
    return ok({ ok: true, changed, unavailable: next.aiUnavailable })
  } catch (err) {
    console.error('[reports] enrich failed', id, err)
    return fail('The AI review couldn’t be written. Please try again in a few minutes.', 500)
  } finally {
    await cacheDel(lock)
  }
}
