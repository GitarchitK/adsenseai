import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  compress: true,
  productionBrowserSourceMaps: false,
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options',    value: 'nosniff' },
          { key: 'X-Frame-Options',            value: 'DENY' },
          { key: 'X-XSS-Protection',           value: '1; mode=block' },
          { key: 'Referrer-Policy',            value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy',         value: 'camera=(), microphone=(), geolocation=()' },
          // Strict-Transport-Security — tells browsers to always use HTTPS
          { key: 'Strict-Transport-Security',  value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
      {
        source: '/(.*)\\.(svg|png|jpg|jpeg|gif|ico|woff|woff2)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      // API routes — no caching, no indexing
      {
        source: '/api/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate' },
          { key: 'X-Robots-Tag',  value: 'noindex' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      // Posts about the retired AdSense scanner tool -> closest manual guides
      { source: '/blog/how-to-use-adsense-checker-ai',      destination: '/blog/how-to-check-adsense-approval',  permanent: true },
      { source: '/blog/ai-adsense-approval-checker',        destination: '/blog/how-to-check-adsense-approval',  permanent: true },
      { source: '/blog/adsense-approval-checker-tool-free', destination: '/blog/adsense-approval-requirements', permanent: true },
      { source: '/blog/adsense-readiness-score-explained',  destination: '/blog/adsense-approval-requirements', permanent: true },
      // Removed or merged posts -> the post that now covers the topic
      { source: '/blog/mythos-ai-review', destination: '/blog/does-google-adsense-allow-ai-content', permanent: true },
      { source: '/blog/mythos-ai-vs-other-ai-tools', destination: '/blog/does-google-adsense-allow-ai-content', permanent: true },
      { source: '/blog/how-i-use-mythos-ai-for-adsense-blogs', destination: '/blog/does-google-adsense-allow-ai-content', permanent: true },
      { source: '/blog/adsense-approval-success-case-study', destination: '/blog/adsense-approval-requirements', permanent: true },
      { source: '/blog/why-adsense-rejects-sites', destination: '/blog/why-adsense-keeps-rejecting-my-site', permanent: true },
      { source: '/blog/adsense-rejected-how-to-fix', destination: '/blog/why-adsense-keeps-rejecting-my-site', permanent: true },
      { source: '/blog/optimize-website-for-adsense-approval', destination: '/blog/how-to-get-adsense-approved-first-time', permanent: true },
      { source: '/blog/monetize-website-without-adsense', destination: '/blog/website-monetization-strategies', permanent: true },
      { source: '/blog/adsense-getting-ready-status', destination: '/blog/adsense-approval-time', permanent: true },
      { source: '/blog/best-traffic-sources-for-adsense', destination: '/blog/minimum-traffic-for-adsense-approval', permanent: true },
      // Pages from the retired app
      { source: '/pricing',          destination: '/blog', permanent: true },
      { source: '/auth/:path*',      destination: '/account', permanent: true },
      { source: '/dashboard/:path*', destination: '/blog', permanent: true },
      { source: '/dashboard',        destination: '/blog', permanent: true },
      // Redirect www to non-www (or vice versa) — pick one canonical form
      // Uncomment if needed:
      // { source: '/(.*)', has: [{ type: 'host', value: 'adsensechecker.in' }], destination: 'https://www.adsensechecker.in/:path*', permanent: true },
    ]
  },
}

export default nextConfig
