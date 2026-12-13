/**
 * Cloudflare Turnstile verification for the costly endpoints (full audit and AI tools).
 * When TURNSTILE_SECRET_KEY isn't set (local development), verification is skipped.
 */
export const turnstileEnabled = () => !!process.env.TURNSTILE_SECRET_KEY

export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  if (!turnstileEnabled()) return true
  if (!token) return false
  try {
    const form = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token, remoteip: ip })
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form, signal: AbortSignal.timeout(8000) })
    const json = (await res.json()) as { success?: boolean }
    return json.success === true
  } catch (e) {
    // If Cloudflare is unreachable, fail open rather than lock every visitor out; rate limits still apply.
    console.error('[turnstile] verification request failed', e)
    return true
  }
}
