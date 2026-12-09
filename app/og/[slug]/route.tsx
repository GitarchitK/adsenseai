import { ImageResponse } from 'next/og'
import { POSTS } from '@/lib/posts'

// One 1200×630 share image per post, rendered at build time.
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }))
}

const CRIMSON = '#C6282E'

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = POSTS.find((p) => p.slug === slug)
  if (!post) return new Response('Not found', { status: 404 })

  const size = post.title.length > 70 ? 54 : post.title.length > 45 ? 62 : 70

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          background: '#11131C', color: '#FFFFFF', padding: '72px 80px', borderLeft: `16px solid ${CRIMSON}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 30, fontWeight: 600 }}>
          <div
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44,
              borderRadius: 8, background: CRIMSON, marginRight: 18,
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
          AdSense Checker AI
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 26, color: '#B2B6C4', marginBottom: 20 }}>{post.category}</div>
          <div style={{ fontSize: size, fontWeight: 700, lineHeight: 1.15, letterSpacing: -1 }}>{post.title}</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: '#B2B6C4' }}>
          <span style={{ color: CRIMSON, fontWeight: 600 }}>adsensechecker.in</span>
          <span>{post.readMinutes} min read · by Archit Karmakar</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
