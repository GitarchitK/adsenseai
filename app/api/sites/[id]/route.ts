import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { fail, ok } from '@/lib/payments/http'
import { hasActivePass, updateSite } from '@/lib/payments/sites'
import { sameOrigin } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Body = z.object({ weekly: z.boolean() })
type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: Request, { params }: Ctx) {
  if (!sameOrigin(req)) return fail('Requests must come from this website.', 403)
  const user = await getCurrentUser()
  if (!user) return fail('Please sign in to continue.', 401, 'sign-in')
  const body = Body.safeParse(await req.json().catch(() => null))
  if (!body.success) return fail('Invalid request.', 400)
  if (body.data.weekly && !(await hasActivePass(user.uid))) return fail('Weekly audits need an active 30-day pass.', 403)
  return (await updateSite(user.uid, (await params).id, body.data)) ? ok({ ok: true }) : fail('Site not found.', 404)
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!sameOrigin(req)) return fail('Requests must come from this website.', 403)
  const user = await getCurrentUser()
  if (!user) return fail('Please sign in to continue.', 401, 'sign-in')
  return (await updateSite(user.uid, (await params).id, 'delete')) ? ok({ ok: true }) : fail('Site not found.', 404)
}
