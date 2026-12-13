'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { trackEvent } from '@/lib/analytics'

/** A code block with a copy button. */
export function CodeSnippet({ code, label = 'Copy code' }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      trackEvent('copy_snippet')
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard can be blocked; the text is still selectable.
    }
  }

  return (
    <div className="relative rounded-md border border-border bg-muted/50">
      <pre className="overflow-x-auto p-3 pr-20 text-[13px] leading-relaxed font-mono text-foreground whitespace-pre-wrap break-all">
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={copy}
        className="absolute right-2 top-2 inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={copied ? 'Copied' : label}
      >
        {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}
