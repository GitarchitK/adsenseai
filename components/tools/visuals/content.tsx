'use client'

import { useMemo, useState } from 'react'
import type { HeadingNode } from '@/lib/seo/checks/headings'
import type { ReadabilityStats } from '@/lib/seo/checks/readability'
import type { ImageRow } from '@/lib/seo/checks/images'
import type { LinkRow } from '@/lib/seo/checks/links'
import type { UrlStatus } from '@/lib/seo/net'
import { Filter, Panel, StatStrip, Status, formatBytes, shortUrl, tableClass, tableWrap, tdClass, thClass, useShowMore } from './shared'
import { AiPanel } from '../ai-panel'
import { CodeSnippet } from '../code-snippet'

type AltAi = { alts: { src: string; alt: string; decorative: boolean }[] | null; unavailable: string | null }

function AltSuggestions({ ai }: { ai: AltAi | undefined }) {
  if (!ai || (!ai.alts?.length && !ai.unavailable)) return null
  const code = (ai.alts ?? []).map((a) => `<img src="${a.src}" alt="${a.decorative ? '' : a.alt.replace(/"/g, '&quot;')}">`).join('\n')
  return (
    <AiPanel
      id="alt-ai-heading"
      title="Suggested alt text"
      unavailable={ai.unavailable}
      note="Written by AI from file names and nearby text, without seeing the images. Check that each one matches the picture."
    >
      {ai.alts?.length ? (
        <>
          <ul className="divide-y divide-border">
            {ai.alts.map((a) => (
              <li key={a.src} className="flex gap-3 py-2.5 first:pt-0">
                <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.src} alt="" loading="lazy" referrerPolicy="no-referrer" className="max-h-full max-w-full object-contain" />
                </div>
                <div className="min-w-0 text-sm">
                  <p className="truncate text-xs text-muted-foreground">{shortUrl(a.src)}</p>
                  <p className="text-foreground">
                    {a.decorative ? <span className="italic text-muted-foreground">Decorative: use an empty alt</span> : `“${a.alt}”`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <CodeSnippet code={code} />
          </div>
        </>
      ) : null}
    </AiPanel>
  )
}

type Data = Record<string, unknown>

// ── Heading structure ─────────────────────────────────────────
const FLAG_TEXT: Record<HeadingNode['flags'][number], string> = {
  empty: 'Empty',
  skipped: 'Skips a level',
  long: 'Over 70 characters',
  'extra-h1': 'Extra H1',
}

export function HeadingsVisual({ data }: { data: Data }) {
  const outline = data.outline as HeadingNode[]
  const counts = data.counts as number[]
  return (
    <div className="space-y-8">
      <StatStrip stats={counts.map((n, i) => ({ label: `H${i + 1}`, value: n }))} />
      <Panel id="outline-heading" title="Heading outline" description="Indented the way screen readers and search engines read it.">
        {outline.length === 0 ? (
          <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">No headings found on this page.</p>
        ) : (
          <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {outline.map((h, i) => (
              <li key={i} className="flex items-start gap-3 py-2 pr-4 text-sm" style={{ paddingLeft: `${1 + (h.level - 1) * 1.25}rem` }}>
                <span className="mt-px w-7 shrink-0 font-mono text-xs text-muted-foreground">H{h.level}</span>
                <span className={`min-w-0 flex-1 break-words ${h.level === 1 ? 'font-semibold text-foreground' : 'text-foreground'}`}>
                  {h.text || <span className="italic text-muted-foreground">(empty)</span>}
                </span>
                {h.flags.length > 0 && (
                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    {h.flags.map((f) => <Status key={f} tone={f === 'long' ? 'info' : 'warn'}>{FLAG_TEXT[f]}</Status>)}
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  )
}

// ── Readability ───────────────────────────────────────────────
export function ReadabilityVisual({ data }: { data: Data }) {
  const s = data.stats as ReadabilityStats | null
  if (!s) return null
  return (
    <div className="space-y-8">
      <StatStrip
        stats={[
          { label: 'Reading ease', value: s.readingEase, hint: s.readingEase >= 60 ? 'Plain English' : s.readingEase >= 50 ? 'Fairly difficult' : 'Difficult' },
          { label: 'Grade level', value: s.gradeLevel },
          { label: 'Words', value: s.words.toLocaleString() },
          { label: 'Avg. sentence', value: `${s.avgSentenceLength}`, hint: 'words' },
          { label: 'Reading time', value: `${s.readingMinutes} min` },
        ]}
      />
      {s.hardest.length > 0 && (
        <Panel id="hardest-heading" title="Longest sentences" description="Splitting these is the quickest way to make the page easier to read.">
          <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {s.hardest.map((t, i) => (
              <li key={i} className="flex gap-3 px-4 py-3 text-sm">
                <span className="shrink-0 tabular-nums text-muted-foreground">{t.split(/\s+/).length} words</span>
                <span className="leading-relaxed text-foreground">{t}</span>
              </li>
            ))}
          </ol>
        </Panel>
      )}
      <p className="text-xs text-muted-foreground">
        Measured on the main content only (navigation, header and footer excluded). Flesch scores are designed for English.
      </p>
    </div>
  )
}

// ── Images ────────────────────────────────────────────────────
const IMG_FLAG: Record<ImageRow['flags'][number], { text: string; tone: 'bad' | 'warn' | 'info' }> = {
  broken: { text: 'Broken', tone: 'bad' },
  'no-alt': { text: 'No alt', tone: 'warn' },
  'filename-alt': { text: 'File-name alt', tone: 'info' },
  'long-alt': { text: 'Long alt', tone: 'info' },
  'no-size': { text: 'No dimensions', tone: 'warn' },
  heavy: { text: 'Over 200 KB', tone: 'warn' },
  'old-format': { text: 'Use WebP/AVIF', tone: 'info' },
  'not-lazy': { text: 'Not lazy', tone: 'info' },
}

export function ImagesVisual({ data }: { data: Data }) {
  const rows = data.rows as ImageRow[]
  const [filter, setFilter] = useState<'issues' | 'all'>('issues')
  const shown = filter === 'issues' ? rows.filter((r) => r.flags.length) : rows
  const { visible, button } = useShowMore(shown)
  if (!rows.length) return null
  return (
    <div className="space-y-8">
    <AltSuggestions ai={data.ai as AltAi | undefined} />
    <Panel
      id="images-heading"
      title={`Images (${rows.length})`}
      action={<Filter label="Show images" value={filter} onChange={setFilter} options={[{ value: 'issues', label: 'With issues', count: rows.filter((r) => r.flags.length).length }, { value: 'all', label: 'All', count: rows.length }]} />}
    >
      {shown.length === 0 ? (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">No image problems found.</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {visible.map((r, i) => (
            <li key={i} className="flex gap-4 px-4 py-3">
              <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-muted">
                {r.url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.url} alt="" loading="lazy" referrerPolicy="no-referrer" className="max-h-full max-w-full object-contain" />
                )}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate text-foreground" title={r.url ?? r.src}>{shortUrl(r.url ?? r.src)}</p>
                <p className="mt-0.5 text-muted-foreground">
                  {r.alt === null ? <span className="italic">No alt attribute</span> : r.alt === '' ? <span className="italic">Empty alt (decorative)</span> : <>Alt: “{r.alt}”</>}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {[r.format?.toUpperCase(), formatBytes(r.bytes), r.width && r.height ? `${r.width}×${r.height}` : null, r.lazy ? 'lazy' : null].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {r.flags.map((f) => <Status key={f} tone={IMG_FLAG[f].tone}>{IMG_FLAG[f].text}</Status>)}
              </div>
            </li>
          ))}
        </ul>
      )}
      {button}
    </Panel>
    </div>
  )
}

// ── Link analyzer ─────────────────────────────────────────────
const LINK_FLAG: Record<LinkRow['flags'][number], { text: string; tone: 'warn' | 'info' }> = {
  'empty-text': { text: 'No anchor text', tone: 'warn' },
  'generic-text': { text: 'Generic text', tone: 'info' },
  insecure: { text: 'http://', tone: 'info' },
  'internal-nofollow': { text: 'Internal nofollow', tone: 'warn' },
}

export function LinksVisual({ data }: { data: Data }) {
  const rows = data.rows as LinkRow[]
  const t = data.totals as { all: number; unique: number; internal: number; external: number; nofollow: number }
  const [filter, setFilter] = useState<'internal' | 'external' | 'issues'>('internal')
  const shown = useMemo(
    () => rows.filter((r) => (filter === 'issues' ? r.flags.length > 0 : filter === 'internal' ? r.internal : !r.internal)),
    [rows, filter],
  )
  const { visible, button } = useShowMore(shown)
  return (
    <div className="space-y-8">
      <StatStrip
        stats={[
          { label: 'Links on page', value: t.all },
          { label: 'Unique', value: t.unique },
          { label: 'Internal', value: t.internal },
          { label: 'External', value: t.external },
          { label: 'Nofollow / sponsored', value: t.nofollow },
        ]}
      />
      <Panel
        id="links-heading"
        title="Links"
        action={
          <Filter
            label="Show links"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'internal', label: 'Internal', count: t.internal },
              { value: 'external', label: 'External', count: t.external },
              { value: 'issues', label: 'With issues', count: rows.filter((r) => r.flags.length).length },
            ]}
          />
        }
      >
        {shown.length === 0 ? (
          <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">No links in this group.</p>
        ) : (
          <div className={tableWrap}>
            <table className={tableClass}>
              <thead className="border-b border-border">
                <tr>
                  <th scope="col" className={thClass}>Anchor text</th>
                  <th scope="col" className={thClass}>Destination</th>
                  <th scope="col" className={thClass}>Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((r) => (
                  <tr key={r.url}>
                    <td className={`${tdClass} max-w-[14rem] break-words text-foreground`}>{r.text || <span className="italic text-muted-foreground">(none)</span>}</td>
                    <td className={`${tdClass} max-w-[18rem]`}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-primary hover:underline">{shortUrl(r.url)}</a>
                    </td>
                    <td className={`${tdClass} space-y-1`}>
                      {r.rel.filter((x) => ['nofollow', 'sponsored', 'ugc'].includes(x)).map((x) => <span key={x} className="mr-2 text-xs text-muted-foreground">{x}</span>)}
                      {r.count > 1 && <span className="mr-2 text-xs text-muted-foreground">×{r.count}</span>}
                      {r.flags.map((f) => <div key={f}><Status tone={LINK_FLAG[f].tone}>{LINK_FLAG[f].text}</Status></div>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {button}
      </Panel>
    </div>
  )
}

// ── Broken links ──────────────────────────────────────────────
type CheckedLink = UrlStatus & { internal: boolean; text: string }

const OUTCOME: Record<UrlStatus['outcome'], { text: string; tone: 'ok' | 'bad' | 'warn' | 'info' | 'muted' }> = {
  ok: { text: 'Working', tone: 'ok' },
  redirect: { text: 'Redirects', tone: 'info' },
  broken: { text: 'Broken', tone: 'bad' },
  unverified: { text: 'Couldn’t verify', tone: 'warn' },
  skipped: { text: 'Not checked', tone: 'muted' },
}

export function BrokenLinksVisual({ data }: { data: Data }) {
  const links = data.links as CheckedLink[]
  const count = (o: UrlStatus['outcome']) => links.filter((l) => l.outcome === o).length
  const [filter, setFilter] = useState<'problems' | 'all'>('problems')
  const shown = filter === 'problems' ? links.filter((l) => l.outcome !== 'ok') : links
  const { visible, button } = useShowMore(shown, 30)
  return (
    <div className="space-y-8">
      <StatStrip
        stats={[
          { label: 'Checked', value: links.length - count('skipped') },
          { label: 'Broken', value: count('broken') },
          { label: 'Redirects', value: count('redirect') },
          { label: 'Couldn’t verify', value: count('unverified') },
          { label: 'Working', value: count('ok') },
        ]}
      />
      <Panel
        id="checked-heading"
        title="Link status"
        action={<Filter label="Show links" value={filter} onChange={setFilter} options={[{ value: 'problems', label: 'Needs attention', count: links.filter((l) => l.outcome !== 'ok').length }, { value: 'all', label: 'All', count: links.length }]} />}
      >
        {shown.length === 0 ? (
          <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">Every checked link works.</p>
        ) : (
          <div className={tableWrap}>
            <table className={tableClass}>
              <thead className="border-b border-border">
                <tr>
                  <th scope="col" className={thClass}>Status</th>
                  <th scope="col" className={thClass}>Link</th>
                  <th scope="col" className={`${thClass} text-right`}>Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((l) => (
                  <tr key={l.url}>
                    <td className={tdClass}><Status tone={OUTCOME[l.outcome].tone}>{OUTCOME[l.outcome].text}</Status></td>
                    <td className={`${tdClass} max-w-[24rem]`}>
                      <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-primary hover:underline">{shortUrl(l.url)}</a>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {l.internal ? 'Internal' : 'External'}
                        {l.text && ` · “${l.text}”`}
                        {l.outcome === 'redirect' && ` · → ${shortUrl(l.finalUrl)}`}
                        {l.note && ` · ${l.note}`}
                      </p>
                    </td>
                    <td className={`${tdClass} text-right tabular-nums text-muted-foreground`}>{l.status || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {button}
      </Panel>
    </div>
  )
}
