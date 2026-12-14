'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { SavedSite } from '@/lib/payments/sites'

/** Sites audited every week for pass holders. */
export function SavedSites({ sites, passActive, max }: { sites: SavedSite[]; passActive: boolean; max: number }) {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const call = async (path: string, method: string, body?: unknown) => {
    setBusy(true)
    setError(null)
    const res = await fetch(path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }).catch(() => null)
    setBusy(false)
    if (!res?.ok) {
      setError((await res?.json().catch(() => null))?.error?.message ?? 'Something went wrong. Please try again.')
      return false
    }
    router.refresh()
    return true
  }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (url.trim() && (await call('/api/sites', 'POST', { url: url.trim() }))) setUrl('')
  }

  return (
    <div className="space-y-3">
      {sites.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {sites.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium text-foreground">{new URL(s.url).hostname}</span>
              {s.lastReportId ? (
                <Link href={`/report/${s.lastReportId}`} className="underline underline-offset-4">Latest report · {s.lastScore}/100</Link>
              ) : (
                <span className="text-muted-foreground">First audit runs within a day</span>
              )}
              <label className="flex items-center gap-2 text-muted-foreground">
                <input type="checkbox" checked={s.weekly && passActive} disabled={busy || !passActive} onChange={(e) => call(`/api/sites/${s.id}`, 'PATCH', { weekly: e.target.checked })} />
                Weekly
              </label>
              <Button variant="ghost" size="icon-sm" disabled={busy} aria-label={`Remove ${new URL(s.url).hostname}`} onClick={() => window.confirm(`Remove ${new URL(s.url).hostname}? Its past reports are kept.`) && call(`/api/sites/${s.id}`, 'DELETE')}>
                <Trash2 aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {passActive && sites.length < max ? (
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <label htmlFor="site-url" className="sr-only">Website address</label>
          <input id="site-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="example.com" inputMode="url" className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30" />
          <Button type="submit" disabled={busy}>
            {busy && <Loader2 className="animate-spin" aria-hidden />} Audit weekly
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          {passActive ? `You’ve saved the maximum of ${max} sites.` : <>Weekly audits with email alerts are part of the <Link href="/pricing" className="underline underline-offset-4">30-day pass</Link>.</>}
        </p>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
