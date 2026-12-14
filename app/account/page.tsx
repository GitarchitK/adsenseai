import type { Metadata } from 'next'
import Link from 'next/link'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { getCurrentUser, getUserProfile } from '@/lib/auth/session'
import { adminConfigured, firestoreAvailable } from '@/lib/firebase/admin'
import { listPurchases, type PublicOrder } from '@/lib/payments/orders'
import { formatInr } from '@/lib/payments/products'
import { listUnlockedReports, type UnlockedReportRow } from '@/lib/payments/reports'
import { SignInPrompt, SignOutButtons } from './account-actions'
import { SavedSites } from './saved-sites'
import { MAX_SITES, listSites, type SavedSite } from '@/lib/payments/sites'
import { queueConfigured } from '@/lib/seo/queue'

export const metadata: Metadata = { title: 'Your account', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const date = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  )
}

function Purchases({ items }: { items: PublicOrder[] | null }) {
  if (items === null) return <p className="rounded-lg border border-border px-4 py-3 text-sm text-muted-foreground">Your purchases couldn’t be loaded just now. Please refresh the page.</p>
  if (!items.length) return <p className="rounded-lg border border-border px-4 py-3 text-sm text-muted-foreground">No purchases yet.</p>
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">Date</th>
            <th scope="col" className="px-4 py-2 font-medium">Item</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">Amount</th>
            <th scope="col" className="px-4 py-2 font-medium">Payment ID</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((o) => (
            <tr key={o.id}>
              <td className="whitespace-nowrap px-4 py-2.5">{date(o.paidAt ?? o.createdAt)}</td>
              <td className="px-4 py-2.5">
                {o.product === 'report' && o.reportId && o.status === 'paid' ? (
                  <Link href={`/report/${o.reportId}`} className="underline underline-offset-4">{o.name}</Link>
                ) : (
                  o.name
                )}
                {o.status === 'refunded' && <span className="ml-2 text-muted-foreground">Refunded</span>}
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">{formatInr(o.amount)}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{o.paymentId ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Score change since the previous report of the same site. Rows are newest first. */
function change(items: UnlockedReportRow[], r: UnlockedReportRow): string {
  const prev = items.slice(items.indexOf(r) + 1).find((x) => x.site === r.site)
  if (!prev || prev.score === null || r.score === null) return ''
  const d = r.score - prev.score
  return d > 0 ? `+${d}` : d < 0 ? String(d) : '±0'
}

function Reports({ items }: { items: UnlockedReportRow[] | null }) {
  if (items === null) return <p className="rounded-lg border border-border px-4 py-3 text-sm text-muted-foreground">Your reports couldn’t be loaded just now. Please refresh the page.</p>
  if (!items.length)
    return (
      <p className="rounded-lg border border-border px-4 py-3 text-sm text-muted-foreground">
        Reports you unlock appear here for 12 months. <Link href="/tools/seo-audit" className="text-foreground underline underline-offset-4">Run a full audit</Link>
      </p>
    )
  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {items.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
          <Link href={`/report/${r.id}`} className="min-w-0 flex-1 truncate font-medium text-foreground underline-offset-4 hover:underline">
            {r.site ? new URL(r.site).hostname : r.id}
          </Link>
          <span className="text-muted-foreground">{r.createdAt ? date(r.createdAt) : ''}</span>
          {r.pagesChecked !== null && <span className="tabular-nums text-muted-foreground">{r.pagesChecked.toLocaleString('en-IN')} pages</span>}
          {r.score !== null && <span className="w-14 text-right font-medium tabular-nums text-foreground">{r.score}/100</span>}
          <span className="w-12 text-right text-xs tabular-nums text-muted-foreground" title="Change since the previous report of this site">{change(items, r)}</span>
          <span className="w-20 text-right text-xs text-muted-foreground">{r.via === 'pass' ? 'With pass' : 'Bought'}</span>
        </li>
      ))}
    </ul>
  )
}

