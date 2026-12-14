import { createHmac } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  user: null as null | { uid: string; email: string | null; name: string | null; picture: null },
  completePayment: vi.fn(),
  getOrder: vi.fn(),
  markRefunded: vi.fn(),
  noteFailure: vi.fn(),
  createOrder: vi.fn(),
  claimed: new Set<string>(),
}))

vi.mock('@/lib/firebase/admin', () => ({
  adminConfigured: () => true,
  firestoreAvailable: () => true,
  adminAuth: () => ({}),
  adminDb: () => ({
    collection: () => ({
      doc: (id: string) => ({
        create: async () => {
          if (m.claimed.has(id)) throw Object.assign(new Error('exists'), { code: 6 })
          m.claimed.add(id)
        },
        delete: async () => void m.claimed.delete(id),
      }),
    }),
  }),
}))
vi.mock('@/lib/auth/session', () => ({
  getCurrentUser: async () => m.user,
  getUserProfile: async () => ({ passActiveUntil: null, passAuditLimit: 0, usage: { periodStart: null, audits: 0 }, createdAt: null }),
}))
vi.mock('@/lib/payments/complete', () => ({ paymentsReady: () => true, completePayment: m.completePayment }))
vi.mock('@/lib/payments/orders', async (orig) => ({
  ...(await orig<typeof import('@/lib/payments/orders')>()),
  getOrder: m.getOrder,
  markRefunded: m.markRefunded,
  noteFailure: m.noteFailure,
  createOrder: m.createOrder,
  reportUnlocked: async () => false,
}))
vi.mock('@/lib/seo/audit', () => ({ getReport: async (id: string) => (id === 'aaaaaaaaaaaaaaaa' ? { id } : null) }))

import { extendPass, shortenPass } from '@/lib/payments/orders'
import { formatInr, PRODUCTS } from '@/lib/payments/products'
import { verifyPaymentSignature, verifyWebhookSignature } from '@/lib/payments/razorpay'
import * as webhook from '@/app/api/pay/webhook/route'
import * as orderRoute from '@/app/api/pay/order/route'

const hmac = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest('hex')

beforeEach(() => {
  vi.clearAllMocks()
  m.claimed.clear()
  m.user = null
  process.env.RAZORPAY_KEY_ID = 'rzp_test_abc'
  process.env.RAZORPAY_KEY_SECRET = 'key-secret'
  process.env.RAZORPAY_WEBHOOK_SECRET = 'hook-secret'
})

describe('products', () => {
  it('has the agreed prices in paise', () => {
    expect(PRODUCTS.report.amount).toBe(2900)
    expect(PRODUCTS.pass.amount).toBe(29900)
    expect(formatInr(2900)).toBe('₹29')
    expect(formatInr(29900)).toBe('₹299')
  })
})

describe('signatures', () => {
  it('accepts a genuine checkout signature and rejects tampering', () => {
    const sig = hmac('key-secret', 'order_1|pay_1')
    expect(verifyPaymentSignature('order_1', 'pay_1', sig)).toBe(true)
    expect(verifyPaymentSignature('order_2', 'pay_1', sig)).toBe(false)
    expect(verifyPaymentSignature('order_1', 'pay_1', sig.replace(/.$/, (c) => (c === '0' ? '1' : '0')))).toBe(false)
    expect(verifyPaymentSignature('order_1', 'pay_1', 'not-hex')).toBe(false)
  })

  it('checks webhook signatures over the raw body', () => {
    const body = '{"event":"payment.captured"}'
    expect(verifyWebhookSignature(body, hmac('hook-secret', body))).toBe(true)
    expect(verifyWebhookSignature(body + ' ', hmac('hook-secret', body))).toBe(false)
    expect(verifyWebhookSignature(body, null)).toBe(false)
  })
})

