import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AdSense Checker AI',
    short_name: 'AdSense Guides',
    description: 'Independent guides on Google AdSense approval, policy compliance, and website monetization.',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#C6282E',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
