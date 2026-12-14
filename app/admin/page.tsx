import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Navbar } from '@/components/navbar'
import { getCurrentUser } from '@/lib/auth/session'
import { adminAuth, adminDb, firestoreAvailable } from '@/lib/firebase/admin'
import type { OrderDoc } from '@/lib/payments/orders'
import { formatInr } from '@/lib/payments/products'

export const metadata: Metadata = { title: 'Orders', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

/** Only verified email addresses listed in ADMIN_EMAILS. Everyone else gets "not found". */
async function isAdmin() {
  const allowed = (process.env.ADMIN_EMAILS ?? '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean)
  const user = await getCurrentUser()
  if (!user?.email || !allowed.includes(user.email.toLowerCase())) return false
  return (await adminAuth().getUser(user.uid)).emailVerified
}

export default async function AdminPage() {
  if (!firestoreAvailable() || !(await isAdmin())) notFound()
  const snap = await adminDb().collection('orders').orderBy('createdAt', 'desc').limit(100).get()
  const orders = snap.docs.map((d) => ({ id: d.id, ...(d.data() as OrderDoc) }))
  const paid = orders.filter((o) => o.status === 'paid')

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content" className="container mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Last {orders.length} orders: {paid.length} paid, {formatInr(paid.reduce((n, o) => n + o.amount, 0))}. Refunds are made in the Razorpay dashboard.
        </p>
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
              <tr>{['Created', 'Email', 'Product', 'Amount', 'Status', 'Payment ID', 'Note'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="whitespace-nowrap px-3 py-2">{o.createdAt.toDate().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}</td>
                  <td className="px-3 py-2">{o.email}</td>
                  <td className="px-3 py-2">{o.product}</td>
                  <td className="px-3 py-2 tabular-nums">{formatInr(o.amount)}</td>
                  <td className="px-3 py-2">{o.status}</td>
                  <td className="px-3 py-2 font-mono text-xs">{o.razorpayPaymentId ?? '—'}</td>
                  <td className="px-3 py-2 text-muted-foreground">{o.lastFailure ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
