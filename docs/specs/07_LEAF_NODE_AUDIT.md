# Tennis Suite — Leaf-Node Audit Inventory

> Regenerated on 2026-12-24 on branch `audit/leaf-nodes`.
> Covers **every bottom leaf file** in `prisma/`, `src/`, and `scripts/` plus completed Domain 0 root cleanup.

## Domain 0 — Root Cleanup (Completed)

| Action | Item | Details |
|---|---|---|
| `[x] DELETE` | `infrastructure/suite/` | Removed 850 tracked compiled `.next/` build artifacts (12.66 MB). |
| `[x] DELETE` | `watch-app/.gradle/`, `watch-app/build/` | Removed 19 tracked Gradle cache/report files; preserved 5 Kotlin/Gradle source files. |
| `[x] DELETE` | `dev.db`, `prisma/dev.db` | Removed 2 legacy tracked SQLite binaries (233 KB); added `*.db` & `prisma/*.db` to `.gitignore`. |
| `[x] DELETE` | `src/proxy.ts.bak` | Removed obsolete proxy backup superseded by `src/middleware.ts`. |
| `[x] DELETE` | `unused/`, `scratch/`, `test-api.js`, `test-mail.ts` | Removed 17 dead/ad-hoc scripts & backup; dropped `"unused"` from `tsconfig.json`. |
| `[x] CONSOLIDATE` | `docs/archive/` | Moved `smartwatch` (as `smartwatch.md`), `walkthroughs/`, `walkthroughs-2026-07-21/`, `integration/`, `infrastructure/*.md`, `DOCS_AND_CLEANUP_SUMMARY.md`, `implementation_plan.md`, `BACKLOG.md`. |
| `[x] KEEP` | `.gitignore` + `.env.example` | Added `!.env.example`, `*.db`, `prisma/*.db`, `watch-app/.gradle/`, `watch-app/build/`. |

## Recommended Traversal Strategy: Hybrid (Top-Level BFS → Per-Domain DFS)

1. ~~Domain 0: Repo Root~~ → 2. ~~`prisma/`~~ → 3. ~~`src/ (root)`~~ → 4. ~~`src/lib/`~~ → 5. ~~`src/hooks/`~~ → 6. ~~`src/app/api/`~~ → 7. ~~`src/components/`~~ → 8. ~~`src/app/(marketing)/`~~ → 9. ~~`src/app/app/`~~ → 10. ~~`src/app/ (other)`~~ → 11. ~~`scripts/`~~ — **ALL 11 DOMAINS COMPLETE (100%)**.

## Domain Summary

| # | Domain | Files | Total Lines | Test Files |
|---:|---|---:|---:|---:|
| 1 | `prisma/` | 3 | 481 | 0 |
| 2 | `src/ (root)` | 1 | 140 | 0 |
| 3 | `src/lib/` | 88 | 5806 | 21 |
| 4 | `src/hooks/` | 2 | 215 | 0 |
| 5 | `src/types/` | 0 | 0 | 0 |
| 6 | `src/app/api/` | 166 | 9548 | 5 |
| 7 | `src/components/` | 89 | 11196 | 0 |
| 8 | `src/app/(marketing)/` | 23 | 4230 | 0 |
| 9 | `src/app/app/` | 110 | 17242 | 0 |
| 10 | `src/app/ (other)` | 12 | 434 | 3 |
| 11 | `scripts/` | 13 | 1065 | 0 |
| | **TOTAL** | **507** | **50357** | **29** |

## Status Legend

- `[ ] Pending` — not yet reviewed
- `[x] KEEP` — verified sound as-is
- `[x] REFACTOR` — hardened/extracted/cleaned
- `[x] CONSOLIDATE` — merged/archived
- `[x] DELETE` — dead/unused/superseded

## `prisma/` (3 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `prisma/schema.prisma` | 331 | SCHEMA | [x] KEEP | 23 Postgres models verified against live Docker DB; follow-up: align status comments & add `@@index([tournamentId])` on tenant-scoped tables. |
| 2 | `prisma/seed.ts` | 117 | MODULE | [x] REFACTOR | Done: added `NODE_ENV === "production"` abort guard and full FK-ordered `deleteMany()` cleanup. |
| 3 | `prisma/seed-referee.ts` | 33 | MODULE | [x] REFACTOR | Done: added `NODE_ENV === "production"` abort guard and `SEED_REFEREE_EMAIL` / `SEED_REFEREE_PASSWORD` env overrides. |

## `src/ (root)` ( files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `src/middleware.ts` | 140 | MODULE | [x] REFACTOR | Done: strict RBAC extracted to `src/lib/auth/rbac.ts` (`player` blocked from `host` & `tournaments`; lowercase default role; `AbortSignal.timeout(1500)` on `/api/audit`). |

