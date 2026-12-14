import { runStep } from '@/lib/seo/audit-job'
import { AUDIT_GONE, AUDIT_STORAGE, json, sameOrigin } from '@/lib/seo/http'
import { StorageError } from '@/lib/seo/store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Crawls the next batch of pages (about 40 seconds of work). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: { message: 'Requests must come from this website.' } }, 403)
  const { id } = await params
  try {
    const progress = await runStep(id)
    if (!progress) return json({ error: { message: AUDIT_GONE } }, 404)
    return json(progress)
  } catch (e) {
    console.error('[audit] step failed', id, e)
    if (e instanceof StorageError) return json({ error: { message: AUDIT_STORAGE, code: 'storage' } }, 503)
    return json({ error: { message: 'A batch failed. Retrying usually works.' } }, 500)
  }
}
