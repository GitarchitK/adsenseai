'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { usePathname } from 'next/navigation'
import { Loader2, Mail, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { SessionUser } from '@/lib/auth/session'

// The Firebase SDK (~100 kB) loads only when someone actually signs in.
const signIn = () => import('./firebase-sign-in')

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.41 5.41 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  )
}

interface Props {
  open: boolean
  reason?: string
  configured: boolean
  onClose: () => void
  onSignedIn: (user: SessionUser) => void
}

/** Sign-in as a dialog, so people keep the report or tool they were looking at. */
export function SignInDialog({ open, reason, configured, onClose, onSignedIn }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()
  const [busy, setBusy] = useState<'google' | 'email' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [emailInvalid, setEmailInvalid] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setError(null)
      setSentTo(null)
      setEmailInvalid(false)
      d.showModal()
    } else if (!open && d.open) d.close()
  }, [open])

  const fail = (e: unknown, message: string | null) => {
    if (message) setError(message)
    else if (e) console.warn(e)
  }

  const google = async () => {
    setBusy('google')
    setError(null)
    const m = await signIn()
    try {
      onSignedIn(await m.signInWithGoogle())
    } catch (e) {
      fail(e, m.authErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const emailLink = async (e: FormEvent) => {
    e.preventDefault()
    const value = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('Enter a full email address, like name@example.com.')
      setEmailInvalid(true)
      return
    }
    setEmailInvalid(false)
    setBusy('email')
    setError(null)
    const m = await signIn()
    try {
      await m.sendEmailLink(value, `${pathname}${window.location.search}`)
      setSentTo(value)
    } catch (err) {
      fail(err, m.authErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="sign-in-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-border bg-background p-0 text-foreground shadow-lg backdrop:bg-black/40"
    >
      <div className="p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="sign-in-title" className="text-lg font-semibold">Sign in</h2>
            <p className="mt-1 text-sm text-muted-foreground">{reason ?? 'Keep your reports and purchases in one place.'}</p>
          </div>
          <button type="button" onClick={onClose} className="-mr-2 -mt-1 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Close">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {!configured ? (
          <p className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">Accounts aren’t available on this site yet. Please check back soon.</p>
        ) : sentTo ? (
          <div className="space-y-4">
            <div className="flex gap-3 rounded-md border border-border bg-muted/40 p-3 text-sm">
              <Mail className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <p>
                We sent a sign-in link to <span className="font-medium">{sentTo}</span>. Open it on this device to finish signing in. It works once and expires in an hour.
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Not there? Check your spam folder, or{' '}
              <button type="button" className="text-foreground underline underline-offset-4" onClick={() => setSentTo(null)}>
                use a different email
              </button>
              .
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <Button type="button" variant="outline" className="h-10 w-full" onClick={google} disabled={!!busy}>
              {busy === 'google' ? <Loader2 className="animate-spin" aria-hidden /> : <GoogleMark />}
              Continue with Google
            </Button>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={emailLink} className="space-y-2" noValidate>
              <label htmlFor="sign-in-email" className="text-sm font-medium">Email</label>
              <input
                id="sign-in-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setEmailInvalid(false)
                }}
                placeholder="name@example.com"
                aria-invalid={emailInvalid}
                aria-describedby={error ? 'sign-in-error' : undefined}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
              />
              <Button type="submit" className="h-10 w-full" disabled={!!busy}>
                {busy === 'email' && <Loader2 className="animate-spin" aria-hidden />}
                Email me a sign-in link
              </Button>
            </form>
          </div>
        )}

        {error && (
          <p id="sign-in-error" role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}

        <p className="mt-6 text-xs text-muted-foreground">
          No password needed. By continuing you agree to our{' '}
          <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">terms</Link> and{' '}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">privacy policy</Link>.
        </p>
      </div>
    </dialog>
  )
}
