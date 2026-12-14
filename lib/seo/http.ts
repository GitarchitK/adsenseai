/** Only our own pages may call the tool APIs, so they can't be used as a free scanning backend by other sites. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
}

/** Shown when an audit job can't be found: expired, or progress kept in one server's memory was lost. */
export const AUDIT_GONE = 'This audit has expired or its progress was lost (for example after a server restart). Start a new one.'

/** Shown when audit progress couldn't be written to storage. */
export const AUDIT_STORAGE = 'The server couldn’t save this audit’s progress, so it can’t continue. Please try again in a few minutes. (Site owner: check that Upstash Redis is connected; /api/audit shows the storage status.)'
