# Deployment Guide

A Next.js blog with SEO tools served by API routes (`/api/tools/*`). Deploy to any Node-compatible host.

For production, set these from `.env.local.example`:

- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`: **required for full audits in production.** Audits run as jobs across many short requests, and their progress, page data and reports must be shared between serverless instances. Also used for rate limits and cache.
- `GOOGLE_PSI_API_KEY`: Page Speed, Page Weight, Mobile-Friendliness and the audit's speed section
- `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`, `AI_DAILY_BUDGET_USD`): AI summaries, suggestions and the AI tools
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`: bot check on the audit and AI tools

- `NEXT_PUBLIC_FIREBASE_*` (web config) and `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` (service account): accounts and sign-in. Without them, sign-in is hidden and the account page says accounts aren't available.

Every tool still works without the optional keys; the affected sections say what isn't configured.

### Firebase accounts setup

1. Firebase console → Authentication → Sign-in method: enable **Google** and **Email/Password → Email link (passwordless sign-in)**.
2. Authentication → Settings → Authorized domains: add `adsensechecker.in`, `www.adsensechecker.in` and your Vercel preview domain.
3. Firestore Database: create it (production mode), then deploy the rules and indexes from this repo:
   `npx firebase deploy --only firestore:rules,firestore:indexes,storage`
4. Sessions are 14-day httpOnly cookies issued by the server; "Sign out on all devices" revokes them.

Audit routes: start (120 s), each batch (60 s) and finish (300 s, which runs the speed test and AI plan). Check your Vercel plan allows a 300-second function duration.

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
