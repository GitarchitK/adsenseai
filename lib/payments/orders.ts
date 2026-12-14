/**
 * Orders in Firestore and what a payment grants. Every grant runs in a transaction keyed on the
 * order, so the checkout callback and the webhook can both arrive (in any order, any number of times)
 * and access is granted exactly once.
 */
import { FieldValue, Timestamp, type Transaction } from 'firebase-admin/firestore'
import { adminDb } from '@/lib/firebase/admin'
import type { SessionUser } from '@/lib/auth/session'
import { CURRENCY, PASS_AUDITS, PASS_DAYS, PRODUCTS, type ProductId } from './products'
import { createRazorpayOrder } from './razorpay'

const DAY_MS = 24 * 60 * 60 * 1000

export type OrderStatus = 'created' | 'paid' | 'refunded'

export interface OrderDoc {
  uid: string
  email: string | null
  product: ProductId
  reportId: string | null
  amount: number
  currency: string
  status: OrderStatus
  razorpayOrderId: string
  razorpayPaymentId: string | null
  createdAt: Timestamp
  paidAt: Timestamp | null
  paidVia?: 'checkout' | 'webhook'
  refundedAt?: Timestamp | null
  amountRefunded?: number
  lastFailure?: string | null
  /** What the grant changed, so a refund can undo exactly that. */
  grant?: { passUntil?: Timestamp; days?: number; audits?: number }
}

export interface PublicOrder {
  id: string
  product: ProductId
  name: string
  reportId: string | null
  amount: number
  status: OrderStatus
  createdAt: string
  paidAt: string | null
  paymentId: string | null
}

const orders = () => adminDb().collection('orders')
const users = () => adminDb().collection('users')
const reports = () => adminDb().collection('reports')

// ── Pass arithmetic (pure, tested) ────────────────────────────

export interface PassState {
  activeUntil: Date | null
  auditLimit: number
  auditsUsed: number
}

/**
 * Buying a pass while one is active extends it by 30 days and adds 30 audits; buying after it ended
 * starts a fresh 30 days with 30 audits.
 */
export function extendPass(current: PassState, now: Date): PassState & { periodReset: boolean } {
  const active = !!current.activeUntil && current.activeUntil > now
  if (active) {
    return { activeUntil: new Date(current.activeUntil!.getTime() + PASS_DAYS * DAY_MS), auditLimit: current.auditLimit + PASS_AUDITS, auditsUsed: current.auditsUsed, periodReset: false }
  }
  return { activeUntil: new Date(now.getTime() + PASS_DAYS * DAY_MS), auditLimit: PASS_AUDITS, auditsUsed: 0, periodReset: true }
}

/** Undoes one pass purchase after a full refund. */
export function shortenPass(current: PassState): PassState {
  return {
    activeUntil: current.activeUntil ? new Date(current.activeUntil.getTime() - PASS_DAYS * DAY_MS) : null,
    auditLimit: Math.max(0, current.auditLimit - PASS_AUDITS),
    auditsUsed: current.auditsUsed,
  }
}

function readPass(data: FirebaseFirestore.DocumentData | undefined): PassState {
  const until = data?.pass?.activeUntil
  return {
    activeUntil: until instanceof Timestamp ? until.toDate() : null,
    auditLimit: Number(data?.pass?.auditLimit ?? 0),
    auditsUsed: Number(data?.usage?.audits ?? 0),
  }
}

// ── Creating orders ───────────────────────────────────────────

export async function createOrder(user: SessionUser, product: ProductId, reportId: string | null) {
  const p = PRODUCTS[product]
  const rzp = await createRazorpayOrder({
    amount: p.amount,
    currency: CURRENCY,
    receipt: `${product}-${Date.now().toString(36)}`.slice(0, 40),
    notes: { uid: user.uid, product, ...(reportId ? { reportId } : {}) },
  })
  const doc: OrderDoc = {
    uid: user.uid,
    email: user.email,
    product,
    reportId,
    amount: p.amount,
    currency: CURRENCY,
    status: 'created',
    razorpayOrderId: rzp.id,
    razorpayPaymentId: null,
    createdAt: Timestamp.now(),
    paidAt: null,
  }
  await orders().doc(rzp.id).set(doc)
  return { orderId: rzp.id, amount: p.amount, currency: CURRENCY }
}

export async function getOrder(orderId: string): Promise<OrderDoc | null> {
  const snap = await orders().doc(orderId).get()
  return snap.exists ? (snap.data() as OrderDoc) : null
}

/** True when this report is already unlocked (for the user, or by anyone's purchase). */
export async function reportUnlocked(reportId: string): Promise<boolean> {
  const snap = await reports().doc(reportId).get()
  return !!snap.data()?.unlockedBy
}

// ── Granting access ───────────────────────────────────────────

export type GrantResult = { granted: true; order: OrderDoc } | { granted: false; order: OrderDoc; reason: 'already-paid' | 'refunded' }

