'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AdvancedReport } from '@/lib/seo/advanced-types'
import { BAND } from './status'
import { IssueList } from './issue-list'
import { StatStrip, shortUrl } from './visuals/shared'
import { scoreBand } from '@/lib/seo/scoring'

const box = 'rounded-lg border border-border bg-card'
const n = (v: number) => v.toLocaleString('en-IN')

function Block({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div>
        <h2 id={id} className="text-lg font-semibold text-foreground">{title}</h2>
        {note && <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  )
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className={`${box} overflow-x-auto`}>
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j} className="break-words px-4 py-2 align-top text-foreground">{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className={`${box} px-4 py-3 text-sm text-muted-foreground`}>{children}</p>
const link = (u: string) => <a href={u} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline-offset-4 hover:underline">{shortUrl(u)}</a>

export function AdvancedSections({ a }: { a: AdvancedReport }) {
  const sd = a.schema
  return (
    <div className="space-y-10">
      {a.sections.length > 0 && (
        <Block id="adv-sections" title="Scores by section" note="Which parts of the site are doing well, and which aren’t.">
          <Table
            head={['Section', 'Pages', 'Score', 'Median words', 'Most common problems']}
            rows={a.sections.map((s) => [
              s.name,
              n(s.pages),
              <span key="s" className={`font-medium tabular-nums ${BAND[scoreBand(s.score)].text}`}>{s.score}</span>,
              n(s.medianWords),
              <span key="t" className="text-muted-foreground">{s.top.map((t) => `${t.title} (${t.pages})`).join(' · ') || 'No problems'}</span>,
            ])}
          />
        </Block>
      )}

      {a.speed && (
        <Block id="adv-speed" title="Speed by page type" note="One well-linked page from each section, tested on a simulated mid-range phone.">
          <Table
            head={['Section', 'Page', 'Performance', 'LCP', 'CLS', 'Blocking time']}
            rows={a.speed.map((s) => [
              s.section,
              link(s.url),
              <span key="p" className={s.performance === null ? '' : BAND[scoreBand(s.performance)].text}>{s.performance ?? '—'}</span>,
              s.lcpMs === null ? '—' : `${(s.lcpMs / 1000).toFixed(1)} s`,
              s.cls === null ? '—' : s.cls.toFixed(2),
              s.tbtMs === null ? '—' : `${Math.round(s.tbtMs)} ms`,
            ])}
          />
        </Block>
      )}

      {a.images && (
        <Block id="adv-images" title="Images across the site" note={`${n(a.images.checked)} of ${n(a.images.total)} images checked.`}>
          <StatStrip
            stats={[
              { label: 'Broken images', value: a.images.broken.length },
              { label: 'Over 200 KB', value: a.images.heavy.length },
              { label: 'JPEG, PNG or GIF', value: a.images.legacyFormat, hint: 'WebP or AVIF are smaller' },
            ]}
          />
          {a.images.broken.length > 0 && <Table head={['Broken image', 'Found on']} rows={a.images.broken.map((i) => [link(i.url), link(i.from)])} />}
          {a.images.heavy.length > 0 && <Table head={['Heavy image', 'Size', 'Found on']} rows={a.images.heavy.map((i) => [link(i.url), `${n(i.kb)} KB`, link(i.from)])} />}
        </Block>
      )}

      {a.external && (
        <Block id="adv-external" title="External links" note={`${n(a.external.checked)} of ${n(a.external.total)} outbound links checked${a.external.unverified ? `; ${a.external.unverified} couldn’t be verified (the site blocks checkers or timed out)` : ''}.`}>
          {a.external.broken.length ? (
            <Table head={['Broken link', 'Status', 'Found on']} rows={a.external.broken.map((l) => [link(l.url), l.status || 'No response', link(l.from)])} />
          ) : (
            <Empty>No broken outbound links found.</Empty>
          )}
        </Block>
      )}

      <Block id="adv-schema" title="Structured data" note={`${n(sd.pagesWith)} pages have structured data, ${n(sd.pagesWithout)} don’t.`}>
        {sd.types.length > 0 && <Table head={['Type', 'Pages', 'Missing required fields']} rows={sd.types.map((t) => [t.type, n(t.pages), t.incomplete ? `${n(t.incomplete)} pages` : 'None'])} />}
        <Table head={['Section', 'Types used', 'Pages without any']} rows={sd.sections.map((s) => [s.name, s.types.join(', ') || '—', n(s.without)])} />
      </Block>

      <Block id="adv-anchors" title="Internal link text" note={`${n(a.anchors.genericLinks)} links say things like “read more” or “click here”, on ${n(a.anchors.pagesWithGeneric)} pages.`}>
        {a.anchors.examples.length ? (
          <Table head={['Link text', 'On page', 'Points to']} rows={a.anchors.examples.map((e) => [e.text, link(e.from), e.to])} />
        ) : (
          <Empty>Your internal links use descriptive text.</Empty>
        )}
        {a.anchors.weakOnly.length > 0 && <p className="text-sm text-muted-foreground">Pages only ever linked with generic text: {a.anchors.weakOnly.map((u) => shortUrl(u)).join(', ')}</p>}
      </Block>

      {a.hreflang && (
        <Block id="adv-hreflang" title="Language versions (hreflang)" note={`${n(a.hreflang.pages)} pages declare language alternates.`}>
          {a.hreflang.issues.length ? <Table head={['Page', 'Problem']} rows={a.hreflang.issues.map((i) => [link(i.page), i.problem])} /> : <Empty>Alternates are valid and link back to each other.</Empty>}
        </Block>
      )}

      {a.adsense && (
        <Block
          id="adv-adsense"
          title="AdSense readiness"
          note={{ ready: 'No blocking problems found. Approval is still Google’s decision.', almost: 'Almost ready: a few things to tidy up first.', 'not-ready': 'Not ready yet: fix the critical items before applying.' }[a.adsense.readiness]}
        >
          <IssueList results={a.adsense.results} />
        </Block>
      )}

      {a.ai && (a.ai.reviews.length > 0 || a.ai.meta.length > 0) && (
        <Block id="adv-ai" title="AI review of your key pages" note="Written by AI. Check suggestions before using them.">
          {a.ai.reviews.map((r) => (
            <details key={r.url} className={`${box} px-4 py-3 text-sm`}>
              <summary className="cursor-pointer font-medium text-foreground">{shortUrl(r.url)}</summary>
              <div className="mt-2 space-y-2 text-muted-foreground">
                <p>{r.searchIntent}</p>
                <p className="text-foreground">{r.ratings.map((x) => `${x.name}: ${x.rating}`).join(' · ')}</p>
                <ul className="list-disc space-y-1 pl-5">{r.improvements.map((i) => <li key={i}>{i}</li>)}</ul>
              </div>
            </details>
          ))}
          {a.ai.meta.length > 0 && (
            <Table head={['Page', 'Suggested title', 'Suggested description']} rows={a.ai.meta.map((m) => [link(m.url), m.title ?? '—', m.description ?? '—'])} />
          )}
        </Block>
      )}
    </div>
  )
}

/** Writes the AI sections once, after unlocking. Paid reports start on their own; free ones ask. */
export function AiEnrich({ reportId, auto }: { reportId: string; auto: boolean }) {
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const started = useRef(false)

  const run = useCallback(async () => {
    setState('busy')
    setMessage(null)
    try {
      const res = await fetch(`/api/reports/${reportId}/enrich`, { method: 'POST' })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error?.message ?? 'The AI review couldn’t be written.')
      if (data.changed) router.refresh()
      else setMessage(data.busy ? 'The AI review is already being written. Reload in a minute.' : (data.unavailable ?? 'The AI review isn’t available right now.'))
      setState('idle')
    } catch (e) {
      setMessage((e as Error).message)
      setState('failed')
    }
  }, [reportId, router])

  useEffect(() => {
    if (auto && !started.current) {
      started.current = true
      run()
    }
  }, [auto, run])

  return (
    <div className={`${box} flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm print:hidden`}>
      <p className="text-muted-foreground" role="status">
        {state === 'busy' ? 'Writing your AI action plan and page reviews. This takes a minute or two.' : (message ?? 'Add an AI action plan, content reviews of your key pages and suggested titles.')}
      </p>
      <Button size="sm" variant="outline" onClick={run} disabled={state === 'busy'}>
        {state === 'busy' && <Loader2 className="animate-spin" aria-hidden />}
        {state === 'busy' ? 'Writing…' : 'Write AI review'}
      </Button>
    </div>
  )
}
