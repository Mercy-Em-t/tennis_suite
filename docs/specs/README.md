# Tennis Suite — Specifications, Audits & V&V Index

**Repo:** `Mercy-Em-t/tennis_suite` | **Local Folder:** `tennis-suite/docs/specs/` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Date:** 2026-12-22

**Google Drive Folder:** [Tennis Suite — Specifications & V&V](https://drive.google.com/drive/folders/1tqA8_qNSETiqRIEpXXhMX2lyQ3wWABvP) *(private, `memurugat@gmail.com`)*

This folder contains everything analyzed, reconciled, and documented for Tennis Suite — mirrored 1:1 between local Markdown files in `docs/specs/` and separate Google Docs in Drive.

---

## 1. Master Document Index (11 Mirrored Documents)

| # | Local Markdown File | Google Doc | Purpose |
|---|---|---|---|
| **Index** | `README.md` | [README — Specs Index & 6-Pillar Audit](https://docs.google.com/document/d/1bodPS15CPw-ftGM5j2SKRbOwN8OwwcFfQaK5dl87yrY/edit) | Master index, 6-pillar audit scorecard, and recommended workflow order |
| **00A** | `00_VERSION_AUDIT_AND_RECONCILIATION.md` | [00 — Version Audit & Reconciliation Log](https://docs.google.com/document/d/1zXGA8cUqFA6PJ04_1Tig3fDK2gFOEMxOS114WcxQNco/edit) | Audit of all 5 `D:\` folders, GitHub branches, live site, conflict resolutions, and test/build baseline |
| **00B** | `00_AS_IS_SYSTEM_OVERVIEW.md` | [Tennis Suite — As-Is System Overview](https://docs.google.com/document/d/1gLnpAxnV6chmUS3-D_sNYXgD8tO0aTxN4pfp4gj9yVQ/edit) | End-to-end overview of the application as-is (stack, schema, auth, pages, APIs, engines, gaps) |
| **00C** | `00_PROJECT_TREE.md` | [00 — Project Tree](https://docs.google.com/document/d/1EKx24dTvSRFyIrhDP-iG9AIWnLqc3MKoO2o8slcEoV0/edit) | Full project directory tree (452 directories, 792 files; excludes generated/cache dirs) |
| **01** | `01_DATA_FIELDS_SPEC.md` | [01 — Data Fields & Schema Specification](https://docs.google.com/document/d/12BygoJNHKvRes4tzhCku7oMM3IqgTHrvuiE_QwHnR48/edit) | Complete 23-model Prisma data dictionary, embedded JSON schemas, state machines + verbatim `prisma/schema.prisma` |
| **01B** | `01B_DATA_FIELDS_REVIEW_AND_DECISIONS.md` | [01B — Data Fields Review & Open Decisions](https://docs.google.com/document/d/19LTRXu6DjBicsce6vB3Ts5i7v6PUbelNl9__GdtnJFo/edit) | Review of the 6 core data issues and Decision Worksheet (D1–D8) before migrations & DB tests |
| **02** | `02_ALGORITHMS_SPEC.md` | [02 — Algorithms & Core Engines Specification](https://docs.google.com/document/d/1InGjv1_ATf3TvGMIOz2bRLy5KOwlEG2ubKxmmZdfg-8/edit) | All 17 `src/lib/engine/*.ts` modules, test status, V&V criteria + full verbatim source of all 17 files |
| **03** | `03_BACKEND_ARCHITECTURE_SPEC.md` | [03 — Backend Architecture & Security Specification](https://docs.google.com/document/d/1wNqjXxZCKF9l35FzgvsF5fNJuB1FtcTjeFEAiCxIjNQ/edit) | Auth/JWT, RBAC, tenant isolation, Redis/rate-limit, payments, 3 email paths, uploads + verbatim source of 16 files |
| **04** | `04_API_CONTRACTS_SPEC.md` | [04 — API Contracts & Route Catalog Specification](https://docs.google.com/document/d/1JMmbKQK0Jgk_TMMGSui8WuUFbODFN-T6z_lIoHDUmpI/edit) | All 161 API routes (methods, auth guards, Prisma models, triage), duplicate cleanup + verbatim source of 6 flagship routes |
| **05** | `05_NETWORK_AND_REALTIME_SPEC.md` | [05 — Network, Routing & Realtime Specification](https://docs.google.com/document/d/11U6XGGPxO9XVMZN5Ao5rm-sbKBJVWMLgY0pnN4XQ_Q8/edit) | Edge routing/subdomains, 7 SSE endpoints, offline sync/OSI protocol, webhooks + verbatim source of 10 files |
| **06** | `06_FRONTEND_SPEC.md` | [06 — Frontend, Personas & Screen Map Specification](https://docs.google.com/document/d/1B3D88G0s7NcxjzLFjuufPpwkE1LpSOuNi4-z2vV_DAI/edit) | All 95 App Router pages mapped to mode/APIs/role, component inventory, WearOS status + verbatim source of 5 files |

---

## 2. Six-Pillar Spec Audit (Before This Folder Was Created)

Existing docs in `docs/SRS/`, `docs/sre_workforce_output/`, and `docs/docs/` were high-level and drifted from code. Coverage prior to creating Docs `01`–`06`:

| Pillar | Pre-Session Coverage | Pre-Session Gaps / Drift | Current Baseline Doc |
|---|---|---|---|
| **1. Data Fields** | ~25% | No 23-model dictionary; no JSON-in-`String` payload schemas; lifecycle doc missed `PRE_REGISTRATION` & `DISPUTED`/`REQUIRES_INTERVENTION` and listed unused `READY` | `01_DATA_FIELDS_SPEC.md` + `01B` |
| **2. Algorithms** | ~10% | Zero formal algorithm specs for tie-breakers, byes, court collision rules, fee splits, outlier z-scores, or offline conflict resolution | `02_ALGORITHMS_SPEC.md` |
| **3. Backend** | ~25% | `system_map.md` still listed old routes (`/admin`, `/team`, `/broadcast`); omitted Delegate/Director/Manager/Monitor, Host ownership scoping, `getTenantPrisma`, cron flush, and 3 email paths | `03_BACKEND_ARCHITECTURE_SPEC.md` |
| **4. APIs** | ~5% | Zero API spec across 161 route handlers; no duplicate/legacy/sandbox triage or auth matrix | `04_API_CONTRACTS_SPEC.md` |
| **5. Network** | ~15% | No spec covering Edge `middleware.ts` subdomain rewrites, 7 SSE channels & serverless fan-out limits, offline sync / OSI wire protocol, webhooks, or Upstash rate limits | `05_NETWORK_AND_REALTIME_SPEC.md` |
| **6. Frontend** | ~30% | UI sketches deferred to `BACKLOG.md`; no screen-to-API map, mobile/offline state matrix, Watch PWA spec, or `/app/sandbox/*` gating decision | `06_FRONTEND_SPEC.md` |

---

## 3. Recommended Bottom-Up Start Order (As-Is -> As-Desired -> Tests -> Prod)

1. **`01` & `01B` — Data Fields & Decisions:** Lock D1–D8 (enums/JSON, stage & role naming, FKs, currency/minor units, `getTenantPrisma` fix, M-Pesa callback transaction, `User.passwordHash`, fresh test Postgres DB).
2. **`02` — Algorithms:** Formalize edge cases & invariants, fix `lfg_drafter.test.ts` and `algorithms.integration.test.ts`, and expand unit/property tests across all engines.
3. **`03` — Backend & Security:** Fail-fast `JWT_SECRET`, `HOST` ownership check in `requireTournamentAccess`, cloud object storage for uploads, unified `tms-mail` dispatch, re-enable strict `tennis/enforce-tenant-gating`.
4. **`04` — API Contracts:** Deprecate/consolidate duplicate scoring/M-Pesa/checkout endpoints, add Zod validation, gate `/api/sandbox/*`, and add negative RBAC/contract tests.
5. **`05` — Network & Realtime:** Plan `middleware` -> `proxy` migration, Redis pub/sub for SSE fan-out across Vercel instances, verify `/clubs/[hostname]` route, test offline replay idempotency.
6. **`06` — Frontend & E2E:** Gate 23 `/app/sandbox/*` pages in prod, standardize empty/loading/error/offline UX, and add Playwright E2E flows across key roles.
