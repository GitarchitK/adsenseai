/**
 * Resumable full-site audit. A job crawls in ~40-second batches (each one an API call), storing compact
 * per-page records between batches, so it can scan every sitemap URL (up to MAX_PAGES) within serverless
 * time limits. The final step runs site-wide analysis, homepage checks, speed and the AI plan.
 *
 * State lives in the shared store (Upstash Redis in production). Without Redis it only works while
 * every batch reaches the same server instance, e.g. local development.
 */
import { createHash, randomUUID } from 'node:crypto'
import { fetchHtml } from './fetcher'
import { parsePage } from './parser'
import { crawlKey, shouldCrawl } from './crawler'
import { crawlDelayFor, fetchRobots, parseRobots, type RobotsFile } from './robots'
import { normalizeUrl } from './url'
import { checkUrls } from './net'
import { runPsi } from './psi'
import { StorageError, cacheDel, cacheGet, cacheSet, cacheSetNX, cacheSetStrict } from './store'
import { simhash } from './simhash'
import { pageExtras } from './checks/advanced'
import { buildAdvanced } from './advanced'
import { check } from './checks/helpers'
import { robotsChecks } from './checks/robots'
import { sitemapChecks } from './checks/sitemap'
import { redirectChecks } from './checks/redirects'
import { securityChecks } from './checks/security'
import { aiVisibilityChecks } from './checks/ai-visibility'
import { mobileChecks, speedChecks } from './checks/performance'
import { analyzeSite } from './checks/site'
import { discoverSitemaps, chain, statusAs, fetchLlmsTxt, AI_SEARCH_UA, wwwAlternate } from './tools/site-tools'
import { aggregate, pageChecks, summarize, MAX_PAGES, REPORT_TTL, type AuditReport } from './audit'
import { bySeverity, countBySeverity, overallScore, prioritize, scoreByCategory, scoreResults } from './scoring'
import { tryAi } from './ai'
import { auditPlan } from './ai-features'
import { ScanError, type CheckResult, type PageSnapshot } from './types'
import type { AuditJob, AuditProgress, PageRecord, PageRow, QueueItem, Template } from './audit-types'

const JOB_TTL = 2 * 24 * 60 * 60
const STEP_BUDGET_MS = 40_000
const SITEMAP_CHUNK = 5000
const RECORDS_PER_CHUNK = 50
const USER_AGENT_TOKEN = 'AdSenseCheckerBot'

const jobKey = (id: string) => `seo:audit-job:${id}`
const pagesKey = (id: string, n: number) => `seo:audit-job:${id}:pages:${n}`
const sitemapKey = (id: string, n: number) => `seo:audit-job:${id}:sitemap:${n}`
const lockKey = (id: string) => `seo:audit-job:${id}:lock`

const now = () => new Date().toISOString()
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function robotsFile(job: AuditJob): RobotsFile {
  return { ...job.robots, parsed: parseRobots(job.robots.text) }
}

export async function getJob(id: string): Promise<AuditJob | null> {
  if (!/^[a-f0-9]{16}$/.test(id)) return null
  return cacheGet<AuditJob>(jobKey(id))
}

/** Progress must never be lost silently: a failed write stops the batch with a clear error. */
async function saveJob(job: AuditJob) {
  job.updatedAt = now()
  await cacheSetStrict(jobKey(job.id), job, JOB_TTL)
}

/**
 * The job remembers every URL it has queued so pages aren't crawled twice. Short hashes keep that list
 * small (about 12 bytes a URL instead of ~80), so the job stays well inside Redis request limits.
 */
const seenKey = (crawlKeyValue: string) => createHash('sha1').update(crawlKeyValue).digest('base64url').slice(0, 11)

