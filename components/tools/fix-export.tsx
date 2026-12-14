'use client'

import { useState } from 'react'
import { Check, ClipboardCopy, FileDown, FileText, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { trackEvent } from '@/lib/analytics'
import { toMarkdown, type FixDoc } from '@/lib/seo/fix-report'

function download(data: BlobPart, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * "Fix with your AI IDE": the scan's problems as a file an AI coding assistant can act on.
 * PDF for sharing; Markdown and copy are there because most assistants read plain text best.
 */
export function FixExport({ getDoc, source, variant = 'rail' }: { getDoc: () => FixDoc; source: string; variant?: 'rail' | 'bar' }) {
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pdf = async () => {
    setBusy(true)
    setError(null)
    try {
      const doc = getDoc()
      const { fixDocToPdf } = await import('@/lib/seo/fix-report-pdf')
      download(await fixDocToPdf(doc), 'application/pdf', `${doc.fileBase}-ai-fix-list.pdf`)
      trackEvent('fix_report', { format: 'pdf', source })
    } catch (e) {
      console.error(e)
      setError('The PDF couldn’t be created. Try the Markdown file instead.')
    } finally {
      setBusy(false)
    }
  }
  const markdown = () => {
    const doc = getDoc()
    download(toMarkdown(doc), 'text/markdown;charset=utf-8', `${doc.fileBase}-ai-fix-list.md`)
    trackEvent('fix_report', { format: 'md', source })
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Fix the SEO issues in this report. Follow its instructions.\n\n${toMarkdown(getDoc())}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      trackEvent('fix_report', { format: 'copy', source })
    } catch {
      setError('Copying isn’t allowed in this browser. Download the Markdown file instead.')
    }
  }

  const secondary = 'inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
  const actions = (
    <>
      <Button type="button" size="sm" onClick={pdf} disabled={busy} className={variant === 'rail' ? 'w-full justify-start' : ''}>
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : <FileDown aria-hidden />} Download fix list (PDF)
      </Button>
      <div className="flex flex-wrap gap-1">
        <button type="button" onClick={markdown} className={secondary}>
          <FileText className="size-3.5" aria-hidden /> Markdown
        </button>
        <button type="button" onClick={copy} className={secondary} aria-live="polite">
          {copied ? <Check className="size-3.5" aria-hidden /> : <ClipboardCopy className="size-3.5" aria-hidden />} {copied ? 'Copied' : 'Copy as prompt'}
        </button>
      </div>
    </>
  )

  return (
    <section aria-label="Fix with your AI IDE" className={variant === 'rail' ? 'space-y-2 border-b border-border p-4' : 'rounded-lg border border-border p-4'}>
      <div className={variant === 'bar' ? 'flex flex-wrap items-center justify-between gap-3' : 'space-y-2'}>
        <div>
          <h3 className="text-sm font-medium text-foreground">Fix with your AI IDE</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Every problem with its fix, written for Cursor, Claude Code, Windsurf or Copilot. Attach it in your site’s project and ask it to fix the issues.
          </p>
        </div>
        <div className={variant === 'bar' ? 'flex flex-wrap items-center gap-2' : 'space-y-1.5'}>{actions}</div>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </section>
  )
}
