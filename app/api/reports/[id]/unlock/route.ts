import { getCurrentUser } from '@/lib/auth/session'
import { fail, ok } from '@/lib/payments/http'
import { unlockWithPass } from '@/lib/payments/reports'
import { getReport } from '@/lib/seo/audit'
import { sameOrigin } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Unlocks a report with one of the signed-in user's pass audits. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail('Requests must come from this website.', 403)
  const user = await getCurrentUser()
  if (!user) return fail('Please sign in to continue.', 401, 'sign-in')
  const { id } = await params
  if (!(await getReport(id))) return fail('This report has expired or doesn’t exist. Run the audit again to get a new one.', 404)
  try {
    const r = await unlockWithPass(user.uid, id)
    if (r.ok) return ok({ ok: true })
    const message = {
      'no-pass': 'You don’t have an active pass. Unlock this report for ₹29, or get a 30-day pass.',
      'used-up': 'You’ve used all the full reports included in your pass. Unlock this one for ₹29, or extend your pass.',
      'not-ready': 'Payments aren’t available on this site yet.',
    }[r.reason]
    return fail(message, r.reason === 'not-ready' ? 503 : 409, r.reason)
  } catch (err) {
    console.error('[reports] pass unlock failed', id, err)
    return fail('We couldn’t unlock this report. Please try again.', 500)
  }
}
