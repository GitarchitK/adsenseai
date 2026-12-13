'use client'

import Link from 'next/link'
import { useTheme } from 'next-themes'
import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronLeft, ChevronRight, Search, Menu, X, Sun, Moon } from 'lucide-react'

const TOP_BAR_LINKS = [
  { label: 'About us', href: '/about' },
  { label: 'Contact us', href: '/contact' },
  { label: 'Privacy policy', href: '/privacy' },
  { label: 'Terms and conditions', href: '/terms' },
  { label: 'Disclaimer', href: '/disclaimer' },
]

const NAV_ITEMS = [
  { label: 'Home', href: '/', exact: true },
  { label: 'All guides', href: '/blog', exact: true },
  { label: 'SEO tools', href: '/tools' },
  { label: 'Approval checklist', href: '/blog/adsense-approval-requirements' },
  { label: 'Fix rejections', href: '/blog/adsense-low-value-content-fix' },
  { label: 'High CPC niches', href: '/blog/adsense-high-cpc-niches-2026' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
]

const TICKER_ITEMS = [
  { title: 'Google AdSense approval requirements 2026: the complete checklist', href: '/blog/adsense-approval-requirements' },
  { title: 'How to fix a “Low value content” rejection, step by step', href: '/blog/adsense-low-value-content-fix' },
  { title: 'High CPC niches for Google AdSense in 2026', href: '/blog/adsense-high-cpc-niches-2026' },
  { title: 'Thin content: what it is and how to fix it before you apply', href: '/blog/thin-content-guide' },
  { title: 'Does Google AdSense allow AI-generated content?', href: '/blog/does-google-adsense-allow-ai-content' },
]

const iconButton =
  'inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function Navbar() {
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [tickerIndex, setTickerIndex] = useState(0)
  const [fade, setFade] = useState(true)
  // Auto-rotation pauses while the bar is hovered or focused, and never runs for reduced-motion users (WCAG 2.2.2).
  const [tickerPaused, setTickerPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    setMounted(true)
    const onScroll = () => {
      setScrolled(window.scrollY > 40)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(motion.matches)
    const onMotion = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    motion.addEventListener('change', onMotion)
    return () => {
      window.removeEventListener('scroll', onScroll)
      motion.removeEventListener('change', onMotion)
    }
  }, [])

  useEffect(() => {
    if (tickerPaused || reducedMotion) return
    const interval = setInterval(() => {
      handleNextTicker()
    }, 5500)
    return () => clearInterval(interval)
  }, [tickerPaused, reducedMotion])

  // Close the mobile menu with Escape and whenever the route changes.
  useEffect(() => {
    if (!isMobileMenuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isMobileMenuOpen])

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [pathname])

  const handlePrevTicker = useCallback(() => {
    setFade(false)
    setTimeout(() => {
      setTickerIndex(prev => (prev - 1 + TICKER_ITEMS.length) % TICKER_ITEMS.length)
      setFade(true)
    }, 200)
  }, [])

  const handleNextTicker = useCallback(() => {
    setFade(false)
    setTimeout(() => {
      setTickerIndex(prev => (prev + 1) % TICKER_ITEMS.length)
      setFade(true)
    }, 200)
  }, [])

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href
    return pathname.startsWith(href)
  }

  const toggleTheme = () => {
    if (!mounted) return
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  const isDark = mounted && theme === 'dark'

  return (
    <nav className="sticky top-0 z-50 bg-background">
      {/* Top bar */}
      <div
        inert={scrolled || undefined}
        className={`hidden overflow-hidden border-b border-border bg-muted/40 transition-all duration-200 lg:block ${
          scrolled ? 'h-0 border-b-0 opacity-0' : 'h-9 opacity-100'
        }`}
      >
        <div className="container mx-auto flex h-full items-center justify-between px-6">
          <div className="flex items-center gap-5 text-xs text-muted-foreground">
            {TOP_BAR_LINKS.map(link => (
              <Link key={link.label} href={link.href} className="transition-colors hover:text-foreground">
                {link.label}
              </Link>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Independent AdSense and publishing guides</p>
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-border bg-background">
        <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/icon.svg" alt="" className="h-7 w-7 rounded-md" width="28" height="28" />
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-foreground">AdSense Checker AI</span>
          </Link>

          <div className="hidden items-center gap-1 xl:flex">
            {NAV_ITEMS.map(item => {
              const active = isActive(item.href, item.exact)
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    active ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>

          <div className="flex items-center gap-1">
            <Link href="/blog" className={iconButton} title="Search guides" aria-label="Search articles">
              <Search className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className={iconButton}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle dark and light themes"
              disabled={!mounted}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              className={`${iconButton} xl:hidden`}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Latest guides */}
      <div
        role="region"
        aria-label="Latest guides"
        inert={scrolled || undefined}
        onMouseEnter={() => setTickerPaused(true)}
        onMouseLeave={() => setTickerPaused(false)}
        onFocus={() => setTickerPaused(true)}
        onBlur={() => setTickerPaused(false)}
        className={`overflow-hidden border-b border-border bg-background transition-all duration-200 ${
          scrolled ? 'h-0 border-b-0 opacity-0' : 'h-10 opacity-100'
        }`}
      >
        <div className="container mx-auto flex h-full min-w-0 items-center justify-between gap-4 px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="shrink-0 text-[13px] text-muted-foreground">Latest</span>
            <Link
              href={TICKER_ITEMS[tickerIndex].href}
              className={`min-w-0 flex-1 truncate text-[13px] font-medium text-foreground transition-opacity duration-200 hover:text-primary ${
                fade ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {TICKER_ITEMS[tickerIndex].title}
            </Link>
          </div>
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={handlePrevTicker}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Previous article"
              aria-label="Previous article ticker item"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleNextTicker}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Next article"
              aria-label="Next article ticker item"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div id="mobile-menu" className="absolute left-0 top-full max-h-[80vh] w-full overflow-y-auto border-b border-border bg-background px-4 py-3 shadow-lg xl:hidden">
          {NAV_ITEMS.map(item => {
            const active = isActive(item.href, item.exact)
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex h-11 items-center rounded-md px-3 text-[15px] font-medium transition-colors ${
                  active ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {item.label}
              </Link>
            )
          })}
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-3 pt-3 text-[13px] text-muted-foreground">
            {TOP_BAR_LINKS.map(link => (
              <Link key={link.label} href={link.href} className="hover:text-foreground" onClick={() => setIsMobileMenuOpen(false)}>
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  )
}
