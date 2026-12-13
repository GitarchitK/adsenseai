'use client'

import {
  GoogleAuthProvider,
  inMemoryPersistence,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  setPersistence,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import { clientAuth } from '@/lib/firebase/client'
import type { SessionUser } from '@/lib/auth/session'

const EMAIL_KEY = 'seo-auth:email'

/** Readable messages for the Firebase errors people actually hit. Null = stay quiet (e.g. closed popup). */
export function authErrorMessage(e: unknown): string | null {
  const code = (e as { code?: string })?.code ?? ''
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow pop-ups for this site, or use the email link instead.'
    case 'auth/invalid-email':
      return 'That email address doesn’t look right.'
    case 'auth/operation-not-allowed':
      return 'This sign-in method isn’t switched on yet. Please use the other option.'
    case 'auth/unauthorized-domain':
      return 'Sign-in isn’t enabled for this web address yet (the domain must be added in Firebase).'
    case 'auth/network-request-failed':
      return 'We couldn’t reach the sign-in service. Check your connection and try again.'
    case 'auth/invalid-action-code':
    case 'auth/expired-action-code':
      return 'This sign-in link has expired or was already used. Request a new one.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    default:
      return (e as Error)?.message?.startsWith('session:') ? (e as Error).message.slice(8) : 'Sign-in failed. Please try again.'
  }
}

/** Trades the Firebase user for our server session, then drops the browser-side Firebase session. */
async function toServerSession(user: User): Promise<SessionUser> {
  const idToken = await user.getIdToken(true)
  const res = await fetch('/api/auth/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) })
  const data = await res.json().catch(() => null)
  const auth = clientAuth()
  if (auth) await signOut(auth).catch(() => undefined)
  if (!res.ok || !data?.user) throw new Error(`session:${data?.error?.message ?? 'Sign-in failed. Please try again.'}`)
  return data.user
}

function requireAuth() {
  const auth = clientAuth()
  if (!auth) throw new Error('session:Accounts aren’t set up on this site yet.')
  return auth
}

export async function signInWithGoogle(): Promise<SessionUser> {
  const auth = requireAuth()
  // The server cookie is the only session; keep nothing in browser storage.
  await setPersistence(auth, inMemoryPersistence)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  const cred = await signInWithPopup(auth, provider)
  return toServerSession(cred.user)
}

/** Emails a one-time sign-in link that returns to /account/finish, then to `next`. */
export async function sendEmailLink(email: string, next: string): Promise<void> {
  const auth = requireAuth()
  const url = new URL('/account/finish', window.location.origin)
  url.searchParams.set('next', next)
  await sendSignInLinkToEmail(auth, email, { url: url.toString(), handleCodeInApp: true })
  try {
    localStorage.setItem(EMAIL_KEY, email)
  } catch {}
}

export function isEmailLink(href: string): boolean {
  const auth = clientAuth()
  return !!auth && isSignInWithEmailLink(auth, href)
}

export function rememberedEmail(): string | null {
  try {
    return localStorage.getItem(EMAIL_KEY)
  } catch {
    return null
  }
}

export async function finishEmailLink(email: string, href: string): Promise<SessionUser> {
  const auth = requireAuth()
  await setPersistence(auth, inMemoryPersistence)
  const cred = await signInWithEmailLink(auth, email, href)
  try {
    localStorage.removeItem(EMAIL_KEY)
  } catch {}
  return toServerSession(cred.user)
}

export { safeNext } from '@/lib/auth/next'
