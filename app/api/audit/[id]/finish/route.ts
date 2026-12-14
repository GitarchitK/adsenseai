import { finishJob } from '@/lib/seo/audit-job'
import { AUDIT_GONE, AUDIT_STORAGE, json, sameOrigin } from '@/lib/seo/http'
import { StorageError } from '@/lib/seo/store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Site-wide analysis, Google's speed test and the AI plan.
export const maxDuration = 300

/** Builds the report from every page scanned so far (also used to finish early). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: { message: 'Requests must come from this website.' } }, 403)
  const { id } = await params
  try {
    const progress = await finishJob(id)
    if (!progress) return json({ error: { message: AUDIT_GONE } }, 404)
    return json(progress)
  } catch (e) {
    console.error('[audit] finish failed', id, e)
    if (e instanceof StorageError) return json({ error: { message: AUDIT_STORAGE, code: 'storage' } }, 503)
    return json({ error: { message: 'Building the report failed. Retrying usually works.' } }, 500)
  }
}