function applyGrant(tx: Transaction, orderId: string, order: OrderDoc, userData: FirebaseFirestore.DocumentData | undefined, now: Date) {
  const update: Partial<OrderDoc> = {}
  if (order.product === 'pass') {
    const next = extendPass(readPass(userData), now)
    tx.set(
      users().doc(order.uid),
      {
        pass: { activeUntil: Timestamp.fromDate(next.activeUntil!), auditLimit: next.auditLimit, orderId },
        ...(next.periodReset ? { usage: { periodStart: Timestamp.fromDate(now), audits: 0 } } : {}),
      },
      { merge: true },
    )
    update.grant = { passUntil: Timestamp.fromDate(next.activeUntil!), days: PASS_DAYS, audits: PASS_AUDITS }
  } else if (order.reportId) {
    tx.set(reports().doc(order.reportId), { uid: order.uid, unlockedBy: 'order', orderId, unlockedAt: FieldValue.serverTimestamp() }, { merge: true })
  }
  return update
}

/**
 * Marks the order paid and grants access, once. `paymentAmount` is what Razorpay says was paid; a
 * mismatch with the order (which should be impossible) is refused rather than granted.
 */
export async function markPaid(orderId: string, paymentId: string, paymentAmount: number, via: 'checkout' | 'webhook'): Promise<GrantResult> {
  return adminDb().runTransaction(async (tx) => {
    const ref = orders().doc(orderId)
    const snap = await tx.get(ref)
    if (!snap.exists) throw new Error(`Unknown order ${orderId}`)
    const order = snap.data() as OrderDoc
    if (order.status === 'paid') return { granted: false, order, reason: 'already-paid' as const }
    if (order.status === 'refunded') return { granted: false, order, reason: 'refunded' as const }
    if (paymentAmount !== order.amount) throw new Error(`Amount mismatch on ${orderId}: paid ${paymentAmount}, expected ${order.amount}`)

    // Firestore transactions need every read before the first write.
    const userData = order.product === 'pass' ? (await tx.get(users().doc(order.uid))).data() : undefined
    const now = new Date()
    const grant = applyGrant(tx, orderId, order, userData, now)
    const paid: Partial<OrderDoc> = { ...grant, status: 'paid', razorpayPaymentId: paymentId, paidAt: Timestamp.fromDate(now), paidVia: via, lastFailure: null }
    tx.update(ref, paid)
    return { granted: true as const, order: { ...order, ...paid } }
  })
}

/** A failed attempt doesn't end the order (the person can retry in the same checkout); just note it. */
export async function noteFailure(orderId: string, reason: string) {
  await orders().doc(orderId).update({ lastFailure: reason.slice(0, 300) }).catch(() => undefined)
}

/** A full refund takes back what the order granted. Partial refunds are recorded only. */
export async function markRefunded(paymentId: string, amountRefunded: number): Promise<{ revoked: boolean; orderId: string | null }> {
  const found = await orders().where('razorpayPaymentId', '==', paymentId).limit(1).get()
  if (found.empty) return { revoked: false, orderId: null }
  const ref = found.docs[0].ref
  return adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const order = snap.data() as OrderDoc
    const full = amountRefunded >= order.amount
    if (!full || order.status !== 'paid') {
      tx.update(ref, { amountRefunded })
      return { revoked: false, orderId: ref.id }
    }
    const userSnap = order.product === 'pass' ? await tx.get(users().doc(order.uid)) : null
    const reportSnap = order.product === 'report' && order.reportId ? await tx.get(reports().doc(order.reportId)) : null

    if (userSnap) {
      const next = shortenPass(readPass(userSnap.data()))
      tx.set(users().doc(order.uid), { pass: { activeUntil: next.activeUntil ? Timestamp.fromDate(next.activeUntil) : null, auditLimit: next.auditLimit } }, { merge: true })
    }
    // Only undo the unlock if this order is the one that unlocked it.
    if (reportSnap?.data()?.orderId === ref.id) tx.set(reportSnap.ref, { unlockedBy: null, orderId: null }, { merge: true })
    tx.update(ref, { status: 'refunded', amountRefunded, refundedAt: Timestamp.now() })
    return { revoked: true, orderId: ref.id }
  })
}

// ── Reading ───────────────────────────────────────────────────

const toIso = (t: Timestamp | null | undefined) => (t ? t.toDate().toISOString() : null)

export async function listPurchases(uid: string, limit = 25): Promise<PublicOrder[]> {
  const snap = await orders().where('uid', '==', uid).orderBy('createdAt', 'desc').limit(limit * 2).get()
  return snap.docs
    .map((d) => ({ id: d.id, o: d.data() as OrderDoc }))
    .filter(({ o }) => o.status !== 'created')
    .slice(0, limit)
    .map(({ id, o }) => ({
      id,
      product: o.product,
      name: PRODUCTS[o.product]?.name ?? o.product,
      reportId: o.reportId,
      amount: o.amount,
      status: o.status,
      createdAt: toIso(o.createdAt)!,
      paidAt: toIso(o.paidAt),
      paymentId: o.razorpayPaymentId,
    }))
}
