# Tennis Suite — As-Is System Overview

**Repo:** `Mercy-Em-t/tennis_suite` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Base:** `origin/main` (`dd7e8b0`) | **Date:** 2026-12-22

A complete, code-verified overview of Tennis Suite as-is in `tennis-suite` (`work/reconciled-latest`), structured to support documentation, database/API test planning, and QA/V&V work.

---

## 1. Tech Stack & Runtime Topology

- **Framework:** Next.js `16.2.9` (App Router, Turbopack), React `19.2.4`, TypeScript `5` (`package.json`, `next.config.ts`).
- **Database & ORM:** PostgreSQL via Prisma `5.22.0` (`prisma/schema.prisma`).
- **Hosting:** Vercel (`prisma generate && next build` in `vercel.json`) serving [https://sports.tmsavannah.com](https://sports.tmsavannah.com).
- **Realtime / Caching / Observability:** Upstash Redis + Ratelimit (`@upstash/redis`, `@upstash/ratelimit`), Server-Sent Events (SSE) + in-memory `EventEmitter` (`src/lib/eventEmitter.ts`), Sentry (`@sentry/nextjs`).
- **UI & Data Export:** CSS Modules + Framer Motion + Lucide + `@dnd-kit` (pool drag-and-drop) + Recharts + `swr` + `papaparse` / `xlsx` / `exceljs` / `jspdf` (CSV/Excel imports & PDF draw exports).
- **Companion Shell:** Native WearOS Kotlin/Compose scaffold in `watch-app/app/src/main/java/com/tennissuite/watch/MainActivity.kt` (currently a UI stub with a `TODO: Connect to API` Sync button) alongside a web Watch PWA at `/watch/*`.

---

## 2. Database Schema — 23 Prisma Models (`prisma/schema.prisma`)

### A. Identity, Multi-Tenancy & Core Tournament Graph

| Model | Key Role & Relations | Notable State / JSON Fields |
|---|---|---|
| **Club** | Multi-tenant club branding (`subdomain` unique, `primaryColor`, `logoUrl`). Owns `Tournament[]`. | — |
| **User** | Global user account (`email` unique, `passwordHash` bcrypt, `role`, `globalXp`, `trustScore`, `skillLevel`, `playstyle`). Links to `Team[]` (`TeamRoster`), `Staff[]`, `Tournament[]` (`HostTournaments`). | `role` string (`PLAYER`, `HOST`, `REFEREE`, `MARSHALL`, `BROADCASTER`, `DIRECTOR`); `badges` & `availability` stored as JSON strings. |
| **Tournament** | Central tenant entity (`slug` unique, `clubId`, `hostId`, `sportType`, `formatType`, `maxTeams`, `allowMultiCategory`, dates, fees, branding). Owns `Team[]`, `Pool[]`, `Match[]`, `Court[]`, `Staff[]`, `AuditLog[]`, `LedgerEntry[]`. | `globalState` (`NORMAL`/`SUSPENDED`), `registrationPhase` (`PRE_REGISTRATION`/`CLOSED`/`EARLY`/`LATE`), `currentStage` (`POOL`/`KNOCKOUTS`/`FINALS`), `lifecyclePhase` (`PRE_TOURNAMENT`/`DURING_TOURNAMENT`/`POST_TOURNAMENT`/`ARCHIVED`). |
| **Staff** | Per-tournament staff assignment (`userId`, `tournamentId`, `role`: `REFEREE`/`MARSHALL`/`ADMIN`, `status`: `PENDING`/`APPROVED`/`REJECTED`). Assigned to `Court[]` as referee or marshall. | — |
| **Court** | Physical court in a tournament (`courtType`, `status`: `IDLE`/`WARMUP`/`IN_PROGRESS`/`MAINTENANCE`, `refereeId`, `marshallId`). Owns `Match[]`. | — |
| **Team** | Registered entry (`franchiseName`, `tournamentId`, `isCheckedIn`, `isLateRegistration`, `stripeSessionId` unique). Links to `User[]`, `PoolTeam[]`, `Match[]` (`TeamA`/`TeamB`), `PreOrder[]`, `LedgerEntry[]`. | `categories` JSON string array; `status` (`ACTIVE`/`WITHDRAWN`/`DISQUALIFIED`); `paymentStatus` (`PENDING_PAYMENT`/`REGISTERED`). |
| **Pool & PoolTeam** | Versioned category pools (`category`, `versionId`, `status`: `ACTIVE`/`LOCKED`, `isPublished`). `PoolTeam` joins `Pool` + `Team` (`@@unique([poolId, teamId])`, `seed`, `isLateAssign`). | `PoolTeam.stats` JSON string (wins/losses/sets cache). |
| **Match** | Core scoring & progression record (`tournamentId`, `courtId`, `poolId`, `teamAId`/`teamBId`, `placeholderA`/`placeholderB`, `nextMatchId`, `winnerId`, `umpireId`, `umpireCode` 6-digit PIN, `orderIndex`, `offlineVersion`, `lastSyncedAt`). Owns `AuditLog[]`. | `status` (`PENDING`/`SCHEDULED`/`IN_PROGRESS`/`DISPUTED`/`COMPLETED`/`REQUIRES_INTERVENTION`); `stage` (`POOL`/`KNOCKOUTS`/`SEMI`/`FINAL`); `scoreState` & `previousScoreState` JSON strings. |

### B. Finance & Payments

- **Transaction:** M-Pesa STK Push tracking (`amount`, `phoneNumber`, `merchantRequestId`, `checkoutRequestId`, `mpesaReceiptNumber`, `status`: `PENDING`/`COMPLETED`/`FAILED`, `tournamentId`, `teamName`, `categories` JSON storing `{ list, email }`).
- **LedgerEntry:** Financial split per team registration (`grossAmount` in cents, `platformFee`, `hostPayout`; FK to `Tournament` & `Team`).
- **RainmakerFee:** Broker deal fees (`brokerName`, `dealAmount`, `feePercent`, `payoutAmount`).
- **PartnerPayout:** Vendor/partner payouts (`partnerName`, `service`, `amountOwed`, `status`).
- **PreOrder:** Merch/gear pre-orders linked to `Team`.
- **SponsorROI:** Sponsor impressions and click-through counts.

### C. Operations, Telemetry, Fan Engagement & Audit

- **AuditLog:** Immutable action trail (`matchId`, `tournamentId`, `action`, `details`, `userId`).
- **IncidentReport:** Referee-filed `MEDICAL` / `CODE_VIOLATION` / `DISPUTE` records.
- **Equipment & BallCan:** Court/broadcast gear checkout and ball-can wear lifecycle (`NEW`/`IN_PLAY`/`RETIRED`).
- **FreeAgent:** Solo players available for LFG blind-draw drafting (`skillLevel`, `playstyle`, `status`: `AVAILABLE`/`DRAFTED`).
- **PlayerStat:** Per-match player stats (`aces`, `doubleFaults`, `unforcedErrors`, `winners`).
- **FanPrediction:** Fan tournament winner picks.
- **Lead:** Marketing lead capture (`ORGANIZER`/`PLAYER`/`BROADCASTER`).

**Important Schema Observations for Your Tests & V&V:**

1. **All "enums" and nested payloads are `String` columns** (not Postgres `ENUM` or `Json`), so invalid states/malformed JSON must be validated at the API/service layer — great target for contract & schema tests.
2. **Secondary models have un-enforced string IDs (no Prisma `@relation` FKs):** `Transaction.tournamentId`, `PlayerStat`, `FanPrediction`, `RainmakerFee`, `PartnerPayout`, `SponsorROI`, `Equipment`, `BallCan`, `FreeAgent`, `IncidentReport`, and `Match.poolId`/`Match.nextMatchId`. Referential integrity on delete/archive is currently application-enforced, not DB-enforced.

---

## 3. Authentication, RBAC & Multi-Tenancy

- **Session Auth (`src/lib/auth.ts`):** HS256 JWT stored in the `auth_token` HTTP cookie (24h expiry, via `jose`), carrying `sub`, `roles[]`, and `context` (`activeRole`, `organizationId`, `activeTournamentId`, `assignedCourtId`).
- **Edge Routing & RBAC (`src/middleware.ts`):**
  - Enforces **Gate 2**: redirects `/dashboards/referee*` to `/referee*`.
  - Guards `/app*`, `/referee*`, and `/dashboards*` with JWT verification and role-to-dashboard allowlists, logging violations asynchronously to `/api/audit`.
  - **Subdomain routing:** `app.*` rewrites to `/app/*`; custom club hostnames outside `ALLOWED_BASE_DOMAINS` (`localhost`, `sports.tmsavannah.com`, `tennis-suite.vercel.app`) rewrite to `/clubs/[hostname]/*`.
- **API Route Guards (`src/lib/auth/require-auth.ts`):**
  - `requireAuth(allowedRoles?)` checks the `auth_token` cookie + role whitelist.
  - `requireTournamentAccess(tournamentId, allowedStaffRoles)` permits global `HOST`/`ADMIN` or `APPROVED` tournament `Staff` matching the allowed staff role.
- **Tenant Data Isolation (`src/lib/prisma/tenantAwarePrisma.ts`):** `getTenantPrisma(tournamentId)` uses Prisma `$extends` to inject `tournamentId` into queries/writes across 18 tenant-scoped models. Backed by custom ESLint rule `tennis/enforce-tenant-gating` (`scripts/eslint-plugin-tennis.mjs`) and `scripts/audit_tenant_isolation.js`.

---

## 4. Application Surface (Pages & Personas)

### Public / Marketing (`src/app/(marketing)/`)

- `/` (Landing with live active tournaments), `/tournaments` (live Prisma directory), `/tournaments/[id]/profile`, `/tournaments/[id]/register`, `/tournaments/[id]/apply`, `/tournaments/[id]/staff/apply`, `/live/[id]` (spectator broadcast), `/leaderboards`, `/checkout`, `/login`, `/register`, `/host-onboarding`, `/about`, `/contact`, `/features`, `/pricing`, `/privacy`, `/terms`.

### Authenticated Role Workspaces (`src/app/app/dashboards/`)

| Role / Workspace | Routes | Core Responsibilities |
|---|---|---|
| **Host & Tournament Command Center** | `/app/dashboards/host/*`, `/app/dashboards/tournaments/create`, `/app/dashboards/tournaments/[id]/*` (`pools`, `bracket`, `dispatcher`, `financials`, `operations`, `settings`, `staff`, `matches/[matchId]/score`, `override`) | Full tournament lifecycle (`PreTournamentView` to `DuringTournamentView` to Post/Archive), CSV/Excel bulk import, drag-and-drop pool builder, court match dispatcher, branding/uploads, accordion settings, financials, staff approval. |
| **Referee** | `/app/dashboards/referee/*` (canonical `/referee`) | Referee Hub, assigned tournament pools (`RefereePoolsView`), live match scoring, 6-digit player-umpire PIN generation, incident reporting. |
| **Court Marshall** | `/app/dashboards/marshall`, `/app/dashboards/marshal/[tournamentId]`, `/app/dashboards/tournaments/marshall` | Court readiness, ball cans, equipment tracking, player check-in / queue flow. |
| **Player & Player-Umpire** | `/app/dashboards/player/*`, `/app/team/profile` | Player passport, tournament view/history, category check-in, claiming a match as Play6Ump umpire via PIN. |
| **Broadcaster & Network** | `/app/dashboards/broadcaster/*` (`output`, `output/v2`), `/app/dashboards/broadcast`, `/app/dashboards/network` | Live broadcast overlays (v1 & v2), real-time score ticker feeds, video sync. |
| **Delegate / Director / Manager / Monitor** | `/app/dashboards/delegate/*` (`audit`, `compliance`, `crisis`, `financials`, `ledger`, `operations`, `settings`), `/app/dashboards/manager`, `/app/monitor`, `/app/dashboards/validation` | Oversight, kill-switch / emergency suspension, dispute resolution, compliance scans, ledger audit, live system monitor, validation dashboard. |
| **Watch PWA & Sandboxes** | `/watch`, `/watch/score/[matchId]`, `/watch/status`, `/app/sandbox/*` (23 sandbox pages) | Wrist-sized scoring UI + interactive role/feature sandboxes (`automaton`, `play6ump`, `draws`, `compliance`, `director`, `host`, etc.). |

---

## 5. API Surface — 161 Route Handlers (`src/app/api/`)

Grouped by functional domain:

1. **Auth & Onboarding (10 routes):** `auth/login`, `register`, `guest-register`, `onboard-host`, `signout`, `sso/club`, `token-swap`, `onboarding/initialize-factory`, `stripe-link`, `user/delete`.
2. **Tournament Lifecycle & Registration (16 routes):** `tournaments` CRUD, `active`, `launch`, `register`, `registration-stream` (SSE), `import`, `template`, `checkout`, `staff`, `teams/[teamId]/*` (`status`, `withdraw`), `telemetry`, `broadcast`, `calculate-standings`.
3. **Pools & Brackets (15 routes):** `pools/*` (`add`, `approve`, `commit`, `dispatch-emails`, `generate-matches`, `move`, `publish`, `reject`, `reorder`, `revert`, `submit`, `[poolId]/stream`), `bracket`, `bracket/draft`, `generate-bracket`.
4. **Matches, Dispatch & Officiating (19 routes):** `tournaments/[id]/dispatch`, `matches/assign`, `matches/generate`, `matches/[matchId]/*` (`score`, `override`, `auto-dispatch`, `call-referee`, `forfeit`, `incident`, `intervention`), top-level `matches/[matchId]/*` (`audit`, `delegate`, `finalize`, `score`, `stream`), `match/score`, `match/undo`, `referee/hub`, `referee/matches/[id]/umpire-pin`.
5. **Payments, Treasury & Compliance (15 routes):** `payments/mpesa/*` (`stkpush`, `callback`, `status`), `payments/stripe`, `checkout/*`, `webhooks/stripe`, `finance`, `revenue/distribute`, `compliance/*` (`archive-and-prune`, `isolation-scan`, `ledger-verify`, `tax-export`).
6. **Director, Delegate, Monitor & Operations (24 routes):** `director/*` (`archive`, `audit`, `broadcast`, `broadcast-alert`, `broadcast-override`, `disputes`, `disqualify`, `health`, `killswitch`, `ledger`, `override-score`, `payouts`, `reseed-bracket`, `settings`, `staff`), `delegate/override`, `monitor/*` (`intervene`, `ping`, `stream`, `telemetry`), `operations/*` (`clean-sessions`, `diagnostics`, `shift-handover`, `stream`).
7. **Broadcast, Watch, IoT & Sync (12 routes):** `broadcast/*` (`[matchId]`, `latest`, `sse`), `ticker/sse`, `watch/match/[matchId]`, `watch/score`, `iot/scoreboard`, `video/sync`, `sync/offline`, `osi/message`, `cron/flush-scores`, `system/status`.
8. **Player, LFG, Social, AI & Misc (23+ routes):** `player/*`, `players`, `lfg`, `predictions`, `reviews`, `upsell`, `vip`, `leads`, `contact`, `upload`, `inventory`, `incidents`, `disputes`, `notifications`, `ai/*` (`agent/query`, `agent/reschedule`, `hype-reel`, `storytelling`), `agents/*` (`resolution`, `scheduler`, `support`), `social/publish`, `sandbox/*` (7 routes).

---

## 6. Core Domain Engines & External Integrations (`src/lib/`)

- **Domain Engines (`src/lib/engine/`):**
  - `src/lib/engine/scoring.ts` — Tennis point/game/set/tiebreak/super-tiebreak/no-ad state machine.
  - `src/lib/engine/pool.ts`, `bracket.ts`, `progression.ts` — Pool seeding/standings, knockout generation, winner advancement.
  - `src/lib/engine/scheduler.ts`, `staff_scheduler.ts`, `lfg_drafter.ts` — Court collision-free dispatch, staff scheduling, LFG blind-draw pairing.
  - `src/lib/engine/finance.ts`, `outlier_detection.ts`, `dispute_resolution.ts`, `match-buffer.ts`, `fabric.ts`, `analytics.ts`, `cinematic_ai.ts`.
- **Offline-First & Split-Brain Resilience (`src/lib/resilience/` & `src/lib/osi/`):**
  - `src/lib/resilience/OfflineSyncManager.ts` — `localStorage` action queue, monotonic sequence numbers, 3s polling / `online` event replay, and split-brain conflict callback (`SERVER` vs `LOCAL`), paired with `EdgeClientModule`, `StateRehydrationModule`, `SyncReconciliationModule`, and OSI-layered session/transport modules.
- **External Integrations:**
  - **M-Pesa:** `src/app/api/payments/mpesa/stkpush/route.ts` delegates to the centralized gateway `https://pay.tmsavannah.com/api/mpesa-initiate` using `GATEWAY_API_KEY` (note: legacy direct-Safaricom `src/lib/mpesa.ts` is still imported but unused in `stkpush`).
  - **Stripe:** Checkout sessions & webhook handler (`/api/payments/stripe`, `/api/webhooks/stripe`).
  - **Email (3 pathways currently exist):**
    1. Centralized `tms-mail.tmsavannah.com` HTTP dispatch with short-lived HS256 JWT (`src/lib/mail/dispatch.ts`) — used by registration/M-Pesa callbacks.
    2. Direct SMTP via `nodemailer` to `tms-mail.tmsavannah.com:587` in `src/app/api/contact/route.ts`.
    3. `resend` SDK in `src/lib/email.ts`.
  - **Stubs (`src/lib/stubs/` & `src/lib/external/`):** Calendar, Notification, Payment stubs + FCM/Twilio wrappers.

---

## 7. Existing Documentation & Simulation Scripts Already in the Repo

Before writing new docs from scratch, note what is already in the repo (some up-to-date, some older):

- **SRS & Discovery Docs:** `docs/SRS/` (`1_Introduction.md`, `2_Overall_Description.md`, `3_Interface_Specification.md`, `PROOF_OF_WORK.md`), `docs/sre_workforce_output/SRS.md` + `TraceabilityMatrix.md`, `RequirementsCatalogue.json`, `UseCaseLibrary.json`.
- **Architecture & Personas (Docusaurus site in `docs/`):** `docs/docs/architecture/system_map.md`, `docs/docs/tournament-lifecycle.md`, `docs/PWA_ARCHITECTURE.md`, and `docs/docs/dashboard personas/personas/` (7 phase-1 persona specs).
- **Recent Walkthroughs:** `walkthroughs/2026-08-05/frontend_integration_fixes.md` and `walkthroughs-2026-07-21/`.
- **Simulation & Seed Scripts (`scripts/`):** `simulate-tournament.ts`, `simulate-knockout-only.ts`, `simulate-multi-category.ts`, `simulate-live-actors.ts`, plus `seed-*.ts` and `audit_tenant_isolation.js`.

---

## 8. Key QA, V&V & Production-Readiness Gaps (As-Is Baseline)

When moving into testing and hardening, these are the sharpest concrete gaps visible right now:

1. **Test Coverage & 4 Broken Tests:** Only **13 Vitest files (29 tests)** exist across 161 API routes and 17 engine modules — **25 pass, 4 fail** due to mock/contract drift (`lfg_drafter.test.ts`, `tournaments/__tests__/route.test.ts` x2, `algorithms.integration.test.ts`), and there are no DB-backed integration or E2E tests yet.
2. **Security & Auth Hardening:**
   - `src/lib/auth.ts` falls back to a hardcoded `'fallback-super-secret-key-for-development'` if `JWT_SECRET` is unset (should fail fast in production).
   - `requireTournamentAccess` grants global `HOST` users access to **any** `tournamentId` without verifying `tournament.hostId === user.id` (IDOR risk across hosts).
   - `eslint.config.mjs` currently downgrades `tennis/enforce-tenant-gating` and React hooks rules to `"warn"` (160 warnings total).
3. **Serverless / Vercel Compatibility Risks:**
   - `src/app/api/upload/route.ts` writes uploaded images to local disk (`public/uploads`), which is read-only / ephemeral on Vercel serverless (needs Supabase Storage, R2, or Vercel Blob for production).
   - In-memory `EventEmitter` (`src/lib/eventEmitter.ts`) for SSE won't fan out across multiple serverless instances without Redis pub/sub.
   - `src/middleware.ts` triggers Next.js 16's deprecation warning (`middleware` to `proxy` convention).
4. **Data & Integration Consistency:**
   - Three different mail mechanisms (`tms-mail` HTTP API, `nodemailer` raw SMTP with hardcoded recipient `memurugat@gmail.com` in `contact/route.ts`, and `resend`).
   - Legacy `src/lib/mpesa.ts` still sits alongside `pay.tmsavannah.com` gateway calls, and `mpesa/callback` creates teams without linking a `User` or `LedgerEntry`.
   - 23 `/app/sandbox/*` pages and 7 `/api/sandbox/*` routes are compiled into the production build — verify whether those should be gated behind an env flag in production.
   - Schema validation: `String`-based statuses/JSON fields and un-enforced foreign keys on secondary models need strict runtime validation (e.g., Zod schemas) and DB migration planning if tightening them to Postgres enums/FKs.

---

## Next Step

Once the "as-desired" spec is outlined, map out a structured **Test & V&V Plan** (unit/engine tests, Prisma/DB contract tests, API RBAC & tenant-isolation tests, and E2E critical flows) and start fixing the 4 drifting tests and top production blockers first.
