import { runStep } from '@/lib/seo/audit-job'
import { json, sameOrigin } from '@/lib/seo/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Crawls the next batch of pages (about 40 seconds of work). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: { message: 'Requests must come from this website.' } }, 403)
  const { id } = await params
  try {
    const progress = await runStep(id)
    if (!progress) return json({ error: { message: 'This audit isn’t available any more. If this keeps happening, the server may be missing its shared storage (Upstash Redis).' } }, 404)
    return json(progress)
  } catch (e) {
    console.error('[audit] step failed', id, e)
    return json({ error: { message: 'A batch failed. Retrying usually works.' } }, 500)
  }
}