export function progressOf(job: AuditJob): AuditProgress {
  const totalMs = job.batches.reduce((n, b) => n + b.ms, 0)
  const totalPages = job.batches.reduce((n, b) => n + b.pages, 0)
  const target = Math.min(job.maxPages, job.pagesDone + job.queue.length)
  const remaining = Math.max(0, target - job.pagesDone)
  return {
    id: job.id,
    status: job.status,
    pagesDone: job.pagesDone,
    target,
    queued: job.queue.length,
    errors: job.errors,
    rateLimited: job.rateLimited,
    sitemapUrls: job.sitemap.urls,
    lastUrl: job.lastUrl,
    // Remaining pages at the measured rate, plus roughly a minute for the final analysis.
    etaSeconds: totalPages ? Math.round((remaining * totalMs) / totalPages / 1000) + 60 : null,
    reportId: job.reportId,
    background: job.background,
    error: job.error,
  }
}

// ── Start ─────────────────────────────────────────────────────
export async function createJob(input: string, opts: { ownerUid?: string | null; maxPages?: number; siteId?: string; background?: boolean } = {}): Promise<AuditJob> {
  const maxPages = opts.maxPages ?? MAX_PAGES
  const start = normalizeUrl(input)
  const home = new URL('/', start).toString()
  const robots = await fetchRobots(home)
  const discovery = await discoverSitemaps(new URL(home), robots, { maxChildren: 50, perIndex: 50, stopAfterUrls: maxPages * 3, budgetMs: 45_000 })

  // Sitemap-level findings once, up front. Per-URL quality comes from crawling every entry later.
  const siteResults: CheckResult[] = [
    ...robotsChecks(robots, home, 'Googlebot').filter((r) => r.id !== 'robots.test'),
    ...sitemapChecks({ site: discovery.site, maps: discovery.all, foundVia: discovery.foundVia, robotsListed: discovery.robotsListed, pageUrls: discovery.pageUrls, sampled: [] }),
  ]

  // Politeness: honour Crawl-delay (capped at 10 s); otherwise six requests at a time.
  const delay = crawlDelayFor(robots.parsed, USER_AGENT_TOKEN)
  const delayMs = delay && delay >= 0.5 ? Math.min(delay, 10) * 1000 : 0

  const seen = new Set<string>([seenKey(crawlKey(home))])
  const queue: QueueItem[] = [{ url: home, source: 'start' }]
  const sitemapKeys: string[] = []
  for (const u of discovery.distinctUrls) {
    const k = crawlKey(u)
    sitemapKeys.push(k)
    if (seen.has(seenKey(k)) || !shouldCrawl(u, home, robots)) continue
    seen.add(seenKey(k))
    if (queue.length < maxPages * 1.5) queue.push({ url: u, source: 'sitemap' })
  }

  const id = randomUUID().replace(/-/g, '').slice(0, 16)
  const chunks = Math.ceil(sitemapKeys.length / SITEMAP_CHUNK)
  for (let n = 0; n < chunks; n++) await cacheSetStrict(sitemapKey(id, n), sitemapKeys.slice(n * SITEMAP_CHUNK, (n + 1) * SITEMAP_CHUNK), JOB_TTL)

  const job: AuditJob = {
    id,
    status: 'crawling',
    startUrl: start.toString(),
    home,
    createdAt: now(),
    updatedAt: now(),
    maxPages,
    ownerUid: opts.ownerUid ?? null,
    siteId: opts.siteId ?? null,
    background: !!opts.background,
    robots: { url: robots.url, status: robots.status, mode: robots.mode, text: robots.text, bytes: robots.bytes },
    siteResults,
    sitemap: { urls: sitemapKeys.length, chunks, files: discovery.all.length, truncated: discovery.childSitemapsTotal > discovery.childSitemapsChecked },
    queue,
    seen: [...seen],
    chunks: 0,
    pagesDone: 0,
    errors: 0,
    rateLimited: 0,
    concurrency: delayMs ? 1 : 6,
    delayMs,
    backoffUntil: 0,
    templates: {},
    batches: [],
    lastUrl: null,
  }
  await saveJob(job)
  // Read it back: if the store doesn't keep what we wrote, say so now rather than one batch later.
  if (!(await getJob(id))) throw new StorageError('The audit couldn’t be saved on the server.')
  return job
}

/** Hands a queued job back to the browser to drive. */
export async function setForeground(job: AuditJob): Promise<AuditJob> {
  job.background = false
  await saveJob(job)
  return job
}