export default async function AccountPage() {
  const user = await getCurrentUser()
  const profile = user ? await getUserProfile(user.uid) : null
  const passActive = !!profile?.passActiveUntil && new Date(profile.passActiveUntil) > new Date()
  const purchases: PublicOrder[] | null = user && firestoreAvailable() ? await listPurchases(user.uid).catch((e) => (console.error('[account] purchases', e), null)) : []
  const unlocked: UnlockedReportRow[] | null = user && firestoreAvailable() ? await listUnlockedReports(user.uid).catch((e) => (console.error('[account] reports', e), null)) : []

  const saved: SavedSite[] = user && firestoreAvailable() && queueConfigured() ? await listSites(user.uid).catch((e) => (console.error('[account] sites', e), [])) : []

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content" className="mx-auto max-w-3xl px-5 pb-20 pt-10 sm:px-8">
        <p className="text-sm text-muted-foreground">
          <Link href="/tools" className="hover:text-foreground">SEO tools</Link> / Account
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">Your account</h1>

        {!adminConfigured() ? (
          <p className="mt-6 text-muted-foreground">Accounts aren’t available on this site yet. All the SEO tools still work without signing in.</p>
        ) : !user || !profile ? (
          <div className="mt-6 space-y-4">
            <p className="text-muted-foreground">Sign in with Google or an email link to keep your audit reports and purchases in one place. No password needed.</p>
            <SignInPrompt />
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            <section aria-labelledby="profile-heading">
              <h2 id="profile-heading" className="mb-3 text-base font-semibold text-foreground">Profile</h2>
              <dl className="divide-y divide-border rounded-lg border border-border">
                {user.name && <Row label="Name">{user.name}</Row>}
                <Row label="Email">{user.email ?? '—'}</Row>
                {profile.createdAt && <Row label="Member since">{date(profile.createdAt)}</Row>}
              </dl>
            </section>

            <section aria-labelledby="plan-heading">
              <h2 id="plan-heading" className="mb-3 text-base font-semibold text-foreground">Plan</h2>
              <dl className="divide-y divide-border rounded-lg border border-border">
                {passActive ? (
                  <>
                    <Row label="30-day pass">Active until {date(profile.passActiveUntil!)}</Row>
                    <Row label="Full audits used">
                      <span className="tabular-nums">{profile.usage.audits}</span> of {profile.passAuditLimit}
                    </Row>
                  </>
                ) : (
                  <Row label="Current plan">
                    Free. Every audit includes a preview of the report{profile.passActiveUntil ? `; your last pass ended on ${date(profile.passActiveUntil)}` : ''}.{' '}
                    <Link href="/pricing" className="underline underline-offset-4">See pricing</Link>
                  </Row>
                )}
              </dl>
            </section>

            {queueConfigured() && (
              <section aria-labelledby="sites-heading">
                <h2 id="sites-heading" className="mb-1 text-base font-semibold text-foreground">Weekly audits</h2>
                <p className="mb-3 text-sm text-muted-foreground">Saved sites are audited every week and you’re emailed what changed. These don’t use up your pass’s reports.</p>
                <SavedSites sites={saved} passActive={passActive} max={MAX_SITES} />
              </section>
            )}

            <section aria-labelledby="reports-heading">
              <h2 id="reports-heading" className="mb-3 text-base font-semibold text-foreground">Full reports</h2>
              <Reports items={unlocked} />
            </section>

            <section aria-labelledby="purchases-heading">
              <h2 id="purchases-heading" className="mb-3 text-base font-semibold text-foreground">Purchases</h2>
              <Purchases items={purchases} />
            </section>

            <section aria-labelledby="session-heading">
              <h2 id="session-heading" className="mb-1 text-base font-semibold text-foreground">Sign out</h2>
              <p className="mb-3 text-sm text-muted-foreground">Signing out on all devices also ends sessions on other browsers and phones.</p>
              <SignOutButtons />
            </section>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
