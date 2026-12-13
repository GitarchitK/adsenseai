/**
 * OpenAI client for the SEO tools. Calls the Responses API directly with strict JSON-schema
 * structured output, validates the reply with zod, caches results, and enforces a daily spending cap.
 *
 * AI never produces scores or measurements: it interprets data the deterministic checks produced,
 * and every caller has a non-AI fallback, so a tool still works when AI is unavailable.
 */
import { z } from 'zod'
import { cacheGet, cacheSet, hashKey } from './store'

export const AI_MODEL = process.env.OPENAI_MODEL || 'gpt-6-luna'
/** "off" sends no reasoning parameter (for non-reasoning models). */
const EFFORT = process.env.OPENAI_REASONING_EFFORT || 'low'
/** USD per 1M tokens, used for the daily budget. Defaults are gpt-6-luna's list prices. */
const PRICE_IN = Number(process.env.OPENAI_PRICE_INPUT_PER_M ?? 0.1)
const PRICE_OUT = Number(process.env.OPENAI_PRICE_OUTPUT_PER_M ?? 0.5)
const DAILY_BUDGET_USD = Number(process.env.AI_DAILY_BUDGET_USD ?? 3)
const CACHE_TTL = 24 * 60 * 60

export const hasAi = () => !!process.env.OPENAI_API_KEY

export class AiUnavailable extends Error {
  constructor(
    message: string,
    public readonly reason: 'not_configured' | 'budget' | 'failed' | 'refused',
  ) {
    super(message)
    this.name = 'AiUnavailable'
  }
}

export const AI_UNAVAILABLE_MESSAGE: Record<AiUnavailable['reason'], string> = {
  not_configured: 'AI analysis isn’t set up on this site yet.',
  budget: 'AI analysis is busy right now. The rest of the report is complete; try the AI part again later.',
  failed: 'The AI analysis couldn’t be completed this time. The rest of the report is complete.',
  refused: 'The AI declined to analyse this page.',
}

// ── Strict JSON schema from zod ───────────────────────────────
/**
 * OpenAI strict mode needs every property listed in `required` and `additionalProperties: false`
 * on every object; nullable fields use a ["type", "null"] union. zod's converter gives us the shape,
 * this makes it strict.
 */
export function strictSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { target: 'draft-2020-12' }) as Record<string, unknown>
  delete json.$schema
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) return node.forEach(visit)
    const n = node as Record<string, unknown>
    if (n.type === 'object' || n.properties) {
      n.additionalProperties = false
      n.required = Object.keys((n.properties as object) ?? {})
    }
    for (const v of Object.values(n)) visit(v)
  }
  visit(json)
  return json
}

// ── Budget ────────────────────────────────────────────────────
const g = globalThis as typeof globalThis & { __seoAiSpend?: { day: string; usd: number } }

function today() {
  return new Date().toISOString().slice(0, 10)
}

async function spentToday(): Promise<number> {
  const day = today()
  const shared = await cacheGet<number>(`seo:ai:spend:${day}`)
  if (shared !== null) return shared
  if (g.__seoAiSpend?.day === day) return g.__seoAiSpend.usd
  return 0
}

async function recordSpend(usd: number) {
  const day = today()
  const total = (await spentToday()) + usd
  g.__seoAiSpend = { day, usd: total }
  await cacheSet(`seo:ai:spend:${day}`, total, 2 * 24 * 60 * 60)
}

export const estimateUsd = (input: number, output: number) => (input * PRICE_IN + output * PRICE_OUT) / 1_000_000

// ── Call ──────────────────────────────────────────────────────
export interface AiRequest<T extends z.ZodType> {
  /** Short snake_case name for the schema and logs. */
  name: string
  system: string
  /** The data to analyse; keep it compact (no raw HTML). */
  user: string
  schema: T
  maxOutputTokens?: number
  /** Identifies equivalent requests for the 24 h cache. */
  cacheKey?: string
}

export interface AiResult<T> {
  data: T
  model: string
  cached: boolean
  usage: { input: number; output: number; usd: number }
}

const ENDPOINT = 'https://api.openai.com/v1/responses'

function extractText(json: any): { text: string | null; refusal: string | null } {
  for (const item of json?.output ?? []) {
    if (item?.type !== 'message') continue
    for (const part of item.content ?? []) {
      if (part?.type === 'output_text' && typeof part.text === 'string') return { text: part.text, refusal: null }
      if (part?.type === 'refusal') return { text: null, refusal: String(part.refusal ?? 'Refused') }
    }
  }
  return { text: null, refusal: null }
}

