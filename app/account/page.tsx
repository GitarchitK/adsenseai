import type { Metadata } from 'next'
import Link from 'next/link'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { getCurrentUser, getUserProfile } from '@/lib/auth/session'
import { adminConfigured } from '@/lib/firebase/admin'
import { SignInPrompt, SignOutButtons } from './account-actions'

export const metadata: Metadata = { title: 'Your account', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const AUDITS_PER_PASS = 30

const date = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  )
}

export default async function AccountPage() {
  const user = await getCurrentUser()
  const profile = user ? await getUserProfile(user.uid) : null
  const passActive = !!profile?.passActiveUntil && new Date(profile.passActiveUntil) > new Date()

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
                      <span className="tabular-nums">{profile.usage.audits}</span> of {AUDITS_PER_PASS}
                    </Row>
                  </>
                ) : (
                  <Row label="Current plan">
                    Free. Every audit includes a preview of the report{profile.passActiveUntil ? `; your last pass ended on ${date(profile.passActiveUntil)}` : ''}.
                  </Row>
                )}
              </dl>
            </section>

            <section aria-labelledby="purchases-heading">
              <h2 id="purchases-heading" className="mb-3 text-base font-semibold text-foreground">Purchases</h2>
              <p className="rounded-lg border border-border px-4 py-3 text-sm text-muted-foreground">No purchases yet.</p>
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
