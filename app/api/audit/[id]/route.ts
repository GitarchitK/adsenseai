import { getJob, progressOf } from '@/lib/seo/audit-job'
import { AUDIT_GONE, json } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Progress of an audit job, for resuming after a page reload. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const job = await getJob(id)
  if (!job) return json({ error: { message: AUDIT_GONE } }, 404)
  void req
  return json(progressOf(job))
}

