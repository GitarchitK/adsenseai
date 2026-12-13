import { NextResponse } from 'next/server'
import { z } from 'zod'
import { SESSION_COOKIE, SESSION_DAYS, SessionError, createSession, getCurrentUser, sessionCookieOptions } from '@/lib/auth/session'
import { adminAuth, adminConfigured } from '@/lib/firebase/admin'
import { sameOrigin } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Body = z.object({ idToken: z.string().min(20).max(8192) })

const err = (message: string, status: number) => NextResponse.json({ error: { message } }, { status, headers: { 'Cache-Control': 'no-store' } })

/** Who is signed in, according to the server. */
export async function GET() {
  const user = await getCurrentUser()
  return NextResponse.json({ user, configured: adminConfigured() }, { headers: { 'Cache-Control': 'no-store' } })
}

/** Exchanges a fresh Firebase ID token for a session cookie. */
export async function POST(req: Request) {
  // Same-origin only: stops other sites from planting a session in the user's browser.
  if (!sameOrigin(req)) return err('Requests must come from this website.', 403)
  let idToken: string
  try {
    idToken = Body.parse(await req.json()).idToken
  } catch {
    return err('Invalid request.', 400)
  }
  try {
    const { cookie, user } = await createSession(idToken)
    const res = NextResponse.json({ user }, { headers: { 'Cache-Control': 'no-store' } })
    res.cookies.set(SESSION_COOKIE, cookie, sessionCookieOptions(SESSION_DAYS * 24 * 60 * 60))
    return res
  } catch (e) {
    if (e instanceof SessionError) return err(e.message, e.status)
    console.error('[auth] session creation failed', e)
    return err('Sign-in failed. Please try again.', 500)
  }
}

/** Signs out: clears the cookie and revokes the account's refresh tokens (ends sessions on other devices too). */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return err('Requests must come from this website.', 403)
  const user = await getCurrentUser()
  const everywhere = new URL(req.url).searchParams.get('everywhere') === '1'
  if (user && everywhere) {
    try {
      await adminAuth().revokeRefreshTokens(user.uid)
    } catch (e) {
      console.error('[auth] revoke failed', e)
    }
  }
  const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  res.cookies.set(SESSION_COOKIE, '', sessionCookieOptions(0))
  return res
}
