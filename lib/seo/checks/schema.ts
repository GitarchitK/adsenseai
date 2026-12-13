import type { CheckResult, PageSnapshot } from '../types'
import { check, truncate } from './helpers'

/**
 * Required and recommended properties for Google rich results, from Google Search Central's
 * structured data docs. "required" means the item isn't eligible for a rich result without it.
 * Dotted paths check nested values (offers.price); "a|b" means either property satisfies it.
 */
interface TypeRule {
  richResult: string | null
  required: string[]
  recommended: string[]
  note?: string
}

const ARTICLE: TypeRule = { richResult: 'Article', required: [], recommended: ['headline', 'image', 'datePublished', 'dateModified', 'author', 'author.name'] }

export const RULES: Record<string, TypeRule> = {
  Article: ARTICLE,
  BlogPosting: ARTICLE,
  NewsArticle: ARTICLE,
  Product: {
    richResult: 'Product snippet',
    required: ['name', 'offers|review|aggregateRating'],
    recommended: ['image', 'description', 'brand', 'sku', 'offers.price', 'offers.priceCurrency', 'offers.availability'],
  },
  Offer: { richResult: null, required: ['price|priceSpecification', 'priceCurrency|priceSpecification'], recommended: ['availability', 'url'] },
  FAQPage: {
    richResult: 'FAQ',
    required: ['mainEntity'],
    recommended: [],
    note: 'Since 2023 Google only shows FAQ rich results for well-known government and health sites. The markup is still valid and can help other search features.',
  },
  Question: { richResult: null, required: ['name', 'acceptedAnswer', 'acceptedAnswer.text'], recommended: [] },
  BreadcrumbList: { richResult: 'Breadcrumb', required: ['itemListElement'], recommended: [] },
  ListItem: { richResult: null, required: ['position', 'name|item.name'], recommended: ['item'] },
  Organization: { richResult: 'Organization (logo, knowledge panel)', required: [], recommended: ['name', 'url', 'logo', 'sameAs'] },
  LocalBusiness: {
    richResult: 'Local business',
    required: ['name', 'address'],
    recommended: ['telephone', 'openingHoursSpecification|openingHours', 'geo', 'url', 'priceRange', 'image'],
  },
  WebSite: { richResult: 'Site name', required: ['name', 'url'], recommended: ['alternateName'] },
  Recipe: {
    richResult: 'Recipe',
    required: ['name', 'image'],
    recommended: ['author', 'datePublished', 'description', 'recipeIngredient', 'recipeInstructions', 'totalTime', 'recipeYield', 'nutrition.calories', 'aggregateRating'],
  },
  Event: {
    richResult: 'Event',
    required: ['name', 'startDate', 'location'],
    recommended: ['endDate', 'description', 'image', 'offers', 'organizer', 'eventStatus', 'eventAttendanceMode'],
  },
  VideoObject: { richResult: 'Video', required: ['name', 'thumbnailUrl', 'uploadDate'], recommended: ['description', 'duration', 'contentUrl|embedUrl'] },
  JobPosting: {
    richResult: 'Job posting',
    required: ['title', 'description', 'datePosted', 'hiringOrganization', 'jobLocation|applicantLocationRequirements'],
    recommended: ['validThrough', 'employmentType', 'baseSalary', 'identifier'],
  },
  Review: { richResult: 'Review snippet', required: ['author', 'itemReviewed|@nested', 'reviewRating|@nested'], recommended: ['reviewRating.ratingValue', 'datePublished'] },
  AggregateRating: { richResult: null, required: ['ratingValue', 'ratingCount|reviewCount'], recommended: ['bestRating'] },
  HowTo: { richResult: null, required: [], recommended: ['name', 'step'], note: 'Google stopped showing HowTo rich results in 2023. The markup does no harm but won’t produce a rich result.' },
  SoftwareApplication: { richResult: 'Software app', required: ['name', 'offers.price|offers', 'aggregateRating|review'], recommended: ['operatingSystem', 'applicationCategory'] },
  Course: { richResult: 'Course', required: ['name', 'description', 'provider'], recommended: ['offers', 'hasCourseInstance'] },
  Person: { richResult: null, required: ['name'], recommended: ['url', 'sameAs'] },
  WebPage: { richResult: null, required: [], recommended: ['name'] },
}

const LOCAL_BUSINESS_SUBTYPES = /(Restaurant|Store|Dentist|Hotel|Bakery|CafeOrCoffeeShop|AutoRepair|HealthClub|Physician|LegalService|RealEstateAgent|BarOrPub|MedicalClinic|HairSalon|Plumber|Electrician)$/

const DATE_PROPS = ['datePublished', 'dateModified', 'uploadDate', 'startDate', 'endDate', 'datePosted', 'validThrough']
const ISO_DATE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/

export interface SchemaItem {
  type: string
  /** Block index (1-based) it came from. */
  block: number
  missingRequired: string[]
  missingRecommended: string[]
  badDates: string[]
  richResult: string | null
  eligible: boolean
  note?: string
  /** Nested items, e.g. a Question inside FAQPage. */
  nested: boolean
}

