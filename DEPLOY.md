# Deployment Guide

This is a static Next.js blog with no backend services. Deploy to any Node-compatible host.

## Option A — Vercel (Recommended)

1. Push to GitHub
2. Import the repo in Vercel
3. Deploy — no environment variables required

## Option B — Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting    # use existing firebase.json
firebase deploy --only hosting
```

The included `firebase.json` uses the Next.js framework adapter (`frameworksBackend`).
