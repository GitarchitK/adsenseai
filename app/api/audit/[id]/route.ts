import { getJob, progressOf } from '@/lib/seo/audit-job'
import { json, sameOrigin } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Progress of an audit job, for resuming after a page reload. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const job = await getJob(id)
  if (!job) return json({ error: { message: 'This audit isn’t available any more. Start a new one.' } }, 404)
  void req
  return json(progressOf(job))
}

