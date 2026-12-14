# Paid Full-Site Audit — Plan

Status: **built (phases A–F), launch checks pending** · Updated 2026-12-15. Pending: a Razorpay test-mode run, QStash and CRON_SECRET setup, deployed Firestore indexes (see DEPLOY.md).

Goal: turn the full-site audit into a paid product with a deeper "advanced" report.

| Product | Price | What it is |
|---------|-------|------------|
| **Report unlock** | ₹29 per report | One full audit report, unlocked forever (kept 12 months). |
| **30-day pass** | ₹299, one-time | 30 days of access, no auto-renew. Full reports included (fair use: 30 audits), sites up to 5,000 pages, weekly re-audits with email alerts, history and comparison. |

Decisions already made: Firebase Auth + Firestore (existing project `archit-dbabc`); free preview, pay to unlock; Razorpay one-time payments (Orders API) for both products.

---

## 1. Free preview vs paid report

The audit itself always runs; what changes is how much of the report is shown.

| Section | Free preview | ₹29 / pass |
|---------|:-:|:-:|
| Overall score, category scores, summary | ✓ | ✓ |
| Site overview numbers (pages, depth, status codes) | ✓ | ✓ |
| Top 3 “fix these first” items, with fixes | ✓ | ✓ |
| All findings, every affected page | count only | ✓ |
| Page explorer, CSV export, PDF | — | ✓ |
| AI action plan | — | ✓ |
| Advanced sections (§2) | teaser counts | ✓ |
| Pages per audit | 1,000 | 1,000 (₹29) · 5,000 (pass) |

**The locked data never reaches the browser.** The report page asks the server for the report; the server checks the visitor's entitlement and removes locked sections before sending it. A CSS blur over real data would be trivially bypassable.

Previews are free but still rate-limited (and bot-checked) because each audit costs crawl time, and AI only runs after unlock, so free previews cost no OpenAI money.

---

## 2. Advanced audit (what the paid report adds)

Built on the existing whole-site crawl, these sections justify the price:

