'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/components/auth/auth-provider'

export function SignInPrompt() {
  const { openSignIn } = useAuth()
  return (
    <Button className="h-10" onClick={() => openSignIn('Sign in to see your reports, pass and purchases.')}>
      Sign in
    </Button>
  )
}

export function SignOutButtons() {
  const { signOut } = useAuth()
  const [busy, setBusy] = useState<'here' | 'everywhere' | null>(null)
  const run = async (everywhere: boolean) => {
    setBusy(everywhere ? 'everywhere' : 'here')
    await signOut(everywhere)
    setBusy(null)
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => run(false)} disabled={!!busy}>
        {busy === 'here' && <Loader2 className="animate-spin" aria-hidden />}
        Sign out
      </Button>
      <Button variant="ghost" onClick={() => run(true)} disabled={!!busy}>
        {busy === 'everywhere' && <Loader2 className="animate-spin" aria-hidden />}
        Sign out on all devices
      </Button>
    </div>
  )
}
