import { finishJob } from '@/lib/seo/audit-job'
import { json, sameOrigin } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Site-wide analysis, Google's speed test and the AI plan.
export const maxDuration = 300

/** Builds the report from every page scanned so far (also used to finish early). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: { message: 'Requests must come from this website.' } }, 403)
  const { id } = await params
  const progress = await finishJob(id)
  if (!progress) return json({ error: { message: 'This audit isn’t available any more. Start a new one.' } }, 404)
  return json(progress)
}
