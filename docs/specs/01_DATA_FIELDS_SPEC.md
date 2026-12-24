# 01 — Data Fields & Schema Specification

**Repo:** `Mercy-Em-t/tennis_suite` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Base:** `origin/main` (`dd7e8b0`) | **Generated:** 2026-12-22

Complete code-verified data dictionary for all **23 Prisma models**, embedded JSON-in-`String` payload schemas, state machines, As-Is vs As-Desired V&V gaps, and full verbatim `prisma/schema.prisma` source.

---

## 1. Model Inventory Summary

Total Prisma models in `prisma/schema.prisma`: **23** (PostgreSQL provider via `DATABASE_URL` and `DIRECT_URL`).

| # | Model | Fields | Tenant-Scoped (`getTenantPrisma`) | Constraints / Notes |
|---|---|---|---|---|
| 1 | **User** | 24 | No (Root / Global / Unlisted) | — |
| 2 | **Tournament** | 45 | No (Root / Global / Unlisted) | — |
| 3 | **Team** | 18 | Yes | — |
| 4 | **Pool** | 11 | Yes | — |
| 5 | **PoolTeam** | 9 | Yes | @@unique([poolId, teamId]) |
| 6 | **Match** | 33 | Yes | — |
| 7 | **Lead** | 5 | No (Root / Global / Unlisted) | — |
| 8 | **Court** | 11 | Yes | — |
| 9 | **Staff** | 10 | Yes | — |
| 10 | **AuditLog** | 9 | Yes | — |
| 11 | **Club** | 7 | No (Root / Global / Unlisted) | — |
| 12 | **PreOrder** | 8 | Yes | — |
| 13 | **PlayerStat** | 9 | Yes | — |
| 14 | **FanPrediction** | 5 | Yes | — |
| 15 | **RainmakerFee** | 7 | Yes | — |
| 16 | **PartnerPayout** | 7 | Yes | — |
| 17 | **LedgerEntry** | 9 | Yes | — |
| 18 | **SponsorROI** | 6 | Yes | — |
| 19 | **Equipment** | 6 | Yes | — |
| 20 | **BallCan** | 6 | Yes | — |
| 21 | **FreeAgent** | 7 | Yes | — |
| 22 | **IncidentReport** | 7 | Yes | — |
| 23 | **Transaction** | 12 | No (Root / Global / Unlisted) | Has `tournamentId` string but NOT in `getTenantPrisma` list |

## 2. Complete Field-Level Data Dictionary

### Model: `User`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `name` | `String` | `—` | — |
| `email` | `String` | `@unique` | — |
| `phone` | `String?` | `—` | — |
| `category` | `String?` | `—` | — |
| `passwordHash` | `String` | `@default("")` | bcrypt hash; empty string = legacy dev-seed row |
| `role` | `String` | `@default("PLAYER")` | HOST, REFEREE, MARSHALL, BROADCASTER, PLAYER, DIRECTOR |
| `hasSignedWaiver` | `Boolean` | `@default(false)` | — |
| `isMinor` | `Boolean` | `@default(false)` | — |
| `globalXp` | `Int` | `@default(0)` | — |
| `badges` | `String` | `@default("[]")` | JSON string array of earned badges |
| `avatarUrl` | `String?` | `—` | — |
| `socialHandle` | `String?` | `—` | — |
| `trustScore` | `Int` | `@default(100)` | — |
| `skillLevel` | `Float?` | `—` | — |
| `playstyle` | `String?` | `—` | — |
| `winRate` | `Float` | `@default(0.0)` | — |
| `availability` | `String` | `@default("{}")` | JSON mapping of days to time windows |
| `emergencyContact` | `String?` | `—` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |
| `updatedAt` | `DateTime` | `@updatedAt` | — |
| `teams` | `Team[]` | `@relation("TeamRoster")` | — |
| `staffAssignments` | `Staff[]` | `—` | — |
| `hostedTournaments` | `Tournament[]` | `@relation("HostTournaments")` | — |

