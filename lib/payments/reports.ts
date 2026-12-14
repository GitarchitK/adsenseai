/**
 * Who can see a full audit report, unlocking with a pass, and keeping unlocked reports for 12 months.
 *
 * A report is unlocked (for anyone with its link) by a ₹29 purchase or by a pass holder using one of
 * their audits. The paywall is only active when payments are set up; until then every report is full.
 */
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { adminBucket, adminDb } from '@/lib/firebase/admin'
import type { SessionUser } from '@/lib/auth/session'
import type { AuditReport } from '@/lib/seo/audit'
import { cacheGet, cacheSet } from '@/lib/seo/store'
import { paymentsReady } from './complete'

export const UNLOCKED_TTL = 365 * 24 * 60 * 60
const reportKey = (id: string) => `seo:report:${id}`
const reports = () => adminDb().collection('reports')
const users = () => adminDb().collection('users')

export type ReportAccess =
  | { mode: 'full'; via: 'free' | 'order' | 'pass' }
  | { mode: 'preview'; signedIn: boolean; pass: { remaining: number; until: string } | null }

/** The paywall is on only when people can actually pay. */
export const paywallActive = () => paymentsReady()

interface PassView {
  active: boolean
  remaining: number
  until: Date | null
}

export function passOf(data: FirebaseFirestore.DocumentData | undefined, now = new Date()): PassView {
  const until = data?.pass?.activeUntil instanceof Timestamp ? (data.pass.activeUntil as Timestamp).toDate() : null
  const limit = Number(data?.pass?.auditLimit ?? 0)
  const used = Number(data?.usage?.audits ?? 0)
  const active = !!until && until > now
  return { active, remaining: active ? Math.max(0, limit - used) : 0, until }
}

export async function reportAccess(reportId: string, user: SessionUser | null): Promise<ReportAccess> {
  // Local design aid: see the preview without payment keys. Ignored in production builds.
  if (process.env.NODE_ENV !== 'production' && process.env.PAYWALL_PREVIEW === '1') return { mode: 'preview', signedIn: !!user, pass: null }
  if (!paywallActive()) return { mode: 'full', via: 'free' }
  const [reportSnap, userSnap] = await Promise.all([reports().doc(reportId).get(), user ? users().doc(user.uid).get() : null])
  const unlockedBy = reportSnap.data()?.unlockedBy as 'order' | 'pass' | null | undefined
  if (unlockedBy) return { mode: 'full', via: unlockedBy }
  const pass = userSnap ? passOf(userSnap.data()) : null
  return {
    mode: 'preview',
    signedIn: !!user,
    pass: pass?.active ? { remaining: pass.remaining, until: pass.until!.toISOString() } : null,
  }
}

export type PassUnlockResult = { ok: true; alreadyUnlocked: boolean } | { ok: false; reason: 'no-pass' | 'used-up' | 'not-ready' }

/** Uses one of the pass's audits to unlock a report. Unlocking an already-unlocked report is free. */
export async function unlockWithPass(uid: string, reportId: string, { free = false } = {}): Promise<PassUnlockResult> {
  if (!paywallActive()) return { ok: false, reason: 'not-ready' }
  const result = await adminDb().runTransaction(async (tx): Promise<PassUnlockResult> => {
    const reportRef = reports().doc(reportId)
    const userRef = users().doc(uid)
    const [reportSnap, userSnap] = await Promise.all([tx.get(reportRef), tx.get(userRef)])
    if (reportSnap.data()?.unlockedBy) return { ok: true, alreadyUnlocked: true }
    const pass = passOf(userSnap.data())
    if (!pass.active) return { ok: false, reason: 'no-pass' }
    if (!free && pass.remaining <= 0) return { ok: false, reason: 'used-up' }
    tx.set(reportRef, { uid, unlockedBy: 'pass', orderId: null, unlockedAt: FieldValue.serverTimestamp() }, { merge: true })
    if (!free) tx.set(userRef, { usage: { audits: FieldValue.increment(1) } }, { merge: true })
    return { ok: true, alreadyUnlocked: false }
  })
  if (result.ok && !result.alreadyUnlocked) await keepUnlockedReport(reportId)
  return result
}

