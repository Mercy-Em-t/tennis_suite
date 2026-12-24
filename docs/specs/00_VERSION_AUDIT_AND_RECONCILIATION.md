# 00 — Version Audit & Reconciliation Log

**Repo:** `Mercy-Em-t/tennis_suite` | **Clean Copy Path:** `c:\Users\user\Documents\TEmurugatCom\New tab\tennis-suite` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Date:** 2026-12-22

Complete forensic record of how all 5 `D:\` folders, GitHub branches, and the live deployment at [https://sports.tmsavannah.com](https://sports.tmsavannah.com) were audited, merged, rebased, conflict-resolved, and verified.

---

## 1. Source Version Audit

| Source | Git Base | Contents Found | Relation to `sports.tmsavannah.com` |
|---|---|---|---|
| **Live site (`sports.tmsavannah.com`)** | `dd7e8b0` (`2026-07-25`) | Vercel deployment serving inline footers on `/about` & `/contact` and hardcoded mock `/tournaments` list | Current production |
| **GitHub `origin/main`** | `dd7e8b0` (`2026-07-25`) | `refactor: transition mpesa payments to centralized tms-pay-gateway` | Exact match to live site |
| **GitHub `origin/copilot/deployment-failure-investigation`** | `9d4c21d` (`2026-08-17`, +2 commits) | Relaxes blocking ESLint rules in `eslint.config.mjs` and fixes `mpesaReceiptNumber` to `mpesa_receipt` in `src/app/api/payments/mpesa/callback/route.ts` | Unmerged CI/build fix |
| **`D:\TENNIS SUITE`** (`16/08/2026`) | `dd7e8b0` (re-cloned `2026-08-15`) | Tracked code matches `main` (except `prisma/schema.prisma` locally switched to `sqlite`), plus untracked Aug 5–7 files: `MarketingFooter.tsx`, `preTournament.module.css`, `walkthroughs/2026-08-05/`, `SWE_2030_Tasks/`, `docs/sre_workforce_output/` | Tracked code = `main`; held the 2 missing UI files needed by `Copy (2)` |
| **`D:\TENNIS SUITE - Copy (2)`** (`05/08/2026`) | `dd7e8b0` (`2026-07-25`) | Newest uncommitted Aug 5 feature work (26 modified source files): mobile-responsive marketing & registration UI, live Prisma `/tournaments` directory, expanded `/live/[id]`, SMTP `/api/contact`, accordion Tournament Settings, Player Management moved to `DuringTournamentView.tsx`, local `/api/upload`, per-category M-Pesa callback, Prisma enum rewrite attempt, stripped `middleware.ts` | Unpushed Aug 5 work (broken as-is due to missing `MarketingFooter.tsx`, `preTournament.module.css`, and `nodemailer`) |
| **`D:\TENNIS SUITE CLONE`** (`25/07/2026`) | `9f7cb1a` (`2026-07-24`) | 1 commit behind `main` with 1,626 deleted/dirty files | Outdated |
| **`D:\TENNIS SUITE - Copy`** (`06/07/2026`) | `7530b17` (`2026-06-30`) | June 30 snapshot + July 5 sprint notes | Outdated |
| **`D:\TENNIS TRAINER`** (`08/06/2026`) | None | Original May 2026 vanilla HTML/CSS/JS prototype | Legacy prototype |

---

## 2. Clean Reconciled Repository Layout

- **Location:** `c:\Users\user\Documents\TEmurugatCom\New tab\tennis-suite` (nothing in `D:\` or parent `.git` was modified; nothing pushed to GitHub).
- **`main` branch:** Untouched at `dd7e8b0` (`origin/main` — live production).
- **`work/reconciled-latest` branch** (checked out, upstream unset so pushes cannot accidentally hit `main`):
  - `a007e9f` — `feat: reconcile Aug 5 feature work, companion UI, nodemailer, and force-dynamic pages`
  - `5df20b5` — `Unblock CI lint and fix MPESA callback type error` (cherry-picked from `9d4c21d`)
  - `3d8d843` — `Relax blocking lint rules causing CI failure` (cherry-picked from `3d8ab0d`)
  - `dd7e8b0` — `refactor: transition mpesa payments to centralized tms-pay-gateway` (live base)

---

## 3. Explicit Conflict Resolutions & Decisions Made

| Item | Conflict / Issue | Resolution Applied |
|---|---|---|
| **`prisma/schema.prisma`** | `Copy (2)` had an incomplete enum conversion (missing `PRE_REGISTRATION` and incompatible with `JSON.stringify` / live Postgres); `TENNIS SUITE` was locally flipped to `sqlite` | Kept `origin/main` PostgreSQL `String`-column schema intact |
| **`src/middleware.ts` vs `src/proxy.ts`** | `Copy (2)` replaced full RBAC + subdomain middleware with a stripped-down stub; both folders also had untracked `src/proxy.ts` (Next.js 16 errors if both exist) | Kept `origin/main`'s full RBAC + multi-tenant subdomain `src/middleware.ts` and omitted `src/proxy.ts` |
| **Missing UI companions** | `Copy (2)` imported `MarketingFooter.tsx` and `preTournament.module.css`, which only existed untracked in `D:\TENNIS SUITE` | Copied both files from `D:\TENNIS SUITE` into `work/reconciled-latest` |
| **Missing `nodemailer` dependency** | `src/app/api/contact/route.ts` imported `nodemailer`, which was absent from `package.json` | Installed `nodemailer` and `@types/nodemailer` |
| **Static prerender failure on `/` and `/tournaments`** | Both pages queried Prisma at build time without `dynamic = 'force-dynamic'`, crashing `next build` when DB was unreachable | Added `export const dynamic = 'force-dynamic';` to `src/app/(marketing)/page.tsx` and `src/app/(marketing)/(public)/tournaments/page.tsx` |
| **Crash/error logs & scratch files** | `hs_err_pid22128.log`, `replay_pid22128.log`, `tsc_errors.log` tracked on `main`; `scratch.ts`, `scratch2.ts`, `test-db.ts`, `src/app/api/cleanup-dummies/` untracked in `D:\` | Deleted the 3 stale logs and excluded all scratch files |
| **`.env` & Database Status** | `D:\TENNIS SUITE - Copy (2)\.env` held full env var set; `D:\TENNIS SUITE\.env` only had SQLite vars | Copied `Copy (2)\.env` (confirmed gitignored by `.env*`). Note: its old Supabase tenant (`postgres.dorqveyclhmssenqborg`) is unavailable (`ENOTFOUND`) — update `DATABASE_URL`/`DIRECT_URL` with a fresh Supabase or local Postgres URL before running live DB commands |

---

## 4. Verification Baseline (`work/reconciled-latest` @ `a007e9f`)

| Check | Result | Notes |
|---|---|---|
| `npx prisma generate` | **PASS** | Prisma Client v5.22.0 generated |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | 0 TypeScript errors |
| `npm run lint` (`eslint`) | **PASS** | 0 errors, 160 warnings (from relaxed CI rules in `3d8d843` / `5df20b5`) |
| `npm run build` (`prisma generate && next build`) | **PASS** | 168/168 static pages generated cleanly |
| `npm test` (`vitest run`) | **25 passed / 4 failed** | 10/13 test files pass. Pre-existing fixture/mock drift on `main`: `lfg_drafter.test.ts` (missing `createdAt`), `tournaments/__tests__/route.test.ts` x2 (missing `contactEmail`), `algorithms.integration.test.ts` (missing `tournament.findUnique` mock) |

---

## 5. Reconciled Aug 5 Feature Files Included (24 + 2 + Docs)

- **Marketing & Public (8):** `live/[id]/page.tsx`, `tournaments/[id]/profile/page.tsx`, `tournaments/[id]/register/page.tsx`, `tournaments/page.tsx`, `about/page.tsx`, `contact/page.tsx`, `landing.module.css`, `page.tsx`
- **API Routes (11):** `auth/guest-register/route.ts`, `contact/route.ts`, `payments/mpesa/callback/route.ts`, `referee/hub/route.ts`, `tournaments/[id]/pools/generate-matches/route.ts`, `pools/move/route.ts`, `pools/reorder/route.ts`, `pools/submit/route.ts`, `tournaments/[id]/register/route.ts`, `tournaments/route.ts`, `upload/route.ts`
- **Dashboards (5):** `referee/tournaments/[tournamentId]/RefereePoolsView.tsx`, `referee/tournaments/[tournamentId]/page.tsx`, `tournaments/[id]/DuringTournamentView.tsx`, `tournaments/[id]/PreTournamentView.tsx`, `tournaments/[id]/settings/page.tsx`
- **Companion UI Files (2):** `src/components/marketing/MarketingFooter.tsx`, `src/app/app/dashboards/tournaments/[id]/preTournament.module.css`
- **Documentation Artifacts:** `walkthroughs/2026-08-05/`, `docs/sre_workforce_output/`