### Model: `Tournament`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `slug` | `String?` | `@unique` | URL-friendly identifier e.g. "summer-open-2026" |
| `name` | `String` | `—` | — |
| `sportType` | `String` | `@default("TENNIS")` | TENNIS, PADEL, BADMINTON, PICKLEBALL, SOCCER |
| `formatType` | `String` | `—` | e.g. 'Fast4', 'Standard' |
| `isActive` | `Boolean` | `@default(false)` | — |
| `isArchived` | `Boolean` | `@default(false)` | — |
| `globalState` | `String` | `@default("NORMAL")` | NORMAL, SUSPENDED |
| `globalMessage` | `String?` | `—` | Used for Emergency Broadcasts |
| `registrationPhase` | `String` | `@default("CLOSED")` | CLOSED, EARLY, LATE |
| `currentStage` | `String` | `@default("POOL")` | POOL, KNOCKOUTS, FINALS |
| `lifecyclePhase` | `String` | `@default("PRE_TOURNAMENT")` | PRE_TOURNAMENT, DURING_TOURNAMENT, POST_TOURNAMENT, ARCHIVED |
| `championId` | `String?` | `—` | Team ID of the winner |
| `maxTeams` | `Int` | `—` | — |
| `poolGenerationCount` | `Int` | `@default(0)` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |
| `updatedAt` | `DateTime` | `@updatedAt` | — |
| `clubId` | `String?` | `—` | — |
| `club` | `Club?` | `@relation(fields: [clubId], references: [id])` | — |
| `hostId` | `String?` | `—` | — |
| `host` | `User?` | `@relation("HostTournaments", fields: [hostId], references: [id])` | — |
| `startDate` | `DateTime?` | `—` | — |
| `endDate` | `DateTime?` | `—` | — |
| `registrationStart` | `DateTime?` | `—` | — |
| `registrationEnd` | `DateTime?` | `—` | — |
| `location` | `String?` | `—` | — |
| `matchDuration` | `Int?` | `—` | — |
| `scoringRules` | `String?` | `—` | — |
| `categories` | `String?` | `—` | — |
| `allowMultiCategory` | `Boolean` | `@default(false)` | — |
| `surfaceType` | `String?` | `—` | — |
| `logoUrl` | `String?` | `—` | — |
| `sponsorUrl` | `String?` | `—` | — |
| `contactEmail` | `String?` | `—` | — |
| `contactPhone` | `String?` | `—` | — |
| `prizeMoney` | `String?` | `—` | — |
| `stationInfo` | `String?` | `—` | — |
| `registrationFee` | `Int?` | `—` | — |
| `matches` | `Match[]` | `—` | — |
| `teams` | `Team[]` | `—` | — |
| `courts` | `Court[]` | `—` | — |
| `staff` | `Staff[]` | `—` | — |
| `pools` | `Pool[]` | `—` | — |
| `auditLogs` | `AuditLog[]` | `—` | — |
| `ledgerEntries` | `LedgerEntry[]` | `—` | — |

### Model: `Team`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `franchiseName` | `String` | `—` | — |
| `tournamentId` | `String` | `—` | — |
| `tournament` | `Tournament` | `@relation(fields: [tournamentId], references: [id])` | — |
| `logoUrl` | `String?` | `—` | — |
| `categories` | `String` | `@default("[]")` | JSON string array of categories they entered |
| `isLateRegistration` | `Boolean` | `@default(false)` | — |
| `isCheckedIn` | `Boolean` | `@default(false)` | — |
| `status` | `String` | `@default("ACTIVE")` | ACTIVE, WITHDRAWN, DISQUALIFIED |
| `createdAt` | `DateTime` | `@default(now())` | — |
| `preOrders` | `PreOrder[]` | `—` | — |
| `matchesAsTeamA` | `Match[]` | `@relation("TeamA")` | — |
| `matchesAsTeamB` | `Match[]` | `@relation("TeamB")` | — |
| `players` | `User[]` | `@relation("TeamRoster")` | — |
| `paymentStatus` | `String` | `@default("PENDING_PAYMENT")` | PENDING_PAYMENT, REGISTERED |
| `stripeSessionId` | `String?` | `@unique` | — |
| `poolTeams` | `PoolTeam[]` | `—` | — |
| `ledgerEntries` | `LedgerEntry[]` | `—` | — |

### Model: `Pool`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `name` | `String` | `—` | "Pool A", "Pool B" |
| `tournamentId` | `String` | `—` | — |
| `tournament` | `Tournament` | `@relation(fields: [tournamentId], references: [id])` | — |
| `category` | `String` | `—` | The division this pool belongs to e.g. "Men's Singles" |
| `versionId` | `String` | `@default("v1.0")` | Stamped version |
| `status` | `String` | `@default("ACTIVE")` | ACTIVE, LOCKED |
| `isPublished` | `Boolean` | `@default(false)` | — |
| `poolTeams` | `PoolTeam[]` | `—` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |
| `updatedAt` | `DateTime` | `@updatedAt` | — |

### Model: `PoolTeam`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `poolId` | `String` | `—` | — |
| `teamId` | `String` | `—` | — |
| `pool` | `Pool` | `@relation(fields: [poolId], references: [id])` | — |
| `team` | `Team` | `@relation(fields: [teamId], references: [id])` | — |
| `seed` | `Int?` | `—` | seeded rank |
| `isLateAssign` | `Boolean` | `@default(false)` | — |
| `stats` | `String` | `@default("{}")` | Cache for Wins, Losses, Sets for ranking |
| `createdAt` | `DateTime` | `@default(now())` | — |

Model constraints: `@@unique([poolId, teamId])`

