import { AsyncLocalStorage } from 'node:async_hooks'

/** Facts noticed while a tool runs (e.g. the site's platform), without threading them through every runner. */
interface ScanContext {
  platform: string | null
}

const store = new AsyncLocalStorage<ScanContext>()

export function withScanContext<T>(fn: () => Promise<T>): Promise<{ value: T; context: ScanContext }> {
  const context: ScanContext = { platform: null }
  return store.run(context, async () => ({ value: await fn(), context }))
}

/** The first page a tool loads is the one the user asked about. */
export function notePlatform(platform: string | null) {
  const ctx = store.getStore()
  if (ctx && ctx.platform === null && platform) ctx.platform = platform
}
