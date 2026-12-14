import { z } from 'zod'
import { getCurrentUser, getUserProfile } from '@/lib/auth/session'
import { paymentsReady } from '@/lib/payments/complete'
import { NOT_READY, fail, ok } from '@/lib/payments/http'
import { createOrder, reportUnlocked } from '@/lib/payments/orders'
import { PRODUCTS, PRODUCT_IDS } from '@/lib/payments/products'
import { razorpayKeyId } from '@/lib/payments/razorpay'
import { getReport } from '@/lib/seo/audit'
import { sameOrigin } from '@/lib/seo/http'
import { checkLimit, clientIp } from '@/lib/seo/store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Body = z
  .object({ product: z.enum(PRODUCT_IDS as [string, ...string[]]), reportId: z.string().regex(/^[a-f0-9]{16}$/).optional() })
  .refine((b) => b.product !== 'report' || !!b.reportId, { message: 'reportId is required' })

/** Starts a checkout: creates a Razorpay order for a fixed product price. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail('Requests must come from this website.', 403)
  if (!paymentsReady()) return fail(NOT_READY, 503)
  const user = await getCurrentUser()
  if (!user) return fail('Please sign in to continue.', 401, 'sign-in')

  let body: z.infer<typeof Body>
  try {
    body = Body.parse(await req.json())
  } catch {
    return fail('Invalid request.', 400)
  }
  const product = body.product as keyof typeof PRODUCTS

  const limit = await checkLimit('pay', `${user.uid}:${clientIp(req.headers)}`)
  if (!limit.ok) return fail('Too many checkout attempts today. Please try again tomorrow, or contact support@adsensechecker.in.', 429)

  if (product === 'report') {
    const report = await getReport(body.reportId!)
    if (!report) return fail('This report has expired or doesn’t exist. Run the audit again to get a new one.', 404)
    if (await reportUnlocked(body.reportId!)) return fail('This report is already unlocked.', 409, 'already-unlocked')
    const profile = await getUserProfile(user.uid)
    if (profile.passActiveUntil && new Date(profile.passActiveUntil) > new Date()) return fail('Your 30-day pass already includes full reports.', 409, 'has-pass')
  }

  try {
    const order = await createOrder(user, product, body.reportId ?? null)
    return ok({
      ...order,
      keyId: razorpayKeyId(),
      name: 'AdSense Checker AI',
      description: PRODUCTS[product].description,
      prefill: { email: user.email ?? undefined, name: user.name ?? undefined },
    })
  } catch (err) {
    console.error('[pay] order creation failed', err)
    return fail('We couldn’t start the payment. Please try again in a minute.', 502)
  }
}