### Model: `Match`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `tournament` | `Tournament` | `@relation(fields: [tournamentId], references: [id])` | — |
| `status` | `String` | `@default("PENDING")` | PENDING, SCHEDULED, IN_PROGRESS, DISPUTED, COMPLETED, REQUIRES_INTERVENTION |
| `stage` | `String` | `@default("POOL")` | POOL, KNOCKOUTS, SEMI, FINAL |
| `poolId` | `String?` | `—` | Null if knockout |
| `category` | `String?` | `—` | E.g., "Men's Open", "Mixed Doubles" (used primarily for knockouts) |
| `interventionReason` | `String?` | `—` | Used when status is REQUIRES_INTERVENTION |
| `teamAId` | `String?` | `—` | — |
| `placeholderA` | `String?` | `—` | e.g. "Pool A Pos 1" |
| `teamA` | `Team?` | `@relation("TeamA", fields: [teamAId], references: [id])` | — |
| `teamBId` | `String?` | `—` | — |
| `placeholderB` | `String?` | `—` | — |
| `teamB` | `Team?` | `@relation("TeamB", fields: [teamBId], references: [id])` | — |
| `scoreState` | `String` | `@default("{}")` | JSON String: { setsA: 1, setsB: 0, gamesA: 4, pointsA: "AD" } |
| `previousScoreState` | `String?` | `—` | JSON String: caches the state prior to the last update for Undo functionality |
| `currentServer` | `String?` | `—` | teamAId or teamBId |
| `durationSec` | `Int` | `@default(0)` | — |
| `winnerId` | `String?` | `—` | ID of the winning Team |
| `umpireId` | `String?` | `—` | The User ID of the player currently acting as umpire |
| `umpireCode` | `String?` | `—` | The 6-digit PIN generated by the referee to allow a player to claim this match |
| `nextMatchId` | `String?` | `—` | ID of the match the winner advances to |
| `courtId` | `String?` | `—` | — |
| `court` | `Court?` | `@relation(fields: [courtId], references: [id])` | — |
| `orderIndex` | `Int?` | `—` | Order of play in the court's queue |
| `pauseReason` | `String?` | `—` | e.g. "WEATHER_DELAY", "INJURY" |
| `auditLogs` | `AuditLog[]` | `—` | — |
| `startedAt` | `DateTime?` | `—` | — |
| `completedAt` | `DateTime?` | `—` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |
| `updatedAt` | `DateTime` | `@updatedAt` | — |
| `offlineVersion` | `Int` | `@default(1)` | — |
| `lastSyncedAt` | `DateTime?` | `—` | — |

### Model: `Lead`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `email` | `String` | `—` | — |
| `name` | `String?` | `—` | — |
| `service` | `String` | `—` | "ORGANIZER", "PLAYER", "BROADCASTER" |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `Court`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `name` | `String` | `—` | — |
| `courtType` | `String` | `@default("TENNIS_HARD")` | e.g., PADEL, PICKLEBALL, TENNIS_CLAY |
| `status` | `String` | `@default("IDLE")` | IDLE, WARMUP, IN_PROGRESS, MAINTENANCE |
| `tournamentId` | `String` | `—` | — |
| `tournament` | `Tournament` | `@relation(fields: [tournamentId], references: [id])` | — |
| `matches` | `Match[]` | `—` | — |
| `refereeId` | `String?` | `—` | — |
| `referee` | `Staff?` | `@relation("CourtReferee", fields: [refereeId], references: [id])` | — |
| `marshallId` | `String?` | `—` | — |
| `marshall` | `Staff?` | `@relation("CourtMarshall", fields: [marshallId], references: [id])` | — |

### Model: `Staff`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `name` | `String` | `—` | — |
| `role` | `String` | `—` | "REFEREE", "MARSHALL", "ADMIN" |
| `status` | `String` | `@default("PENDING")` | PENDING, APPROVED, REJECTED |
| `userId` | `String?` | `—` | — |
| `user` | `User?` | `@relation(fields: [userId], references: [id])` | — |
| `tournamentId` | `String` | `—` | — |
| `tournament` | `Tournament` | `@relation(fields: [tournamentId], references: [id])` | — |
| `courtsAsReferee` | `Court[]` | `@relation("CourtReferee")` | — |
| `courtsAsMarshall` | `Court[]` | `@relation("CourtMarshall")` | — |

