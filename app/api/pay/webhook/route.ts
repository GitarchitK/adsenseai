import { FieldValue } from 'firebase-admin/firestore'
import { adminDb, firestoreAvailable } from '@/lib/firebase/admin'
import { completePayment } from '@/lib/payments/complete'
import { fail, ok } from '@/lib/payments/http'
import { getOrder, markRefunded, noteFailure } from '@/lib/payments/orders'
import { verifyWebhookSignature } from '@/lib/payments/razorpay'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface PaymentEntity {
  id: string
  order_id: string | null
  amount: number
  status: string
  amount_refunded?: number
  error_description?: string | null
}

interface WebhookEvent {
  event: string
  payload: {
    payment?: { entity: PaymentEntity }
    refund?: { entity: { id: string; payment_id: string; amount: number } }
  }
}

/** Already-handled event ids are recorded first, so Razorpay's retries never apply an event twice. */
async function claimEvent(id: string, type: string): Promise<boolean> {
  try {
    await adminDb().collection('payment_events').doc(id).create({ type, receivedAt: FieldValue.serverTimestamp() })
    return true
  } catch (err) {
    if ((err as { code?: number }).code === 6) return false // ALREADY_EXISTS
    throw err
  }
}

/**
 * Razorpay webhook: payment.captured, order.paid, payment.failed, refund.processed.
 * Covers people who close the tab before the checkout callback reaches us.
 */
export async function POST(req: Request) {
  const raw = await req.text()
  if (!verifyWebhookSignature(raw, req.headers.get('x-razorpay-signature'))) return fail('Invalid signature.', 400)
  if (!firestoreAvailable()) return fail('Not ready.', 503)

  let event: WebhookEvent
  try {
    event = JSON.parse(raw)
  } catch {
    return fail('Invalid JSON.', 400)
  }
  const eventId = req.headers.get('x-razorpay-event-id') ?? `${event.event}:${event.payload.payment?.entity.id ?? event.payload.refund?.entity.id ?? 'unknown'}`
  if (!(await claimEvent(eventId, event.event))) return ok({ ok: true, duplicate: true })

  try {
    const payment = event.payload.payment?.entity
    switch (event.event) {
      case 'payment.captured':
      case 'order.paid': {
        // Orders from anything other than this site are ignored.
        if (payment?.order_id && (await getOrder(payment.order_id))) await completePayment(payment.order_id, payment.id, payment.amount, 'webhook')
        break
      }
      case 'payment.failed': {
        if (payment?.order_id && (await getOrder(payment.order_id))) await noteFailure(payment.order_id, payment.error_description ?? 'Payment failed')
        break
      }
      case 'refund.processed': {
        const refund = event.payload.refund?.entity
        if (refund) await markRefunded(refund.payment_id, payment?.amount_refunded ?? refund.amount)
        break
      }
    }
    return ok({ ok: true })
  } catch (err) {
    console.error('[pay] webhook failed', event.event, eventId, err)
    // Release the claim so Razorpay's retry can try again.
    await adminDb().collection('payment_events').doc(eventId).delete().catch(() => undefined)
    return fail('Processing failed.', 500)
  }
}
