# 01B — Data Fields Review & Open Decisions

**Parent Spec:** `01_DATA_FIELDS_SPEC.md` | **Date:** 2026-12-22 | **Status:** LOCKED (2026-12-24)

Structured review worksheet locking down the **As-Desired** database contract across all 23 Prisma models before writing schema migrations, Zod validators, and database integration tests.

**Architecture Direction (Locked):** **Pragmatic Vertical Modules** — keep the Next.js App Router structure, introduce canonical Zod schemas + hardened service/repository helpers for the 6 core workflows (*Auth, Tournament Lifecycle, Registration/Payments, Pools/Brackets, Live Scoring/Dispatch, Broadcast*), wire fixed `getTenantPrisma`, and split monolithic dashboard pages into focused feature components.

---

## 1. The 23 Models Grouped by Priority

- **Tier 1 — Core Tournament Spine (10 models):** `Club`, `User`, `Tournament`, `Staff`, `Court`, `Team`, `Pool`, `PoolTeam`, `Match`, `AuditLog`
- **Tier 2 — Payments & Treasury (4 models):** `Transaction` (M-Pesa), `LedgerEntry`, `RainmakerFee`, `PartnerPayout`
- **Tier 3 — Operations & Fan/Growth (9 models):** `IncidentReport`, `Equipment`, `BallCan`, `FreeAgent`, `PlayerStat`, `PreOrder`, `FanPrediction`, `SponsorROI`, `Lead`

---

## 2. Six Concrete As-Is Issues Found in Spec 01

1. **String pseudo-enums & doc drift:** All statuses, roles, and phases are unconstrained `String` columns. `Tournament.currentStage` uses `FINALS` while `Match.stage` uses `FINAL` / `SEMI`; `PRE_REGISTRATION` is used in code but missing from comments and docs; `User.role` lists 6 roles in schema comments vs 12 routed in `middleware.ts`.
2. **JSON-in-`String` columns:** `Match.scoreState`, `Match.previousScoreState`, `Team.categories`, `PoolTeam.stats`, `User.badges`, `User.availability`, and `Transaction.categories` are raw strings. Notably, `Transaction.categories` is documented as an array, while `stkpush` and `callback` actually store `{ list: string[], email?: string }`.
3. **10+ un-enforced string foreign keys:** `Transaction.tournamentId`, `IncidentReport`, `PlayerStat`, `FanPrediction`, `RainmakerFee`, `PartnerPayout`, `SponsorROI`, `Equipment`, `BallCan`, `FreeAgent`, `Match.poolId`, `Match.nextMatchId`, and `Tournament.championId` have no Prisma `@relation` constraints.
4. **`getTenantPrisma` scoping bug (real runtime bug):** `PoolTeam` is listed in `modelsRequiringTenantId` even though `PoolTeam` has **no** `tournamentId` column (will crash if queried through `getTenantPrisma`), while `Transaction` *has* `tournamentId` but is omitted from tenant scoping.
5. **Monetary units & currency ambiguity:** `LedgerEntry` is commented as stored in cents, while M-Pesa `Transaction.amount` and `Tournament.registrationFee` have no `currency` column (M-Pesa STK Push expects whole KES).
6. **Auth & M-Pesa data integrity:** `User.passwordHash` defaults to `""` (empty string instead of `String?` rejected at login), and M-Pesa `callback/route.ts` creates `Team` rows without setting `paymentStatus: "REGISTERED"` or writing a `LedgerEntry`.

---

## 3. Decision Worksheet (Fill In Before Schema Migration & DB Tests)