/**
 * Asks the model for structured output. Retries once on invalid output or transient errors.
 * Throws AiUnavailable (never anything else) so callers can fall back cleanly.
 */
export async function askAi<T extends z.ZodType>(req: AiRequest<T>): Promise<AiResult<z.infer<T>>> {
  if (!hasAi()) throw new AiUnavailable(AI_UNAVAILABLE_MESSAGE.not_configured, 'not_configured')

  const key = `seo:ai:${req.name}:${hashKey(AI_MODEL, req.cacheKey ?? req.system + req.user)}`
  const hit = await cacheGet<AiResult<z.infer<T>>>(key)
  if (hit) return { ...hit, cached: true }

  if ((await spentToday()) >= DAILY_BUDGET_USD) {
    console.warn(`[ai] daily budget of $${DAILY_BUDGET_USD} reached`)
    throw new AiUnavailable(AI_UNAVAILABLE_MESSAGE.budget, 'budget')
  }

  const body: Record<string, unknown> = {
    model: AI_MODEL,
    input: [
      { role: 'system', content: req.system },
      { role: 'user', content: req.user },
    ],
    text: { format: { type: 'json_schema', name: req.name, schema: strictSchema(req.schema), strict: true } },
    max_output_tokens: req.maxOutputTokens ?? 2000,
    store: false,
  }
  if (EFFORT !== 'off') body.reasoning = { effort: EFFORT }

  let lastError = ''
  for (let attempt = 0; attempt < 2; attempt++) {
    let res: Response
    try {
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60_000),
      })
    } catch (e) {
      lastError = (e as Error).message
      continue
    }
    const json: any = await res.json().catch(() => null)
    const input = Number(json?.usage?.input_tokens ?? 0)
    const output = Number(json?.usage?.output_tokens ?? 0)
    const usd = estimateUsd(input, output)
    if (input || output) await recordSpend(usd)

    if (!res.ok) {
      lastError = `HTTP ${res.status}: ${json?.error?.message ?? ''}`
      // 4xx other than rate limits won't succeed on retry (bad key, bad model, bad schema).
      if (res.status >= 400 && res.status < 500 && res.status !== 429) break
      continue
    }
    const { text, refusal } = extractText(json)
    if (refusal) throw new AiUnavailable(AI_UNAVAILABLE_MESSAGE.refused, 'refused')
    if (!text) {
      lastError = `No output (status ${json?.status}, ${json?.incomplete_details?.reason ?? 'no reason'})`
      // Ran out of tokens: give it more room on the retry.
      if (json?.incomplete_details?.reason === 'max_output_tokens') body.max_output_tokens = Number(body.max_output_tokens) * 2
      continue
    }
    try {
      const data = req.schema.parse(JSON.parse(text))
      const result: AiResult<z.infer<T>> = { data, model: String(json?.model ?? AI_MODEL), cached: false, usage: { input, output, usd } }
      console.info(`[ai] ${req.name}: ${input} in / ${output} out tokens, ~$${usd.toFixed(4)}`)
      await cacheSet(key, result, CACHE_TTL)
      return result
    } catch (e) {
      lastError = `Invalid output: ${(e as Error).message.slice(0, 200)}`
    }
  }
  console.error(`[ai] ${req.name} failed: ${lastError}`)
  throw new AiUnavailable(AI_UNAVAILABLE_MESSAGE.failed, 'failed')
}

/** Runs an AI step and returns null (with the reason) instead of throwing, for optional AI sections. */
export async function tryAi<T>(fn: () => Promise<T>): Promise<{ value: T | null; unavailable: string | null }> {
  try {
    return { value: await fn(), unavailable: null }
  } catch (e) {
    if (e instanceof AiUnavailable) return { value: null, unavailable: e.message }
    console.error('[ai] unexpected error', e)
    return { value: null, unavailable: AI_UNAVAILABLE_MESSAGE.failed }
  }
}

/** Trims text for prompts so input stays small and costs predictable. */
export function clip(text: string, maxWords: number): string {
  const words = text.split(/\s+/)
  return words.length > maxWords ? `${words.slice(0, maxWords).join(' ')} […]` : text
}

/** Shared instruction appended to every system prompt. */
export const HOUSE_STYLE =
  'Write in plain, friendly English for a non-technical website owner. Be specific to the data given; never invent facts, numbers, rankings, search volumes or traffic figures. If the data is insufficient, say so briefly. Use sentence case. No marketing language, no emoji.'
