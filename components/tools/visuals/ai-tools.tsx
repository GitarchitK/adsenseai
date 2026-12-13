'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import type { z } from 'zod'
import type { ContentReview, TopicReview, ContentBrief, CompetitorReview, AdsenseReview } from '@/lib/seo/ai-tools'
import type { Phrase, Placement } from '@/lib/seo/checks/keywords'
import type { PageMetrics } from '@/lib/seo/checks/compare'
import type { Heading } from '@/lib/seo/types'
import { AiPanel } from '../ai-panel'
import { Panel, StatStrip, Status, Verdict, shortUrl, tableClass, tableWrap, tdClass, thClass } from './shared'

type Data = Record<string, unknown>
type Ai<K extends string, T> = { [k in K]: T | null } & { unavailable: string | null }

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1600)
        } catch {}
      }}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-2 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={done ? 'Copied' : `${label}: ${text.slice(0, 40)}`}
    >
      {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {done ? 'Copied' : label}
    </button>
  )
}

const List = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-1 pl-5 marker:text-muted-foreground">{items.map((i) => <li key={i}>{i}</li>)}</ul>
)

const Sub = ({ children }: { children: React.ReactNode }) => <p className="mb-1.5 mt-4 text-xs font-medium text-muted-foreground first:mt-0">{children}</p>

const RATING_TONE = { strong: 'ok', adequate: 'warn', weak: 'bad' } as const
const PRIORITY_TONE = { high: 'bad', medium: 'warn', low: 'info' } as const

