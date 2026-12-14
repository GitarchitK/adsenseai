# Deployment Guide

A Next.js blog with SEO tools served by API routes (`/api/tools/*`). Deploy to any Node-compatible host.

For production, set these from `.env.local.example`:

- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`: **required for full audits in production.** Audits run as jobs across many short requests, and their progress, page data and reports must be shared between serverless instances. Also used for rate limits and cache.
- `GOOGLE_PSI_API_KEY`: Page Speed, Page Weight, Mobile-Friendliness and the audit's speed section
- `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`, `AI_DAILY_BUDGET_USD`): AI summaries, suggestions and the AI tools
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`: bot check on the audit and AI tools
- `NEXT_PUBLIC_FIREBASE_*` (web config) and `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` (service account): accounts and sign-in. Without them, sign-in is hidden and the account page says accounts aren't available.
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`: payments. **The paywall switches on only when these and the Firebase server keys are set**; until then every audit report is free in full.
- `RESEND_API_KEY` / `RECEIPT_FROM`: receipt emails (optional).
- `FIREBASE_STORAGE_BUCKET`: where unlocked reports are kept for 12 months (defaults to the web config's bucket).

Every tool still works without the optional keys; the affected sections say what isn't configured.

### Background and weekly audits

1. Upstash console → QStash: copy `QSTASH_URL`, `QSTASH_TOKEN` and both signing keys into Vercel.
2. Add `CRON_SECRET` (a long random string). `vercel.json` runs `/api/cron/daily` once a day; it queues due weekly audits and emails pass-expiry reminders.
3. Deploy the Firestore indexes (below): the weekly query needs the `sites` index.
4. Emails need `RESEND_API_KEY` and `RECEIPT_FROM`.

Without QStash, audits still work (the browser drives them) and weekly audits are hidden from the site.
`ADMIN_EMAILS` lets those accounts see orders at `/admin`.

### Before taking real money (test mode)

1. Sign in on the site, run a full audit, and unlock it with a Razorpay test card or `success@razorpay` UPI.
2. Check the report shows in full, the purchase appears on `/account` and in `/admin`, and the receipt arrives.
3. In the Razorpay dashboard, refund that payment and confirm the report returns to the preview.
4. Buy the pass, run an audit while signed in (it unlocks by itself), and save a site.
5. Only then switch to live keys.

### Razorpay setup

1. Start with **test mode** keys (`rzp_test_…`) and run a full purchase, a failed payment and a refund before switching to live keys.
2. Dashboard → Webhooks → add `https://www.adsensechecker.in/api/pay/webhook` with events `payment.captured`, `order.paid`, `payment.failed` and `refund.processed`, and set `RAZORPAY_WEBHOOK_SECRET` to its secret.
3. Dashboard → Settings → Payment capture: automatic capture is recommended (the site also captures authorised payments itself).
4. Razorpay's website review needs the pricing, terms, privacy, refund (`/refund-policy`), delivery (`/shipping-policy`) and contact pages, which are all linked from the footer.

### Firebase accounts setup

1. Firebase console → Authentication → Sign-in method: enable **Google** and **Email/Password → Email link (passwordless sign-in)**.
2. Authentication → Settings → Authorized domains: add `adsensechecker.in`, `www.adsensechecker.in` and your Vercel preview domain.
3. Firestore Database and Storage: create both (production mode), then deploy the rules and indexes from this repo:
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
