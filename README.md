# AdSense Checker AI — Publisher Blog

A Next.js (App Router) publisher blog covering Google AdSense approval, low value content fixes, high CPC niches, E-E-A-T, and website monetization strategies.

## Architecture

- **UI**: `app/**/page.tsx` (home, blog index, blog posts, about, contact, privacy, terms, disclaimer, sitemap)
- **Shared components**: `components/` (navbar, footer, author box, theme provider, UI primitives)
- **Static assets**: `public/` (icons, logo, og-image)

There is no backend, database, auth, payments, or AI integration. All content is statically authored in `app/blog/**/page.tsx`.

## Local setup

```bash
npm install
npm run dev
```

No environment variables are required.

## Build

```bash
npm run build
npm run start
```

## Deployment

The site is a static Next.js app and can be deployed to any Node-compatible host (Vercel, Firebase Hosting, Netlify, etc.).
