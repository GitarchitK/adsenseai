'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, LayoutGrid, LogIn, Search, UserRound, X } from 'lucide-react'
import { useAuth } from '@/components/auth/auth-provider'
import { GROUPS, TOOLS, shortName } from '@/lib/seo/registry'

/** Keeps the sticky sidebar and summary panel just below the site's sticky navbar, whatever its height. */
function useNavOffset() {
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('nav.sticky')
    const set = () => document.documentElement.style.setProperty('--ws-top', `${nav?.getBoundingClientRect().height ?? 0}px`)
    set()
    if (!nav) return
    const ro = new ResizeObserver(set)
    ro.observe(nav)
    return () => ro.disconnect()
  }, [])
}

function ToolNav({ active, onNavigate, autoFocusSearch = false }: { active: string | null; onNavigate?: () => void; autoFocusSearch?: boolean }) {
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const q = query.trim().toLowerCase()
  const visible = useMemo(() => TOOLS.filter((t) => t.status === 'live' && (!q || `${t.name} ${shortName(t)} ${t.tagline}`.toLowerCase().includes(q))), [q])

  // "/" jumps to the tool search, like most workspace apps.
  useEffect(() => {
    if (autoFocusSearch) input.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.key === '/' && !/input|textarea|select/i.test(target.tagName) && !target.isContentEditable) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [autoFocusSearch])

  const item = (href: string, label: string, isActive: boolean, meta?: ReactNode) => (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={isActive ? 'page' : undefined}
      className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
        isActive ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
      }`}
    >
      <span className="truncate">{label}</span>
      {meta}
    </Link>
  )

  return (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <label htmlFor="ws-search" className="sr-only">Find a tool</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            ref={input}
            id="ws-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a tool"
            className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-8 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30 [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border px-1.5 font-mono text-[10px] text-muted-foreground lg:block" aria-hidden>
            /
          </kbd>
        </div>
      </div>
      <nav aria-label="SEO tools" className="flex-1 overflow-y-auto px-3 pb-6 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent]">
        {!q && <div className="mb-3">{item('/tools', 'All tools', active === null, <LayoutGrid className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />)}</div>}
        {GROUPS.map((g) => {
          const list = visible.filter((t) => t.group === g.id)
          if (!list.length) return null
          return (
            <div key={g.id} className="mb-4">
              <p className="mb-1 px-2.5 text-xs font-medium text-muted-foreground">{g.name}</p>
              <ul className="space-y-0.5">
                {list.map((t) => (
                  <li key={t.slug}>
                    {item(`/tools/${t.slug}`, shortName(t), t.slug === active, t.ai ? <span className="shrink-0 text-[10px] font-medium text-muted-foreground" title="Uses AI">AI</span> : null)}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
        {!visible.length && <p className="px-2.5 text-sm text-muted-foreground">No tools match “{query}”.</p>}
      </nav>
      <AccountLink onNavigate={onNavigate} />
    </div>
  )
}

/** Bottom of the sidebar: who is signed in, or a way to sign in. */
function AccountLink({ onNavigate }: { onNavigate?: () => void }) {
  const { user, configured, openSignIn } = useAuth()
  if (!configured) return null
  const row = 'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground'
  return (
    <div className="border-t border-border p-3">
      {user === undefined ? (
        <div className="h-9 animate-pulse rounded-md bg-muted/60" aria-hidden />
      ) : user ? (
        <Link href="/account" onClick={onNavigate} className={row}>
          <UserRound className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{user.name ?? user.email ?? 'Your account'}</span>
        </Link>
      ) : (
        <button type="button" onClick={() => openSignIn()} className={row}>
          <LogIn className="size-4 shrink-0" aria-hidden />
          Sign in
        </button>
      )}
    </div>
  )
}

/** Mobile and tablet: a bar with the current tool and a button that opens the tool list. */
function ToolSwitcher({ active }: { active: string | null }) {
  const [open, setOpen] = useState(false)
  const current = TOOLS.find((t) => t.slug === active)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <div className="border-b border-border bg-background lg:hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-2.5 sm:px-8">
        <Link href="/tools" className="text-sm text-muted-foreground hover:text-foreground">SEO tools</Link>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="ws-mobile-nav"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-foreground"
        >
          {current ? shortName(current) : 'All tools'}
          {open ? <X className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
        </button>
      </div>
      {open && (
        <div id="ws-mobile-nav" className="max-h-[70dvh] overflow-y-auto border-t border-border">
          <ToolNav active={active} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}

/**
 * App-style layout for the tools: a sticky sidebar listing every tool and a main canvas.
 * Server-rendered children (page copy) stay in the HTML for search engines.
 */
export function WorkspaceShell({ active, children }: { active: string | null; children: ReactNode }) {
  useNavOffset()
  return (
    <div className="border-t border-border">
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-border bg-muted/30 lg:block">
          <div className="sticky top-[var(--ws-top,141px)] h-[calc(100dvh-var(--ws-top,141px))]">
            <ToolNav active={active} />
          </div>
        </aside>
        <div className="min-w-0">
          <ToolSwitcher active={active} />
          {children}
        </div>
      </div>
    </div>
  )
}
