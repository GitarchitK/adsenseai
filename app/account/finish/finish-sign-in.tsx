'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

type State = { kind: 'working' } | { kind: 'ask-email' } | { kind: 'invalid' } | { kind: 'error'; message: string }

/** Completes an email-link sign-in, then returns the person to where they started. */
export function FinishSignIn() {
  const router = useRouter()
  const params = useSearchParams()
  const [state, setState] = useState<State>({ kind: 'working' })
  const [email, setEmail] = useState('')
  const started = useRef(false)

  const complete = async (address: string) => {
    setState({ kind: 'working' })
    const m = await import('@/components/auth/firebase-sign-in')
    try {
      await m.finishEmailLink(address, window.location.href)
      router.replace(m.safeNext(params.get('next')))
      router.refresh()
    } catch (e) {
      setState({ kind: 'error', message: m.authErrorMessage(e) ?? 'Sign-in failed. Please try again.' })
    }
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    import('@/components/auth/firebase-sign-in').then((m) => {
      if (!m.isEmailLink(window.location.href)) return setState({ kind: 'invalid' })
      const remembered = m.rememberedEmail()
      // Opened on another device or browser: ask which address the link was sent to (Firebase requires it).
      if (remembered) complete(remembered)
      else setState({ kind: 'ask-email' })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (email.trim()) complete(email.trim())
  }

  return (
    <div className="mx-auto max-w-sm px-5 py-20">
      <h1 className="text-xl font-semibold text-foreground">Signing you in</h1>
      {state.kind === 'working' && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Checking your sign-in link…
        </p>
      )}
      {state.kind === 'ask-email' && (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">You opened the link on a different device or browser. Confirm the email address it was sent to.</p>
          <label htmlFor="finish-email" className="text-sm font-medium">Email</label>
          <input
            id="finish-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
          />
          <Button type="submit" className="h-10 w-full">Finish signing in</Button>
        </form>
      )}
      {state.kind === 'invalid' && (
        <p className="mt-3 text-sm text-muted-foreground">
          This page finishes signing in from an email link, but this link isn’t one. <Link href="/tools" className="text-foreground underline underline-offset-4">Go to the SEO tools</Link>.
        </p>
      )}
      {state.kind === 'error' && (
        <div className="mt-3 space-y-3">
          <p role="alert" className="text-sm text-destructive">{state.message}</p>
          <Link href="/account" className="text-sm text-foreground underline underline-offset-4">Request a new link</Link>
        </div>
      )}
    </div>
  )
}
