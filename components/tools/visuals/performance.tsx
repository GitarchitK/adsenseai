'use client'

import { useState } from 'react'
import type { PsiResult } from '@/lib/seo/psi'
import type { FieldMetric } from '@/lib/seo/metrics'
import { THRESHOLDS, formatMetric } from '@/lib/seo/metrics'
import type { WeightSummary } from '@/lib/seo/checks/performance'
import type { BotAccess } from '@/lib/seo/checks/ai-visibility'
import { Filter, Panel, StatStrip, Status, formatBytes, shortUrl, tableClass, tableWrap, tdClass, thClass } from './shared'
import { AiPanel } from '../ai-panel'

type Data = Record<string, unknown>
type SlimPsi = Omit<PsiResult, 'screenshot' | 'requests' | 'otherAudits'>
type SpeedAi = {
  explanation: { verdict: string; priorities: { title: string; detail: string }[]; adsNote: string | null } | null
  unavailable: string | null
}

const RATING_TONE = { good: 'ok', 'needs-improvement': 'warn', poor: 'bad' } as const
const RATING_TEXT = { good: 'Good', 'needs-improvement': 'Needs improvement', poor: 'Poor' } as const

function MetricBar({ m }: { m: FieldMetric }) {
  const t = THRESHOLDS[m.id]
  // Scale so "poor" sits at 75% of the bar.
  const max = t.poor / 0.75
  const pos = Math.min(100, (m.value / max) * 100)
  return (
    <li className="px-4 py-3">
      <div className="flex items-center justify-between gap-4 text-sm">
        <span className="font-medium text-foreground">{m.label}</span>
        <span className="flex items-center gap-3">
          <span className="tabular-nums text-foreground">{formatMetric(m.id, m.value)}</span>
          <Status tone={RATING_TONE[m.rating]}>{RATING_TEXT[m.rating]}</Status>
        </span>
      </div>
      <div className="relative mt-2 flex h-1.5 overflow-hidden rounded-full" aria-hidden>
        <span className="bg-emerald-500/70" style={{ width: `${(t.good / max) * 100}%` }} />
        <span className="bg-amber-400/70" style={{ width: `${((t.poor - t.good) / max) * 100}%` }} />
        <span className="flex-1 bg-red-500/60" />
        <span className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-foreground" style={{ left: `calc(${pos}% - 1px)` }} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Good: under {formatMetric(m.id, t.good)} · Poor: over {formatMetric(m.id, t.poor)}</p>
    </li>
  )
}

