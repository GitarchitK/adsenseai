import type { MetadataRoute } from 'next'
import { POSTS } from '@/lib/posts'
import { liveTools } from '@/lib/seo/registry'

const BASE = 'https://www.adsensechecker.in'

const latestPost = POSTS.reduce((max, p) => (p.modified > max ? p.modified : max), POSTS[0].modified)

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    // Core pages
    { url: BASE,                  lastModified: new Date(latestPost),   changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${BASE}/blog`,        lastModified: new Date(latestPost),   changeFrequency: 'weekly',  priority: 0.9 },
    { url: `${BASE}/about`,       lastModified: new Date('2026-06-28'), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE}/contact`,     lastModified: new Date('2026-06-28'), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/privacy`,     lastModified: new Date('2026-12-13'), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${BASE}/terms`,       lastModified: new Date('2026-12-13'), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${BASE}/pricing`,     lastModified: new Date('2026-12-13'), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/refund-policy`, lastModified: new Date('2026-12-13'), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE}/shipping-policy`, lastModified: new Date('2026-12-13'), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE}/disclaimer`,  lastModified: new Date('2026-05-17'), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${BASE}/sitemap`,     lastModified: new Date(latestPost),   changeFrequency: 'weekly',  priority: 0.3 },
    // SEO tools
    { url: `${BASE}/tools`,       lastModified: new Date('2026-12-13'), changeFrequency: 'weekly',  priority: 0.9 },
    ...liveTools().map((t) => ({
      url: `${BASE}/tools/${t.slug}`,
      lastModified: new Date('2026-12-13'),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    // Blog posts
    ...POSTS.map((p) => ({
      url: `${BASE}/blog/${p.slug}`,
      lastModified: new Date(p.modified),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
}