1. **Speed by page type.** PageSpeed Insights on the homepage and one representative page per section (e.g. `/blog/…`, `/product/…`, `/category/…`), up to 6 pages: Core Web Vitals and top fixes for each template, not just the homepage.
2. **Site-wide image audit.** File size, format and broken-image checks for up to 500 images across the site (currently only per page).
3. **External broken links.** Up to 300 unique outbound links checked (currently internal only).
4. **Structured data coverage.** Which page types have which schema, rich-result eligibility per page, and missing required properties at scale.
5. **Section scorecards.** Scores and top issues per site section, so you can see that `/blog/` is fine but `/category/` is the problem.
6. **Internal anchor text.** Site-wide generic anchors (“click here”), and pages linked only with weak anchors.
7. **Hreflang validation.** Return links between language versions across the whole site.
8. **AdSense readiness section.** Required pages, privacy-policy wording, ads.txt, unfinished pages and AI policy-risk review, built into the audit (this site's audience).
9. **AI content review of key pages.** E-E-A-T and helpfulness review of the 10 most-linked pages, plus suggested titles and descriptions for every page with a title or description problem.
10. **Comparison with your last audit** (pass holders): score changes, fixed issues, new issues, pages added or removed.

---

## 3. Accounts (Firebase)

- **Sign-in:** Google, and email link (passwordless). Firebase Auth on the client; the server verifies the ID token with `firebase-admin` and sets a secure, httpOnly session cookie (`createSessionCookie`), so server routes and the report page know who is signed in.
- **When sign-in is required:** not to run a preview. Required to pay, to view unlocked reports and to use pass features. An anonymous preview is claimed by the account at unlock time.
- **Account page** `/account`: pass status and expiry, audits used this period, purchases and receipts, saved sites, sign out.

### Firestore schema

```
users/{uid}           email, name, createdAt,
                      pass: { activeUntil, orderId } | null,
                      usage: { periodStart, audits }
orders/{orderId}      uid, product: 'report' | 'pass', reportId?, amount (paise), currency,
                      status: 'created' | 'paid' | 'failed' | 'refunded',
                      razorpayOrderId, razorpayPaymentId?, createdAt, paidAt?
reports/{reportId}    uid | null, site, score, pages, createdAt, unlockedBy: 'order' | 'pass' | null,
                      storagePath, expiresAt
sites/{siteId}        uid, url, weekly: boolean, lastReportId, lastScore, nextRunAt
payment_events/{id}   raw webhook events (idempotency + audit trail)
```

**Report storage.** The full report JSON goes to Firebase Storage (`reports/{reportId}.json`), because a 5,000-page report can exceed Firestore's 1 MB document limit; Firestore holds the metadata above. Unlocked reports are kept 12 months; previews 30 days (current behaviour).

Firestore security rules: clients can read only their own `users`, `orders`, `reports` and `sites` documents; all writes go through the server (Admin SDK).

---

## 4. Payments (Razorpay)

One-time payments through the **Orders API** for both products.

1. User clicks **Unlock report — ₹29** or **Get 30-day pass — ₹299** (signed in).
2. `POST /api/pay/order` creates a Razorpay order server-side (amount fixed on the server: 2900 or 29900 paise; never taken from the browser), stores `orders/{id}` as `created`, and returns the order id and public key.
3. Razorpay Checkout opens (UPI, cards, netbanking, wallets).
4. On success, `POST /api/pay/verify` checks the signature (HMAC-SHA256 of `order_id|payment_id` with the key secret), marks the order `paid` and grants access **in a Firestore transaction** (idempotent: a second call changes nothing).
5. **Webhook** `POST /api/pay/webhook` (`payment.captured`, `payment.failed`, `refund.processed`) verifies `X-Razorpay-Signature` with the webhook secret and applies the same idempotent grant. This covers users who close the tab mid-payment. Refunds revoke access.
6. A receipt email is sent (Resend): product, amount, payment id, date.

**Granting access.** ₹29: `reports/{id}.unlockedBy = 'order'`. Pass: `users/{uid}.pass.activeUntil = max(now, current activeUntil) + 30 days` (buying again extends rather than overlaps); `usage` resets.

**Fair use for pass holders:** 30 full audits per 30-day period; beyond that, previews continue and further unlocks are ₹29 each.

### Compliance pages (required for Razorpay account activation)

- **Pricing page** `/pricing`, listing both products and what each includes.
- **Refund and cancellation policy** `/refund-policy`.
- **Terms of service** update: paid digital service, fair use, pass terms, no auto-renewal.
- **Privacy policy** update: account data, payment processing by Razorpay, emails.
- **Delivery policy**: digital delivery, instant access after payment (Razorpay asks for a shipping/delivery policy even for digital goods).
- Contact page: already present (Razorpay requires a working email and phone or address).

---

## 5. Background audits (needed for weekly re-audits)

Today an audit advances only while a browser tab keeps calling “next batch”. Weekly re-audits have no browser, so batches must chain themselves on the server.

**Upstash QStash** (same provider as the Redis store): each batch, when it finishes, publishes a message that triggers the next batch; the finish step does the same for the report. Messages are signed and retried on failure. Benefits:

- weekly re-audits run unattended;
- every audit (paid or free) keeps running if the user closes the tab, and the progress page becomes a viewer rather than the driver;
- a daily **Vercel Cron** job (works on the Hobby plan) queues the week's re-audits for saved sites.

**Email alerts** (Resend) after each weekly re-audit: new score, change since last week, new critical problems, link to the report. Also: pass expiry reminder 3 days before.

---

## 6. History and comparison (pass)

- **Dashboard** `/account/audits`: every report with site, date, score and change.
- **Saved sites** `/account/sites`: add a site, toggle weekly re-audits.
- **Comparison** in the report: score and category deltas, issues fixed, new issues, pages added or removed, comparing check ids and affected pages between two reports of the same site.

---

## 7. Interface

- Report page: preview with a clear unlock panel (price, what's included, Unlock or Get pass), the same workspace style.
- Pricing page in the site's calm style: two cards, a comparison table and FAQs.
- Sign-in dialog instead of a separate page, so users don't lose the report they're looking at.
- “Pass active until 14 January” in the workspace sidebar for pass holders.

---

## 8. Build phases

| Phase | Scope |
|-------|-------|
| **A. Accounts** | Firebase client + Admin SDK, Google + email-link sign-in, session cookies, account page, Firestore rules |
| **B. Payments** | Razorpay orders, checkout, verify, webhook, idempotent grants, receipts, pricing + policy pages |
| **C. Paywall** | Server-side report redaction, unlock flow, claiming anonymous reports, report storage in Firebase Storage |
| **D. Advanced audit** | The 10 sections in §2 |
| **E. Background audits** | QStash-driven batches, progress page as viewer, saved sites, weekly re-audits, cron, email alerts |
| **F. History** | Dashboard and report comparison |
| **G. Launch checks** | Razorpay test-mode run end to end, webhook test on a preview deployment, admin view of orders, docs |

Each phase is its own commit; payments are tested only in Razorpay **test mode** until you switch keys.

---

## 9. What you need to provide

| Item | Where | Used for |
|------|-------|----------|
| Firebase web config + service account JSON | Firebase console, project `archit-dbabc` | Sign-in, Firestore, Storage |
| Enable Google and Email-link sign-in | Firebase Auth → Sign-in method | Accounts |
| Razorpay **test** key id, key secret, webhook secret | Razorpay dashboard (test mode) | Payments |
| Resend API key and a verified sending domain | resend.com | Receipts, alerts |
| Upstash Redis + QStash tokens | console.upstash.com | Job state, background audits |
| Business name and GST status | You | Receipts and pricing wording |

---

## 10. Things to decide or be aware of

1. **GST.** Prices shown as “₹29” and “₹299”, assumed inclusive of all taxes. If you're GST-registered, receipts should show GST; tell me your GSTIN and business name.
2. **AdSense timing.** You removed the old paid app before AdSense review. Selling a paid service on an AdSense site is allowed, but it changes what reviewers see. Same recommendation as before: keep this on the branch until the review is done.
3. **Costs per paid audit.** Crawl compute, up to 6 PageSpeed tests (free quota), and AI review of 10 pages plus the action plan (roughly ₹1–3 with the default model). Comfortably inside ₹29.
4. **Vercel plan.** The finish step needs 300-second functions; check your plan allows them.
