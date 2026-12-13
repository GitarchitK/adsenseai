import { runPsi, type PsiResult } from '../psi'
import { mobileChecks, speedChecks, weightChecks, weightSummary } from '../checks/performance'
import { normalizeUrl } from '../url'
import { loadPage } from './page-tools'
import type { Runner } from './types'

/** PSI result without the heavy parts, for sending to the browser. */
function slim(p: PsiResult) {
  const { screenshot, requests, otherAudits, ...rest } = p
  void screenshot
  void requests
  void otherAudits
  return rest
}

export const SPEED_RUNNERS: Record<string, Runner> = {
  'page-speed': async ({ url }) => {
    const target = normalizeUrl(url).toString()
    const [mobile, desktop] = await Promise.all([runPsi(target, 'mobile'), runPsi(target, 'desktop')])
    return {
      url: target,
      finalUrl: mobile.url || target,
      // Field data and opportunities are near-identical on both devices; from desktop keep only the lab score.
      results: [...speedChecks(mobile), ...speedChecks(desktop).filter((r) => r.id === 'speed.lab.desktop')],
      data: { mobile: slim(mobile), desktop: slim(desktop) },
    }
  },

  'mobile-friendly': async ({ url }) => {
    const page = await loadPage(url)
    // The HTML checks still run if Google's rendering test is unavailable.
    const psi = await runPsi(page.finalUrl, 'mobile').catch(() => null)
    return {
      url: page.url,
      finalUrl: page.finalUrl,
      results: mobileChecks(page, psi),
      data: { screenshot: psi?.screenshot ?? null, scores: psi?.scores ?? null, viewport: page.viewport },
    }
  },

  'page-weight': async ({ url }) => {
    const target = normalizeUrl(url).toString()
    const psi = await runPsi(target, 'mobile')
    const w = weightSummary(psi)
    return { url: target, finalUrl: psi.url || target, results: weightChecks(w, psi), data: { weight: w } }
  },
}
