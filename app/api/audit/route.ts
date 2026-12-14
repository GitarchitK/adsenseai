import { z } from 'zod'
import { createJob, progressOf, setForeground } from '@/lib/seo/audit-job'
import { publish, queueConfigured } from '@/lib/seo/queue'
import { MAX_PAGES } from '@/lib/seo/audit'
import { getCurrentUser, getUserProfile } from '@/lib/auth/session'
import { PASS_MAX_PAGES } from '@/lib/payments/products'
import { paywallActive } from '@/lib/payments/reports'
import { normalizeUrl } from '@/lib/seo/url'
import { StorageError, checkLimit, clientIp, hasRedis, isServerless, storageStatus } from '@/lib/seo/store'
import { verifyTurnstile } from '@/lib/seo/turnstile'
import { AUDIT_STORAGE, json, sameOrigin } from '@/lib/seo/http'
import { ScanError } from '@/lib/seo/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Reading large sitemap indexes can take a while.
export const maxDuration = 120

const Body = z.object({ url: z.string().min(1).max(2048), turnstileToken: z.string().max(4096).optional() })

/**
 * Storage check for the site owner: which store audits use and whether it answers. No secrets.
 * Open /api/audit on a deployment to see it.
 */
export async function GET() {
  const status = await storageStatus()
  const ok = status.storage === 'redis' ? status.reachable : !status.serverless
  return json({ ...status, auditsWork: ok, advice: ok ? null : storageAdvice(status) })
}

function storageAdvice(s: Awaited<ReturnType<typeof storageStatus>>): string {
  const env = s.vercelEnv ? `the ${s.vercelEnv} environment` : 'this deployment'
  if (s.storage === 'redis') return 'Upstash Redis is configured but not answering. Check that the database is active and the token is correct (see error).'
  if (s.nonUpstashUrl)
    return 'This deployment has a redis:// connection string for a non-Upstash Redis, which this app can’t use (it needs Upstash’s REST API). Create an “Upstash for Redis” store in Vercel → Storage instead, or add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN from console.upstash.com, then redeploy.'
  if (s.envNames.length)
    return `Found Redis-related variables (${s.envNames.join(', ')}) but not a usable pair. The app needs UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN or KV_REST_API_URL + KV_REST_API_TOKEN (a shared prefix is fine). Add the missing one, then redeploy.`
  return `No Redis variables are visible to ${env}. In Vercel → Storage, connect the Upstash store to this project with ${s.vercelEnv ?? 'this'} environment ticked (check Settings → Environment Variables), then redeploy: new variables only apply to new deployments.`
}

/** Starts a full-site audit job: reads robots.txt and every sitemap, queues the pages. Crawling happens in /step. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: { message: 'Requests must come from this website.' } }, 403)
  // Without shared storage a serverless deployment loses the job between batches: refuse up front.
  if (isServerless && !hasRedis) {
    console.error('[audit] refused: no Upstash Redis on a serverless deployment')
    return json({ error: { message: 'Full audits aren’t available on this server right now. Please try again later. (Site owner: connect Upstash Redis; /api/audit shows the storage status.)', code: 'storage' } }, 503)
  }
  let url: string
  let token: string | undefined
  try {
    const body = Body.parse(await req.json())
    token = body.turnstileToken
    url = normalizeUrl(body.url).toString()
  } catch (e) {
    return json({ error: { message: e instanceof ScanError ? e.message : 'Enter a website address to audit.' } }, 400)
  }
  if (!(await verifyTurnstile(token, clientIp(req.headers)))) {
    return json({ error: { message: 'Please complete the quick check that you’re not a robot, then try again.' } }, 403)
  }
  const limit = await checkLimit('audit', clientIp(req.headers))
  if (!limit.ok) {
    const hours = Math.max(1, Math.ceil((limit.reset - Date.now()) / 3_600_000))
    return json({ error: { message: `You’ve reached today’s limit for full audits. Try again in about ${hours} hour${hours === 1 ? '' : 's'}, or use the individual tools meanwhile.` } }, 429)
  }
  try {
    // Signed-in audits remember their owner (a pass holder's audit unlocks automatically), and pass
    // holders can audit larger sites.
    const user = await getCurrentUser().catch(() => null)
    const profile = user && paywallActive() ? await getUserProfile(user.uid) : null
    const hasPass = !!profile?.passActiveUntil && new Date(profile.passActiveUntil) > new Date()
    let job = await createJob(url, { ownerUid: user?.uid ?? null, maxPages: hasPass ? Math.max(MAX_PAGES, PASS_MAX_PAGES) : MAX_PAGES, background: queueConfigured() })
    if (job.background) {
      try {
        await publish({ jobId: job.id })
      } catch (err) {
        // Queue unreachable: let the browser drive the batches instead.
        console.error('[audit] queue publish failed', err)
        job = await setForeground(job)
      }
    }
    return json(progressOf(job))
  } catch (e) {
    console.error('[audit] start failed for', url, e)
    if (e instanceof StorageError) return json({ error: { message: AUDIT_STORAGE, code: 'storage' } }, 503)
    return json({ error: { message: e instanceof ScanError ? e.message : 'The audit couldn’t start. Please try again.' } }, e instanceof ScanError ? e.status : 500)
  }
}