### Model: `AuditLog`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `matchId` | `String?` | `—` | — |
| `match` | `Match?` | `@relation(fields: [matchId], references: [id])` | — |
| `tournamentId` | `String?` | `—` | — |
| `tournament` | `Tournament?` | `@relation(fields: [tournamentId], references: [id])` | — |
| `action` | `String` | `—` | "SCORE_CORRECTED", "MATCH_PAUSED", "MANUAL_SUBSTITUTION", "TOURNAMENT_SUSPENDED" |
| `details` | `String` | `—` | — |
| `userId` | `String?` | `—` | The Host/Admin/Director who performed the action |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `Club`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `name` | `String` | `—` | — |
| `subdomain` | `String` | `@unique` | e.g. "countryclub" |
| `primaryColor` | `String` | `@default("#22d3ee")` | — |
| `logoUrl` | `String?` | `—` | — |
| `tournaments` | `Tournament[]` | `—` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `PreOrder`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `teamId` | `String` | `—` | — |
| `team` | `Team` | `@relation(fields: [teamId], references: [id])` | — |
| `itemName` | `String` | `—` | — |
| `size` | `String` | `—` | — |
| `quantity` | `Int` | `—` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `PlayerStat`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `playerId` | `String` | `—` | — |
| `matchId` | `String` | `—` | — |
| `aces` | `Int` | `@default(0)` | — |
| `doubleFaults` | `Int` | `@default(0)` | — |
| `unforcedErrors` | `Int` | `@default(0)` | — |
| `winners` | `Int` | `@default(0)` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `FanPrediction`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `fanEmail` | `String` | `—` | — |
| `tournamentId` | `String` | `—` | — |
| `predictedWinnerId` | `String` | `—` | Team ID |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `RainmakerFee`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `brokerName` | `String` | `—` | — |
| `dealAmount` | `Int` | `—` | — |
| `feePercent` | `Float` | `—` | — |
| `payoutAmount` | `Int` | `—` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `PartnerPayout`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `partnerName` | `String` | `—` | — |
| `service` | `String` | `—` | e.g. "VIDEOGRAPHY" |
| `amountOwed` | `Int` | `—` | — |
| `status` | `String` | `@default("PENDING")` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `LedgerEntry`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `tournament` | `Tournament` | `@relation(fields: [tournamentId], references: [id])` | — |
| `teamId` | `String` | `—` | — |
| `team` | `Team` | `@relation(fields: [teamId], references: [id])` | — |
| `grossAmount` | `Int` | `—` | stored in cents |
| `platformFee` | `Int` | `—` | Rainmaker cut |
| `hostPayout` | `Int` | `—` | Net to organizer |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `SponsorROI`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `sponsorName` | `String` | `—` | — |
| `tournamentId` | `String` | `—` | — |
| `impressions` | `Int` | `@default(0)` | — |
| `clickThroughs` | `Int` | `@default(0)` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `Equipment`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `itemName` | `String` | `—` | e.g. "Camera A", "Shotgun Mic" |
| `checkedOutBy` | `String?` | `—` | Staff ID or Name |
| `status` | `String` | `@default("AVAILABLE")` | AVAILABLE, IN_USE, MAINTENANCE |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `BallCan`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `brand` | `String` | `—` | — |
| `setsPlayed` | `Int` | `@default(0)` | — |
| `status` | `String` | `@default("NEW")` | NEW, IN_PLAY, RETIRED |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `FreeAgent`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `userId` | `String` | `—` | — |
| `tournamentId` | `String` | `—` | — |
| `skillLevel` | `Float` | `—` | e.g., UTR 4.5 |
| `playstyle` | `String` | `—` | e.g., "Baseline Defender", "Net Rusher" |
| `status` | `String` | `@default("AVAILABLE")` | AVAILABLE, DRAFTED |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `IncidentReport`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `tournamentId` | `String` | `—` | — |
| `matchId` | `String` | `—` | — |
| `reportedBy` | `String` | `—` | Referee ID |
| `incidentType` | `String` | `—` | MEDICAL, CODE_VIOLATION, DISPUTE |
| `description` | `String` | `—` | — |
| `createdAt` | `DateTime` | `@default(now())` | — |

### Model: `Transaction`