export function PageSpeedVisual({ data }: { data: Data }) {
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile')
  const psi = data[device] as SlimPsi
  const s = psi.scores
  const ai = data.ai as SpeedAi | undefined
  return (
    <div className="space-y-8">
      {ai && (ai.explanation || ai.unavailable) && (
        <AiPanel id="speed-ai-heading" title="What this means" unavailable={ai.unavailable}>
          {ai.explanation ? (
            <div className="space-y-3 text-sm">
              <p className="leading-relaxed text-foreground">{ai.explanation.verdict}</p>
              <ol className="list-decimal space-y-2 pl-5 marker:text-muted-foreground">
                {ai.explanation.priorities.map((p) => (
                  <li key={p.title}>
                    <span className="font-medium text-foreground">{p.title}.</span> <span className="text-muted-foreground">{p.detail}</span>
                  </li>
                ))}
              </ol>
              {ai.explanation.adsNote && <p className="text-muted-foreground">{ai.explanation.adsNote}</p>}
            </div>
          ) : null}
        </AiPanel>
      )}
      <div className="flex justify-end">
        <Filter label="Device" value={device} onChange={setDevice} options={[{ value: 'mobile', label: 'Mobile' }, { value: 'desktop', label: 'Desktop' }]} />
      </div>
      <StatStrip
        stats={[
          { label: 'Performance', value: s.performance ?? '—' },
          { label: 'SEO', value: s.seo ?? '—' },
          { label: 'Accessibility', value: s.accessibility ?? '—' },
          { label: 'Best practices', value: s.bestPractices ?? '—' },
        ]}
      />
      <Panel
        id="field-heading"
        title="Real-user Core Web Vitals"
        description={
          psi.field.scope === 'url'
            ? 'From Chrome users who visited this page in the last 28 days (75th percentile). This is what Google uses for rankings.'
            : psi.field.scope === 'origin'
              ? 'This page doesn’t have enough traffic on its own, so this is data for the whole site.'
              : undefined
        }
      >
        {psi.field.metrics.length ? (
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {psi.field.metrics.map((m) => <MetricBar key={m.id} m={m} />)}
          </ul>
        ) : (
          <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            Google doesn’t have enough real-user data for this site yet. The lab results below show what to improve.
          </p>
        )}
      </Panel>
      <Panel id="lab-heading" title="Lab test" description={`Simulated ${device === 'mobile' ? 'mid-range phone on a slow 4G connection' : 'desktop on a fast connection'}.`}>
        <div className={tableWrap}>
          <table className={tableClass}>
            <tbody className="divide-y divide-border">
              {psi.lab.map((l) => (
                <tr key={l.id}>
                  <th scope="row" className={`${tdClass} text-left font-medium text-foreground`}>{l.label}</th>
                  <td className={`${tdClass} text-right tabular-nums text-foreground`}>{l.display}</td>
                  <td className={`${tdClass} w-40 text-right`}>
                    {l.score === null ? null : <Status tone={l.score >= 0.9 ? 'ok' : l.score >= 0.5 ? 'warn' : 'bad'}>{l.score >= 0.9 ? 'Good' : l.score >= 0.5 ? 'Needs work' : 'Poor'}</Status>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

export function MobileVisual({ data }: { data: Data }) {
  const shot = data.screenshot as string | null
  const scores = data.scores as SlimPsi['scores'] | null
  return (
    <div className="grid gap-6 sm:grid-cols-[minmax(0,15rem)_1fr]">
      <figure className="mx-auto w-full max-w-[15rem]">
        <div className="overflow-hidden rounded-[1.5rem] border-[6px] border-neutral-800 bg-neutral-100 shadow-sm">
          {shot ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shot} alt="How the page looks on a phone" className="block w-full" />
          ) : (
            <div className="flex aspect-[9/19] items-center justify-center p-4 text-center text-xs text-neutral-500">Screenshot unavailable</div>
          )}
        </div>
        <figcaption className="mt-2 text-center text-xs text-muted-foreground">Rendered by Google on a simulated phone</figcaption>
      </figure>
      {scores && (
        <StatStrip
          stats={[
            { label: 'Mobile performance', value: scores.performance ?? '—' },
            { label: 'Accessibility', value: scores.accessibility ?? '—' },
            { label: 'SEO', value: scores.seo ?? '—' },
          ]}
        />
      )}
    </div>
  )
}

export function WeightVisual({ data }: { data: Data }) {
  const w = data.weight as WeightSummary
  const max = Math.max(1, ...w.byType.map((t) => t.bytes))
  return (
    <div className="space-y-8">
      <StatStrip
        stats={[
          { label: 'Total download', value: formatBytes(w.totalBytes) },
          { label: 'Requests', value: w.requests },
          { label: 'Third-party', value: formatBytes(w.thirdPartyBytes), hint: w.totalBytes ? `${Math.round((w.thirdPartyBytes / w.totalBytes) * 100)}% of total` : undefined },
        ]}
      />
      <Panel id="types-heading" title="What the page downloads">
        <ul className="space-y-3 rounded-lg border border-border bg-card p-4">
          {w.byType.map((t) => (
            <li key={t.type}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-foreground">{t.type} <span className="text-muted-foreground">· {t.count} files</span></span>
                <span className="tabular-nums text-foreground">{formatBytes(t.bytes)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-chart-2" style={{ width: `${(t.bytes / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel id="largest-heading" title="Largest files">
        <div className={tableWrap}>
          <table className={tableClass}>
            <thead className="border-b border-border">
              <tr>
                <th scope="col" className={thClass}>File</th>
                <th scope="col" className={thClass}>Type</th>
                <th scope="col" className={`${thClass} text-right`}>Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {w.largest.map((r) => (
                <tr key={r.url}>
                  <td className={`${tdClass} max-w-[22rem] break-all text-foreground`}>
                    {shortUrl(r.url)}
                    {r.thirdParty && <span className="ml-2 text-xs text-muted-foreground">third-party</span>}
                  </td>
                  <td className={`${tdClass} text-muted-foreground`}>{r.type}</td>
                  <td className={`${tdClass} text-right tabular-nums text-foreground`}>{formatBytes(r.bytes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {w.thirdParty.length > 0 && (
        <Panel id="tp-heading" title="Third-party services">
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {w.thirdParty.map((t) => (
              <li key={t.host} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                <span className="break-all text-foreground">{t.host} <span className="text-muted-foreground">· {t.count}</span></span>
                <span className="tabular-nums text-foreground">{formatBytes(t.bytes)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}

export function AiVisibilityVisual({ data }: { data: Data }) {
  const access = data.access as BotAccess[]
  const group = (role: BotAccess['role'], title: string, description: string) => (
    <Panel id={`ai-${role}-heading`} title={title} description={description}>
      <div className={tableWrap}>
        <table className={tableClass}>
          <thead className="border-b border-border">
            <tr>
              <th scope="col" className={thClass}>Crawler</th>
              <th scope="col" className={thClass}>Used for</th>
              <th scope="col" className={thClass}>Access</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {access.filter((a) => a.role === role).map((a) => (
              <tr key={a.agent}>
                <td className={tdClass}>
                  <span className="font-medium text-foreground">{a.agent}</span>
                  <span className="block text-xs text-muted-foreground">{a.owner}</span>
                </td>
                <td className={`${tdClass} text-muted-foreground`}>{a.purpose}</td>
                <td className={tdClass}>
                  <Status tone={a.allowed ? 'ok' : role === 'answer' ? 'bad' : 'muted'}>{a.allowed ? 'Allowed' : 'Blocked'}</Status>
                  {a.line && <span className="ml-2 text-xs text-muted-foreground">line {a.line}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
  return (
    <div className="space-y-8">
      {group('answer', 'AI search and answer crawlers', 'These fetch pages to quote and link in answers. Blocking them keeps you out of those answers.')}
      {group('training', 'AI training crawlers', 'These collect content to train models. Blocking them is a business choice and doesn’t affect search.')}
    </div>
  )
}
