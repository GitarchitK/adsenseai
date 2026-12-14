import Link from 'next/link'
import type { Metadata } from 'next'
import { Navbar } from '@/components/navbar'
import { SiteFooter } from '@/components/site-footer'
import { ReportView } from '@/components/tools/report-view'
import { getReport } from '@/lib/seo/audit'
import { getCurrentUser } from '@/lib/auth/session'
import { keepUnlockedReport, needsKeeping, previousReport, reportAccess, type ReportAccess } from '@/lib/payments/reports'
import { getUserProfile } from '@/lib/auth/session'
import { compareReports } from '@/lib/seo/compare-reports'
import { previewReport } from '@/lib/seo/report-preview'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const report = await getReport(id)
  return {
    title: report ? `SEO audit: ${new URL(report.site).hostname}` : 'Report not found',
    // Reports are personal results, not content for search engines.
    robots: { index: false, follow: false },
  }
}

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const report = await getReport(id)
  let access: ReportAccess = { mode: 'full', via: 'free' }
  if (report) {
    try {
      access = await reportAccess(id, await getCurrentUser())
    } catch (err) {
      // If we can't check, show the preview rather than give away a paid report.
      console.error('[report] access check failed', id, err)
      access = { mode: 'preview', signedIn: false, pass: null }
    }
    // An unlocked report whose 12-month copy wasn't saved yet (e.g. a failed first save): try again now.
    if (access.mode === 'full' && access.via !== 'free' && (await needsKeeping(id).catch(() => false))) await keepUnlockedReport(id, report)
  }

  // Pass holders see what changed since their previous audit of this site.
  let shown = report
  if (report && access.mode === 'full' && access.via !== 'free') {
    try {
      const user = await getCurrentUser()
      const profile = user ? await getUserProfile(user.uid) : null
      if (user && profile?.passActiveUntil && new Date(profile.passActiveUntil) > new Date()) {
        const previous = await previousReport(user.uid, report)
        if (previous) shown = { ...report, comparison: compareReports(previous, report) }
      }
    } catch (err) {
      console.error('[report] comparison failed', id, err)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="print:hidden">
        <Navbar />
      </div>
      <main id="main-content" className="container mx-auto max-w-5xl px-6 pb-16 pt-10 md:pt-14 print:max-w-none print:px-0 print:pt-0">
        {report ? (
          <ReportView report={access.mode === 'preview' ? previewReport(report) : shown!} access={access} />
        ) : (
          <div className="max-w-xl">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">This report isn’t available</h1>
            <p className="mt-3 text-muted-foreground">
              Free reports are kept for 30 days and unlocked reports for 12 months, so this one may have expired, or the link may be incomplete. Run a new audit to get a fresh report.
            </p>
            <Link href="/tools/seo-audit" className="mt-6 inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Run a new audit
            </Link>
          </div>
        )}
      </main>
      <div className="print:hidden">
        <SiteFooter />
      </div>
    </div>
  )
}