export interface SchemaBlock {
  index: number
  raw: string
  error?: string
  pretty?: string
}

function get(obj: any, path: string): unknown {
  let cur: any = obj
  for (const key of path.split('.')) {
    if (Array.isArray(cur)) cur = cur[0]
    if (cur == null || typeof cur !== 'object') return undefined
    cur = cur[key]
  }
  return Array.isArray(cur) && cur.length === 0 ? undefined : cur
}

const present = (v: unknown) => v !== undefined && v !== null && !(typeof v === 'string' && v.trim() === '')

function has(obj: any, rule: string, nestedParent: boolean): boolean {
  return rule.split('|').some((alt) => (alt === '@nested' ? nestedParent : present(get(obj, alt))))
}

const typesOf = (node: any): string[] => {
  const t = node?.['@type']
  return (Array.isArray(t) ? t : t ? [t] : []).map((x: string) => String(x).replace(/^https?:\/\/schema\.org\//, ''))
}

function ruleFor(type: string): TypeRule | undefined {
  if (RULES[type]) return RULES[type]
  if (LOCAL_BUSINESS_SUBTYPES.test(type)) return RULES.LocalBusiness
  return undefined
}

/** Walks a JSON-LD value and validates every typed node. */
function collect(node: any, block: number, out: SchemaItem[], nested: boolean, parentHasNode: boolean) {
  if (Array.isArray(node)) {
    node.forEach((n) => collect(n, block, out, nested, parentHasNode))
    return
  }
  if (!node || typeof node !== 'object') return
  if (node['@graph']) collect(node['@graph'], block, out, false, false)

  for (const type of typesOf(node)) {
    const rule = ruleFor(type)
    const missingRequired = rule ? rule.required.filter((r) => !has(node, r, parentHasNode)) : []
    const missingRecommended = rule ? rule.recommended.filter((r) => !has(node, r, parentHasNode)) : []
    const badDates = DATE_PROPS.filter((d) => typeof node[d] === 'string' && !ISO_DATE.test(node[d].trim())).map((d) => `${d}: ${node[d]}`)
    out.push({
      type,
      block,
      missingRequired: missingRequired.map((r) => r.replace('|@nested', '').replace(/\|/g, ' or ')),
      missingRecommended: missingRecommended.map((r) => r.replace(/\|/g, ' or ')),
      badDates,
      richResult: rule?.richResult ?? null,
      eligible: !!rule?.richResult && missingRequired.length === 0 && !rule.note,
      note: rule?.note,
      nested,
    })
  }

  const isTyped = typesOf(node).length > 0
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith('@')) continue
    if (v && typeof v === 'object') collect(v, block, out, nested || isTyped, isTyped)
  }
}

export function analyzeSchema(p: PageSnapshot): { blocks: SchemaBlock[]; items: SchemaItem[]; contexts: boolean[] } {
  const blocks: SchemaBlock[] = []
  const items: SchemaItem[] = []
  const contexts: boolean[] = []
  p.jsonLd.forEach((raw, i) => {
    const index = i + 1
    try {
      // Strip HTML comments/CDATA wrappers some CMSs add.
      const cleaned = raw.replace(/^\s*(<!--|<!\[CDATA\[)/, '').replace(/(-->|\]\]>)\s*$/, '')
      const json = JSON.parse(cleaned)
      blocks.push({ index, raw, pretty: JSON.stringify(json, null, 2) })
      const ctxOk = (n: any): boolean => (Array.isArray(n) ? n.every(ctxOk) : /schema\.org/i.test(JSON.stringify(n?.['@context'] ?? '')))
      contexts.push(ctxOk(json))
      collect(json, index, items, false, false)
    } catch (e) {
      blocks.push({ index, raw, error: (e as Error).message })
    }
  })
  return { blocks, items, contexts }
}

/** A starting JSON-LD block built from the page's own data, for pages with none. */
export function suggestSchema(p: PageSnapshot): string {
  const url = p.canonical ?? p.finalUrl
  const isHome = new URL(url).pathname.replace(/\/$/, '') === ''
  const site = p.openGraph['og:site_name'] ?? new URL(url).hostname.replace(/^www\./, '')
  const image = p.openGraph['og:image']
  const graph: Record<string, unknown>[] = isHome
    ? [
        { '@type': 'WebSite', '@id': `${new URL(url).origin}/#website`, name: site, url: `${new URL(url).origin}/` },
        { '@type': 'Organization', '@id': `${new URL(url).origin}/#org`, name: site, url: `${new URL(url).origin}/`, ...(p.favicon ? { logo: p.favicon } : {}) },
      ]
    : [
        {
          '@type': 'Article',
          headline: p.headings.find((h) => h.level === 1)?.text || p.title || '',
          description: p.metaDescription ?? undefined,
          ...(image ? { image } : {}),
          datePublished: 'YYYY-MM-DD',
          dateModified: 'YYYY-MM-DD',
          author: { '@type': 'Person', name: 'Author name', url: `${new URL(url).origin}/about` },
          publisher: { '@type': 'Organization', name: site },
          mainEntityOfPage: url,
        },
      ]
  return `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2)}\n</script>`
}

