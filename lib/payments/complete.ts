import { firestoreAvailable } from '@/lib/firebase/admin'
import { markPaid } from './orders'
import { razorpayConfigured } from './razorpay'
import { sendReceipt } from './receipt'

/** Taking money needs both Razorpay keys and the database that records what was bought. */
export function paymentsReady(): boolean {
  return razorpayConfigured() && firestoreAvailable()
}

/** Shared by the checkout callback and the webhook: grant once, and send the receipt only on that grant. */
export async function completePayment(orderId: string, paymentId: string, amount: number, via: 'checkout' | 'webhook') {
  const result = await markPaid(orderId, paymentId, amount, via)
  if (result.granted) {
    // Keep a bought report for 12 months. Imported lazily: reports.ts imports this module too.
    if (result.order.product === 'report' && result.order.reportId) await (await import('./reports')).keepUnlockedReport(result.order.reportId)
    await sendReceipt(result.order, orderId)
  }
  return result
}
