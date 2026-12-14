/**
 * Server-side sessions. The browser signs in with Firebase, then trades a fresh ID token for an
 * httpOnly session cookie (Firebase session cookies, verified on every request). Server components and
 * API routes call getCurrentUser(); nothing trusts client-side auth state.
 */
import { cache } from 'react'
import { cookies } from 'next/headers'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { adminAuth, adminConfigured, adminDb, firestoreAvailable } from '@/lib/firebase/admin'

/** "__session" is the one cookie name Firebase Hosting forwards to functions; it works everywhere else too. */
export const SESSION_COOKIE = '__session'
export const SESSION_DAYS = 14
const MAX_SIGN_IN_AGE_S = 5 * 60

export interface SessionUser {
  uid: string
  email: string | null
  name: string | null
  picture: string | null
}

export interface UserProfile {
  /** Active 30-day pass expiry (ISO), or null. */
  passActiveUntil: string | null
  /** Full audits the pass allows (30 per purchase while it stays active). */
  passAuditLimit: number
  usage: { periodStart: string | null; audits: number }
  createdAt: string | null
}

export class SessionError extends Error {
  constructor(message: string, public readonly status = 401) {
    super(message)
  }
}

/** Verifies a fresh Firebase ID token and returns a session cookie value. */
export async function createSession(idToken: string): Promise<{ cookie: string; user: SessionUser }> {
  if (!adminConfigured()) throw new SessionError('Accounts aren’t set up on this site yet.', 503)
  let decoded
  try {
    decoded = await adminAuth().verifyIdToken(idToken, true)
  } catch {
    throw new SessionError('Your sign-in couldn’t be verified. Please try again.')
  }
  // Only accept a sign-in that just happened, so an old leaked token can't be turned into a session.
  if (Date.now() / 1000 - decoded.auth_time > MAX_SIGN_IN_AGE_S) throw new SessionError('Please sign in again.')

  const cookie = await adminAuth().createSessionCookie(idToken, { expiresIn: SESSION_DAYS * 24 * 60 * 60 * 1000 })
  const user: SessionUser = { uid: decoded.uid, email: decoded.email ?? null, name: (decoded.name as string) ?? null, picture: (decoded.picture as string) ?? null }
  await ensureUserDoc(user)
  return { cookie, user }
}

/** Creates the user's profile on first sign-in; updates name and last sign-in afterwards. */
async function ensureUserDoc(user: SessionUser) {
  if (!firestoreAvailable()) return
  try {
    const ref = adminDb().collection('users').doc(user.uid)
    await adminDb().runTransaction(async (tx) => {
      const snap = await tx.get(ref)
      if (!snap.exists) {
        tx.set(ref, { email: user.email, name: user.name, createdAt: FieldValue.serverTimestamp(), lastSignInAt: FieldValue.serverTimestamp(), pass: null, usage: { periodStart: null, audits: 0 } })
      } else {
        tx.update(ref, { email: user.email, name: user.name, lastSignInAt: FieldValue.serverTimestamp() })
      }
    })
  } catch (err) {
    // A profile write failing must not block sign-in; it is retried on the next sign-in.
    console.error('[auth] could not save user profile', err)
  }
}

/** The signed-in user for this request, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  if (!adminConfigured()) return null
  const value = (await cookies()).get(SESSION_COOKIE)?.value
  if (!value) return null
  try {
    // checkRevoked: signing out everywhere or disabling an account ends existing sessions.
    const d = await adminAuth().verifySessionCookie(value, true)
    return { uid: d.uid, email: d.email ?? null, name: (d.name as string) ?? null, picture: (d.picture as string) ?? null }
  } catch {
    return null
  }
})

const iso = (v: unknown): string | null => (v instanceof Timestamp ? v.toDate().toISOString() : typeof v === 'string' ? v : null)

/** Pass and usage details for the account page and, later, entitlement checks. */
export async function getUserProfile(uid: string): Promise<UserProfile> {
  const empty: UserProfile = { passActiveUntil: null, passAuditLimit: 0, usage: { periodStart: null, audits: 0 }, createdAt: null }
  if (!firestoreAvailable()) return empty
  try {
    const d = (await adminDb().collection('users').doc(uid).get()).data()
    if (!d) return empty
    return {
      passActiveUntil: iso(d.pass?.activeUntil),
      passAuditLimit: Number(d.pass?.auditLimit ?? 0),
      usage: { periodStart: iso(d.usage?.periodStart), audits: Number(d.usage?.audits ?? 0) },
      createdAt: iso(d.createdAt),
    }
  } catch (err) {
    console.error('[auth] could not read user profile', err)
    return empty
  }
}

export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  }
}
