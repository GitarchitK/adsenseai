/** Saved sites (pass holders): weekly re-audits and their results. */
import { createHash } from 'node:crypto'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { getUserProfile } from '@/lib/auth/session'
import type { AuditReport } from '@/lib/seo/audit'
import { compareReports } from '@/lib/seo/compare-reports'
import { cacheGet } from '@/lib/seo/store'
import { auditEmail, sendEmail } from './email'
import { loadStoredReport } from './reports'

export const MAX_SITES = 5
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

export interface SiteDoc {
  uid: string
  url: string
  weekly: boolean
  lastReportId: string | null
  lastScore: number | null
  nextRunAt: Timestamp
}

export interface SavedSite {
  id: string
  url: string
  weekly: boolean
  lastReportId: string | null
  lastScore: number | null
  nextRunAt: string
}

const sites = () => adminDb().collection('sites')
const siteId = (uid: string, origin: string) => createHash('sha256').update(`${uid}|${origin}`).digest('hex').slice(0, 24)

export async function hasActivePass(uid: string): Promise<boolean> {
  const p = await getUserProfile(uid)
  return !!p.passActiveUntil && new Date(p.passActiveUntil) > new Date()
}

export async function listSites(uid: string): Promise<SavedSite[]> {
  const snap = await sites().where('uid', '==', uid).orderBy('url').limit(MAX_SITES).get()
  return snap.docs.map((d) => {
    const s = d.data() as SiteDoc
    return { id: d.id, url: s.url, weekly: s.weekly, lastReportId: s.lastReportId, lastScore: s.lastScore, nextRunAt: s.nextRunAt.toDate().toISOString() }
  })
}

/** Saves a site with weekly audits on. The first run happens at the next daily check. */
export async function addSite(uid: string, origin: string): Promise<'ok' | 'full'> {
  const ref = sites().doc(siteId(uid, origin))
  if ((await ref.get()).exists) {
    await ref.update({ weekly: true })
    return 'ok'
  }
  if ((await listSites(uid)).length >= MAX_SITES) return 'full'
  await ref.set({ uid, url: origin, weekly: true, lastReportId: null, lastScore: null, nextRunAt: Timestamp.now(), createdAt: FieldValue.serverTimestamp() })
  return 'ok'
}

export async function getSite(id: string): Promise<SiteDoc | null> {
  if (!/^[a-f0-9]{24}$/.test(id)) return null
  const snap = await sites().doc(id).get()
  return snap.exists ? (snap.data() as SiteDoc) : null
}

export async function updateSite(uid: string, id: string, change: { weekly: boolean } | 'delete'): Promise<boolean> {
  const site = await getSite(id)
  if (!site || site.uid !== uid) return false
  if (change === 'delete') await sites().doc(id).delete()
  else await sites().doc(id).update({ weekly: change.weekly })
  return true
}

/** Sites due for their weekly audit; each is moved a week on so it is queued only once. */
export async function claimDueSites(limit = 50): Promise<string[]> {
  const snap = await sites().where('weekly', '==', true).where('nextRunAt', '<=', Timestamp.now()).limit(limit).get()
  await Promise.all(snap.docs.map((d) => d.ref.update({ nextRunAt: Timestamp.fromMillis(Date.now() + WEEK_MS) })))
  return snap.docs.map((d) => d.id)
}

/** After a scheduled audit: remember it and email what changed. */
export async function finishScheduledAudit(id: string, report: AuditReport): Promise<void> {
  const site = await getSite(id)
  if (!site || site.lastReportId === report.id) return
  await sites().doc(id).update({ lastReportId: report.id, lastScore: report.score })
  const previous = site.lastReportId ? ((await cacheGet<AuditReport>(`seo:report:${site.lastReportId}`)) ?? (await loadStoredReport(site.lastReportId))) : null
  const email = (await adminAuth().getUser(site.uid)).email
  if (!email) return
  const m = auditEmail(report.site, report.score, report.id, previous ? compareReports(previous, report) : null)
  await sendEmail(email, m.subject, m.lines, m.link, `weekly-${report.id}`)
}

/** Passes ending in about three days get one reminder. */
export async function sendExpiryReminders(siteUrl: string): Promise<number> {
  const day = 24 * 60 * 60 * 1000
  const snap = await adminDb()
    .collection('users')
    .where('pass.activeUntil', '>', Timestamp.fromMillis(Date.now() + 2 * day))
    .where('pass.activeUntil', '<=', Timestamp.fromMillis(Date.now() + 3 * day))
    .limit(200)
    .get()
  let sent = 0
  for (const d of snap.docs) {
    const u = d.data()
    if (!u.email) continue
    const until = (u.pass.activeUntil as Timestamp).toDate().toLocaleDateString('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' })
    const ok = await sendEmail(
      u.email,
      'Your 30-day pass ends in 3 days',
      [`Your pass is active until ${until}. It doesn’t renew automatically.`, 'Weekly audits pause when it ends. Your unlocked reports stay available for 12 months.'],
      { href: `${siteUrl}/pricing`, label: 'Extend your pass' },
      `expiry-${d.id}-${until}`,
    )
    if (ok) sent++
  }
  return sent
}
