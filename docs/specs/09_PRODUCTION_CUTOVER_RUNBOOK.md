# Tennis Suite — Production Cutover Runbook (`sports.tmsavannah.com`)

> Target branch: `audit/leaf-nodes` → `main`  
> Verified baseline: `npm run typecheck` (0 errors), `npm test` (40/40 suites, 289/289 tests), `npx playwright test --workers=1` (57/57 passed), `npm run build` (144/144 routes).

## 1. Pre-Deploy Environment Variable Matrix

Configure these in your production host (Vercel project settings / runtime secret manager). **Never commit secrets or `.env` to Git.**

| Group | Variables | Audit Status / Action Required |
|---|---|---|
| **Database (PostgreSQL)** | `DATABASE_URL`, `DIRECT_URL` | **BLOCKER:** Local `.env` still references the dead Supabase host (`postgres.dorqveyclhmssenqborg`). Provision/point to live Postgres (direct + pooled URL if using PgBouncer). |
| **Supabase Storage** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` (`tournament-assets`) | Verify active bucket and service role key for `/api/upload`. |
| **Auth & App** | `JWT_SECRET`, `NEXT_PUBLIC_APP_URL` (`https://sports.tmsavannah.com`), `ALLOWED_BASE_DOMAINS` (`sports.tmsavannah.com,tennis-suite.vercel.app`) | Generate a strong random `JWT_SECRET` (32+ bytes). `NEXT_PUBLIC_APP_URL` is used for trusted checkout/callback redirects (`CR-018`/`CR-019`). |
| **Sandbox Gate** | `ENABLE_SANDBOX` | **MUST be unset or `"false"` in production** so `/api/validation/execute` and `/api/sandbox/*` fail closed with `404`. |
| **Upstash Redis** | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | **ACTION:** `included-labrador-146354.upstash.io` failed DNS (`ENOTFOUND`). Rate limiting safely degrades to in-memory fallback (`60s` circuit breaker), but live Upstash restores distributed rate limits & live score buffering. |
| **TMS Mail Gateway** | `MAIL_SERVER_URL` (`https://tms-mail.tmsavannah.com`), `MAIL_CLIENT_ID`, `MAIL_SECRET`, `CONTACT_INBOX_EMAIL` | **BLOCKER:** Current `MAIL_CLIENT_ID` returns `403 Unknown client_id.` on `/contact`. Rotate/register credentials so contact, registration, and staff emails deliver. |
| **M-Pesa Gateway** | `GATEWAY_API_KEY`, `GATEWAY_WEBHOOK_SECRET`, `MPESA_ENVIRONMENT` (`production`), `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY` | Verify webhook secret matches `pay.tmsavannah.com` callback signer. |
| **Stripe** | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Confirm live keys and webhook endpoint `/api/webhooks/stripe`. |
| **Observability (Sentry)** | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | Verify source-map upload token and alert routing. |

---

## 2. Database Schema Sync

This branch adds a **nullable `@unique` column `sourceReference`** on `Transaction` (`prisma/schema.prisma`, `CR-007`/`CR-008`) for exact M-Pesa STK Push correlation.

1. **Pre-flight duplicate check** (run against production Postgres):
   ```sql
   SELECT COUNT(*) FROM "Transaction";
   -- If sourceReference already exists:
   SELECT "sourceReference", COUNT(*)
   FROM "Transaction"
   WHERE "sourceReference" IS NOT NULL
   GROUP BY "sourceReference"
   HAVING COUNT(*) > 1;
   ```
2. **Apply schema** (using production `DIRECT_URL`):
   ```bash
   npx prisma generate
   npx prisma db push
   ```
   *(Do **NOT** run `prisma/seed.ts` in production — it is destructive/dev-only.)*
3. **Verify client & column**:
   ```sql
   SELECT column_name, is_nullable
   FROM information_schema.columns
   WHERE table_name = 'Transaction' AND column_name = 'sourceReference';
   ```
   Expect `sourceReference | YES`.

---

## 3. Post-Deploy Smoke Test Checklist

Run against `https://sports.tmsavannah.com` immediately after deploying:

- [ ] **Public Entry:** `/`, `/features`, `/pricing`, `/about`, `/leaderboards`, `/tournaments` return `200 OK` with zero console errors.
- [ ] **Sandbox Closed:** `POST /api/validation/execute` returns **`404`** when `ENABLE_SANDBOX` is unset.
- [ ] **Auth Hardening:**
  - `POST /api/auth/login` with invalid JSON returns `400` (`CR-003`).
  - `POST /api/auth/register` with duplicate email returns `409` (`CR-004`).
  - `/login?redirect=https://evil.example` blocks open redirect.
- [ ] **Mail Delivery:** Submit `/contact` with a test message — confirm `200` and receipt at `CONTACT_INBOX_EMAIL` (verifies `MAIL_CLIENT_ID` fix).
- [ ] **Payments Security:**
  - Unauthenticated `POST /api/payments/mpesa/stkpush` returns **`401`** (`CR-007`).
  - Unsigned `POST /api/payments/mpesa/callback` returns **`401`**.
  - Authenticated `/checkout` shows server-derived tournament fee (not client query param).
- [ ] **Role Routing & Watch PWA:**
  - Unauthenticated `/app` redirects to `/login?error=unauthorized`.
  - Authenticated `HOST`, `PLAYER`, `REFEREE`, `MARSHALL`, `BROADCASTER`, `DELEGATE`, `MANAGER` route cleanly to their dashboards.
  - `/live/[id]` renders active tournament tabs and SSE updates.
  - `/watch` opens circular bezel scoring UI for `REFEREE`/`HOST`/`ADMIN`.
- [ ] **Broadcast Telemetry:** `/app/dashboards/broadcaster/output` calls `/api/broadcast/latest?tournamentId=...` with `200` (no `400` loop).

---

## 4. Rollback Procedure

1. **Application Rollback:** Promote the previous known-good deployment in Vercel (instant zero-downtime rollback).
2. **Database Compatibility:** `Transaction.sourceReference` is **nullable**, so the previous application build remains schema-compatible without dropping the column.
3. **If M-Pesa / Email Credentials Fail:**
   - Rotate `MAIL_CLIENT_ID` / `MAIL_SECRET` in Vercel and redeploy (contact form fails closed with `502`, no data corruption).
   - If Upstash DNS is degraded, `src/lib/rate-limit.ts` automatically falls back to `MemoryLimiter` for 60s windows so requests continue without `500` errors.