| Field | Type | Attributes | Inline Comment / Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(cuid())` | — |
| `amount` | `Int` | `—` | — |
| `phoneNumber` | `String` | `—` | — |
| `merchantRequestId` | `String?` | `@unique` | From Safaricom STK Push |
| `checkoutRequestId` | `String?` | `@unique` | From Safaricom STK Push |
| `mpesaReceiptNumber` | `String?` | `@unique` | Actual M-Pesa receipt code |
| `status` | `String` | `@default("PENDING")` | PENDING, COMPLETED, FAILED |
| `tournamentId` | `String` | `—` | — |
| `teamName` | `String` | `—` | — |
| `categories` | `String` | `—` | JSON stringified array of categories |
| `createdAt` | `DateTime` | `@default(now())` | — |
| `updatedAt` | `DateTime` | `@updatedAt` | — |

## 3. Embedded JSON-in-String Payload Schemas

Because all nested payloads are stored as `String` columns in Postgres, API routes must serialize/parse and validate them strictly.

| Model.Field | Prisma Type / Default | Observed Runtime JSON Shape (from Code) | Primary Code References |
|---|---|---|---|
| `Match.scoreState` | `String @default("{}")` | `{ pointsA: "0"\|"15"\|"30"\|"40"\|"AD", pointsB: ..., gamesA: number, gamesB: number, setsA: number, setsB: number, isTiebreaker: boolean, tiebreakerPointsA: number, tiebreakerPointsB: number, servingPlayer?: "A"\|"B", tiebreakFirstServer?: "A"\|"B" }` | `src/lib/engine/scoring.ts` |
| `Match.previousScoreState` | `String?` | Same shape as `Match.scoreState` (cached prior snapshot for Undo) | `src/app/api/match/undo/route.ts` |
| `Team.categories` | `String @default("[]")` | `string[]` (e.g., `["Men's Singles"]` or `["Open"]`) | `src/app/api/tournaments/[id]/register/route.ts`, `src/app/api/payments/mpesa/callback/route.ts` |
| `Transaction.categories` | `String` | `{ list: string[], email?: string }` (note: schema comment says array, runtime code stores object `{ list, email }`) | `src/app/api/payments/mpesa/stkpush/route.ts`, `callback/route.ts` |
| `PoolTeam.stats` | `String @default("{}")` | Cache object for pool ranking metrics (wins, losses, sets diff, games diff) | `src/app/api/tournaments/[id]/calculate-standings/route.ts` |
| `User.badges` | `String @default("[]")` | `string[]` of unlocked achievement badge identifiers | `src/lib/engine/progression.ts` |
| `User.availability` | `String @default("{}")` | `Record<string, string[]>` mapping day names to time windows | `prisma/schema.prisma` |

## 4. State Machine & Allowed Status Values (As-Is vs Docs Drift)

| Model.Field | Prisma Default | Values Observed in Code | Doc Drift / Notes |
|---|---|---|---|
| `User.role` | `"PLAYER"` | `PLAYER`, `HOST`, `REFEREE`, `MARSHALL`, `BROADCASTER`, `DIRECTOR`, `ADMIN`, `DELEGATE`, `MONITOR`, `MANAGER`, `UMPIRE`, `NETWORK` | `schema.prisma` comment lists 6 roles, while `middleware.ts` & dashboards route 12 role strings. |
| `Tournament.lifecyclePhase` | `"PRE_TOURNAMENT"` | `PRE_TOURNAMENT`, `DURING_TOURNAMENT`, `POST_TOURNAMENT`, `ARCHIVED` | Matches `docs/docs/tournament-lifecycle.md`. |
| `Tournament.registrationPhase` | `"CLOSED"` | `PRE_REGISTRATION`, `CLOSED`, `EARLY`, `LATE` | `PRE_REGISTRATION` added in Aug 5 work; missing from `schema.prisma` comment and `tournament-lifecycle.md`. |
| `Tournament.currentStage` | `"POOL"` | `POOL`, `KNOCKOUTS`, `SEMI`, `FINAL`, `FINALS` | `Tournament` comment uses `FINALS`; `Match.stage` uses `SEMI`, `FINAL`. Standardize before enum migration. |
| `Tournament.globalState` | `"NORMAL"` | `NORMAL`, `SUSPENDED` | Kill-switch / weather pause state. |
| `Team.status` | `"ACTIVE"` | `ACTIVE`, `WITHDRAWN`, `DISQUALIFIED` | Matches dashboard management views. |
| `Team.paymentStatus` | `"PENDING_PAYMENT"` | `PENDING_PAYMENT`, `REGISTERED` | Confirm M-Pesa callback sets `paymentStatus: 'REGISTERED'`. |
| `Pool.status` | `"ACTIVE"` | `ACTIVE`, `LOCKED` | Versioned with `Pool.versionId` (default `v1.0`). |
| `Match.status` | `"PENDING"` | `PENDING`, `SCHEDULED`, `IN_PROGRESS`, `DISPUTED`, `COMPLETED`, `REQUIRES_INTERVENTION` | `tournament-lifecycle.md` lists `READY`, which does not exist in code, and omits `DISPUTED` & `REQUIRES_INTERVENTION`. |
| `Court.status` | `"IDLE"` | `IDLE`, `WARMUP`, `IN_PROGRESS`, `MAINTENANCE` | Matches SRS FR-05. |
| `Staff.role` | (required) | `REFEREE`, `MARSHALL`, `ADMIN` | Scoped per tournament. |
| `Staff.status` | `"PENDING"` | `PENDING`, `APPROVED`, `REJECTED` | Checked in `requireTournamentAccess`. |
| `Transaction.status` | `"PENDING"` | `PENDING`, `COMPLETED`, `FAILED` | Updated by `/api/payments/mpesa/callback`. |
| `Equipment.status` | `"AVAILABLE"` | `AVAILABLE`, `IN_USE`, `MAINTENANCE` | Gear checkout tracking. |
| `BallCan.status` | `"NEW"` | `NEW`, `IN_PLAY`, `RETIRED` | Ball wear lifecycle. |
| `FreeAgent.status` | `"AVAILABLE"` | `AVAILABLE`, `DRAFTED` | LFG blind-draw pool. |
| `IncidentReport.incidentType` | (required) | `MEDICAL`, `CODE_VIOLATION`, `DISPUTE` | Filed by referees. |

## 5. As-Is vs As-Desired Database V&V Gaps

| Area | As-Is State | As-Desired Target | V&V Test Criteria |
|---|---|---|---|
| **Pseudo-Enums (`String`)** | All status/role/phase fields are unconstrained `String` columns | Keep Postgres-compatible Zod schemas immediately; migrate cleanly to Postgres `ENUM`s only after unifying `FINAL` vs `FINALS`, adding `PRE_REGISTRATION`, and auditing live rows | Negative contract tests verify API rejects unknown status strings with `400` |
| **JSON-in-`String` Columns** | Malformed JSON crashes `JSON.parse()` in routes (e.g., `Transaction.categories` doc/code mismatch) | Strict Zod parsing helpers (`safeParseScoreState`, `parseCategories`) and eventual Postgres `Json` columns | Unit tests cover empty, malformed, and legacy-shape JSON strings |
| **Un-enforced Foreign Keys** | `Transaction.tournamentId`, `PlayerStat`, `FanPrediction`, `RainmakerFee`, `PartnerPayout`, `SponsorROI`, `Equipment`, `BallCan`, `FreeAgent`, `IncidentReport`, `Match.poolId`, `Match.nextMatchId` have no Prisma `@relation` | Add explicit `@relation` FKs with intentional `onDelete` policy (`Cascade` vs `Restrict` for audit/ledger records) | Integration tests verify orphan prevention and archive/delete behavior |
| **Tenant Scoping (`PoolTeam` & `Transaction`)** | `PoolTeam` is in `getTenantPrisma` list even though it has **no** `tournamentId` column (would fail if queried via `getTenantPrisma`); `Transaction` *has* `tournamentId` but is omitted | Fix `modelsRequiringTenantId` in `tenantAwarePrisma.ts`: scope `PoolTeam` via `pool: { tournamentId }` and add `Transaction` | Tenant-isolation integration tests prove zero cross-tournament reads/writes |
| **Financial Amounts Precision** | `LedgerEntry.grossAmount` comments "stored in cents"; `Transaction.amount`, `RainmakerFee.dealAmount`, `PartnerPayout.amountOwed`, `Tournament.registrationFee` don't specify currency or minor units | Standardize every monetary field to integer minor units + explicit `currency` (`KES` / `USD`) | Ledger split & rounding tests verify `platformFee + hostPayout === grossAmount` |
| **Legacy `User.passwordHash`** | Defaults to `""` (empty string) for dev-seed rows | Remove empty-string default; explicitly reject empty hash on password login | Auth tests confirm empty-hash accounts cannot authenticate |

## 6. Source Code Appendix — `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

