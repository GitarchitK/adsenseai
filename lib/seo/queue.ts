/**
 * Upstash QStash: runs audit batches on the server, so audits finish with the tab closed and weekly
 * re-audits need no browser. Without QSTASH keys the browser drives batches, as before.
 */
import { Client, Receiver } from '@upstash/qstash'
import { SITE } from '@/lib/seo'

export type QueueMessage = { jobId: string } | { siteId: string }

export const queueConfigured = () => !!(process.env.QSTASH_TOKEN && process.env.QSTASH_CURRENT_SIGNING_KEY && process.env.QSTASH_NEXT_SIGNING_KEY)

/** Where QStash calls back. APP_URL overrides it (e.g. for a preview deployment). */
const endpoint = () => `${(process.env.APP_URL || SITE.url).replace(/\/$/, '')}/api/queue`

export async function publish(message: QueueMessage, delaySeconds = 0): Promise<void> {
  const client = new Client({ token: process.env.QSTASH_TOKEN!, baseUrl: process.env.QSTASH_URL })
  await client.publishJSON({ url: endpoint(), body: message, retries: 3, ...(delaySeconds ? { delay: delaySeconds } : {}) })
}

/** True only for requests signed by our QStash account. */
export async function verifyQueueRequest(signature: string | null, body: string): Promise<boolean> {
  if (!signature || !queueConfigured()) return false
  const receiver = new Receiver({ currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY!, nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY! })
  try {
    return await receiver.verify({ signature, body })
  } catch {
    return false
  }
}