// ── One page ──────────────────────────────────────────────────
function noindexOf(p: PageSnapshot): boolean {
  return /\bnoindex\b|\bnone\b/i.test([p.metaRobots, p.headers['x-robots-tag']].filter(Boolean).join(','))
}

function compact(job: AuditJob, results: CheckResult[]): Pick<PageRecord, 'fails' | 'passes' | 'score'> {
  const fails: PageRecord['fails'] = []
  const passes: string[] = []
  for (const r of results) {
    const { severity, title, found, pages, ...rest } = r
    void pages
    const t = job.templates[r.id]
    if (!t) job.templates[r.id] = { ...rest, passTitle: severity === 'passed' ? title : '' }
    else if (severity === 'passed' && !t.passTitle) t.passTitle = title
    if (severity === 'passed') passes.push(r.id)
    else fails.push([r.id, severity, title, found ? found.slice(0, 300) : undefined])
  }
  return { fails, passes, score: scoreResults(results) }
}

async function crawlOne(job: AuditJob, item: QueueItem, robots: RobotsFile, seen: Set<string>): Promise<PageRecord | 'retry' | null> {
  try {
    const res = await fetchHtml(item.url, { timeoutMs: 12_000, maxBytes: 3 * 1024 * 1024 })
    const p = parsePage(res)
    const outlinks = new Set<string>()
    for (const l of p.links) {
      if (!l.url || !l.internal || l.rel.includes('nofollow')) continue
      const k = crawlKey(l.url)
      outlinks.add(k)
      // Discover pages not in the sitemap, within limits.
      if (!seen.has(seenKey(k)) && job.queue.length < job.maxPages * 1.5 && shouldCrawl(l.url, job.home, robots)) {
        seen.add(seenKey(k))
        job.queue.push({ url: l.url, source: 'link' })
      }
    }
    return {
      url: res.requestedUrl,
      finalUrl: res.finalUrl,
      firstStatus: res.hops[0]?.status ?? res.status,
      status: res.status,
      source: item.source,
      title: p.title,
      h1: p.headings.find((h) => h.level === 1)?.text ?? null,
      description: p.metaDescription,
      canonical: p.canonical ? crawlKey(p.canonical) : null,
      noindex: noindexOf(p),
      words: p.mainWordCount,
      simhash: p.mainWordCount >= 50 ? simhash(p.mainText) : null,
      timeMs: res.timeMs,
      bytes: res.bytes,
      outlinks: [...outlinks].slice(0, 500),
      x: res.status < 400 ? pageExtras(p) : undefined,
      ...compact(job, res.status < 400 ? pageChecks(p, robots) : []),
    }
  } catch (e) {
    const err = e as ScanError
    if (err instanceof ScanError && err.code === 'not_html') return null
    // Rate limited: slow down and try this page again later.
    if (/limiting automated requests|HTTP 429/i.test(err.message ?? '') && !item.retried) {
      job.rateLimited++
      job.concurrency = Math.max(1, Math.floor(job.concurrency / 2))
      job.backoffUntil = Date.now() + 15_000
      job.queue.push({ ...item, retried: true })
      return 'retry'
    }
    return {
      url: item.url, finalUrl: item.url, firstStatus: 0, status: 0, error: (err.message ?? 'Failed').slice(0, 200), source: item.source,
      title: null, h1: null, description: null, canonical: null, noindex: false, words: 0, simhash: null, timeMs: 0, bytes: 0, outlinks: [], score: 0, fails: [], passes: [],
    }
  }
}