model User {
  id              String  @id @default(cuid())
  name            String
  email           String  @unique
  phone           String?
  category        String?
  passwordHash    String  @default("") // bcrypt hash; empty string = legacy dev-seed row
  role            String  @default("PLAYER") // HOST, REFEREE, MARSHALL, BROADCASTER, PLAYER, DIRECTOR
  hasSignedWaiver Boolean @default(false)
  isMinor         Boolean @default(false)
  globalXp        Int     @default(0)
  badges          String  @default("[]") // JSON string array of earned badges

  // Identity & Social
  avatarUrl    String?
  socialHandle String?
  trustScore   Int     @default(100)

  // Performance & Skill Matrix
  skillLevel Float?
  playstyle  String?
  winRate    Float   @default(0.0)

  // Tournament & Availability Context
  availability     String  @default("{}") // JSON mapping of days to time windows
  emergencyContact String?

  createdAt         DateTime     @default(now())
  updatedAt         DateTime     @updatedAt
  teams             Team[]       @relation("TeamRoster")
  staffAssignments  Staff[]
  hostedTournaments Tournament[] @relation("HostTournaments")
}

model Tournament {
  id                  String   @id @default(cuid())
  slug                String?  @unique // URL-friendly identifier e.g. "summer-open-2026"
  name                String
  sportType           String   @default("TENNIS") // TENNIS, PADEL, BADMINTON, PICKLEBALL, SOCCER
  formatType          String // e.g. 'Fast4', 'Standard'
  isActive            Boolean  @default(false)
  isArchived          Boolean  @default(false)
  globalState         String   @default("NORMAL") // NORMAL, SUSPENDED
  globalMessage       String? // Used for Emergency Broadcasts
  registrationPhase   String   @default("CLOSED") // CLOSED, EARLY, LATE
  currentStage        String   @default("POOL") // POOL, KNOCKOUTS, FINALS
  lifecyclePhase      String   @default("PRE_TOURNAMENT") // PRE_TOURNAMENT, DURING_TOURNAMENT, POST_TOURNAMENT, ARCHIVED
  championId          String? // Team ID of the winner
  maxTeams            Int
  poolGenerationCount Int      @default(0)
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt
  clubId              String?
  club                Club?    @relation(fields: [clubId], references: [id])
  hostId              String?
  host                User?    @relation("HostTournaments", fields: [hostId], references: [id])

  // Tournament Factory Fields
  startDate          DateTime?
  endDate            DateTime?
  registrationStart  DateTime?
  registrationEnd    DateTime?
  location           String?
  matchDuration      Int?
  scoringRules       String?
  categories         String?
  allowMultiCategory Boolean       @default(false)
  surfaceType        String?
  logoUrl            String?
  sponsorUrl         String?
  contactEmail       String?
  contactPhone       String?
  prizeMoney         String?
  stationInfo        String?
  registrationFee    Int?
  matches            Match[]
  teams              Team[]
  courts             Court[]
  staff              Staff[]
  pools              Pool[]
  auditLogs          AuditLog[]
  ledgerEntries      LedgerEntry[]
}