describe('pass arithmetic', () => {
  const now = new Date('2026-12-14T10:00:00Z')
  const day = 86_400_000

  it('starts a fresh 30 days with 30 audits', () => {
    const next = extendPass({ activeUntil: null, auditLimit: 0, auditsUsed: 7 }, now)
    expect(next.activeUntil!.getTime()).toBe(now.getTime() + 30 * day)
    expect(next).toMatchObject({ auditLimit: 30, auditsUsed: 0, periodReset: true })
  })

  it('extends an active pass instead of overlapping', () => {
    const until = new Date(now.getTime() + 10 * day)
    const next = extendPass({ activeUntil: until, auditLimit: 30, auditsUsed: 12 }, now)
    expect(next.activeUntil!.getTime()).toBe(until.getTime() + 30 * day)
    expect(next).toMatchObject({ auditLimit: 60, auditsUsed: 12, periodReset: false })
  })

  it('undoes one purchase on refund', () => {
    const until = new Date(now.getTime() + 40 * day)
    expect(shortenPass({ activeUntil: until, auditLimit: 60, auditsUsed: 5 })).toMatchObject({ activeUntil: new Date(until.getTime() - 30 * day), auditLimit: 30 })
  })
})

describe('webhook', () => {
  const send = (payload: object, id = 'evt_1', secret = 'hook-secret') => {
    const body = JSON.stringify(payload)
    return webhook.POST(new Request('https://x/api/pay/webhook', { method: 'POST', body, headers: { 'x-razorpay-signature': hmac(secret, body), 'x-razorpay-event-id': id } }))
  }
  const captured = { event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', order_id: 'order_1', amount: 2900, status: 'captured' } } } }

  it('rejects a bad signature without doing anything', async () => {
    const res = await send(captured, 'evt_1', 'wrong')
    expect(res.status).toBe(400)
    expect(m.completePayment).not.toHaveBeenCalled()
  })

  it('grants a captured payment once, even when Razorpay retries', async () => {
    m.getOrder.mockResolvedValue({ uid: 'u1' })
    expect((await send(captured)).status).toBe(200)
    expect((await send(captured)).status).toBe(200)
    expect(m.completePayment).toHaveBeenCalledTimes(1)
    expect(m.completePayment).toHaveBeenCalledWith('order_1', 'pay_1', 2900, 'webhook')
  })

  it('ignores orders that are not ours', async () => {
    m.getOrder.mockResolvedValue(null)
    await send(captured)
    expect(m.completePayment).not.toHaveBeenCalled()
  })

  it('releases the event when processing fails, so a retry can succeed', async () => {
    m.getOrder.mockResolvedValue({ uid: 'u1' })
    m.completePayment.mockRejectedValueOnce(new Error('db down'))
    expect((await send(captured)).status).toBe(500)
    expect((await send(captured)).status).toBe(200)
    expect(m.completePayment).toHaveBeenCalledTimes(2)
  })

  it('passes refunds on with the total refunded', async () => {
    await send({ event: 'refund.processed', payload: { refund: { entity: { id: 'rfnd_1', payment_id: 'pay_1', amount: 2900 } }, payment: { entity: { id: 'pay_1', order_id: 'order_1', amount: 2900, status: 'refunded', amount_refunded: 2900 } } } }, 'evt_r')
    expect(m.markRefunded).toHaveBeenCalledWith('pay_1', 2900)
  })
})

describe('order route', () => {
  const post = (body: unknown) =>
    orderRoute.POST(new Request('https://www.adsensechecker.in/api/pay/order', { method: 'POST', body: JSON.stringify(body), headers: { origin: 'https://www.adsensechecker.in', host: 'www.adsensechecker.in', 'content-type': 'application/json' } }))

  it('needs a signed-in user', async () => {
    const res = await post({ product: 'pass' })
    expect(res.status).toBe(401)
    expect((await res.json()).error.code).toBe('sign-in')
  })

  it('creates an order at the server price, ignoring any amount sent', async () => {
    m.user = { uid: 'u1', email: 'a@example.com', name: null, picture: null }
    m.createOrder.mockResolvedValue({ orderId: 'order_9', amount: 29900, currency: 'INR' })
    const res = await post({ product: 'pass', amount: 1 })
    expect(res.status).toBe(200)
    expect(m.createOrder).toHaveBeenCalledWith(m.user, 'pass', null)
    expect((await res.json()).amount).toBe(29900)
  })

  it('needs an existing report to unlock', async () => {
    m.user = { uid: 'u1', email: null, name: null, picture: null }
    expect((await post({ product: 'report' })).status).toBe(400)
    expect((await post({ product: 'report', reportId: 'bbbbbbbbbbbbbbbb' })).status).toBe(404)
    m.createOrder.mockResolvedValue({ orderId: 'order_9', amount: 2900, currency: 'INR' })
    expect((await post({ product: 'report', reportId: 'aaaaaaaaaaaaaaaa' })).status).toBe(200)
  })
})