| # | Decision Area | As-Is | Options | Recommended Default | Final Decision |
|---|---|---|---|---|---|
| **D1** | **Enums & JSON Columns** | All `String` columns (pseudo-enums + stringified JSON) | **(A)** Keep `String` in DB + add strict Zod validators now; **(B)** Migrate directly to native Postgres `ENUM` + `Json` columns; **(C)** Hybrid (`ENUM` for core state fields + `Json` for payloads after cleaning data) | **A now, C on next clean DB push** (unblocks tests immediately while preparing clean Postgres types) | **LOCKED: A now -> C on next clean DB push** (`src/lib/schemas/index.ts`) |
| **D2** | **Canonical Stage & Role Names** | `FINALS` vs `FINAL`/`SEMI`; 6 vs 12 roles; `PRE_REGISTRATION` undocumented | Standardize `Tournament.currentStage` = `POOL \| KNOCKOUTS \| SEMI \| FINAL`, add `PRE_REGISTRATION` to `registrationPhase`, document all 12 roles vs consolidated role set | Standardize `FINAL` + `PRE_REGISTRATION` + explicit role enum list | **LOCKED: Standardize `FINAL` + `PRE_REGISTRATION` + explicit 12-role Zod enum** |
| **D3** | **Foreign Keys & Delete Policy** | 10+ secondary models use unlinked string IDs | **(A)** Add Prisma `@relation` FKs to all secondary models (`Restrict` on `LedgerEntry`/`Transaction`/`AuditLog`, `Cascade` on transient stats); **(B)** Keep Tier 1 FKs strict and leave Tier 3 loose for now | **A** before production launch | **LOCKED: Option A** (scheduled for next schema migration before prod launch) |
| **D4** | **Monetary Units & Currency** | Mixed comments (cents vs whole KES, no `currency` field) | Store all money in integer minor units (cents/kobo) + explicit `currency` (`KES` / `USD`) on `Tournament`, `Transaction`, `LedgerEntry`, `RainmakerFee`, `PartnerPayout` | Explicit `currency` column (`default: "KES"`) + integer minor units everywhere | **LOCKED: Integer minor units + explicit `currency` (`KES`/`USD`)** |
| **D5** | **`getTenantPrisma` Fix** | `PoolTeam` breaks queries; `Transaction` un-scoped | Scope `PoolTeam` via `pool: { tournamentId }` and add `Transaction` to tenant-scoped list | Fix immediately + write cross-tenant isolation test | **LOCKED: Implemented in `tenantAwarePrisma.ts` + tested** |
| **D6** | **M-Pesa Callback Integrity** | Creates `Team` per category without `paymentStatus: "REGISTERED"`, `User` link, or `LedgerEntry`; `Transaction.categories` holds `{ list, email }` | Wrap callback in `prisma.$transaction` with atomic idempotency check, set `paymentStatus: "REGISTERED"`, write `LedgerEntry`, and add optional `payerEmail` column on `Transaction` | Fix atomically + replay idempotency test | **LOCKED: Atomic transaction + `REGISTERED` + `LedgerEntry` + idempotency** |
| **D7** | **`User.passwordHash` Nullability** | `String @default("")` | Change to `String?` and explicitly reject `null`/empty hash on password login | Change to `String?` + add negative auth test | **LOCKED: `User.passwordHash String?` + login guard** |
| **D8** | **Database Environment for Tests** | Old Supabase URL (`postgres.dorqveyclhmssenqborg`) unavailable (`ENOTFOUND`) | **(A)** Fresh Supabase project; **(B)** Local Docker Postgres for dev/test + Supabase for prod; **(C)** Neon / Railway Postgres | **B** for fast isolated CI/DB tests + fresh Supabase for staging/prod | **LOCKED: Option B (Local Docker Postgres dev/test + fresh Supabase prod)** |

---

## 4. Next Steps Once Decisions Are Locked

1. Apply approved schema tweaks to `prisma/schema.prisma` (starting with D5, D6, D7 + clean enum/FK updates).
2. Add Zod runtime schemas in `src/lib/schemas/` matching every JSON-in-`String` field and allowed state enum.
3. Update `src/lib/prisma/tenantAwarePrisma.ts` to fix `PoolTeam` and add `Transaction`.
4. Stand up a fresh Postgres test DB (`DATABASE_URL` / `DIRECT_URL`), push schema (`npx prisma db push`), and build Tier-1 schema/constraint/tenant-isolation Vitest suites.