model Team {
  id                 String        @id @default(cuid())
  franchiseName      String
  tournamentId       String
  tournament         Tournament    @relation(fields: [tournamentId], references: [id])
  logoUrl            String?
  categories         String        @default("[]") // JSON string array of categories they entered
  isLateRegistration Boolean       @default(false)
  isCheckedIn        Boolean       @default(false)
  status             String        @default("ACTIVE") // ACTIVE, WITHDRAWN, DISQUALIFIED
  createdAt          DateTime      @default(now())
  preOrders          PreOrder[]
  matchesAsTeamA     Match[]       @relation("TeamA")
  matchesAsTeamB     Match[]       @relation("TeamB")
  players            User[]        @relation("TeamRoster")
  paymentStatus      String        @default("PENDING_PAYMENT") // PENDING_PAYMENT, REGISTERED
  stripeSessionId    String?       @unique
  poolTeams          PoolTeam[]
  ledgerEntries      LedgerEntry[]
}

model Pool {
  id           String     @id @default(cuid())
  name         String // "Pool A", "Pool B"
  tournamentId String
  tournament   Tournament @relation(fields: [tournamentId], references: [id])
  category     String // The division this pool belongs to e.g. "Men's Singles"
  versionId    String     @default("v1.0") // Stamped version
  status       String     @default("ACTIVE") // ACTIVE, LOCKED
  isPublished  Boolean    @default(false)
  poolTeams    PoolTeam[]
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
}

model PoolTeam {
  id           String   @id @default(cuid())
  poolId       String
  teamId       String
  pool         Pool     @relation(fields: [poolId], references: [id])
  team         Team     @relation(fields: [teamId], references: [id])
  seed         Int? // seeded rank
  isLateAssign Boolean  @default(false)
  stats        String   @default("{}") // Cache for Wins, Losses, Sets for ranking
  createdAt    DateTime @default(now())

  @@unique([poolId, teamId])
}

model Match {
  id                 String     @id @default(cuid())
  tournamentId       String
  tournament         Tournament @relation(fields: [tournamentId], references: [id])
  status             String     @default("PENDING") // PENDING, SCHEDULED, IN_PROGRESS, DISPUTED, COMPLETED, REQUIRES_INTERVENTION
  stage              String     @default("POOL") // POOL, KNOCKOUTS, SEMI, FINAL
  poolId             String? // Null if knockout
  category           String? // E.g., "Men's Open", "Mixed Doubles" (used primarily for knockouts)
  interventionReason String? // Used when status is REQUIRES_INTERVENTION

  teamAId      String?
  placeholderA String? // e.g. "Pool A Pos 1"
  teamA        Team?   @relation("TeamA", fields: [teamAId], references: [id])
  teamBId      String?
  placeholderB String?
  teamB        Team?   @relation("TeamB", fields: [teamBId], references: [id])

  scoreState         String  @default("{}") // JSON String: { setsA: 1, setsB: 0, gamesA: 4, pointsA: "AD" }
  previousScoreState String? // JSON String: caches the state prior to the last update for Undo functionality
  currentServer      String? // teamAId or teamBId
  durationSec        Int     @default(0)
  winnerId           String? // ID of the winning Team

  umpireId   String? // The User ID of the player currently acting as umpire
  umpireCode String? // The 6-digit PIN generated by the referee to allow a player to claim this match

  nextMatchId String? // ID of the match the winner advances to
  courtId     String?
  court       Court?     @relation(fields: [courtId], references: [id])
  orderIndex  Int? // Order of play in the court's queue
  pauseReason String? // e.g. "WEATHER_DELAY", "INJURY"
  auditLogs   AuditLog[]

  startedAt   DateTime?
  completedAt DateTime?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  // Pillar 20: Offline-First Resilience
  offlineVersion Int       @default(1)
  lastSyncedAt   DateTime?
}

model Lead {
  id        String   @id @default(cuid())
  email     String
  name      String?
  service   String // "ORGANIZER", "PLAYER", "BROADCASTER"
  createdAt DateTime @default(now())
}

model Court {
  id           String     @id @default(cuid())
  name         String
  courtType    String     @default("TENNIS_HARD") // e.g., PADEL, PICKLEBALL, TENNIS_CLAY
  status       String     @default("IDLE") // IDLE, WARMUP, IN_PROGRESS, MAINTENANCE
  tournamentId String
  tournament   Tournament @relation(fields: [tournamentId], references: [id])
  matches      Match[]
  refereeId    String?
  referee      Staff?     @relation("CourtReferee", fields: [refereeId], references: [id])
  marshallId   String?
  marshall     Staff?     @relation("CourtMarshall", fields: [marshallId], references: [id])
}

