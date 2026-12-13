# Deployment Guide

A Next.js blog with SEO tools served by API routes (`/api/tools/*`). Deploy to any Node-compatible host.

For production, set the Upstash Redis keys from `.env.local.example` so rate limits and cache are shared across serverless instances. Everything works without them, with per-instance limits.

## Option A — Vercel (Recommended)

1. Push to GitHub
2. Import the repo in Vercel
3. Add the environment variables from `.env.local.example` (optional, recommended)
4. Deploy

## Option B — Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting    # use existing firebase.json
firebase deploy --only hosting
```

The included `firebase.json` uses the Next.js framework adapter (`frameworksBackend`).