// ── Step ──────────────────────────────────────────────────────
/** Crawls for up to ~40 seconds. Safe to call repeatedly; concurrent calls for one job are ignored. */
export async function runStep(id: string): Promise<AuditProgress | null> {
  const job0 = await getJob(id)
  if (!job0) return null
  if (job0.status !== 'crawling') return progressOf(job0)
  if (!(await cacheSetNX(lockKey(id), 1, 90))) return { ...progressOf(job0), busy: true }

  try {
    const job = (await getJob(id))!
    const robots = robotsFile(job)
    const seen = new Set(job.seen)
    const finals = new Set<string>()
    const records: PageRecord[] = []
    const started = Date.now()
    let inFlight = 0

    const worker = async () => {
      while (Date.now() - started < STEP_BUDGET_MS && job.pagesDone + inFlight < job.maxPages) {
        if (Date.now() < job.backoffUntil) {
          await sleep(Math.min(1000, job.backoffUntil - Date.now()))
          continue
        }
        const item = job.queue.shift()
        if (!item) {
          if (inFlight === 0) return
          await sleep(150)
          continue
        }
        inFlight++
        try {
          const rec = await crawlOne(job, item, robots, seen)
          if (rec && rec !== 'retry') {
            // A redirect to a page already scanned in this batch adds nothing new.
            const fk = crawlKey(rec.finalUrl)
            if (rec.firstStatus >= 300 && rec.firstStatus < 400 && finals.has(fk)) {
              records.push({ ...rec, fails: [], passes: [], outlinks: [] })
            } else {
              finals.add(fk)
              records.push(rec)
            }
            job.pagesDone++
            if (rec.error || rec.status >= 400) job.errors++
            job.lastUrl = rec.url
          }
        } finally {
          inFlight--
        }
        if (job.delayMs) await sleep(job.delayMs)
      }
    }

    // Concurrency can drop mid-batch after a 429; workers beyond it simply finish early.
    await Promise.all(Array.from({ length: job.concurrency }, (_, i) => (i === 0 ? worker() : sleep(i * 120).then(worker))))

    if (records.length) {
      // Small chunks keep each write inside Redis request limits.
      for (let i = 0; i < records.length; i += RECORDS_PER_CHUNK) {
        await cacheSetStrict(pagesKey(id, job.chunks), records.slice(i, i + RECORDS_PER_CHUNK), JOB_TTL)
        job.chunks++
      }
      job.batches.push({ pages: records.length, ms: Date.now() - started })
    }
    job.seen = [...seen].slice(0, job.maxPages * 20)
    if (!job.queue.length || job.pagesDone >= job.maxPages) job.status = 'finalizing'
    await saveJob(job)
    return progressOf(job)
  } finally {
    await cacheDel(lockKey(id))
  }
}

// ── Finish ────────────────────────────────────────────────────
function expand(job: AuditJob, r: PageRecord): CheckResult[] {
  const out: CheckResult[] = []
  for (const [id, severity, title, found] of r.fails) {
    const t = job.templates[id]
    if (t) out.push({ ...stripTemplate(t), severity, title, found })
  }
  for (const id of r.passes) {
    const t = job.templates[id]
    if (t) out.push({ ...stripTemplate(t), severity: 'passed', title: t.passTitle || t.label || id })
  }
  return out
}

function slimPsi(p: NonNullable<Awaited<ReturnType<typeof runPsi>>>): AuditReport['speed'] {
  const { screenshot, requests, otherAudits, ...rest } = p
  void screenshot
  void requests
  void otherAudits
  return rest
}

function stripTemplate(t: Template): Omit<CheckResult, 'severity' | 'title'> {
  const { passTitle, ...rest } = t
  void passTitle
  return rest
}

