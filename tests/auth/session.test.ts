import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createSession, getCurrentUser, SessionError } from '@/lib/auth/session'
import { safeNext } from '@/lib/auth/next'
import * as route from '@/app/api/auth/session/route'

const { verifyIdToken, createSessionCookie, verifySessionCookie, revokeRefreshTokens, state } = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  createSessionCookie: vi.fn(),
  verifySessionCookie: vi.fn(),
  revokeRefreshTokens: vi.fn(),
  state: { configured: true, cookieValue: undefined as string | undefined },
}))

vi.mock('@/lib/firebase/admin', () => ({
  adminConfigured: () => state.configured,
  firestoreAvailable: () => false,
  adminAuth: () => ({ verifyIdToken, createSessionCookie, verifySessionCookie, revokeRefreshTokens }),
  adminDb: () => {
    throw new Error('not used')
  },
}))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => (state.cookieValue ? { value: state.cookieValue } : undefined) }),
}))


const now = () => Math.floor(Date.now() / 1000)

beforeEach(() => {
  vi.clearAllMocks()
  state.configured = true
  state.cookieValue = undefined
  createSessionCookie.mockResolvedValue('session-cookie-value')
})

describe('createSession', () => {
  it('turns a fresh sign-in into a session cookie', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'u1', email: 'a@example.com', name: 'A', auth_time: now() - 10 })
    const { cookie, user } = await createSession('token')
    expect(cookie).toBe('session-cookie-value')
    expect(user).toEqual({ uid: 'u1', email: 'a@example.com', name: 'A', picture: null })
    expect(verifyIdToken).toHaveBeenCalledWith('token', true)
    expect(createSessionCookie.mock.calls[0][1].expiresIn).toBe(14 * 24 * 60 * 60 * 1000)
  })

  it('refuses a token from an old sign-in', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'u1', auth_time: now() - 3600 })
    await expect(createSession('token')).rejects.toBeInstanceOf(SessionError)
    expect(createSessionCookie).not.toHaveBeenCalled()
  })

  it('refuses an invalid token', async () => {
    verifyIdToken.mockRejectedValue(new Error('bad'))
    await expect(createSession('token')).rejects.toMatchObject({ status: 401 })
  })

  it('reports when accounts are not configured', async () => {
    state.configured = false
    await expect(createSession('token')).rejects.toMatchObject({ status: 503 })
  })
})

describe('getCurrentUser', () => {
  it('returns null without a cookie, and for an invalid or revoked one', async () => {
    expect(await getCurrentUser()).toBeNull()
    state.cookieValue = 'revoked'
    verifySessionCookie.mockRejectedValue(new Error('revoked'))
    expect(await getCurrentUser()).toBeNull()
    expect(verifySessionCookie).toHaveBeenCalledWith('revoked', true)
  })
})

describe('session route', () => {
  const post = (origin: string | null, body: unknown) =>
    new Request('https://www.adsensechecker.in/api/auth/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json', host: 'www.adsensechecker.in', ...(origin ? { origin } : {}) },
      body: JSON.stringify(body),
    })

  it('sets an httpOnly session cookie for a same-origin sign-in', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'u1', email: 'a@example.com', auth_time: now() })
    const res = await route.POST(post('https://www.adsensechecker.in', { idToken: 'x'.repeat(40) }))
    expect(res.status).toBe(200)
    const set = res.headers.get('set-cookie') ?? ''
    expect(set).toContain('__session=session-cookie-value')
    expect(set.toLowerCase()).toContain('httponly')
    expect(set.toLowerCase()).toContain('samesite=lax')
  })

  it('rejects sign-ins posted from another site', async () => {
    const res = await route.POST(post('https://evil.example', { idToken: 'x'.repeat(40) }))
    expect(res.status).toBe(403)
    expect(verifyIdToken).not.toHaveBeenCalled()
  })

  it('rejects malformed bodies', async () => {
    const res = await route.POST(post('https://www.adsensechecker.in', { idToken: 1 }))
    expect(res.status).toBe(400)
  })
})

describe('safeNext', () => {
  it('allows same-site paths only', () => {
    expect(safeNext('/report/abc?x=1')).toBe('/report/abc?x=1')
    expect(safeNext('//evil.example')).toBe('/account')
    expect(safeNext('/\\evil.example')).toBe('/account')
    expect(safeNext('https://evil.example')).toBe('/account')
    expect(safeNext(null)).toBe('/account')
  })
})
