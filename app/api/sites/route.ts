import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { firestoreAvailable } from '@/lib/firebase/admin'
import { fail, ok } from '@/lib/payments/http'
import { MAX_SITES, addSite, hasActivePass } from '@/lib/payments/sites'
import { sameOrigin } from '@/lib/seo/http'
import { normalizeUrl } from '@/lib/seo/url'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Body = z.object({ url: z.string().min(1).max(2048) })

/** Saves a site for weekly audits (pass holders). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail('Requests must come from this website.', 403)
  if (!firestoreAvailable()) return fail('Accounts aren’t set up on this site yet.', 503)
  const user = await getCurrentUser()
  if (!user) return fail('Please sign in to continue.', 401, 'sign-in')
  if (!(await hasActivePass(user.uid))) return fail('Weekly audits need an active 30-day pass.', 403)
  let origin: string
  try {
    origin = new URL(normalizeUrl(Body.parse(await req.json()).url)).origin
  } catch {
    return fail('Enter a website address, for example example.com.', 400)
  }
  if ((await addSite(user.uid, origin)) === 'full') return fail(`You can save up to ${MAX_SITES} sites. Remove one first.`, 409)
  return ok({ ok: true })
}