// ── Keeping unlocked reports ──────────────────────────────────

const file = (id: string) => adminBucket()?.file(`reports/${id}.json`) ?? null

/**
 * After an unlock: keep the report for 12 months (Redis, plus a durable copy in Cloud Storage when a
 * bucket is configured) and record its summary for the account page. Never throws: the unlock itself
 * already succeeded, and this is retried when the report is next viewed.
 */
export async function keepUnlockedReport(reportId: string, known?: AuditReport): Promise<void> {
  try {
    const report = known ?? (await cacheGet<AuditReport>(reportKey(reportId))) ?? (await loadStoredReport(reportId))
    if (!report) {
      console.error('[reports] unlocked report not found to keep', reportId)
      return
    }
    await cacheSet(reportKey(reportId), report, UNLOCKED_TTL)
    const f = file(reportId)
    if (f) await f.save(JSON.stringify(report), { contentType: 'application/json', resumable: false, metadata: { cacheControl: 'private, no-store' } })
    await reports()
      .doc(reportId)
      .set(
        { site: report.site, score: report.score, pagesChecked: report.pages.length, createdAt: Timestamp.fromDate(new Date(report.createdAt)), stored: !!f, keptAt: FieldValue.serverTimestamp() },
        { merge: true },
      )
  } catch (err) {
    console.error('[reports] keeping unlocked report failed', reportId, err)
  }
}

/** Saves changes to a report: kept 12 months once unlocked, 30 days otherwise. */
export async function saveReport(report: AuditReport, unlocked: boolean): Promise<void> {
  if (unlocked && paywallActive()) await keepUnlockedReport(report.id, report)
  else await cacheSet(reportKey(report.id), report, 30 * 24 * 60 * 60)
}

/** The same person's previous unlocked report of this site, for "since your last audit". */
export async function previousReport(uid: string, current: AuditReport): Promise<AuditReport | null> {
  const rows = await listUnlockedReports(uid)
  const older = rows.find((r) => r.id !== current.id && r.site === current.site && !!r.createdAt && r.createdAt < current.createdAt)
  if (!older) return null
  return (await cacheGet<AuditReport>(reportKey(older.id))) ?? (await loadStoredReport(older.id))
}

/** True when this unlocked report still needs its long-term copy (e.g. the first save failed). */
export async function needsKeeping(reportId: string): Promise<boolean> {
  const d = (await reports().doc(reportId).get()).data()
  return !!d?.unlockedBy && !d.keptAt
}

/** The durable copy of an unlocked report, after it has left Redis. */
export async function loadStoredReport(reportId: string): Promise<AuditReport | null> {
  try {
    const f = file(reportId)
    if (!f) return null
    const [exists] = await f.exists()
    if (!exists) return null
    const [buf] = await f.download()
    return JSON.parse(buf.toString('utf8')) as AuditReport
  } catch (err) {
    console.error('[reports] loading stored report failed', reportId, err)
    return null
  }
}

export interface UnlockedReportRow {
  id: string
  site: string
  score: number | null
  pagesChecked: number | null
  createdAt: string | null
  via: 'order' | 'pass'
}

/** Reports this person unlocked, newest first. */
export async function listUnlockedReports(uid: string, limit = 50): Promise<UnlockedReportRow[]> {
  const snap = await reports().where('uid', '==', uid).orderBy('createdAt', 'desc').limit(limit).get()
  return snap.docs
    .filter((d) => d.data().unlockedBy)
    .map((d) => {
      const r = d.data()
      return {
        id: d.id,
        site: r.site ?? '',
        score: typeof r.score === 'number' ? r.score : null,
        pagesChecked: typeof r.pagesChecked === 'number' ? r.pagesChecked : null,
        createdAt: r.createdAt instanceof Timestamp ? r.createdAt.toDate().toISOString() : null,
        via: r.unlockedBy,
      }
    })
}