// ── Content quality ───────────────────────────────────────────
export function ContentQualityVisual({ data }: { data: Data }) {
  const ai = data.ai as Ai<'review', z.infer<typeof ContentReview>>
  const r = ai.review
  return (
    <AiPanel id="cq-ai-heading" title="Quality review" unavailable={ai.unavailable} note="An AI judgement based on Google’s helpful content and E-E-A-T guidance. It doesn’t affect the score above, which comes from measured checks.">
      {r ? (
        <div className="text-sm text-foreground">
          <p className="leading-relaxed"><span className="text-muted-foreground">Likely search intent: </span>{r.searchIntent}</p>
          <div className="mt-4 overflow-hidden rounded-md border border-border">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border">
                {r.signals.map((s) => (
                  <tr key={s.name} className="align-top">
                    <th scope="row" className="w-32 px-3 py-2.5 text-left font-medium">{s.name}</th>
                    <td className="w-28 px-3 py-2.5"><Status tone={RATING_TONE[s.rating]}>{s.rating[0].toUpperCase() + s.rating.slice(1)}</Status></td>
                    <td className="px-3 py-2.5 text-muted-foreground">{s.evidence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Sub>Improvements</Sub>
          <ol className="space-y-2.5">
            {r.improvements.map((i) => (
              <li key={i.title} className="flex gap-3">
                <span className="w-16 shrink-0 pt-0.5"><Status tone={PRIORITY_TONE[i.priority]}>{i.priority[0].toUpperCase() + i.priority.slice(1)}</Status></span>
                <span><span className="font-medium">{i.title}.</span> <span className="text-muted-foreground">{i.detail}</span></span>
              </li>
            ))}
          </ol>
          {r.missingTopics.length > 0 && (<><Sub>Topics a thorough page would also cover</Sub><List items={r.missingTopics} /></>)}
          {r.strengths.length > 0 && (<><Sub>What already works</Sub><List items={r.strengths} /></>)}
        </div>
      ) : null}
    </AiPanel>
  )
}

// ── Keyword & topic analyzer ──────────────────────────────────
function PhraseTable({ title, rows }: { title: string; rows: Phrase[] }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{title}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">None repeated.</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card text-sm">
          {rows.slice(0, 8).map((r) => (
            <li key={r.phrase} className="flex justify-between gap-3 px-3 py-1.5">
              <span className="truncate text-foreground">{r.phrase}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{r.count} · {r.density}%</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function KeywordVisual({ data }: { data: Data }) {
  const phrases = data.phrases as { one: Phrase[]; two: Phrase[]; three: Phrase[]; words: number }
  const placement = data.placement as Placement[] | null
  const keyword = data.keyword as string | null
  const ai = data.ai as Ai<'topics', z.infer<typeof TopicReview>>
  const t = ai.topics
  return (
    <div className="space-y-8">
      {placement && (
        <Panel id="placement-heading" title={`Where “${keyword}” appears`}>
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {placement.map((p) => (
              <li key={p.where} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="text-foreground">{p.where}{p.important && <span className="ml-2 text-xs text-muted-foreground">important</span>}</span>
                <Status tone={p.found ? 'ok' : p.important ? 'bad' : 'muted'}>{p.found ? 'Found' : 'Missing'}</Status>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel id="phrases-heading" title="Most used phrases" description={`From ${phrases.words.toLocaleString()} words of main content. Count · share of words.`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <PhraseTable title="Single words" rows={phrases.one} />
          <PhraseTable title="Two-word phrases" rows={phrases.two} />
          <PhraseTable title="Three-word phrases" rows={phrases.three} />
        </div>
      </Panel>
      <AiPanel id="topics-ai-heading" title="Topic coverage" unavailable={ai.unavailable} note="Topic and keyword ideas written by AI from general knowledge of the subject. They are not search volume or ranking data.">
        {t ? (
          <div className="text-sm text-foreground">
            <p><span className="text-muted-foreground">Main topic: </span>{t.mainTopic}{t.matchesKeyword === false && <span className="ml-2"><Status tone="warn">Doesn’t match your keyword’s intent</Status></span>}</p>
            {t.missingSubtopics.length > 0 && (
              <>
                <Sub>Missing subtopics</Sub>
                <ul className="space-y-1.5">{t.missingSubtopics.map((m) => <li key={m.topic}><span className="font-medium">{m.topic}</span> <span className="text-muted-foreground">— {m.why}</span></li>)}</ul>
              </>
            )}
            {t.questions.length > 0 && (<><Sub>Questions to answer</Sub><List items={t.questions} /></>)}
            {t.relatedTerms.length > 0 && (<><Sub>Related terms</Sub><p className="text-muted-foreground">{t.relatedTerms.join(' · ')}</p></>)}
            {t.coveredWell.length > 0 && (<><Sub>Already covered well</Sub><List items={t.coveredWell} /></>)}
          </div>
        ) : null}
      </AiPanel>
    </div>
  )
}

// ── Title & description generator ─────────────────────────────
type Measured = { text: string; chars: number; px: number; fits: boolean }

export function MetaGeneratorVisual({ data }: { data: Data }) {
  const current = data.current as { title: string | null; description: string | null; url: string; siteName: string }
  const ai = data.ai as Ai<'ideas', { titles: (Measured & { angle: string })[]; descriptions: Measured[] }>
  const ideas = ai.ideas
  return (
    <div className="space-y-8">
      <AiPanel id="meta-ai-heading" title="Suggested titles and descriptions" unavailable={ai.unavailable} note="Written by AI from your page’s content. Widths are measured by us against Google’s limits. Make sure each suggestion accurately describes the page.">
        {ideas ? (
          <div className="text-sm">
            <Sub>Titles</Sub>
            <ul className="divide-y divide-border">
              {ideas.titles.map((t) => (
                <li key={t.text} className="flex items-start gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[#1a0dab] dark:text-sky-300" style={{ fontFamily: 'Arial, sans-serif', fontSize: '18px', lineHeight: 1.3 }}>{t.text}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{t.angle} · {t.chars} characters · {t.px}px {t.fits ? '' : '· may be cut off'}</p>
                  </div>
                  <CopyButton text={t.text} />
                </li>
              ))}
            </ul>
            <Sub>Descriptions</Sub>
            <ul className="divide-y divide-border">
              {ideas.descriptions.map((d) => (
                <li key={d.text} className="flex items-start gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="leading-relaxed text-foreground">{d.text}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{d.chars} characters {d.fits ? '' : '· may be cut off or too short'}</p>
                  </div>
                  <CopyButton text={d.text} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </AiPanel>
      <Panel id="current-meta-heading" title="Currently on the page">
        <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card text-sm">
          <div className="px-4 py-2.5"><dt className="text-xs text-muted-foreground">Title</dt><dd className="mt-0.5 text-foreground">{current.title ?? <span className="italic text-muted-foreground">None</span>}</dd></div>
          <div className="px-4 py-2.5"><dt className="text-xs text-muted-foreground">Meta description</dt><dd className="mt-0.5 text-foreground">{current.description ?? <span className="italic text-muted-foreground">None</span>}</dd></div>
        </dl>
      </Panel>
    </div>
  )
}

// ── Content brief ─────────────────────────────────────────────
function briefMarkdown(keyword: string, b: z.infer<typeof ContentBrief>): string {
  return [
    `# Content brief: ${keyword}`,
    '',
    `**Search intent:** ${b.searchIntent} — ${b.intentExplained}`,
    `**Audience:** ${b.audience}`,
    `**Suggested title:** ${b.suggestedTitle}`,
    `**Meta description:** ${b.suggestedMetaDescription}`,
    `**Angle:** ${b.angle}`,
    `**Length:** ${b.lengthGuidance}`,
    '',
    '## Outline',
    ...b.outline.flatMap((s) => [`### ${s.heading}`, ...s.points.map((p) => `- ${p}`), ...s.subheadings.map((h) => `- (H3) ${h}`), '']),
    '## Questions to answer',
    ...b.questions.map((q) => `- ${q}`),
    '',
    '## Terms to cover',
    b.entities.join(', '),
    '',
    '## Show experience and trust',
    ...b.eeatTips.map((t) => `- ${t}`),
  ].join('\n')
}

export function ContentBriefVisual({ data }: { data: Data }) {
  const keyword = data.keyword as string
  const b = data.brief as z.infer<typeof ContentBrief>
  return (
    <AiPanel id="brief-heading" title="Content brief" note="Written by AI from general knowledge of the topic. It doesn’t include live search data; check facts and add your own experience when writing.">
      <div className="text-sm text-foreground">
        <div className="mb-4 flex justify-end"><CopyButton text={briefMarkdown(keyword, b)} label="Copy as Markdown" /></div>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[9rem_1fr]">
          <dt className="text-muted-foreground">Search intent</dt><dd><span className="font-medium capitalize">{b.searchIntent}</span> — {b.intentExplained}</dd>
          <dt className="text-muted-foreground">Audience</dt><dd>{b.audience}</dd>
          <dt className="text-muted-foreground">Title</dt><dd className="flex items-start justify-between gap-3"><span>{b.suggestedTitle}</span><CopyButton text={b.suggestedTitle} /></dd>
          <dt className="text-muted-foreground">Meta description</dt><dd className="flex items-start justify-between gap-3"><span>{b.suggestedMetaDescription}</span><CopyButton text={b.suggestedMetaDescription} /></dd>
          <dt className="text-muted-foreground">Angle</dt><dd>{b.angle}</dd>
          <dt className="text-muted-foreground">Length</dt><dd>{b.lengthGuidance}</dd>
        </dl>
        <Sub>Outline</Sub>
        <ol className="space-y-3">
          {b.outline.map((s, i) => (
            <li key={s.heading} className="flex gap-3">
              <span className="w-6 shrink-0 text-right tabular-nums text-muted-foreground">{i + 1}.</span>
              <div>
                <p className="font-medium">{s.heading}</p>
                {s.points.length > 0 && <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground marker:text-muted-foreground">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>}
                {s.subheadings.length > 0 && <p className="mt-1 text-xs text-muted-foreground">Subsections: {s.subheadings.join(' · ')}</p>}
              </div>
            </li>
          ))}
        </ol>
        {b.questions.length > 0 && (<><Sub>Questions to answer</Sub><List items={b.questions} /></>)}
        {b.entities.length > 0 && (<><Sub>Terms and concepts to cover</Sub><p className="text-muted-foreground">{b.entities.join(' · ')}</p></>)}
        {b.eeatTips.length > 0 && (<><Sub>Show experience and trust</Sub><List items={b.eeatTips} /></>)}
      </div>
    </AiPanel>
  )
}

// ── Competitor comparison ─────────────────────────────────────
const ROWS: [keyof PageMetrics, string][] = [
  ['words', 'Words'], ['h2', 'H2 sections'], ['h3', 'H3 subsections'], ['images', 'Images'], ['tables', 'Tables'], ['lists', 'Lists'],
  ['questionHeadings', 'Question headings'], ['internalLinks', 'Internal links'], ['externalLinks', 'External links'], ['readingEase', 'Reading ease'], ['responseMs', 'Server response (ms)'],
]

function Outline({ headings }: { headings: Heading[] }) {
  return (
    <ol className="space-y-1 text-sm">
      {headings.slice(0, 40).map((h, i) => (
        <li key={i} className={h.level === 1 ? 'font-medium text-foreground' : h.level === 2 ? 'text-foreground' : 'pl-4 text-muted-foreground'}>{h.text || '(empty)'}</li>
      ))}
    </ol>
  )
}

export function CompareVisual({ data }: { data: Data }) {
  const you = data.you as PageMetrics
  const them = data.them as PageMetrics
  const outlines = data.outlines as { you: Heading[]; them: Heading[] }
  const ai = data.ai as Ai<'review', z.infer<typeof CompetitorReview>>
  const r = ai.review
  const fmt = (v: unknown) => (typeof v === 'number' ? v.toLocaleString() : v === null ? '—' : String(v))
  return (
    <div className="space-y-8">
      <AiPanel id="compare-ai-heading" title="How to beat their page" unavailable={ai.unavailable}>
        {r ? (
          <div className="text-sm text-foreground">
            <p className="leading-relaxed">{r.summary}</p>
            {r.recommendations.length > 0 && (
              <>
                <Sub>What to change</Sub>
                <ol className="list-decimal space-y-1.5 pl-5 marker:text-muted-foreground">{r.recommendations.map((x) => <li key={x.title}><span className="font-medium">{x.title}.</span> <span className="text-muted-foreground">{x.detail}</span></li>)}</ol>
              </>
            )}
            {r.theyCoverYouDont.length > 0 && (
              <>
                <Sub>They cover, you don’t</Sub>
                <ul className="space-y-1">{r.theyCoverYouDont.map((x) => <li key={x.topic}><span className="font-medium">{x.topic}</span> <span className="text-muted-foreground">— {x.detail}</span></li>)}</ul>
              </>
            )}
            {r.yourAdvantages.length > 0 && (<><Sub>Your advantages</Sub><List items={r.yourAdvantages} /></>)}
          </div>
        ) : null}
      </AiPanel>
      <Panel id="metrics-heading" title="Side by side">
        <div className={tableWrap}>
          <table className={tableClass}>
            <thead className="border-b border-border">
              <tr>
                <th scope="col" className={thClass}>Measure</th>
                <th scope="col" className={`${thClass} text-right`}>Your page</th>
                <th scope="col" className={`${thClass} text-right`}>Their page</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ROWS.map(([k, label]) => (
                <tr key={k}>
                  <th scope="row" className={`${tdClass} text-left font-medium text-foreground`}>{label}</th>
                  <td className={`${tdClass} text-right tabular-nums text-foreground`}>{fmt(you[k])}</td>
                  <td className={`${tdClass} text-right tabular-nums text-foreground`}>{fmt(them[k])}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" className={`${tdClass} text-left font-medium text-foreground`}>Structured data</th>
                <td className={`${tdClass} text-right text-foreground`}>{you.schemaTypes.join(', ') || '—'}</td>
                <td className={`${tdClass} text-right text-foreground`}>{them.schemaTypes.join(', ') || '—'}</td>
              </tr>
              <tr>
                <th scope="row" className={`${tdClass} text-left font-medium text-foreground`}>Author and date</th>
                <td className={`${tdClass} text-right text-foreground`}>{[you.author && 'author', you.dated && 'date'].filter(Boolean).join(', ') || '—'}</td>
                <td className={`${tdClass} text-right text-foreground`}>{[them.author && 'author', them.dated && 'date'].filter(Boolean).join(', ') || '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel id="outlines-heading" title="Outlines">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-4"><p className="mb-2 truncate text-xs text-muted-foreground">Yours · {shortUrl(you.url)}</p><Outline headings={outlines.you} /></div>
          <div className="rounded-lg border border-border bg-card p-4"><p className="mb-2 truncate text-xs text-muted-foreground">Theirs · {shortUrl(them.url)}</p><Outline headings={outlines.them} /></div>
        </div>
      </Panel>
    </div>
  )
}

// ── AdSense readiness ─────────────────────────────────────────
const READINESS = {
  ready: { tone: 'ok' as const, title: 'No blocking problems found', text: 'Nothing we checked would obviously stop approval. Google makes the final decision based on its own review.' },
  almost: { tone: 'warn' as const, title: 'Almost ready', text: 'No critical problems, but several warnings are worth fixing before you apply.' },
  'not-ready': { tone: 'bad' as const, title: 'Not ready to apply yet', text: 'Fix the critical problems below first; they are common reasons for rejection.' },
}

export function AdsenseVisual({ data }: { data: Data }) {
  const readiness = READINESS[data.readiness as keyof typeof READINESS]
  const required = data.required as { key: string; label: string; url: string | null; status: number | null; words: number | null }[]
  const ads = data.adsTxt as { status: number | null; googleLines: number }
  const ai = data.ai as Ai<'review', z.infer<typeof AdsenseReview>>
  const r = ai.review
  return (
    <div className="space-y-8">
      <Verdict tone={readiness.tone} title={readiness.title}>{readiness.text}</Verdict>
      <StatStrip
        stats={[
          { label: 'Pages checked', value: data.pagesChecked as number },
          { label: 'URLs in sitemap', value: (data.sitemapUrls as number).toLocaleString() },
          { label: 'ads.txt', value: <span className="text-sm font-medium">{ads.status === 200 ? (ads.googleLines ? 'Has Google line' : 'No Google line') : 'Not found'}</span> },
        ]}
      />
      <Panel id="required-heading" title="Required pages">
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {required.map((p) => {
            const ok = p.url && p.status !== null && p.status > 0 && p.status < 400
            return (
              <li key={p.key} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block text-foreground">{p.label}</span>
                  {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs text-primary hover:underline">{shortUrl(p.url)}</a>}
                </span>
                <Status tone={ok ? 'ok' : p.key === 'terms' ? 'muted' : 'bad'}>{ok ? `Found${p.words ? ` · ${p.words} words` : ''}` : p.url ? 'Broken' : 'Not found'}</Status>
              </li>
            )
          })}
        </ul>
      </Panel>
      <AiPanel id="adsense-ai-heading" title="Reviewer’s view" unavailable={ai.unavailable} note="An AI review of content samples from your site against AdSense policies. It can’t see everything and isn’t a guarantee; Google makes the final decision.">
        {r ? (
          <div className="text-sm text-foreground">
            <p className="leading-relaxed">{r.summary}</p>
            <Sub>Policy risks</Sub>
            {r.policyRisks.length ? (
              <ul className="space-y-2">
                {r.policyRisks.map((x) => (
                  <li key={x.topic + x.page}>
                    <Status tone={x.level === 'likely' ? 'bad' : 'warn'}>{x.level === 'likely' ? 'Likely' : 'Possible'}</Status>
                    <span className="ml-2 font-medium">{x.topic}</span> <span className="text-muted-foreground">on {x.page} — {x.evidence}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">None spotted in the pages reviewed.</p>
            )}
            {r.qualityConcerns.length > 0 && (<><Sub>Content concerns</Sub><List items={r.qualityConcerns} /></>)}
            {r.nextSteps.length > 0 && (<><Sub>Before you apply</Sub><ol className="list-decimal space-y-1 pl-5 marker:text-muted-foreground">{r.nextSteps.map((s) => <li key={s}>{s}</li>)}</ol></>)}
          </div>
        ) : null}
      </AiPanel>
    </div>
  )
}
