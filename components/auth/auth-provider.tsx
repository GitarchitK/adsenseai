'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import type { SessionUser } from '@/lib/auth/session'
import { SignInDialog } from './sign-in-dialog'

interface AuthState {
  /** undefined while loading. */
  user: SessionUser | null | undefined
  configured: boolean
  /** Opens the sign-in dialog. `reason` is shown under the title (e.g. "to unlock this report"). */
  openSignIn: (reason?: string) => void
  signOut: (everywhere?: boolean) => Promise<void>
  /** Called after a successful sign-in. */
  setSignedIn: (user: SessionUser) => void
}

const AuthContext = createContext<AuthState | null>(null)

/**
 * Knows who is signed in, from the server session (the only source of truth), and hosts the sign-in
 * dialog so any component can call openSignIn().
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined)
  const [configured, setConfigured] = useState(true)
  const [dialog, setDialog] = useState<{ open: boolean; reason?: string }>({ open: false })

  useEffect(() => {
    let alive = true
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return
        setUser(d.user ?? null)
        setConfigured(!!d.configured)
      })
      .catch(() => alive && setUser(null))
    return () => {
      alive = false
    }
  }, [])

  const setSignedIn = useCallback(
    (u: SessionUser) => {
      setUser(u)
      setDialog({ open: false })
      router.refresh()
    },
    [router],
  )

  const signOut = useCallback(
    async (everywhere = false) => {
      await fetch(`/api/auth/session${everywhere ? '?everywhere=1' : ''}`, { method: 'DELETE' }).catch(() => undefined)
      setUser(null)
      router.refresh()
    },
    [router],
  )

  const value = useMemo<AuthState>(
    () => ({ user, configured, openSignIn: (reason) => setDialog({ open: true, reason }), signOut, setSignedIn }),
    [user, configured, signOut, setSignedIn],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
      <SignInDialog open={dialog.open} reason={dialog.reason} configured={configured} onClose={() => setDialog({ open: false })} onSignedIn={setSignedIn} />
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
