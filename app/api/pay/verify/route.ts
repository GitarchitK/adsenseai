import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { completePayment, paymentsReady } from '@/lib/payments/complete'
import { NOT_READY, fail, ok } from '@/lib/payments/http'
import { getOrder } from '@/lib/payments/orders'
import { capturePayment, fetchPayment, verifyPaymentSignature } from '@/lib/payments/razorpay'
import { sameOrigin } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Body = z.object({
  orderId: z.string().regex(/^order_[A-Za-z0-9]+$/),
  paymentId: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  signature: z.string().regex(/^[a-f0-9]{64}$/i),
})

/** Called by the browser after Razorpay Checkout succeeds. The webhook does the same independently. */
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
  if (!verifyPaymentSignature(body.orderId, body.paymentId, body.signature)) return fail('This payment couldn’t be verified.', 400)

  const order = await getOrder(body.orderId)
  if (!order || order.uid !== user.uid) return fail('Order not found.', 404)

  try {
    let payment = await fetchPayment(body.paymentId)
    if (payment.order_id !== body.orderId) return fail('This payment couldn’t be verified.', 400)
    // Only needed when automatic capture is switched off in the Razorpay dashboard.
    if (payment.status === 'authorized') payment = await capturePayment(payment.id, payment.amount, payment.currency)
    if (payment.status !== 'captured')
      return fail('Your payment hasn’t completed yet. If money left your account, access is added automatically within a few minutes.', 409, 'pending')

    const result = await completePayment(body.orderId, payment.id, payment.amount, 'checkout')
    if (!result.granted && result.reason === 'refunded') return fail('This payment was refunded.', 409)
    return ok({
      ok: true,
      product: result.order.product,
      reportId: result.order.reportId,
      passUntil: result.order.grant?.passUntil?.toDate().toISOString() ?? null,
    })
  } catch (err) {
    console.error('[pay] verify failed', body.orderId, err)
    return fail('We received your payment but couldn’t confirm it yet. Access is added automatically within a few minutes; if not, contact support@adsensechecker.in.', 502)
  }
}