export function schemaChecks(p: PageSnapshot): { results: CheckResult[]; blocks: SchemaBlock[]; items: SchemaItem[] } {
  const { blocks, items, contexts } = analyzeSchema(p)
  const out: CheckResult[] = []
  const top = items.filter((i) => !i.nested)

  {
    const c = check({
      id: 'schema.present', category: 'onpage', impact: 'warning', effort: 'medium',
      why: 'Structured data helps search engines understand the page and can earn rich results like breadcrumbs, review stars and product prices.',
    })
    if (!blocks.length && !p.microdataTypes.length) {
      out.push(c.fail('No structured data found', {
        fix: 'Add JSON-LD describing the page. Here is a starting point built from this page; replace the placeholders.',
        snippet: suggestSchema(p),
      }))
    } else {
      const types = [...new Set([...top.map((i) => i.type), ...p.microdataTypes])]
      out.push(c.pass(`Structured data found: ${types.join(', ') || 'untyped'}`))
    }
  }

  if (p.microdataTypes.length) {
    out.push(check({
      id: 'schema.microdata', category: 'onpage', impact: 'notice', effort: 'quick',
      why: 'Microdata and RDFa are valid, but this tool only validates JSON-LD in detail. Google recommends JSON-LD because it is easier to maintain.',
    }).fail(`Microdata/RDFa found: ${p.microdataTypes.slice(0, 8).join(', ')}`, {
      fix: 'Check these with Google’s Rich Results Test, or move them to JSON-LD.',
    }))
  }

  const broken = blocks.filter((b) => b.error)
  if (blocks.length) {
    const c = check({
      id: 'schema.json', category: 'onpage', impact: 'critical', effort: 'quick',
      why: 'A JSON syntax error makes search engines ignore the whole block.',
    })
    out.push(
      broken.length
        ? c.fail(`${broken.length} JSON-LD block${broken.length === 1 ? ' has' : 's have'} a syntax error`, {
            found: broken.map((b) => `Block ${b.index}: ${b.error}\n${truncate(b.raw, 200)}`).join('\n\n'),
            fix: 'Fix the JSON. Common causes are trailing commas, unescaped quotes inside text, and smart quotes (“ ”) instead of straight quotes.',
          })
        : c.pass(`${blocks.length} JSON-LD block${blocks.length === 1 ? '' : 's'} parse correctly`),
    )
  }

  if (contexts.some((ok) => !ok)) {
    out.push(check({
      id: 'schema.context', category: 'onpage', impact: 'warning', effort: 'quick',
      why: 'Without "@context": "https://schema.org", search engines don’t know which vocabulary the properties belong to.',
    }).fail('A JSON-LD block has no schema.org @context', { fix: 'Add "@context": "https://schema.org" at the top level of each block.' }))
  }

  for (const item of items) {
    if (item.missingRequired.length) {
      out.push(check({
        // Missing required properties cost the rich result, not the page's ranking: a warning, not critical.
        id: `schema.required.${item.type}`, category: 'onpage', impact: 'warning', effort: 'quick',
        why: item.richResult
          ? `Google requires these properties for the ${item.richResult} rich result. Without them the page isn’t eligible.`
          : `These properties are required wherever a ${item.type} is used inside another item.`,
      }).fail(`${item.type} is missing required: ${item.missingRequired.join(', ')}`, {
        found: `Block ${item.block}`,
        fix: `Add ${item.missingRequired.join(', ')} to the ${item.type}.`,
      }))
    }
    if (item.missingRecommended.length && !item.nested) {
      out.push(check({
        id: `schema.recommended.${item.type}`, category: 'onpage', impact: 'notice', effort: 'quick',
        why: 'Recommended properties make rich results more complete and more likely to be shown.',
      }).fail(`${item.type} could add: ${item.missingRecommended.join(', ')}`, { fix: 'Add the recommended properties that apply to this page.' }))
    }
    if (item.badDates.length) {
      out.push(check({
        id: `schema.dates.${item.type}`, category: 'onpage', impact: 'warning', effort: 'quick',
        why: 'Dates must be in ISO 8601 format, or Google can’t read them.',
      }).fail(`${item.type} has dates in the wrong format`, { found: item.badDates.join('\n'), fix: 'Use ISO 8601, e.g. 2026-12-13 or 2026-12-13T09:00:00+05:30.' }))
    }
    if (item.note && !item.nested) {
      // Informational only: nothing to fix, so it doesn't count against the score.
      out.push(check({ id: `schema.note.${item.type}`, category: 'onpage', impact: 'notice', effort: 'quick', why: item.note }).pass(`${item.type} markup is valid (rich results are limited for this type)`))
    }
  }

  const eligible = top.filter((i) => i.eligible)
  if (eligible.length) {
    out.push(check({
      id: 'schema.eligible', category: 'onpage', impact: 'warning', effort: 'quick',
      why: 'These items have every property Google requires for a rich result. Google still decides whether to show one.',
    }).pass(`Eligible for: ${[...new Set(eligible.map((i) => i.richResult))].join(', ')}`))
  }

  return { results: out, blocks, items }
}
