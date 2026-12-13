'use client'

import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import type { ShareImage, SocialData } from '@/lib/seo/checks/social'
import { Filter, Panel, StatStrip, formatBytes } from './shared'

type Platform = 'facebook' | 'x' | 'linkedin' | 'whatsapp'

function ShareImg({ src, className }: { src: string | null; className: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-neutral-100 text-neutral-400 ${className}`}>
        <ImageOff className="h-6 w-6" aria-hidden />
        <span className="sr-only">No image</span>
      </div>
    )
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={`object-cover ${className}`} />
}

const clamp = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** Approximations of each platform's link card, drawn in their own light styling for accuracy. */
function Preview({ p, d }: { p: Platform; d: SocialData }) {
  const font = { fontFamily: 'Helvetica, Arial, sans-serif' }
  if (p === 'facebook') {
    return (
      <div className="mx-auto max-w-[500px] overflow-hidden rounded-md border border-[#dadde1] bg-white" style={font}>
        <ShareImg src={d.image} className="aspect-[1.91/1] w-full" />
        <div className="border-t border-[#dadde1] bg-[#f0f2f5] px-3 py-2.5">
          <p className="text-xs uppercase text-[#65676b]">{d.domain}</p>
          <p className="mt-0.5 font-semibold leading-snug text-[#050505]">{clamp(d.title, 88)}</p>
          {d.description && <p className="mt-0.5 line-clamp-1 text-sm text-[#65676b]">{d.description}</p>}
        </div>
      </div>
    )
  }
  if (p === 'x') {
    const large = d.card === 'summary_large_image' && d.twitterImage
    return large ? (
      <div className="mx-auto max-w-[500px]" style={font}>
        <div className="relative overflow-hidden rounded-2xl border border-[#cfd9de]">
          <ShareImg src={d.twitterImage} className="aspect-[1.91/1] w-full" />
          <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded bg-black/70 px-1.5 py-0.5 text-[13px] text-white">{clamp(d.twitterTitle, 70)}</span>
        </div>
        <p className="mt-1 text-[13px] text-[#536471]">From {d.domain}</p>
      </div>
    ) : (
      <div className="mx-auto flex max-w-[500px] overflow-hidden rounded-2xl border border-[#cfd9de] bg-white" style={font}>
        <ShareImg src={d.twitterImage} className="h-[130px] w-[130px] shrink-0 border-r border-[#cfd9de]" />
        <div className="min-w-0 px-3 py-3">
          <p className="text-[15px] text-[#536471]">{d.domain}</p>
          <p className="text-[15px] text-[#0f1419]">{clamp(d.twitterTitle, 70)}</p>
          <p className="line-clamp-2 text-[15px] text-[#536471]">{d.twitterDescription}</p>
        </div>
      </div>
    )
  }
  if (p === 'linkedin') {
    return (
      <div className="mx-auto max-w-[552px] overflow-hidden rounded-lg border border-[#e0e0e0] bg-white" style={font}>
        <ShareImg src={d.image} className="aspect-[1.91/1] w-full" />
        <div className="bg-[#eef3f8] px-3 py-2">
          <p className="line-clamp-2 text-sm font-semibold text-[rgba(0,0,0,0.9)]">{d.title}</p>
          <p className="mt-0.5 text-xs text-[rgba(0,0,0,0.6)]">{d.domain}</p>
        </div>
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-[360px] rounded-lg bg-[#d9fdd3] p-1" style={font}>
      <div className="flex overflow-hidden rounded-md bg-[#f7f8fa]">
        <ShareImg src={d.image} className="h-[88px] w-[88px] shrink-0" />
        <div className="min-w-0 px-2.5 py-2">
          <p className="line-clamp-2 text-sm font-medium leading-snug text-[#111b21]">{d.title}</p>
          <p className="mt-0.5 line-clamp-1 text-xs text-[#667781]">{d.description}</p>
          <p className="mt-0.5 text-xs text-[#667781]">{d.domain}</p>
        </div>
      </div>
      <p className="px-2 py-1.5 text-sm text-[#027eb5] underline">{d.url}</p>
    </div>
  )
}

export function SocialVisual({ data }: { data: Record<string, unknown> }) {
  const d = data.social as SocialData
  const img = data.image as ShareImage | null
  const [platform, setPlatform] = useState<Platform>('facebook')
  return (
    <div className="space-y-8">
      <Panel
        id="share-heading"
        title="Share preview"
        action={
          <Filter
            label="Platform"
            value={platform}
            onChange={setPlatform}
            options={[{ value: 'facebook', label: 'Facebook' }, { value: 'x', label: 'X' }, { value: 'linkedin', label: 'LinkedIn' }, { value: 'whatsapp', label: 'WhatsApp' }]}
          />
        }
      >
        <div className="rounded-lg border border-border bg-white p-6">
          <Preview p={platform} d={d} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Close approximations; each app may crop and truncate slightly differently and caches previews for a while after you change tags.</p>
      </Panel>
      <StatStrip
        stats={[
          { label: 'Image size', value: img?.size ? `${img.size.width}×${img.size.height}` : '—', hint: 'Best: 1200×630' },
          { label: 'File size', value: formatBytes(img?.bytes) },
          { label: 'Format', value: img?.size?.format.toUpperCase() ?? img?.contentType?.replace('image/', '').toUpperCase() ?? '—' },
          { label: 'X card', value: <span className="text-sm font-medium">{d.card}</span> },
        ]}
      />
    </div>
  )
}
