import { z } from 'zod'
import { createJob, progressOf } from '@/lib/seo/audit-job'
import { normalizeUrl } from '@/lib/seo/url'
import { checkLimit, clientIp } from '@/lib/seo/store'
import { verifyTurnstile } from '@/lib/seo/turnstile'
import { json, sameOrigin } from '@/lib/seo/http'
import { ScanError } from '@/lib/seo/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Reading large sitemap indexes can take a while.
export const maxDuration = 120

const Body = z.object({ url: z.string().min(1).max(2048), turnstileToken: z.string().max(4096).optional() })

/** Starts a full-site audit job: reads robots.txt and every sitemap, queues the pages. Crawling happens in /step. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: { message: 'Requests must come from this website.' } }, 403)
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
    const job = await createJob(url)
    return json(progressOf(job))
  } catch (e) {
    console.error('[audit] start failed for', url, e)
    return json({ error: { message: e instanceof ScanError ? e.message : 'The audit couldn’t start. Please try again.' } }, e instanceof ScanError ? e.status : 500)
  }
}