model Staff {
  id               String     @id @default(cuid())
  name             String
  role             String // "REFEREE", "MARSHALL", "ADMIN"
  status           String     @default("PENDING") // PENDING, APPROVED, REJECTED
  userId           String?
  user             User?      @relation(fields: [userId], references: [id])
  tournamentId     String
  tournament       Tournament @relation(fields: [tournamentId], references: [id])
  courtsAsReferee  Court[]    @relation("CourtReferee")
  courtsAsMarshall Court[]    @relation("CourtMarshall")
}

model AuditLog {
  id           String      @id @default(cuid())
  matchId      String?
  match        Match?      @relation(fields: [matchId], references: [id])
  tournamentId String?
  tournament   Tournament? @relation(fields: [tournamentId], references: [id])
  action       String // "SCORE_CORRECTED", "MATCH_PAUSED", "MANUAL_SUBSTITUTION", "TOURNAMENT_SUSPENDED"
  details      String
  userId       String? // The Host/Admin/Director who performed the action
  createdAt    DateTime    @default(now())
}

model Club {
  id           String       @id @default(cuid())
  name         String
  subdomain    String       @unique // e.g. "countryclub"
  primaryColor String       @default("#22d3ee")
  logoUrl      String?
  tournaments  Tournament[]
  createdAt    DateTime     @default(now())
}

model PreOrder {
  id           String   @id @default(cuid())
  tournamentId String
  teamId       String
  team         Team     @relation(fields: [teamId], references: [id])
  itemName     String
  size         String
  quantity     Int
  createdAt    DateTime @default(now())
}

model PlayerStat {
  id             String   @id @default(cuid())
  tournamentId   String
  playerId       String
  matchId        String
  aces           Int      @default(0)
  doubleFaults   Int      @default(0)
  unforcedErrors Int      @default(0)
  winners        Int      @default(0)
  createdAt      DateTime @default(now())
}

model FanPrediction {
  id                String   @id @default(cuid())
  fanEmail          String
  tournamentId      String
  predictedWinnerId String // Team ID
  createdAt         DateTime @default(now())
}

model RainmakerFee {
  id           String   @id @default(cuid())
  tournamentId String
  brokerName   String
  dealAmount   Int
  feePercent   Float
  payoutAmount Int
  createdAt    DateTime @default(now())
}

model PartnerPayout {
  id           String   @id @default(cuid())
  tournamentId String
  partnerName  String
  service      String // e.g. "VIDEOGRAPHY"
  amountOwed   Int
  status       String   @default("PENDING")
  createdAt    DateTime @default(now())
}

model LedgerEntry {
  id           String     @id @default(cuid())
  tournamentId String
  tournament   Tournament @relation(fields: [tournamentId], references: [id])
  teamId       String
  team         Team       @relation(fields: [teamId], references: [id])
  grossAmount  Int // stored in cents
  platformFee  Int // Rainmaker cut
  hostPayout   Int // Net to organizer
  createdAt    DateTime   @default(now())
}

model SponsorROI {
  id            String   @id @default(cuid())
  sponsorName   String
  tournamentId  String
  impressions   Int      @default(0)
  clickThroughs Int      @default(0)
  createdAt     DateTime @default(now())
}

model Equipment {
  id           String   @id @default(cuid())
  tournamentId String
  itemName     String // e.g. "Camera A", "Shotgun Mic"
  checkedOutBy String? // Staff ID or Name
  status       String   @default("AVAILABLE") // AVAILABLE, IN_USE, MAINTENANCE
  createdAt    DateTime @default(now())
}

model BallCan {
  id           String   @id @default(cuid())
  tournamentId String
  brand        String
  setsPlayed   Int      @default(0)
  status       String   @default("NEW") // NEW, IN_PLAY, RETIRED
  createdAt    DateTime @default(now())
}

model FreeAgent {
  id           String   @id @default(cuid())
  userId       String
  tournamentId String
  skillLevel   Float // e.g., UTR 4.5
  playstyle    String // e.g., "Baseline Defender", "Net Rusher"
  status       String   @default("AVAILABLE") // AVAILABLE, DRAFTED
  createdAt    DateTime @default(now())
}

model IncidentReport {
  id           String   @id @default(cuid())
  tournamentId String
  matchId      String
  reportedBy   String // Referee ID
  incidentType String // MEDICAL, CODE_VIOLATION, DISPUTE
  description  String
  createdAt    DateTime @default(now())
}

model Transaction {
  id                String   @id @default(cuid())
  amount            Int
  phoneNumber       String
  merchantRequestId String?  @unique // From Safaricom STK Push
  checkoutRequestId String?  @unique // From Safaricom STK Push
  mpesaReceiptNumber String? @unique // Actual M-Pesa receipt code
  status            String   @default("PENDING") // PENDING, COMPLETED, FAILED
  tournamentId      String
  teamName          String
  categories        String   // JSON stringified array of categories
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
}
```