## `src/lib/` (88 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `src/lib/__tests__/coreUtils.test.ts` | 46 | TEST | [x] KEEP | Added in Batch 3A: tests for `slugify`, `MemoryLimiter`, and `getIpIdentifier`. |
| 2 | `src/lib/auth.ts` | 36 | MODULE | [x] KEEP | Clean JWT helper with fail-fast `JWT_SECRET` in production. |
| 3 | `src/lib/auth/__tests__/rbac.test.ts` | 81 | TEST | [x] KEEP | Added in Domain 2: unit tests covering role normalization, strict RBAC matrix, and fallback routing. |
| 4 | `src/lib/auth/__tests__/require-auth.test.ts` | 57 | TEST | [x] KEEP | Verifies role gating & cross-host IDOR protection. |
| 5 | `src/lib/auth/password.ts` | 19 | MODULE | [x] KEEP | Clean bcryptjs wrapper (`SALT_ROUNDS = 12`). |
| 6 | `src/lib/auth/rbac.ts` | 48 | MODULE | [x] KEEP | Added in Domain 2: canonical dashboard RBAC allowlist & fallback path helper. |
| 7 | `src/lib/auth/require-auth.ts` | 103 | MODULE | [x] KEEP | Fail-closed auth guard + `HOST` ownership check on `tournamentId`. |
| 8 | `src/lib/cache/tournament.ts` | 26 | MODULE | [x] KEEP | Imported by `src/app/(marketing)/(public)/tournaments/[id]/profile/page.tsx:10` (active `unstable_cache` helper). |
| 9 | `src/lib/context/TournamentContext.tsx` | 21 | COMPONENT | [x] KEEP | Active React context (13 refs). |
| 10 | `src/lib/email.ts` | 19 | MODULE | [x] DELETE | Done (Batch 5B): migrated `pools/dispatch-emails` & `pools/move` to `src/lib/mail/dispatch.ts` and removed stub (0 remaining refs). |
| 11 | `src/lib/engine/__tests__/algorithms.integration.test.ts` | 129 | TEST | [x] KEEP | Verified integration test (Phase 1 fixed). |
| 12 | `src/lib/engine/__tests__/fabric.test.ts` | 17 | TEST | [x] KEEP | Verified unit test for `fabric.ts`. |
| 13 | `src/lib/engine/__tests__/lfg_drafter.test.ts` | 44 | TEST | [x] KEEP | Verified unit test for `lfg_drafter.ts`. |
| 14 | `src/lib/engine/__tests__/loop1_telemetry.test.ts` | 80 | TEST | [x] KEEP | Canonical loop test (duplicate stub under `src/tests/loops/` deleted in Domain 10). |
| 15 | `src/lib/engine/__tests__/loop2_treasury.test.ts` | 121 | TEST | [x] KEEP | Canonical loop test (duplicate stub under `src/tests/loops/` deleted in Domain 10). |
| 16 | `src/lib/engine/__tests__/loop3_archival.test.ts` | 87 | TEST | [x] KEEP | Canonical loop test (duplicate stub under `src/tests/loops/` deleted in Domain 10). |
| 17 | `src/lib/engine/__tests__/outlier_detection.test.ts` | 50 | TEST | [x] KEEP | Verified unit test for `outlier_detection.ts`. |
| 18 | `src/lib/engine/__tests__/scoring.property.test.ts` | 75 | TEST | [x] KEEP | Property-based FSM fuzzing test (standard + super tiebreak). |
| 19 | `src/lib/engine/__tests__/scoring.test.ts` | 98 | TEST | [x] REFACTOR | Done (Batch 3B): fixed 2 `prefer-const` warnings. |
| 20 | `src/lib/engine/analytics.ts` | 49 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 21 | `src/lib/engine/bracket.ts` | 22 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 22 | `src/lib/engine/cinematic_ai.ts` | 33 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 23 | `src/lib/engine/dispute_resolution.ts` | 46 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 24 | `src/lib/engine/fabric.ts` | 18 | MODULE | [x] KEEP | Tested pure algorithm, not yet wired to API routes. |
| 25 | `src/lib/engine/finance.ts` | 36 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 26 | `src/lib/engine/legacy.ts` | 34 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 27 | `src/lib/engine/lfg_drafter.ts` | 51 | MODULE | [x] KEEP | Tested pure algorithm, not yet wired to API routes. |
| 28 | `src/lib/engine/match-buffer.ts` | 47 | MODULE | [x] REFACTOR | Done (Batch 3B): replaced manual `JSON.parse` with `safeParseScoreState`. |
| 29 | `src/lib/engine/outlier_detection.ts` | 38 | MODULE | [x] KEEP | Tested pure algorithm, not yet wired to API routes. |
| 30 | `src/lib/engine/pool.ts` | 36 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 31 | `src/lib/engine/progression.ts` | 31 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 32 | `src/lib/engine/registration.ts` | 30 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 33 | `src/lib/engine/scheduler.ts` | 35 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 34 | `src/lib/engine/scoring.ts` | 154 | MODULE | [x] KEEP | Core tennis scoring FSM (14 refs, property-tested). |
| 35 | `src/lib/engine/social_syndication.ts` | 39 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 36 | `src/lib/engine/staff_scheduler.ts` | 24 | MODULE | [x] KEEP | Unwired Pillar module (0 refs) — wire into API routes or prune later. |
| 36 | `src/lib/eventEmitter.ts` | 9 | MODULE | [x] KEEP | Clean HMR-safe EventEmitter singleton (5 refs). |
| 37 | `src/lib/external/fcm.ts` | 15 | MODULE | [x] KEEP | Mock FCM scaffold imported by `api/director/broadcast` & `killswitch`; keep until real FCM credentials wired. |
| 38 | `src/lib/external/twilio.ts` | 14 | MODULE | [x] KEEP | Mock Twilio scaffold imported by `api/director/killswitch`; keep until real Twilio credentials wired. |
| 39 | `src/lib/i18n/dict.json` | 26 | JSON | [x] DELETE | Done (Batch 3A): zero references across codebase; removed with empty `i18n/` dir. |
| 40 | `src/lib/logger.ts` | 48 | MODULE | [x] KEEP | Clean structured JSON logger with Sentry forwarding. |
| 41 | `src/lib/mail/dispatch.ts` | 123 | MODULE | [x] REFACTOR | Done (Batch 3C): lazy `getMailConfig()` env reading + 10s `AbortSignal.timeout` on both fetch calls (11 refs). |
| 42 | `src/lib/monitor/ClientHeartbeatMock.ts` | 20 | MODULE | [x] DELETE | Done (Batch 3B): dead mock generator (0 refs). |
| 43 | `src/lib/monitor/EmergencyInterventionService.ts` | 31 | MODULE | [x] REFACTOR | Done (Batch 3B): removed unused `systemHealth` import; in-memory prototype noted. |
| 44 | `src/lib/monitor/SystemHealthService.ts` | 80 | MODULE | [x] KEEP | Active in-memory store; constructor injects 3 mock seed records — replace with real telemetry later. |
| 45 | `src/lib/mpesa.ts` | 75 | MODULE | [x] KEEP | Legacy direct Daraja client still imported by `api/checkout/process/route.ts`; evaluate consolidation with M-Pesa Gateway in Domain 5 (`src/app/api/`). |
| 46 | `src/lib/osi/__tests__/serverSession.test.ts` | 69 | TEST | [x] KEEP | Added in Batch 3B: verifies real JWT checks & player IDOR binding. |
| 47 | `src/lib/osi/ApplicationModule.ts` | 62 | MODULE | [x] KEEP | Active client L7 wrapper (used by `AgentChat.tsx`). |
| 48 | `src/lib/osi/ServerApplicationModule.ts` | 87 | MODULE | [x] KEEP | Active server L7 handler for `SUPPORT_AGENT`. |
| 49 | `src/lib/osi/ServerSessionModule.ts` | 48 | MODULE | [x] REFACTOR | Done (Batch 3B): enforced real JWT `verifyToken()` + player `playerId` IDOR binding + tests. |
| 50 | `src/lib/osi/SessionModule.ts` | 45 | MODULE | [x] KEEP | Active client L5 layer. |
| 51 | `src/lib/osi/TransportModule.ts` | 50 | MODULE | [x] KEEP | Active client L4 HTTP transport to `/api/osi/message`. |
| 52 | `src/lib/osi/types.ts` | 46 | MODULE | [x] KEEP | Shared OSI envelope & error code types (7 refs). |
| 52 | `src/lib/permissions.ts` | 47 | MODULE | [x] DELETE | Done (Batch 3A): zero references across codebase. |
| 53 | `src/lib/player/__tests__/hubHelpers.test.ts` | 101 | TEST | [x] KEEP | Verified unit tests for player hub helpers (Phase 6). |
| 54 | `src/lib/player/hubHelpers.ts` | 142 | MODULE | [x] KEEP | Pure extracted player hub domain helpers (6 refs). |
| 55 | `src/lib/prisma.ts` | 24 | MODULE | [x] KEEP | Clean HMR-safe Prisma singleton with `match.update` emitter extension. |
| 56 | `src/lib/prisma/__tests__/db-integration.test.ts` | 146 | TEST | [x] KEEP | Live Docker Postgres integration suite (4 tests passing). |
| 57 | `src/lib/prisma/__tests__/tenantAwarePrisma.test.ts` | 37 | TEST | [x] KEEP | Verifies tenant scoping across models. |
| 58 | `src/lib/prisma/tenantAwarePrisma.ts` | 106 | MODULE | [x] KEEP | Verified `scopeTenantArgs` helper (Phase 1 hardened). |
| 59 | `src/lib/rate-limit.ts` | 85 | MODULE | [x] REFACTOR | Done (Batch 3A): deduped Upstash client via `./redis`, exported `MemoryLimiter`, added lazy pruning (`size > 1000`). |
| 60 | `src/lib/redis.ts` | 10 | MODULE | [x] KEEP | Single shared Upstash Redis client (3+ refs incl. `rate-limit.ts`). |
| 61 | `src/lib/resilience/EdgeClientModule.ts` | 35 | MODULE | [x] DELETE | Done (Batch 3B): only imported by deleted `SyncReconciliationModule.ts`. |
| 62 | `src/lib/resilience/OfflineSyncManager.ts` | 144 | MODULE | [x] REFACTOR | Done (Batch 3B): fixed `prefer-const` warning + added bound `online` listener cleanup. |
| 63 | `src/lib/resilience/StateRehydrationModule.ts` | 95 | MODULE | [x] DELETE | Done (Batch 3B): dead mock event-sourcing class (0 refs). |
| 64 | `src/lib/resilience/SyncReconciliationModule.ts` | 72 | MODULE | [x] DELETE | Done (Batch 3B): dead outbox class (0 refs). |
| 65 | `src/lib/sandbox/__tests__/gate.test.ts` | 28 | TEST | [x] KEEP | Verified production sandbox gate unit tests (Phase 5). |
| 66 | `src/lib/sandbox/gate.ts` | 10 | MODULE | [x] KEEP | Fail-closed sandbox gate across middleware + 7 API routes. |
| 67 | `src/lib/schemas/__tests__/schemas.test.ts` | 95 | TEST | [x] KEEP | Verified Zod schemas & safe parser unit tests. |
| 68 | `src/lib/schemas/index.ts` | 194 | MODULE | [x] KEEP | Canonical enums, safe JSON parsers & API request schemas (10 refs). |
| 69 | `src/lib/services/hostService.ts` | 39 | MODULE | [x] KEEP | Active SWR hook for Host dashboard (sandbox-gated via UI toggle). |
| 70 | `src/lib/services/managerService.ts` | 52 | MODULE | [x] REFACTOR | Done (Batch 3C): fixed broadcaster role count to include `BROADCASTER`/`BROADCAST`/`NETWORK`. |
| 71 | `src/lib/slug.ts` | 35 | MODULE | [x] KEEP | Clean `slugify` + `generateUniqueSlug` (tested in `coreUtils.test.ts`). |
| 72 | `src/lib/storage/upload.ts` | 61 | MODULE | [x] KEEP | Hardened Supabase Storage uploader with fail-closed prod behavior (Phase 5). |
| 73 | `src/lib/stubs/calendar_service.stub.ts` | 124 | MODULE | [x] DELETE | Done (Batch 3C): zero external references; removed with empty `stubs/` dir. |
| 74 | `src/lib/stubs/index.ts` | 56 | MODULE | [x] DELETE | Done (Batch 3C): zero external references; removed with empty `stubs/` dir. |
| 75 | `src/lib/stubs/notification_service.stub.ts` | 175 | MODULE | [x] DELETE | Done (Batch 3C): zero external references; removed with empty `stubs/` dir. |
| 76 | `src/lib/stubs/payment_processor.stub.ts` | 118 | MODULE | [x] DELETE | Done (Batch 3C): zero external references; removed with empty `stubs/` dir. |
| 77 | `src/lib/telemetry.ts` | 79 | MODULE | [x] REFACTOR | Done (Batch 3A): added `cleanupInterval?.unref?.()` so background timer never hangs Node/Vitest; in-memory Map noted for serverless. |
| 78 | `src/lib/tournaments/__tests__/factoryValidation.test.ts` | 68 | TEST | [x] KEEP | Verified unit tests for Tournament Factory validation (Phase 6). |
| 79 | `src/lib/tournaments/__tests__/playerStats.test.ts` | 70 | TEST | [x] KEEP | Verified unit tests for player tournament stats (Phase 3). |
| 80 | `src/lib/tournaments/__tests__/poolsWorkspace.test.ts` | 113 | TEST | [x] KEEP | Verified unit tests for pools workspace helpers (Phase 4). |
| 81 | `src/lib/tournaments/__tests__/rosterImport.test.ts` | 97 | TEST | [x] KEEP | Verified unit tests for roster CSV import (Phase 2). |
| 82 | `src/lib/tournaments/__tests__/settingsForm.test.ts` | 119 | TEST | [x] KEEP | Verified unit tests for settings form helpers (Phase 6). |
| 83 | `src/lib/tournaments/exportPoolsPdf.ts` | 28 | MODULE | [x] KEEP | Active PDF export helper for pools workspace (Phase 4). |
| 84 | `src/lib/tournaments/factoryValidation.ts` | 91 | MODULE | [x] KEEP | Pure extracted Tournament Factory validation & capacity math (Phase 6). |
| 85 | `src/lib/tournaments/playerStats.ts` | 62 | MODULE | [x] KEEP | Pure extracted player tournament stat helpers (Phase 3). |
| 86 | `src/lib/tournaments/poolsWorkspace.ts` | 228 | MODULE | [x] KEEP | Pure extracted pools workspace logic (Phase 4). |
| 87 | `src/lib/tournaments/rosterImport.ts` | 97 | MODULE | [x] KEEP | Pure extracted roster CSV import logic (Phase 2). |
| 88 | `src/lib/tournaments/settingsForm.ts` | 120 | MODULE | [x] KEEP | Pure extracted tournament settings form helpers (Phase 6). |

