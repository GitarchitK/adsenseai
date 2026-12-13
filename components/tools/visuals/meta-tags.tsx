import { Globe } from 'lucide-react'

interface Serp {
  url: string
  favicon: string | null
  siteName: string
  title: string
  titleShown: string
  titlePx: number
  titleMaxPx: number
  description: string
  descriptionShown: string
  descriptionPx: number
  descriptionMaxPx: number
}

function breadcrumb(url: string) {
  try {
    const u = new URL(url)
    const parts = u.pathname.split('/').filter(Boolean).map(decodeURIComponent)
    return [u.origin, ...parts].join(' › ')
  } catch {
    return url
  }
}

function WidthBar({ label, px, max }: { label: string; px: number; max: number }) {
  const over = px > max
  const pct = Math.min(100, Math.round((px / max) * 100))
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={`tabular-nums ${over ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}`}>
          {px} / {max}px{over && ' · will be cut off'}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={`h-full rounded-full ${over ? 'bg-amber-500' : 'bg-emerald-600 dark:bg-emerald-400'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Google-style result preview. Always light, like the real results page, so the preview is accurate. */
export function SerpPreview({ serp }: { serp: Serp }) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-white p-5 text-left" style={{ fontFamily: 'Arial, sans-serif' }}>
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-[#dadce0] bg-[#f1f3f4]">
            {serp.favicon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={serp.favicon} alt="" width={18} height={18} className="h-[18px] w-[18px]" referrerPolicy="no-referrer" />
            ) : (
              <Globe className="h-4 w-4 text-[#5f6368]" aria-hidden />
            )}
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm text-[#202124]">{serp.siteName}</span>
            <span className="block truncate text-xs text-[#4d5156]">{breadcrumb(serp.url)}</span>
          </span>
        </div>
        <p className="mt-2 text-xl leading-snug text-[#1a0dab]">{serp.titleShown || <span className="italic text-[#70757a]">No title — Google will make one up</span>}</p>
        <p className="mt-1 text-sm leading-[1.58] text-[#4d5156]">
          {serp.descriptionShown || <span className="italic text-[#70757a]">No meta description — Google will pick text from the page</span>}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <WidthBar label="Title width" px={serp.titlePx} max={serp.titleMaxPx} />
        <WidthBar label="Description width" px={serp.descriptionPx} max={serp.descriptionMaxPx} />
      </div>
      <p className="text-xs text-muted-foreground">
        Preview of a desktop result. Google may still rewrite titles and descriptions it thinks don’t match the search.
      </p>
    </div>
  )
}

export function TagTable({ tags }: { tags: [string, string | null][] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">Tags found on the page</caption>
        <tbody className="divide-y divide-border">
          {tags.map(([name, value]) => (
            <tr key={name} className="align-top">
              <th scope="row" className="w-40 px-4 py-2.5 text-left font-medium text-muted-foreground sm:w-48">{name}</th>
              <td className="break-all px-4 py-2.5 text-foreground">
                {value ?? <span className="text-muted-foreground">Not set</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function MetaTagsVisual({ data }: { data: Record<string, unknown> }) {
  return (
    <div className="space-y-8">
      <section aria-labelledby="serp-heading">
        <h2 id="serp-heading" className="mb-3 text-base font-semibold text-foreground">Google preview</h2>
        <SerpPreview serp={data.serp as Serp} />
      </section>
      <section aria-labelledby="tags-heading">
        <h2 id="tags-heading" className="mb-3 text-base font-semibold text-foreground">Tags found</h2>
        <TagTable tags={data.tags as [string, string | null][]} />
      </section>
    </div>
  )
}
