import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getTool } from '@/lib/seo/registry'
import { hasRunner, runTool } from '@/lib/seo/tools'
import { normalizeUrl } from '@/lib/seo/url'
import { cacheGet, cacheSet, checkLimit, clientIp, hashKey } from '@/lib/seo/store'
import { ScanError, type ToolResult } from '@/lib/seo/types'
import { verifyTurnstile } from '@/lib/seo/turnstile'
import { hasAi } from '@/lib/seo/ai'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Speed tools wait on Google PageSpeed Insights, which can take 30–60 s per device.
export const maxDuration = 120

const CACHE_TTL_SECONDS = 60 * 60

const Body = z.object({
  url: z.string().min(1).max(2048),
  fields: z.record(z.string(), z.string().max(500)).default({}),
  /** Skip the cache (the "Scan again" button). */
  fresh: z.boolean().default(false),
  /** Cloudflare Turnstile token; required for AI tools when Turnstile is configured. */
  turnstileToken: z.string().max(4096).optional(),
})

function error(message: string, status: number, code = 'error') {
  return NextResponse.json({ error: { message, code } }, { status })
}

/** Only our own pages may call the API, so it can't be used as a free scanning backend by other sites. */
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

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const tool = getTool(slug)
  if (!tool || tool.status !== 'live' || !hasRunner(slug)) return error('This tool isn’t available.', 404, 'not_found')
  if (!sameOrigin(req)) return error('Requests must come from this website.', 403, 'forbidden')

  let body: z.infer<typeof Body>
  try {
    body = Body.parse(await req.json())
  } catch {
    return error('The request was not valid. Refresh the page and try again.', 400, 'invalid_request')
  }

  let url: string
  if (tool.inputKind === 'text') {
    // Keyword tools: plain text, no fetching, so no URL rules apply.
    url = body.url.replace(/\s+/g, ' ').trim()
    if (url.length < 2 || url.length > 120) return error('Enter a keyword or topic between 2 and 120 characters.', 400, 'invalid_request')
  } else {
    try {
      url = normalizeUrl(body.url).toString()
    } catch (e) {
      if (e instanceof ScanError) return error(e.message, e.status, e.code)
      throw e
    }
  }
  for (const f of tool.fields ?? []) {
    if (f.required && !body.fields[f.name]?.trim()) return error(`${f.label} is required.`, 400, 'invalid_request')
  }

  const key = `seo:tool:${slug}:${hashKey(url, JSON.stringify(body.fields))}`
  if (!body.fresh) {
    const cached = await cacheGet<ToolResult>(key)
    if (cached) return NextResponse.json({ ...cached, cached: true })
  }

  if (tool.ai && !(await verifyTurnstile(body.turnstileToken, clientIp(req.headers)))) {
    return error('Please complete the quick check that you’re not a robot, then try again.', 403, 'bot_check')
  }

  // The stricter AI limit only applies when AI will actually run.
  const limit = await checkLimit(tool.ai && hasAi() ? 'ai' : 'scan', clientIp(req.headers))
  if (!limit.ok) {
    const hours = Math.max(1, Math.ceil((limit.reset - Date.now()) / 3_600_000))
    return error(`You’ve reached today’s scan limit. Try again in about ${hours} hour${hours === 1 ? '' : 's'}.`, 429, 'rate_limited')
  }

  try {
    const result = await runTool(slug, { url, fields: body.fields })
    await cacheSet(key, result, CACHE_TTL_SECONDS)
    return NextResponse.json(result, { headers: { 'X-RateLimit-Remaining': String(limit.remaining) } })
  } catch (e) {
    if (e instanceof ScanError) return error(e.message, e.status, e.code)
    console.error(`[tools/${slug}] failed for ${url}`, e)
    return error('Something went wrong on our side while scanning. Please try again.', 500, 'internal')
  }
}