## `src/hooks/` (2 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `src/hooks/useLiveMatch.ts` | 70 | MODULE | [x] REFACTOR | Done (Domain 4): uses `safeParseScoreState` + fixes first-event latency spike. |
| 2 | `src/hooks/useOfflineQueue.ts` | 148 | MODULE | [x] KEEP | Active IndexedDB offline scoring queue (referee & umpire arenas). |

## `src/app/api/` (166 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `src/app/api/agents/resolution/route.ts` | 61 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 2 | `src/app/api/agents/scheduler/route.ts` | 24 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 3 | `src/app/api/agents/support/route.ts` | 55 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 4 | `src/app/api/ai/agent/query/route.ts` | 65 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 5 | `src/app/api/ai/agent/reschedule/route.ts` | 59 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 6 | `src/app/api/ai/hype-reel/route.ts` | 30 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 7 | `src/app/api/ai/storytelling/route.ts` | 31 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 8 | `src/app/api/archive/match/score/route.ts` | 81 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 9 | `src/app/api/archive/route.ts` | 57 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): requires `tournamentId` + `requireTournamentAccess(id, ["ADMIN"])`. |
| 10 | `src/app/api/audit/route.ts` | 48 | API_ROUTE | [x] REFACTOR | Done (Batch 5A): added `apiLimiter` + requires `x-internal-audit-secret` or valid JWT session cookie. |
| 11 | `src/app/api/auth/__tests__/security.test.ts` | 88 | TEST | [x] KEEP | Added in Batch 5A: verifies `guest-register` 409 takeover block & `token-swap` `status: 'APPROVED'`. |
| 12 | `src/app/api/auth/guest-register/route.ts` | 121 | API_ROUTE | [x] REFACTOR | Done (Batch 5A): CRITICAL account takeover fixed (returns 409 on existing email), rate limited, uses `signToken`/`hashPassword`/`randomBytes`. |
| 13 | `src/app/api/auth/login/route.ts` | 93 | API_ROUTE | [x] KEEP | Rate limited (`loginLimiter`), bcrypt verify, generic errors. |
| 14 | `src/app/api/auth/onboard-host/route.ts` | 86 | API_ROUTE | [x] REFACTOR | Done (Batch 5A): added `apiLimiter` + email normalization. |
| 15 | `src/app/api/auth/register/route.ts` | 109 | API_ROUTE | [x] REFACTOR | Done (Batch 5A): added `apiLimiter`, email normalization & 8-char password minimum. |
| 16 | `src/app/api/auth/signout/route.ts` | 12 | API_ROUTE | [x] KEEP | Clean cookie clear (`httpOnly`, `sameSite: strict`). |
| 17 | `src/app/api/auth/sso/club/route.ts` | 23 | API_ROUTE | [x] DELETE | Done (Batch 5A): mock `"Club Member X"` SSO endpoint (0 refs). |
| 18 | `src/app/api/auth/token-swap/route.ts` | 58 | API_ROUTE | [x] REFACTOR | Done (Batch 5A): validates/uppercases `targetRole` & enforces `status: 'APPROVED'`. |
| 18 | `src/app/api/broadcast/[matchId]/route.ts` | 58 | API_ROUTE | [x] KEEP | Public read-only broadcast / SSE live feed route. |
| 19 | `src/app/api/broadcast/latest/route.ts` | 27 | API_ROUTE | [x] KEEP | Public read-only broadcast / SSE live feed route. |
| 20 | `src/app/api/broadcast/sse/route.ts` | 78 | API_ROUTE | [x] KEEP | Public read-only broadcast / SSE live feed route. |
| 21 | `src/app/api/checkout/mpesa/callback/route.ts` | 52 | API_ROUTE | [x] REFACTOR | Done (Batch 5A): fail-closed `503` if `GATEWAY_WEBHOOK_SECRET` unset + `source_reference` check. Flagged: legacy Daraja island (with `checkout/process` & `lib/mpesa.ts`). |
| 22 | `src/app/api/checkout/process/route.ts` | 169 | API_ROUTE | [x] KEEP | Auth-gated legacy Daraja checkout (0 UI refs); candidate for future deletion with `checkout/mpesa/callback` & `lib/mpesa.ts`. |
| 23 | `src/app/api/checkout/session/route.ts` | 113 | API_ROUTE | [x] KEEP | Auth + `checkoutLimiter` active Stripe checkout endpoint. |
| 24 | `src/app/api/compliance/__tests__/security.test.ts` | 97 | TEST | [x] KEEP | Added in Batch 5C: verifies 401 auth gates, validation 404 in prod, staff role allowlist. |
| 24b | `src/app/api/compliance/archive-and-prune/route.ts` | 44 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): CRITICAL unauthenticated DB wipe closed via `requireAuth(["ADMIN"])`. |
| 25 | `src/app/api/compliance/isolation-scan/route.ts` | 39 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireAuth(["ADMIN", "DIRECTOR"])`. |
| 26 | `src/app/api/compliance/ledger-verify/route.ts` | 45 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireAuth(["ADMIN", "DIRECTOR", "HOST"])`. |
| 27 | `src/app/api/compliance/tax-export/route.ts` | 34 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireAuth(["ADMIN", "DIRECTOR", "HOST"])`. |
| 28 | `src/app/api/contact/__tests__/route.test.ts` | 60 | TEST | [x] KEEP | Verified unit tests (Phase 5). |
| 29 | `src/app/api/contact/route.ts` | 49 | API_ROUTE | [x] KEEP | Hardened with `apiLimiter`, Zod, `escapeHtml`, `tms-mail` (Phase 5). |
| 30 | `src/app/api/crm/webhook/route.ts` | 28 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 31 | `src/app/api/cron/flush-scores/route.ts` | 62 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 32 | `src/app/api/delegate/override/route.ts` | 77 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 33 | `src/app/api/director/archive/route.ts` | 50 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 34 | `src/app/api/director/audit/route.ts` | 33 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 35 | `src/app/api/director/broadcast/route.ts` | 49 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 36 | `src/app/api/director/broadcast-alert/route.ts` | 40 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 37 | `src/app/api/director/broadcast-override/route.ts` | 40 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 38 | `src/app/api/director/disputes/route.ts` | 53 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 39 | `src/app/api/director/disqualify/route.ts` | 65 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 40 | `src/app/api/director/health/route.ts` | 45 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 41 | `src/app/api/director/killswitch/route.ts` | 81 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 42 | `src/app/api/director/ledger/route.ts` | 42 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 43 | `src/app/api/director/override-score/route.ts` | 69 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 44 | `src/app/api/director/payouts/route.ts` | 50 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 45 | `src/app/api/director/reseed-bracket/route.ts` | 82 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 46 | `src/app/api/director/settings/route.ts` | 40 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 47 | `src/app/api/director/staff/route.ts` | 45 | API_ROUTE | [x] KEEP | Cookie + role-checked director route (verified Batch 5C). |
| 48 | `src/app/api/disputes/route.ts` | 27 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 49 | `src/app/api/finance/route.ts` | 51 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 50 | `src/app/api/incidents/route.ts` | 32 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 51 | `src/app/api/inventory/route.ts` | 37 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 52 | `src/app/api/iot/scoreboard/route.ts` | 18 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 53 | `src/app/api/leads/route.ts` | 14 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 54 | `src/app/api/leads/webhook/route.ts` | 18 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 55 | `src/app/api/lfg/route.ts` | 21 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 56 | `src/app/api/match/score/route.ts` | 60 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 57 | `src/app/api/match/undo/route.ts` | 53 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 58 | `src/app/api/matches/[matchId]/audit/route.ts` | 25 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 59 | `src/app/api/matches/[matchId]/delegate/route.ts` | 46 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireTournamentAccess(match.tournamentId, ["REFEREE", "ADMIN"])`. |
| 60 | `src/app/api/matches/[matchId]/finalize/route.ts` | 195 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireTournamentAccess(match.tournamentId, ["REFEREE", "ADMIN"])` before `$transaction`. |
| 61 | `src/app/api/matches/[matchId]/score/route.ts` | 110 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 62 | `src/app/api/matches/[matchId]/stream/route.ts` | 43 | API_ROUTE | [x] KEEP | Public read-only broadcast / SSE live feed route. |
| 63 | `src/app/api/monitor/intervene/route.ts` | 28 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 64 | `src/app/api/monitor/ping/route.ts` | 14 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireAuth` for ops/referee/broadcaster roles. |
| 65 | `src/app/api/monitor/stream/route.ts` | 37 | API_ROUTE | [x] KEEP | Public read-only broadcast / SSE live feed route. |
| 66 | `src/app/api/monitor/telemetry/route.ts` | 17 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 67 | `src/app/api/notifications/push/route.ts` | 19 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 68 | `src/app/api/notifications/route.ts` | 20 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 69 | `src/app/api/onboarding/initialize-factory/route.ts` | 73 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 70 | `src/app/api/onboarding/stripe-link/route.ts` | 15 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 71 | `src/app/api/operations/clean-sessions/route.ts` | 38 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireAuth(["ADMIN", "HOST", "DIRECTOR", "MONITOR"])`. |
| 72 | `src/app/api/operations/diagnostics/route.ts` | 48 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireAuth(["ADMIN", "HOST", "DIRECTOR", "MONITOR"])`. |
| 73 | `src/app/api/operations/shift-handover/route.ts` | 34 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireAuth(["ADMIN", "HOST", "DIRECTOR", "MONITOR"])`. |
| 74 | `src/app/api/operations/stream/route.ts` | 36 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireAuth(["ADMIN", "HOST", "DIRECTOR", "MONITOR"])`. |
| 75 | `src/app/api/osi/message/route.ts` | 31 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 76 | `src/app/api/payments/mpesa/callback/__tests__/route.test.ts` | 112 | TEST | [x] KEEP | Verified unit tests (Phase 1). |
| 77 | `src/app/api/payments/mpesa/callback/route.ts` | 115 | API_ROUTE | [x] KEEP | Fail-closed secret, Zod, atomic idempotent `$transaction` (Phase 1). |
| 78 | `src/app/api/payments/mpesa/route.ts` | 22 | API_ROUTE | [x] DELETE | Done (Batch 5A): mock STK push (0 refs; real route is `stkpush`). |
| 79 | `src/app/api/payments/mpesa/status/route.ts` | 25 | API_ROUTE | [x] KEEP | Active checkout polling route (`checkout/page.tsx`). |
| 80 | `src/app/api/payments/mpesa/stkpush/__tests__/route.test.ts` | 76 | TEST | [x] KEEP | Verified unit tests (Phase 5). |
| 81 | `src/app/api/payments/mpesa/stkpush/route.ts` | 75 | API_ROUTE | [x] KEEP | Hardened with `checkoutLimiter`, Zod, fail-closed `503` (Phase 5). |
| 82 | `src/app/api/payments/stripe/route.ts` | 21 | API_ROUTE | [x] DELETE | Done (Batch 5A): mock Stripe redirect (0 refs; real route is `checkout/session`). |
| 83 | `src/app/api/player/dashboard/route.ts` | 99 | API_ROUTE | [x] KEEP | Cookie-authenticated player dashboard/tournament route. |
| 84 | `src/app/api/player/history/route.ts` | 72 | API_ROUTE | [x] KEEP | Cookie-authenticated player dashboard/tournament route. |
| 85 | `src/app/api/player/tournaments/[id]/categories/route.ts` | 62 | API_ROUTE | [x] KEEP | Cookie-authenticated player dashboard/tournament route. |
| 86 | `src/app/api/player/tournaments/[id]/checkin/route.ts` | 35 | API_ROUTE | [x] KEEP | Cookie-authenticated player dashboard/tournament route. |
| 87 | `src/app/api/player/tournaments/[id]/route.ts` | 124 | API_ROUTE | [x] KEEP | Cookie-authenticated player dashboard/tournament route. |
| 88 | `src/app/api/player/umpire/claim/route.ts` | 44 | API_ROUTE | [x] KEEP | Cookie-authenticated player dashboard/tournament route. |
| 89 | `src/app/api/players/route.ts` | 36 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 90 | `src/app/api/pools/[poolId]/stream/route.ts` | 46 | API_ROUTE | [x] KEEP | Public read-only broadcast / SSE live feed route. |
| 91 | `src/app/api/predictions/route.ts` | 13 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 92 | `src/app/api/public/checkout/finalize/route.ts` | 48 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 93 | `src/app/api/public/leaderboards/route.ts` | 26 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 94 | `src/app/api/public/tournaments/[id]/route.ts` | 36 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 95 | `src/app/api/public/tournaments/[id]/staff/route.ts` | 58 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `apiLimiter`, email normalization, `REFEREE`/`MARSHALL` role allowlist, `randomBytes` + `hashPassword`. |
| 96 | `src/app/api/referee/hub/route.ts` | 70 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 97 | `src/app/api/referee/matches/[id]/umpire-pin/route.ts` | 34 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 98 | `src/app/api/revenue/distribute/route.ts` | 32 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 99 | `src/app/api/reviews/route.ts` | 16 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 100 | `src/app/api/sandbox/compliance/route.ts` | 99 | API_ROUTE | [x] KEEP | Production-gated via `sandboxDisabledResponse()` (Phase 5). |
| 101 | `src/app/api/sandbox/delegate/route.ts` | 66 | API_ROUTE | [x] KEEP | Production-gated via `sandboxDisabledResponse()` (Phase 5). |
| 102 | `src/app/api/sandbox/hardcode/route.ts` | 98 | API_ROUTE | [x] KEEP | Production-gated via `sandboxDisabledResponse()` (Phase 5). |
| 103 | `src/app/api/sandbox/operations/route.ts` | 62 | API_ROUTE | [x] KEEP | Production-gated via `sandboxDisabledResponse()` (Phase 5). |
| 104 | `src/app/api/sandbox/play6ump/route.ts` | 60 | API_ROUTE | [x] KEEP | Production-gated via `sandboxDisabledResponse()` (Phase 5). |
| 105 | `src/app/api/sandbox/score/route.ts` | 42 | API_ROUTE | [x] KEEP | Production-gated via `sandboxDisabledResponse()` (Phase 5). |
| 106 | `src/app/api/sandbox/treasury/route.ts` | 42 | API_ROUTE | [x] KEEP | Production-gated via `sandboxDisabledResponse()` (Phase 5). |
| 107 | `src/app/api/schedule/route.ts` | 24 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 108 | `src/app/api/social/publish/route.ts` | 18 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 109 | `src/app/api/sync/offline/route.ts` | 55 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 110 | `src/app/api/system/status/route.ts` | 53 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 111 | `src/app/api/tenant/[clubId]/route.ts` | 24 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 112 | `src/app/api/ticker/sse/route.ts` | 76 | API_ROUTE | [x] KEEP | Public read-only broadcast / SSE live feed route. |
| 113 | `src/app/api/tournaments/[id]/bracket/draft/route.ts` | 105 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess`. |
| 114 | `src/app/api/tournaments/[id]/bracket/route.ts` | 96 | API_ROUTE | [x] KEEP | Public read-only bracket view. |
| 115 | `src/app/api/tournaments/[id]/broadcast/route.ts` | 46 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): replaced role-only cookie check with `requireTournamentAccess(id, ['ADMIN'])`. |
| 116 | `src/app/api/tournaments/[id]/calculate-standings/route.ts` | 103 | API_ROUTE | [x] KEEP | Public read-only standings calculation. |
| 117 | `src/app/api/tournaments/[id]/checkout/route.ts` | 79 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): fail-closed `503` in production if `STRIPE_SECRET_KEY` unset (no mock redirect). |
| 118 | `src/app/api/tournaments/[id]/courts/[courtId]/staff/route.ts` | 24 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 119 | `src/app/api/tournaments/[id]/dispatch/route.ts` | 102 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): added `requireTournamentAccess(id, ['MARSHALL', 'REFEREE', 'ADMIN'])` (was unauthenticated). |
| 120 | `src/app/api/tournaments/[id]/generate-bracket/route.ts` | 121 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess`. |
| 121 | `src/app/api/tournaments/[id]/import/route.ts` | 106 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 122 | `src/app/api/tournaments/[id]/launch/route.ts` | 72 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): resolves tournament first, then enforces `requireTournamentAccess(tournament.id, ['ADMIN'])`. |
| 123 | `src/app/api/tournaments/[id]/matches/[matchId]/auto-dispatch/route.ts` | 66 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess`. |
| 124 | `src/app/api/tournaments/[id]/matches/[matchId]/call-referee/route.ts` | 42 | API_ROUTE | [x] KEEP | Cookie-authenticated match call. |
| 125 | `src/app/api/tournaments/[id]/matches/[matchId]/forfeit/route.ts` | 61 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess` (tested in `security.test.ts`). |
| 126 | `src/app/api/tournaments/[id]/matches/[matchId]/incident/route.ts` | 58 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess`. |
| 127 | `src/app/api/tournaments/[id]/matches/[matchId]/intervention/route.ts` | 61 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess`. |
| 128 | `src/app/api/tournaments/[id]/matches/[matchId]/override/route.ts` | 43 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess` (tested in `security.test.ts`). |
| 129 | `src/app/api/tournaments/[id]/matches/[matchId]/score/route.ts` | 167 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess`. |
| 130 | `src/app/api/tournaments/[id]/matches/assign/route.ts` | 34 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 131 | `src/app/api/tournaments/[id]/matches/generate/route.ts` | 90 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 132 | `src/app/api/tournaments/[id]/pools/[poolId]/route.ts` | 42 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess` (tested in `security.test.ts`). |
| 133 | `src/app/api/tournaments/[id]/pools/add/route.ts` | 37 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess` (tested in `security.test.ts`). |
| 134 | `src/app/api/tournaments/[id]/pools/approve/route.ts` | 36 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 135 | `src/app/api/tournaments/[id]/pools/commit/route.ts` | 32 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 136 | `src/app/api/tournaments/[id]/pools/dispatch-emails/route.ts` | 110 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): upgraded to `requireTournamentAccess`, migrated from `lib/email` to `sendRawEmail` with real player emails. |
| 137 | `src/app/api/tournaments/[id]/pools/generate-matches/route.ts` | 64 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 138 | `src/app/api/tournaments/[id]/pools/move/route.ts` | 189 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): upgraded to `requireTournamentAccess`, migrated from `lib/email` to `sendRawEmail` with real player emails. |
| 139 | `src/app/api/tournaments/[id]/pools/publish/route.ts` | 40 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 140 | `src/app/api/tournaments/[id]/pools/reject/route.ts` | 36 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 141 | `src/app/api/tournaments/[id]/pools/reorder/route.ts` | 38 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 142 | `src/app/api/tournaments/[id]/pools/revert/route.ts` | 32 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 143 | `src/app/api/tournaments/[id]/pools/route.ts` | 140 | API_ROUTE | [x] KEEP | POST protected by `requireTournamentAccess`; GET public read. |
| 144 | `src/app/api/tournaments/[id]/pools/submit/route.ts` | 35 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess`. |
| 145 | `src/app/api/tournaments/[id]/register/route.ts` | 116 | API_ROUTE | [x] KEEP | Authenticated registration route (tested in `algorithms.integration.test.ts`). |
| 146 | `src/app/api/tournaments/[id]/registration-stream/route.ts` | 46 | API_ROUTE | [x] KEEP | Read-only SSE registration stream. |
| 147 | `src/app/api/tournaments/[id]/route.ts` | 163 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): explicit PATCH field allowlist prevents mass assignment of `hostId`/`clubId`/`poolGenerationCount`. |
| 148 | `src/app/api/tournaments/[id]/staff/route.ts` | 63 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 149 | `src/app/api/tournaments/[id]/teams/[teamId]/route.ts` | 34 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): upgraded to `requireTournamentAccess` + tenant check `team.tournamentId === params.id`. |
| 150 | `src/app/api/tournaments/[id]/teams/[teamId]/status/route.ts` | 81 | API_ROUTE | [x] REFACTOR | Done (Batch 5B): upgraded to `requireTournamentAccess` + tenant check `team.tournamentId === params.id`. |
| 151 | `src/app/api/tournaments/[id]/teams/[teamId]/withdraw/route.ts` | 58 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 152 | `src/app/api/tournaments/[id]/telemetry/route.ts` | 44 | API_ROUTE | [x] KEEP | Read-only telemetry endpoint. |
| 153 | `src/app/api/tournaments/[id]/template/route.ts` | 75 | API_ROUTE | [x] KEEP | Protected by `requireTournamentAccess`. |
| 154 | `src/app/api/tournaments/__tests__/route.test.ts` | 115 | TEST | [x] KEEP | Verified unit tests (Phase 1 fixed). |
| 155 | `src/app/api/tournaments/__tests__/security.test.ts` | 126 | TEST | [x] KEEP | Added in Batch 5B: verifies 401 on mutations, PATCH mass-assignment filter, checkout 503. |
| 156 | `src/app/api/tournaments/active/route.ts` | 40 | API_ROUTE | [x] KEEP | Public read-only active tournaments feed. |
| 157 | `src/app/api/tournaments/route.ts` | 104 | API_ROUTE | [x] KEEP | Uses `requireAuth`. |
| 157 | `src/app/api/upload/__tests__/route.test.ts` | 68 | TEST | [x] KEEP | Verified unit tests (Phase 5). |
| 158 | `src/app/api/upload/route.ts` | 50 | API_ROUTE | [x] KEEP | Role-gated Supabase Storage upload (Phase 5). |
| 159 | `src/app/api/upsell/route.ts` | 54 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 160 | `src/app/api/user/delete/route.ts` | 49 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 161 | `src/app/api/validation/execute/route.ts` | 55 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): gated with `sandboxDisabledResponse()` + `requireAuth(["ADMIN", "HOST"])`. |
| 162 | `src/app/api/video/sync/route.ts` | 15 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 163 | `src/app/api/vip/route.ts` | 17 | API_ROUTE | [x] DELETE | Done (Batch 5C): dead zero-ref prototype route removed. |
| 164 | `src/app/api/watch/match/[matchId]/route.ts` | 52 | API_ROUTE | [x] KEEP | Verified active route in Batch 5C (auth/public/cron/SSE). |
| 165 | `src/app/api/watch/score/route.ts` | 138 | API_ROUTE | [x] REFACTOR | Done (Batch 5C): added `requireTournamentAccess(match.tournamentId, ["REFEREE", "UMPIRE", "ADMIN"])`. |
| 166 | `src/app/api/webhooks/stripe/__tests__/route.test.ts` | 38 | TEST | [x] KEEP | Added in Batch 5A: verifies 503 fail-closed secret & 400 missing signature. |
| 167 | `src/app/api/webhooks/stripe/route.ts` | 133 | API_ROUTE | [x] REFACTOR | Done (Batch 5A): CRITICAL bypass fixed (fail-closed `503` if secret unset outside dev) + idempotent transaction guard. |

## `src/components/` (89 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `src/components/ai/AgentChat.tsx` | 108 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 2 | `src/components/broadcast/broadcaster.module.css` | 308 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 3 | `src/components/broadcast/BroadcasterOverlay.tsx` | 175 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 4 | `src/components/broadcast/BroadcastHoldGraphic.tsx` | 40 | COMPONENT | [x] DELETE | Done (Domains 6-10): 0 refs. |
| 5 | `src/components/delegate/MatchOverrideTool.tsx` | 114 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 6 | `src/components/director/BracketReseeder.tsx` | 113 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 7 | `src/components/director/BroadcastQualityAlert.tsx` | 90 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 8 | `src/components/director/CommandTile.module.css` | 68 | STYLE | [x] DELETE | Done (Domains 6-10): only used by deleted CommandTile. |
| 9 | `src/components/director/CommandTile.tsx` | 43 | COMPONENT | [x] DELETE | Done (Domains 6-10): 0 refs (with its .module.css). |
| 10 | `src/components/director/DirectorHeader.tsx` | 136 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 11 | `src/components/director/DirectorSidebar.tsx` | 41 | COMPONENT | [x] DELETE | Done (Domains 6-10): 0 refs. |
| 12 | `src/components/director/DisputeQueue.tsx` | 141 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 13 | `src/components/director/DisqualificationPanel.tsx` | 92 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 14 | `src/components/director/EmergencyBroadcast.tsx` | 93 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 15 | `src/components/director/FinancialLedger.tsx` | 117 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 16 | `src/components/director/KillSwitch.module.css` | 185 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 17 | `src/components/director/KillSwitch.tsx` | 176 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 18 | `src/components/director/MassRefundTrigger.tsx` | 78 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 19 | `src/components/director/OverrideConfirmationModal.module.css` | 138 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 20 | `src/components/director/OverrideConfirmationModal.tsx` | 72 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 21 | `src/components/director/SponsorVisibilityTracker.tsx` | 97 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 22 | `src/components/director/StaffRapidSwap.tsx` | 96 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 23 | `src/components/director/SystemHealthDashboard.tsx` | 55 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 24 | `src/components/director/TournamentArchive.tsx` | 88 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 25 | `src/components/host/CrisisMap.tsx` | 48 | COMPONENT | [x] DELETE | Done (Domains 6-10): 0 refs. |
| 26 | `src/components/lifecycle/LifecycleVisualizer.tsx` | 60 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 27 | `src/components/manager/ManagerDashboardClient.tsx` | 198 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 28 | `src/components/marketing/AnimatedSections.tsx` | 54 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 29 | `src/components/marketing/MarketingFooter.tsx` | 21 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 30 | `src/components/marketing/MarketingNavbar.tsx` | 48 | COMPONENT | [x] REFACTOR | Done (Domain 7): replaced broken root-domain `/roles` link with `/leaderboards`. |
| 31 | `src/components/player/hub/DiscoverTournamentsSection.tsx` | 205 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 32 | `src/components/player/hub/GamificationCard.tsx` | 148 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 33 | `src/components/player/hub/MyTournamentsSection.tsx` | 263 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 34 | `src/components/player/hub/PlayerHubHeader.tsx` | 178 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 35 | `src/components/player/hub/QuickJoinModal.tsx` | 186 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 36 | `src/components/player/hub/UmpireClaimCard.tsx` | 99 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 37 | `src/components/player/tournament/MatchDetailModal.tsx` | 255 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 38 | `src/components/player/tournament/MatchHubTimeline.tsx` | 274 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 39 | `src/components/player/tournament/PlayerLiveTournamentView.tsx` | 209 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 40 | `src/components/player/tournament/PlayerPerformanceSidebar.tsx` | 242 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 41 | `src/components/player/tournament/PlayerPreTournamentView.tsx` | 363 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 42 | `src/components/player/tournament/sandboxMocks.ts` | 94 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 43 | `src/components/PwaRegistry.tsx` | 24 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 44 | `src/components/referee/arena/LiveScoringArena.tsx` | 126 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 45 | `src/components/referee/arena/MatchStateViews.tsx` | 86 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 46 | `src/components/referee/arena/NetworkStatusPill.tsx` | 38 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 47 | `src/components/referee/arena/RefereeControlPanelModal.tsx` | 331 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 48 | `src/components/tennis/DrawViewer.tsx` | 403 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 49 | `src/components/tennis/factory/CustomCategoryModal.tsx` | 60 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 50 | `src/components/tennis/factory/FactorySteps.tsx` | 331 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 51 | `src/components/tennis/factory/FactorySuccessView.tsx` | 64 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 52 | `src/components/tennis/PlayerPassport.module.css` | 223 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 53 | `src/components/tennis/PlayerPassport.tsx` | 209 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 54 | `src/components/tennis/TournamentFactory.module.css` | 253 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 55 | `src/components/tennis/TournamentFactory.tsx` | 248 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 56 | `src/components/tournaments/pools/PoolsEmptyState.tsx` | 69 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 57 | `src/components/tournaments/pools/PoolsFilterBar.tsx` | 92 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 58 | `src/components/tournaments/pools/PoolsKnockoutDraftSection.tsx` | 36 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 59 | `src/components/tournaments/pools/PoolsWorkspaceHeader.tsx` | 98 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 60 | `src/components/tournaments/pre-tournament/LaunchStageCard.tsx` | 146 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 61 | `src/components/tournaments/pre-tournament/PoolsAndScheduleStages.tsx` | 112 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 62 | `src/components/tournaments/pre-tournament/RegistrationStageCard.tsx` | 245 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 63 | `src/components/tournaments/pre-tournament/RosterBucket.tsx` | 225 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 64 | `src/components/tournaments/pre-tournament/RosterBulkImport.tsx` | 303 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 65 | `src/components/tournaments/pre-tournament/types.ts` | 75 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 66 | `src/components/tournaments/settings/BasicInfoSection.tsx` | 97 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 67 | `src/components/tournaments/settings/BrandingSection.tsx` | 109 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 68 | `src/components/tournaments/settings/FormatScoringSection.tsx` | 146 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 69 | `src/components/tournaments/settings/RegistrationCategoriesSection.tsx` | 207 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 70 | `src/components/tournaments/settings/SettingsPrimitives.tsx` | 112 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 71 | `src/components/ui/Badge.module.css` | 58 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 72 | `src/components/ui/Badge.tsx` | 14 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 73 | `src/components/ui/Button.module.css` | 78 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 74 | `src/components/ui/Button.tsx` | 26 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 75 | `src/components/ui/Card.module.css` | 21 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 76 | `src/components/ui/Card.tsx` | 23 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 77 | `src/components/ui/DeleteAccountModal.tsx` | 97 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 78 | `src/components/ui/DynamicButton.module.css` | 67 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 79 | `src/components/ui/DynamicButton.tsx` | 29 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 80 | `src/components/ui/ForbiddenAlert.tsx` | 50 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 81 | `src/components/ui/GlassCard.module.css` | 33 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 82 | `src/components/ui/GlassCard.tsx` | 18 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 83 | `src/components/ui/GlobalSuspensionOverlay.tsx` | 76 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 84 | `src/components/ui/LogoutButton.tsx` | 16 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 85 | `src/components/ui/Sidebar.tsx` | 244 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 86 | `src/components/ui/StatusBadge.module.css` | 50 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 87 | `src/components/ui/StatusBadge.tsx` | 23 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 88 | `src/components/watch/WatchFrame.tsx` | 20 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 89 | `src/components/watch/WatchScoringPad.tsx` | 176 | COMPONENT | [x] REFACTOR | Done (Domain 6): memoized fetchScore & deferred initial fetch to eliminate React Hook lint warnings. |

## `src/app/(marketing)/` (23 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `src/app/(marketing)/(public)/checkout/page.tsx` | 193 | PAGE | [x] REFACTOR | Done (Domain 7): fixed post-payment `/tournaments/[id]/profile` redirect, replaced effect `setState` with `useMemo`, escaped entity. |
| 2 | `src/app/(marketing)/(public)/features/page.tsx` | 56 | PAGE | [x] REFACTOR | Done (Domain 7): removed unused `Link` import. |
| 3 | `src/app/(marketing)/(public)/host-onboarding/page.tsx` | 169 | PAGE | [x] REFACTOR | Done (Domain 7): fixed live post-signup 404 `/admin` → `/app`. |
| 4 | `src/app/(marketing)/(public)/leaderboards/page.tsx` | 95 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 5 | `src/app/(marketing)/(public)/live/[id]/page.tsx` | 271 | PAGE | [x] REFACTOR | Done (Domain 7): guarded `JSON.parse(pt.stats)` + parsed knockout `scoreState` via `safeParseScoreState`. |
| 6 | `src/app/(marketing)/(public)/login/login.module.css` | 119 | STYLE | [x] DELETE | Done (Domains 6-10): unimported stylesheet. |
| 7 | `src/app/(marketing)/(public)/login/page.tsx` | 137 | PAGE | [x] REFACTOR | Done (Domain 7): honored safe relative `?redirect=` + escaped entity. |
| 8 | `src/app/(marketing)/(public)/page.backup.tsx` | 67 | COMPONENT | [x] DELETE | Done (Domains 6-10): backup copy of home page, 0 refs. |
| 9 | `src/app/(marketing)/(public)/page.module.css` | 123 | STYLE | [x] DELETE | Done (Domain 7): 142L dead stylesheet, 0 imports. |
| 10 | `src/app/(marketing)/(public)/pricing/page.tsx` | 65 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 11 | `src/app/(marketing)/(public)/privacy/page.tsx` | 37 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 12 | `src/app/(marketing)/(public)/register/page.tsx` | 224 | PAGE | [x] REFACTOR | Done (Domain 7): added 8-char password validation at Step 1 + escaped 4 entities. |
| 13 | `src/app/(marketing)/(public)/terms/page.tsx` | 37 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 14 | `src/app/(marketing)/(public)/tournaments/[id]/apply/page.tsx` | 73 | PAGE | [x] REFACTOR | Done (Domain 7): URL-encoded `?redirect=` + wrapped `useSearchParams` in `<Suspense>`. |
| 15 | `src/app/(marketing)/(public)/tournaments/[id]/profile/page.tsx` | 149 | PAGE | [x] REFACTOR | Done (Domain 7): removed unused `prisma` import. |
| 16 | `src/app/(marketing)/(public)/tournaments/[id]/register/page.tsx` | 266 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 17 | `src/app/(marketing)/(public)/tournaments/[id]/staff/apply/page.tsx` | 162 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 18 | `src/app/(marketing)/(public)/tournaments/page.tsx` | 100 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 19 | `src/app/(marketing)/about/page.tsx` | 70 | PAGE | [x] REFACTOR | Done (Domain 7): replaced broken inline navbar with `MarketingNavbar`, escaped entity, removed unused imports. |
| 20 | `src/app/(marketing)/contact/page.tsx` | 131 | PAGE | [x] REFACTOR | Done (Domain 7): replaced broken inline navbar with `MarketingNavbar`, removed unused `useRouter`. |
| 21 | `src/app/(marketing)/gateway.module.css` | 686 | STYLE | [x] DELETE | Done (Domains 6-10): unimported stylesheet. |
| 22 | `src/app/(marketing)/landing.module.css` | 787 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 23 | `src/app/(marketing)/page.tsx` | 213 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |

## `src/app/app/` (110 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `src/app/app/dashboards/broadcast/broadcast.module.css` | 105 | STYLE | [x] DELETE | Done (Domains 6-10): unimported stylesheet. |
| 2 | `src/app/app/dashboards/broadcast/page.tsx` | 9 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 3 | `src/app/app/dashboards/broadcaster/output/page.tsx` | 161 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 4 | `src/app/app/dashboards/broadcaster/output/v2/page.tsx` | 210 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 5 | `src/app/app/dashboards/broadcaster/page.tsx` | 166 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 6 | `src/app/app/dashboards/broadcaster/useBroadcasterState.ts` | 160 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 7 | `src/app/app/dashboards/delegate/[tournamentId]/page.tsx` | 111 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 8 | `src/app/app/dashboards/delegate/audit/page.module.css` | 105 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 9 | `src/app/app/dashboards/delegate/audit/page.tsx` | 77 | PAGE | [x] REFACTOR | Done (Domain 8): fixed back link `/dashboards/delegate` → `/app/dashboards/delegate/crisis`. |
| 10 | `src/app/app/dashboards/delegate/compliance/page.tsx` | 22 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 11 | `src/app/app/dashboards/delegate/crisis/page.tsx` | 32 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 12 | `src/app/app/dashboards/delegate/financials/page.tsx` | 28 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 13 | `src/app/app/dashboards/delegate/layout.tsx` | 22 | LAYOUT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 14 | `src/app/app/dashboards/delegate/ledger/page.tsx` | 24 | PAGE | [x] REFACTOR | Done (Domain 8): fixed back link `/dashboards/delegate` → `/app/dashboards/delegate/crisis`. |
| 15 | `src/app/app/dashboards/delegate/operations/page.tsx` | 31 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 16 | `src/app/app/dashboards/delegate/page.module.css` | 177 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 17 | `src/app/app/dashboards/delegate/page.tsx` | 4 | PAGE | [x] REFACTOR | Done (Domain 8): fixed dead redirect `/director/crisis` → `/app/dashboards/delegate/crisis`. |
| 18 | `src/app/app/dashboards/delegate/settings/page.tsx` | 73 | PAGE | [x] REFACTOR | Done (Domain 8): fixed back link `/dashboards/delegate` → `/app/dashboards/delegate/crisis`. |
| 19 | `src/app/app/dashboards/host/admin.module.css` | 321 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 20 | `src/app/app/dashboards/host/lifecycle/page.tsx` | 19 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 21 | `src/app/app/dashboards/host/page.tsx` | 176 | PAGE | [x] REFACTOR | Done (Domain 8): fixed `/validation` → `/app/dashboards/validation` and removed unused eslint-disable directive. |
| 22 | `src/app/app/dashboards/host/profile/page.tsx` | 28 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 23 | `src/app/app/dashboards/layout.module.css` | 57 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 24 | `src/app/app/dashboards/layout.tsx` | 80 | LAYOUT | [x] REFACTOR | Done (Domain 8): fixed dead `/director/*` & `/app/dashboards/umpire` nav items; added `MANAGER` & `MONITOR` branches. |
| 25 | `src/app/app/dashboards/manager/page.tsx` | 28 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 26 | `src/app/app/dashboards/marshal/[tournamentId]/MarshalClient.tsx` | 141 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 27 | `src/app/app/dashboards/marshal/[tournamentId]/page.tsx` | 42 | PAGE | [x] REFACTOR | Done (Domain 8): closed server-side cross-tournament IDOR (verifies auth cookie + APPROVED marshal assignment or ADMIN). |
| 27b | `src/app/app/dashboards/marshal/page.tsx` | 44 | PAGE | [x] KEEP | Added (Domain 9): real Court Marshal Hub index listing approved marshal tournaments (fixes live /app/dashboards/marshal 404). |
| 28 | `src/app/app/dashboards/marshall/page.tsx` | 21 | PAGE | [x] DELETE | Done (Domains 6-10): hardcoded static stub; replaced by real marshal/page.tsx index. |
| 29 | `src/app/app/dashboards/network/page.tsx` | 13 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 30 | `src/app/app/dashboards/player/page.tsx` | 150 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 31 | `src/app/app/dashboards/player/profile/page.tsx` | 167 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 32 | `src/app/app/dashboards/player/team.module.css` | 305 | STYLE | [x] DELETE | Done (Domains 6-10): unimported stylesheet. |
| 33 | `src/app/app/dashboards/player/tournaments/[id]/page.tsx` | 93 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 34 | `src/app/app/dashboards/player/tournaments/history/page.tsx` | 110 | PAGE | [x] REFACTOR | Done (Domain 8): fixed back link `/dashboards/player` → `/app/dashboards/player`. |
| 35 | `src/app/app/dashboards/player/umpire/[tournamentId]/[matchId]/page.tsx` | 299 | PAGE | [x] REFACTOR | Done (Domain 8): fixed exit/return links `/team` → `/app/dashboards/player` and `/referee` → `/app/dashboards/player/umpire`. |
| 36 | `src/app/app/dashboards/player/umpire/[tournamentId]/[matchId]/umpire.module.css` | 290 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 37 | `src/app/app/dashboards/player/umpire/page.tsx` | 112 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 38 | `src/app/app/dashboards/referee/matches/[tournamentId]/[matchId]/page.tsx` | 390 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 39 | `src/app/app/dashboards/referee/page.tsx` | 143 | PAGE | [x] REFACTOR | Done (Domain 8): fixed `prefer-const` warning on `finalTournaments`. |
| 40 | `src/app/app/dashboards/referee/referee.module.css` | 368 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 41 | `src/app/app/dashboards/referee/tournaments/[tournamentId]/page.tsx` | 299 | PAGE | [x] REFACTOR | Done (Domain 8): CRITICAL Rules-of-Hooks crash fixed (moved `useState`/`useEffect` above early returns + deferred pool sync) and fixed match route → `/app/dashboards/referee/matches/...`. |
| 42 | `src/app/app/dashboards/referee/tournaments/[tournamentId]/RefereeDispatcherView.tsx` | 170 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 43 | `src/app/app/dashboards/referee/tournaments/[tournamentId]/RefereePoolsView.tsx` | 366 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 44 | `src/app/app/dashboards/tournaments/[id]/bracket/page.tsx` | 203 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 45 | `src/app/app/dashboards/tournaments/[id]/dispatcher/dispatcher-components.tsx` | 194 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 46 | `src/app/app/dashboards/tournaments/[id]/dispatcher/page.tsx` | 160 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 47 | `src/app/app/dashboards/tournaments/[id]/DuringTournamentView.tsx` | 204 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 48 | `src/app/app/dashboards/tournaments/[id]/financials/page.tsx` | 263 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 49 | `src/app/app/dashboards/tournaments/[id]/matches/[matchId]/override/page.tsx` | 143 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 50 | `src/app/app/dashboards/tournaments/[id]/matches/[matchId]/score/page.tsx` | 139 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 51 | `src/app/app/dashboards/tournaments/[id]/operations/page.tsx` | 196 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 52 | `src/app/app/dashboards/tournaments/[id]/page.tsx` | 179 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 53 | `src/app/app/dashboards/tournaments/[id]/pools/dnd-components.tsx` | 133 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 54 | `src/app/app/dashboards/tournaments/[id]/pools/page.tsx` | 367 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 55 | `src/app/app/dashboards/tournaments/[id]/PostTournamentView.tsx` | 142 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 56 | `src/app/app/dashboards/tournaments/[id]/preTournament.module.css` | 36 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 57 | `src/app/app/dashboards/tournaments/[id]/PreTournamentView.tsx` | 112 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 58 | `src/app/app/dashboards/tournaments/[id]/settings/page.tsx` | 227 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 59 | `src/app/app/dashboards/tournaments/[id]/staff/page.tsx` | 166 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 60 | `src/app/app/dashboards/tournaments/create/page.tsx` | 316 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 61 | `src/app/app/dashboards/tournaments/marshall/marshall.module.css` | 335 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 62 | `src/app/app/dashboards/tournaments/marshall/page.tsx` | 297 | PAGE | [x] REFACTOR | Done (Domain 8): removed 2 unused eslint-disable directives. |
| 63 | `src/app/app/dashboards/validation/page.tsx` | 181 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 64 | `src/app/app/dashboards/validation/validation.module.css` | 118 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 65 | `src/app/app/error.tsx` | 34 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 66 | `src/app/app/guides/csv-import/page.tsx` | 95 | PAGE | [x] REFACTOR | Done (Domain 8): escaped JSX quotes/apostrophes (`&quot;Open&quot;`, `users&apos;`). |
| 67 | `src/app/app/monitor/page.tsx` | 96 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 68 | `src/app/app/onboarding/page.tsx` | 139 | PAGE | [x] REFACTOR | Done (Domain 8): lazily initialized `step` from `?stripe_mock_success`, removed `useEffect`. |
| 69 | `src/app/app/page.tsx` | 45 | PAGE | [x] REFACTOR | Done (Domain 8): removed unused import, fixed `MONITOR` → `/app/monitor`, added `MANAGER` & `UMPIRE` cases. |
| 70 | `src/app/app/roles/page.tsx` | 133 | PAGE | [x] REFACTOR | Done (Domain 8): updated displayed role routes & fixed dead `/broadcast` and `/landing-v2` buttons. |
| 71 | `src/app/app/sandbox/automaton/page.tsx` | 269 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 72 | `src/app/app/sandbox/broadcaster/output/page.tsx` | 220 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 73 | `src/app/app/sandbox/broadcaster/page.tsx` | 194 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 74 | `src/app/app/sandbox/broadcaster/useBroadcasterState.ts` | 135 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 75 | `src/app/app/sandbox/compliance/page.tsx` | 197 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 76 | `src/app/app/sandbox/delegate/page.tsx` | 259 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 77 | `src/app/app/sandbox/delegate/tournament/[id]/page.tsx` | 218 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 78 | `src/app/app/sandbox/delegate/useDelegateState.ts` | 126 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 79 | `src/app/app/sandbox/director/page.tsx` | 163 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 80 | `src/app/app/sandbox/draws/page.tsx` | 183 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 81 | `src/app/app/sandbox/draws/useDrawState.ts` | 147 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 82 | `src/app/app/sandbox/host/page.tsx` | 99 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 83 | `src/app/app/sandbox/host/tournament/[id]/dispatcher/page.tsx` | 214 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 84 | `src/app/app/sandbox/host/tournament/[id]/DuringTournamentView.tsx` | 187 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 85 | `src/app/app/sandbox/host/tournament/[id]/invite/page.tsx` | 78 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 86 | `src/app/app/sandbox/host/tournament/[id]/page.tsx` | 66 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 87 | `src/app/app/sandbox/host/tournament/[id]/pools/page.tsx` | 201 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 88 | `src/app/app/sandbox/host/tournament/[id]/PostTournamentView.tsx` | 149 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 89 | `src/app/app/sandbox/host/tournament/[id]/PreTournamentView.tsx` | 373 | COMPONENT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 90 | `src/app/app/sandbox/host/useSandboxState.ts` | 212 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 91 | `src/app/app/sandbox/layout.tsx` | 266 | LAYOUT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 92 | `src/app/app/sandbox/marshall/page.tsx` | 133 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 93 | `src/app/app/sandbox/marshall/tournament/[id]/page.tsx` | 259 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 94 | `src/app/app/sandbox/marshall/useMarshallState.ts` | 148 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 95 | `src/app/app/sandbox/monitor/court/page.tsx` | 116 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 96 | `src/app/app/sandbox/monitor/dashboard/page.tsx` | 130 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 97 | `src/app/app/sandbox/network/page.tsx` | 224 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 98 | `src/app/app/sandbox/network/useNetworkState.ts` | 125 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 99 | `src/app/app/sandbox/operations/page.tsx` | 201 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 100 | `src/app/app/sandbox/page.tsx` | 257 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 101 | `src/app/app/sandbox/play6ump/player/page.tsx` | 243 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 102 | `src/app/app/sandbox/play6ump/referee/page.tsx` | 148 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 103 | `src/app/app/sandbox/registration/mock-checkout/route.ts` | 53 | API_ROUTE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 104 | `src/app/app/sandbox/registration/page.tsx` | 148 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 105 | `src/app/app/sandbox/team/page.tsx` | 159 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 106 | `src/app/app/sandbox/team/tournaments/[id]/page.tsx` | 235 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 107 | `src/app/app/sandbox/tournament/page.tsx` | 169 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 108 | `src/app/app/sandbox/tournament/useTournamentState.ts` | 142 | MODULE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 109 | `src/app/app/team/profile/page.tsx` | 30 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 110 | `src/app/app/team/profile/profile.module.css` | 8 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |

## `src/app/ (other)` (12 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `src/app/favicon.ico` | 77 | ICO | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 2 | `src/app/global-error.tsx` | 38 | COMPONENT | [x] REFACTOR | Done (Domain 9): escaped `We&apos;ve` entity; 0 lint warnings. |
| 3 | `src/app/globals.css` | 81 | STYLE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 4 | `src/app/layout.tsx` | 52 | LAYOUT | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 5 | `src/app/manifest.ts` | 20 | MODULE | [x] REFACTOR | Done (Domain 9): updated branding to Tennis Suite, fixed `start_url` → `/app/dashboards/referee`, fixed missing icon → `/icons/icon.svg`. |
| 6 | `src/app/watch/layout.tsx` | 8 | LAYOUT | [x] REFACTOR | Done (Domain 9): added server-side `auth_token` & official-role gate protecting all `/watch/*` routes. |
| 7 | `src/app/watch/page.tsx` | 47 | PAGE | [x] REFACTOR | Done (Domain 9): added `force-dynamic`, removed `any` where-clause, prefers active/scheduled matches. |
| 8 | `src/app/watch/score/[matchId]/page.tsx` | 9 | PAGE | [x] KEEP | Audited (Domains 6-10): referenced, no dead API calls or unsafe HTML. |
| 9 | `src/app/watch/status/page.tsx` | 22 | PAGE | [x] REFACTOR | Done (Domain 9): replaced hardcoded mock `"8 matches active"` with live `prisma.match.count` telemetry + `force-dynamic`. |
| 10 | `src/tests/loops/loop1_telemetry.test.ts` | 32 | TEST | [x] DELETE | Done (Domain 10): hard-coded stub duplicate removed; canonical test lives in `src/lib/engine/__tests__/`. |
| 11 | `src/tests/loops/loop2_treasury.test.ts` | 25 | TEST | [x] DELETE | Done (Domain 10): hard-coded stub duplicate removed; canonical test lives in `src/lib/engine/__tests__/`. |
| 12 | `src/tests/loops/loop3_archival.test.ts` | 23 | TEST | [x] DELETE | Done (Domain 10): hard-coded stub duplicate removed; canonical test lives in `src/lib/engine/__tests__/`. |

## `scripts/` (13 files)

| # | File | Lines | Kind | Status | Notes |
|---:|---|---:|---|---|---|
| 1 | `scripts/audit_tenant_isolation.js` | 63 | MODULE | [x] KEEP | Standalone CLI/dev script (run via tsx/node, not imported). |
| 2 | `scripts/backfill-slugs.ts` | 47 | MODULE | [x] REFACTOR | Done (Domain 10): fixed `prefer-const`; standalone slug backfill CLI. |
| 3 | `scripts/check_case_sensitivity.js` | 67 | MODULE | [x] REFACTOR | Done (Domain 10): fixed 2 `prefer-const` warnings; Windows import case checker. |
| 4 | `scripts/eslint-plugin-tennis.mjs` | 66 | MODULE | [x] REFACTOR | Done (Domain 10): named default export; active custom ESLint plugin imported in `eslint.config.mjs`. |
| 5 | `scripts/list-tournaments.ts` | 27 | MODULE | [x] KEEP | Standalone CLI/dev diagnostic script (run via tsx, not imported). |
| 6 | `scripts/seed-broadcaster.ts` | 30 | MODULE | [x] REFACTOR | Done (Domain 10): added `NODE_ENV === 'production'` abort guard + `SEED_DEFAULT_PASSWORD` override. |
| 7 | `scripts/seed-extra-roles.ts` | 35 | MODULE | [x] REFACTOR | Done (Domain 10): added `NODE_ENV === 'production'` abort guard + `SEED_DEFAULT_PASSWORD` override. |
| 8 | `scripts/seed-manager.ts` | 34 | MODULE | [x] REFACTOR | Done (Domain 10): added `NODE_ENV === 'production'` abort guard + `SEED_MANAGER_PASSWORD`/`SEED_DEFAULT_PASSWORD` override. |
| 9 | `scripts/simulate-knockout-only.ts` | 108 | MODULE | [x] REFACTOR | Done (Domain 10): added prod abort guard, removed hardcoded local user path via `SIMULATION_REPORT_DIR`, fixed `prefer-const`. |
| 10 | `scripts/simulate-live-actors.ts` | 198 | MODULE | [x] REFACTOR | Done (Domain 10): added prod abort guard, removed hardcoded local user path via `SIMULATION_REPORT_DIR`, fixed `prefer-const`. |
| 11 | `scripts/simulate-multi-category.ts` | 136 | MODULE | [x] REFACTOR | Done (Domain 10): added prod abort guard, removed hardcoded local user path via `SIMULATION_REPORT_DIR`, fixed `prefer-const`. |
| 12 | `scripts/simulate-tournament.ts` | 228 | MODULE | [x] REFACTOR | Done (Domain 10): added prod abort guard, removed hardcoded local user path via `SIMULATION_REPORT_DIR`, fixed `prefer-const`. |
| 13 | `scripts/test-api.ts` | 26 | MODULE | [x] DELETE | Done (Domain 10): obsolete one-off diagnostic with hardcoded DB ID; superseded by `list-tournaments.ts`. |

