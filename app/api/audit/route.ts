import { z } from 'zod'
import { runAudit } from '@/lib/seo/audit'
import { normalizeUrl } from '@/lib/seo/url'
import { checkLimit, clientIp } from '@/lib/seo/store'
import { ScanError } from '@/lib/seo/types'
import { verifyTurnstile } from '@/lib/seo/turnstile'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Crawling 25 pages plus Google's speed test can take a couple of minutes.
export const maxDuration = 300

const Body = z.object({ url: z.string().min(1).max(2048), turnstileToken: z.string().max(4096).optional() })

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/**
 * Runs a full-site audit and streams newline-delimited JSON:
 *   {"type":"progress","step":"Scanning pages","done":3,"total":25,"detail":"/blog"}
 *   {"type":"done","id":"…"}  or  {"type":"error","message":"…"}
 */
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

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify(obj) + '\n'))
        } catch {
          // Client went away; keep running so the report is still saved.
        }
      }
      // Keep proxies from closing a quiet connection while Google's speed test runs.
      const ping = setInterval(() => send({ type: 'ping' }), 10_000)
      try {
        const report = await runAudit(url, (p) => send({ type: 'progress', ...p }))
        send({ type: 'done', id: report.id })
      } catch (e) {
        console.error('[audit] failed for', url, e)
        send({ type: 'error', message: e instanceof ScanError || e instanceof Error ? e.message : 'The audit failed. Please try again.' })
      } finally {
        clearInterval(ping)
        try {
          controller.close()
        } catch {}
      }
    },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' },
  })
}
