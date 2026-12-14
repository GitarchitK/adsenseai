/**
 * Best guess at what a site is built with, from public signals only. Used to tell an AI coding
 * assistant where fixes usually live (theme files, layout components, admin settings…).
 */
export interface PlatformSignals {
  generator: string | null
  headers: Record<string, string>
  resourceUrls: string[]
  html: string
}

const RULES: [name: string, test: (s: PlatformSignals, all: string) => boolean][] = [
  ['WordPress', (s, all) => /wordpress/i.test(s.generator ?? '') || /\/wp-(content|includes)\//.test(all)],
  ['Shopify', (s, all) => /shopify/i.test(s.generator ?? '') || /cdn\.shopify\.com|myshopify\.com/.test(all)],
  ['Wix', (s, all) => /wix\.com/i.test(s.generator ?? '') || /static\.wixstatic\.com|parastorage\.com/.test(all)],
  ['Squarespace', (_s, all) => /squarespace(-cdn)?\.com/.test(all)],
  ['Webflow', (s, all) => /webflow/i.test(s.generator ?? '') || /assets\.website-files\.com|webflow\.js/.test(all)],
  ['Blogger', (s, all) => /blogger/i.test(s.generator ?? '') || /blogger\.com\/static|bp\.blogspot\.com/.test(all)],
  ['Ghost', (s) => /ghost/i.test(s.generator ?? '')],
  ['Drupal', (s, all) => /drupal/i.test(s.generator ?? '') || /\/sites\/default\/files\//.test(all)],
  ['Joomla', (s) => /joomla/i.test(s.generator ?? '')],
  ['Next.js', (s, all) => /\/_next\/static\//.test(all) || /next\.js/i.test(s.headers['x-powered-by'] ?? '')],
  ['Nuxt', (_s, all) => /\/_nuxt\//.test(all)],
  ['Gatsby', (s, all) => /gatsby/i.test(s.generator ?? '') || /id="___gatsby"/.test(all)],
  ['Astro', (s, all) => /astro/i.test(s.generator ?? '') || /\/_astro\//.test(all)],
  ['Hugo', (s) => /hugo/i.test(s.generator ?? '')],
  ['Jekyll', (s) => /jekyll/i.test(s.generator ?? '')],
  ['Docusaurus', (s) => /docusaurus/i.test(s.generator ?? '')],
  ['SvelteKit', (_s, all) => /\/_app\/immutable\//.test(all)],
  ['Angular', (_s, all) => /ng-version=/.test(all)],
  ['React', (_s, all) => /id="root"><\/div>|data-reactroot/.test(all)],
]

export function detectPlatform(s: PlatformSignals): string | null {
  const all = `${s.resourceUrls.join('\n')}\n${s.html.slice(0, 200_000)}`
  for (const [name, test] of RULES) if (test(s, all)) return name
  return s.generator ? s.generator.replace(/\s+[\d.]+$/, '').slice(0, 40) : null
}