/** Site-wide analysis and the report. Also callable early, to finish with the pages scanned so far. */
export async function finishJob(id: string): Promise<AuditProgress | null> {
  const job0 = await getJob(id)
  if (!job0) return null
  if (job0.status === 'done' || job0.status === 'error') return progressOf(job0)
  if (!(await cacheSetNX(lockKey(id), 1, 300))) return { ...progressOf(job0), busy: true }
  const job = (await getJob(id))!
  job.status = 'finalizing'
  await saveJob(job)
  const started = Date.now()

  try {
    const robots = robotsFile(job)
    const records: PageRecord[] = []
    for (let n = 0; n < job.chunks; n++) records.push(...((await cacheGet<PageRecord[]>(pagesKey(id, n))) ?? []))
    if (!records.some((r) => !r.error && r.status < 400)) throw new Error(records[0]?.error ?? 'We couldn’t load any pages from this site.')

    const sitemapKeys = new Set<string>()
    for (let n = 0; n < job.sitemap.chunks; n++) for (const k of (await cacheGet<string[]>(sitemapKey(id, n))) ?? []) sitemapKeys.add(k)

    // Speed test first: it runs on Google's servers while we do the rest.
    const speedP = runPsi(job.home, 'mobile').catch((e) => e as Error)

    const homeSnap = parsePage(await fetchHtml(job.home, { timeoutMs: 12_000 }))
    const host = new URL(homeSnap.finalUrl).hostname
    const alt = wwwAlternate(host)
    const variants = [`http://${host}/`, ...(alt ? [`https://${alt}/`] : [])].filter((v) => v !== homeSnap.finalUrl)

    // Broken internal links: targets we scanned and found broken, plus up to 80 linked URLs we never reached.
    const status = new Map<string, number>()
    for (const r of records) {
      status.set(crawlKey(r.url), r.error && !r.status ? 0 : r.status)
      status.set(crawlKey(r.finalUrl), r.error && !r.status ? 0 : r.status)
    }
    const linkedFrom = new Map<string, Set<string>>()
    for (const r of records) for (const t of r.outlinks) {
      if (!linkedFrom.has(t)) linkedFrom.set(t, new Set())
      linkedFrom.get(t)!.add(r.finalUrl)
    }
    const unknown = [...linkedFrom.keys()].filter((k) => !status.has(k)).slice(0, 80)
    const [chains, botStatus, llmsTxt, linkStatuses] = await Promise.all([
      Promise.all([chain(job.home, true), ...variants.map((v) => chain(v, false))]),
      statusAs(homeSnap.finalUrl, AI_SEARCH_UA),
      fetchLlmsTxt(homeSnap.finalUrl),
      checkUrls(unknown, { concurrency: 6, deadlineMs: 25_000 }),
    ])
    for (const s of linkStatuses) status.set(crawlKey(s.url), s.outcome === 'broken' ? s.status || 404 : s.outcome === 'unverified' ? 0 : s.status)

    // Complete = the queue ran out before the page limit (not stopped early or capped).
    const complete = job.queue.length === 0 && job.pagesDone < job.maxPages
    const analysis = analyzeSite(records, { home: job.home, sitemapKeys, sitemapTruncated: job.sitemap.truncated, hasSitemap: job.sitemap.urls > 0, complete })

    // One entry per final page: the same page can be reached through several URLs (redirects) across batches.
    const scanned = [...new Map(records.filter((r) => r.fails.length || r.passes.length).map((r) => [crawlKey(r.finalUrl), r])).values()]
    const perPage = scanned.map((r) => ({ url: r.finalUrl, results: expand(job, r) }))
    const brokenLinks = [...linkedFrom].filter(([k]) => (status.get(k) ?? 0) >= 400)
    const c = check({ id: 'site.broken-internal', category: 'technical', impact: 'critical', effort: 'quick', label: 'Broken internal links', why: 'Broken links to your own pages send visitors and crawlers to dead ends.' })
    const path = (u: string) => {
      try {
        const x = new URL(u)
        return x.pathname + x.search
      } catch {
        return u
      }
    }

    const advancedP = buildAdvanced(records, homeSnap.finalUrl, robots)
    const speedRes = await speedP
    const psi = speedRes instanceof Error ? null : speedRes
    const site: CheckResult[] = [
      ...job.siteResults,
      ...redirectChecks(chains),
      ...securityChecks(homeSnap).filter((r) => r.id !== 'security.mixed-content'),
      // Site-level AI access checks from the homepage; per-page ones come from pageChecks.
      ...aiVisibilityChecks({ page: homeSnap, robots, botStatus, llmsTxt }).filter((r) => !['ai.html-content', 'ai.structure', 'ai.byline', 'ai.schema'].includes(r.id)),
      ...analysis.results,
      brokenLinks.length
        ? c.fail(`${brokenLinks.length} broken internal link${brokenLinks.length === 1 ? '' : 's'}`, {
            found: brokenLinks.slice(0, 15).map(([k, from]) => `${path(k)} (HTTP ${status.get(k)}) — linked from ${[...from].slice(0, 2).map(path).join(', ')}${from.size > 2 ? ` and ${from.size - 2} more` : ''}`).join('\n'),
            fix: 'Fix or remove these links, or restore the pages. If a page moved, 301-redirect the old address.',
          })
        : c.pass('No broken internal links found'),
      ...(psi ? [...speedChecks(psi), ...mobileChecks(homeSnap, psi).filter((r) => r.id !== 'mobile.viewport' && r.id !== 'mobile.speed')] : []),
    ]

    const results = [...aggregate(perPage), ...site].sort(bySeverity)
    const categories = scoreByCategory(results)
    const score = overallScore(categories)
    const counts = countBySeverity(results)
    const top = prioritize(results).slice(0, 10)

    const pages: PageRow[] = records.map((r) => {
      const fk = crawlKey(r.finalUrl)
      const failed = r.fails
      return {
        url: r.url,
        status: r.firstStatus >= 300 && r.firstStatus < 400 ? r.firstStatus : r.status,
        score: r.error || r.status >= 400 || !(r.fails.length || r.passes.length) ? null : r.score,
        title: r.title,
        words: r.words,
        critical: failed.filter((f) => f[1] === 'critical').length,
        warnings: failed.filter((f) => f[1] === 'warning').length,
        error: r.error,
        depth: analysis.depth.get(fk) ?? null,
        inlinks: analysis.inlinks.get(fk) ?? 0,
        timeMs: r.timeMs,
        inSitemap: sitemapKeys.has(crawlKey(r.url)) || sitemapKeys.has(fk),
        noindex: r.noindex,
        redirectTo: r.finalUrl !== r.url && r.firstStatus >= 300 && r.firstStatus < 400 ? r.finalUrl : null,
        canonicalised: !!r.canonical && r.canonical !== fk,
      }
    })

    const report: AuditReport = {
      id: job.id,
      version: 2,
      site: new URL(homeSnap.finalUrl).origin,
      startUrl: job.startUrl,
      platform: homeSnap.platform,
      createdAt: now(),
      score,
      categories,
      counts,
      results,
      top,
      pages,
      summary: '',
      speed: psi ? slimPsi(psi) : null,
      speedError: speedRes instanceof Error ? speedRes.message : null,
      ai: null,
      aiUnavailable: null,
      structure: analysis.structure,
      advanced: await advancedP,
      limits: {
        maxPages: job.maxPages,
        reachedLimit: job.pagesDone >= job.maxPages,
        sitemapUrls: job.sitemap.urls,
        durationSeconds: Math.round((Date.now() - new Date(job.createdAt).getTime()) / 1000),
      },
    }
    report.summary = summarize(report)

    // With the paywall on, AI text is written only after a report is unlocked (see enrich.ts).
    const { paywallActive } = await import('@/lib/payments/reports')
    const ai = paywallActive() ? { value: null, unavailable: null } : await tryAi(() =>
      auditPlan({
        site: report.site,
        score,
        categories: categories as Record<string, number>,
        pagesChecked: pages.length,
        findings: prioritize(results),
        speed: psi ? `Mobile performance ${psi.scores.performance}; Core Web Vitals ${psi.field.overall ?? 'no real-user data'}` : null,
      }),
    )
    report.ai = ai.value
    report.aiUnavailable = ai.unavailable

    await cacheSetStrict(`seo:report:${report.id}`, report, REPORT_TTL)
    // A pass holder's own audit is unlocked straight away, using one of the pass's audits.
    if (job.ownerUid) {
      try {
        const { unlockWithPass } = await import('@/lib/payments/reports')
        // Scheduled audits of saved sites don't use up the pass's reports.
        await unlockWithPass(job.ownerUid, report.id, { free: !!job.siteId })
      } catch (err) {
        console.error(`[audit] ${id} pass unlock failed`, err)
      }
    }
    job.status = 'done'
    job.reportId = report.id
    job.queue = []
    console.info(`[audit] ${job.id} ${report.site}: ${pages.length} pages, finished in ${Math.round((Date.now() - started) / 1000)} s`)
  } catch (e) {
    console.error(`[audit] ${id} failed`, e)
    job.status = 'error'
    job.error = (e as Error).message || 'The audit failed.'
  } finally {
    await saveJob(job)
    await cacheDel(lockKey(id))
  }
  return progressOf(job)
}
