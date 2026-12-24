# 02 — Algorithms & Core Engines Specification

**Repo:** `Mercy-Em-t/tennis_suite` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Base:** `origin/main` (`dd7e8b0`) | **Generated:** 2026-12-22

Complete catalog of all **17 modules** in `src/lib/engine/*.ts`, current test status, As-Desired V&V test criteria, and **full verbatim source code** for every engine file.

---

## 1. Engine Module Matrix

| # | Module | Purpose | Current Test Status |
|---|---|---|---|
| 1 | `scoring.ts` | Tennis Point/Game/Set/Tiebreak/No-Ad State Machine | Covered by `scoring.test.ts` (3 tests PASS) & `scoring.property.test.ts` (2 property tests PASS, ~45s). |
| 2 | `pool.ts` | Round-Robin Pool Generator | No dedicated unit test. |
| 3 | `bracket.ts` | Knockout Bracket Progression | No dedicated unit test. |
| 4 | `progression.ts` | Gamified XP & Badge Progression | No dedicated unit test. |
| 5 | `scheduler.ts` | Time-Block Optimizer / Rest Window | Tested indirectly via `algorithms.integration.test.ts` (dispatch collision test PASS). |
| 6 | `staff_scheduler.ts` | Staff Rotation Engine | No dedicated unit test. |
| 7 | `lfg_drafter.ts` | LFG Blind-Draw Matchmaking Engine | FAILING test: `lfg_drafter.test.ts` — `TypeError: Cannot read properties of undefined (reading 'getTime')` because fixture omits `createdAt`. |
| 8 | `registration.ts` | Blind-Draw Registration Helper | No dedicated unit test. |
| 9 | `finance.ts` | Internal Revenue Splits & Co-op Distribution | Tested indirectly in `loop2_treasury.test.ts` (2 tests PASS). `algorithms.integration.test.ts` ledger rollback test FAILS due to missing `tournament.findUnique` mock. |
| 10 | `outlier_detection.ts` | Anti-Smurfing / Botting Frequency Detector | Covered by `outlier_detection.test.ts` (4 tests PASS). |
| 11 | `dispute_resolution.ts` | Dispute & Emergency Resolution Engine | No dedicated unit test. |
| 12 | `match-buffer.ts` | Redis Live-Score Write-Behind Buffer | No dedicated unit test. |
| 13 | `analytics.ts` | Player Form Index Calculator | No dedicated unit test. |
| 14 | `legacy.ts` | Post-Event Archive & Hall of Fame Generator | Covered indirectly by `loop3_archival.test.ts` (1 test PASS). |
| 15 | `cinematic_ai.ts` | Generative AI Cinematic Prompt Builder | No dedicated unit test. |
| 16 | `social_syndication.ts` | Automated Social Payload Generator | No dedicated unit test. |
| 17 | `fabric.ts` | Parametric Yardage Calculator (Non-Tennis Utility) | Covered by `fabric.test.ts` (2 tests PASS). |

## 2. Detailed Algorithm Specs & V&V Criteria

### `scoring.ts` — Tennis Point/Game/Set/Tiebreak/No-Ad State Machine

- **Behavior (As-Is):** Pure deterministic state machine (`createInitialScoreState`, `advanceScore`, `DEFAULT_MATCH_FORMAT`). Handles standard 6-game sets, 7-point tiebreaks, optional final-set super tiebreak (10 pts), and no-ad scoring.
- **Test Status (As-Is):** Covered by `scoring.test.ts` (3 tests PASS) & `scoring.property.test.ts` (2 property tests PASS, ~45s).
- **As-Desired V&V Criteria:** Verify serve flip cadence at odd tiebreak point totals (1, 3, 5...), undo snapshot symmetry, and walkover/retirement bypass.

### `pool.ts` — Round-Robin Pool Generator

- **Behavior (As-Is):** Splits registered teams into pools of target size and prepares round-robin pairing structures via Prisma.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Test uneven team counts (bye/oversized pool handling), duplicate pairing prevention, and category isolation.

### `bracket.ts` — Knockout Bracket Progression

- **Behavior (As-Is):** Slots a completed match's `winnerId` into `nextMatchId` (either `teamAId` or `teamBId`).
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify idempotency (re-running progression doesn't overwrite opponent slot) and final-match completion (`nextMatchId === null`).

### `progression.ts` — Gamified XP & Badge Progression

- **Behavior (As-Is):** Awards `globalXp` and unlocks digital badges on `User` after match completion.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify badge deduplication, JSON safety on `User.badges`, and atomic XP updates.

### `scheduler.ts` — Time-Block Optimizer / Rest Window

- **Behavior (As-Is):** Calculates minimum rest windows between matches for advancing teams to avoid back-to-back fatigue and double-booking.
- **Test Status (As-Is):** Tested indirectly via `algorithms.integration.test.ts` (dispatch collision test PASS).
- **As-Desired V&V Criteria:** Test exact boundary rest intervals, timezone/DST safety, and multi-category same-player conflicts.

### `staff_scheduler.ts` — Staff Rotation Engine

- **Behavior (As-Is):** Assigns support staff / ball-kids to upcoming matches based on current load.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify balanced load distribution, `APPROVED` staff filtering, and zero concurrent double-assignment.

### `lfg_drafter.ts` — LFG Blind-Draw Matchmaking Engine

- **Behavior (As-Is):** Balances solo `FreeAgent` players into doubles teams (highest seed paired with lowest seed) with wait-time threshold logic.
- **Test Status (As-Is):** FAILING test: `lfg_drafter.test.ts` — `TypeError: Cannot read properties of undefined (reading 'getTime')` because fixture omits `createdAt`.
- **As-Desired V&V Criteria:** Fix null/missing `createdAt` guard (or update fixture) and test odd player counts, equal skill levels, and wait-time expansion.

### `registration.ts` — Blind-Draw Registration Helper

- **Behavior (As-Is):** Shuffles individual entrants and pairs them up into teams.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify seeded/deterministic shuffle option for testing and handling of odd participant counts.

### `finance.ts` — Internal Revenue Splits & Co-op Distribution

- **Behavior (As-Is):** Calculates platform cut (`platformFee`), broker/Rainmaker fee, and net `hostPayout` for `LedgerEntry`.
- **Test Status (As-Is):** Tested indirectly in `loop2_treasury.test.ts` (2 tests PASS). `algorithms.integration.test.ts` ledger rollback test FAILS due to missing `tournament.findUnique` mock.
- **As-Desired V&V Criteria:** Verify exact integer minor-unit conservation (`gross === fee + payout`), zero rounding drift, and transaction rollback on failure.

### `outlier_detection.ts` — Anti-Smurfing / Botting Frequency Detector

- **Behavior (As-Is):** Flags matches where inter-score input gaps deviate from historical mean by > 3 standard deviations.
- **Test Status (As-Is):** Covered by `outlier_detection.test.ts` (4 tests PASS).
- **As-Desired V&V Criteria:** Verify zero-variance (`stdDev === 0`), < 2 timestamps, and clock-skew negative intervals.

### `dispute_resolution.ts` — Dispute & Emergency Resolution Engine

- **Behavior (As-Is):** Handles edge-case match corrections, score rollbacks, pauses, and intervention triggers.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify `AuditLog` entry creation on every override and state-transition legality.

### `match-buffer.ts` — Redis Live-Score Write-Behind Buffer

- **Behavior (As-Is):** Reads live score state from Redis first with DB fallback; tracks dirty matches in `system:dirty_matches` set for cron flush.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify graceful fallback when `isRedisConfigured === false` and conflict handling on stale flush.

### `analytics.ts` — Player Form Index Calculator

- **Behavior (As-Is):** Computes a player's Form Index from recent match stats and win margins.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify empty-history cold start (0 matches), division-by-zero guards, and deterministic weighting.

### `legacy.ts` — Post-Event Archive & Hall of Fame Generator

- **Behavior (As-Is):** Generates a summary snapshot when a tournament transitions to `ARCHIVED`.
- **Test Status (As-Is):** Covered indirectly by `loop3_archival.test.ts` (1 test PASS).
- **As-Desired V&V Criteria:** Verify read-only immutability post-archive and handling of tournaments with zero completed matches.

### `cinematic_ai.ts` — Generative AI Cinematic Prompt Builder

- **Behavior (As-Is):** Transforms raw match metrics into structured prompts for video editing/generation.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify prompt formatting with incomplete match stats and zero PII leakage.

### `social_syndication.ts` — Automated Social Payload Generator

- **Behavior (As-Is):** Builds Twitter/X and Instagram payloads from match events.
- **Test Status (As-Is):** No dedicated unit test.
- **As-Desired V&V Criteria:** Verify character-limit truncation and escaping.

### `fabric.ts` — Parametric Yardage Calculator (Non-Tennis Utility)

- **Behavior (As-Is):** Mock parametric fabric yardage math utility kept in `src/lib/engine`.
- **Test Status (As-Is):** Covered by `fabric.test.ts` (2 tests PASS).
- **As-Desired V&V Criteria:** Triage: confirm whether this belongs in `tennis-suite` or should be moved to a separate repo/package.

## 3. Source Code Appendix — All 17 Engine Modules (`src/lib/engine/`)

### `src/lib/engine/scoring.ts`

```ts
export type TennisPoint = '0' | '15' | '30' | '40' | 'AD';

export interface MatchFormat {
  setsToWin: number;
  gamesPerSet: number;
  tiebreakAt: number;
  tiebreakPointsToWin: number;
  superTiebreakLastSet?: boolean;
  superTiebreakPointsToWin?: number;
  noAdScoring?: boolean;
}

export const DEFAULT_MATCH_FORMAT: MatchFormat = {
  setsToWin: 2,
  gamesPerSet: 6,
  tiebreakAt: 6,
  tiebreakPointsToWin: 7,
  noAdScoring: false
};

export interface TennisScoreState {
  pointsA: TennisPoint;
  pointsB: TennisPoint;
  gamesA: number;
  gamesB: number;
  setsA: number;
  setsB: number;
  isTiebreaker: boolean;
  tiebreakerPointsA: number;
  tiebreakerPointsB: number;
  servingPlayer?: 'A' | 'B';
  tiebreakFirstServer?: 'A' | 'B';
}

export function createInitialScoreState(initialServer?: 'A' | 'B'): TennisScoreState {
  return {
    pointsA: '0',
    pointsB: '0',
    gamesA: 0,
    gamesB: 0,
    setsA: 0,
    setsB: 0,
    isTiebreaker: false,
    tiebreakerPointsA: 0,
    tiebreakerPointsB: 0,
    servingPlayer: initialServer,
    tiebreakFirstServer: undefined
  };
}

export function advanceScore(
  state: TennisScoreState, 
  winnerId: 'A' | 'B', 
  format: MatchFormat = DEFAULT_MATCH_FORMAT
): { newState: TennisScoreState, matchCompleted: boolean, matchWinnerId?: 'A' | 'B' } {
  const newState = { ...state };
  let matchCompleted = false;
  let matchWinnerId: 'A' | 'B' | undefined;

  const isFinalSet = (newState.setsA + newState.setsB) === (format.setsToWin * 2 - 2);
  const isSuperTiebreak = format.superTiebreakLastSet && isFinalSet && 
                          newState.gamesA === 0 && newState.gamesB === 0 && 
                          newState.isTiebreaker;

  if (newState.isTiebreaker) {
    if (winnerId === 'A') newState.tiebreakerPointsA += 1;
    else newState.tiebreakerPointsB += 1;

    const tA = newState.tiebreakerPointsA;
    const tB = newState.tiebreakerPointsB;
    const totalTiebreakPoints = tA + tB;

    // Flip serving player every 2 points in a tiebreaker
    if (newState.servingPlayer && totalTiebreakPoints % 2 !== 0) {
      newState.servingPlayer = newState.servingPlayer === 'A' ? 'B' : 'A';
    }

    const pointsToWin = isSuperTiebreak ? (format.superTiebreakPointsToWin || 10) : format.tiebreakPointsToWin;

    if ((tA >= pointsToWin && tA - tB >= 2) || (tB >= pointsToWin && tB - tA >= 2)) {
       // Tiebreaker over, award game and set
       if (tA > tB) newState.setsA += 1;
       else newState.setsB += 1;
       
       newState.gamesA = 0;
       newState.gamesB = 0;
       newState.isTiebreaker = false;
       newState.tiebreakerPointsA = 0;
       newState.tiebreakerPointsB = 0;
       
       // Start next set server as the one who received first in the tiebreaker.
       if (newState.tiebreakFirstServer) {
          newState.servingPlayer = newState.tiebreakFirstServer === 'A' ? 'B' : 'A';
          newState.tiebreakFirstServer = undefined;
       } else if (newState.servingPlayer) {
          // Fallback if not tracked
          newState.servingPlayer = newState.servingPlayer === 'A' ? 'B' : 'A';
       }
       
       if (newState.setsA >= format.setsToWin) { matchCompleted = true; matchWinnerId = 'A'; }
       if (newState.setsB >= format.setsToWin) { matchCompleted = true; matchWinnerId = 'B'; }
    }
    return { newState, matchCompleted, matchWinnerId };
  }

  // Normal game point logic
  const currentPoints = winnerId === 'A' ? newState.pointsA : newState.pointsB;
  const opponentPoints = winnerId === 'A' ? newState.pointsB : newState.pointsA;

  let wonGame = false;

  if (currentPoints === '0') {
    if (winnerId === 'A') newState.pointsA = '15'; else newState.pointsB = '15';
  } else if (currentPoints === '15') {
    if (winnerId === 'A') newState.pointsA = '30'; else newState.pointsB = '30';
  } else if (currentPoints === '30') {
    if (winnerId === 'A') newState.pointsA = '40'; else newState.pointsB = '40';
  } else if (currentPoints === '40') {
    if (opponentPoints !== '40' && opponentPoints !== 'AD') {
      wonGame = true;
    } else if (format.noAdScoring) {
      wonGame = true;
    } else if (opponentPoints === 'AD') {
      // Opponent had AD, back to Deuce
      newState.pointsA = '40';
      newState.pointsB = '40';
    } else { // both are 40
      if (winnerId === 'A') newState.pointsA = 'AD'; else newState.pointsB = 'AD';
    }
  } else if (currentPoints === 'AD') {
    wonGame = true;
  }

  if (wonGame) {
    if (winnerId === 'A') newState.gamesA += 1; else newState.gamesB += 1;
    newState.pointsA = '0';
    newState.pointsB = '0';

    // Flip serving player
    if (newState.servingPlayer) {
      newState.servingPlayer = newState.servingPlayer === 'A' ? 'B' : 'A';
    }

    // Check Set Win (First to gamesPerSet, win by 2)
    if ((newState.gamesA >= format.gamesPerSet && newState.gamesA - newState.gamesB >= 2) || 
        (newState.gamesB >= format.gamesPerSet && newState.gamesB - newState.gamesA >= 2)) {
      if (newState.gamesA > newState.gamesB) newState.setsA += 1; else newState.setsB += 1;
      newState.gamesA = 0;
      newState.gamesB = 0;
      
      // Check Match Win
      if (newState.setsA >= format.setsToWin) { matchCompleted = true; matchWinnerId = 'A'; }
      if (newState.setsB >= format.setsToWin) { matchCompleted = true; matchWinnerId = 'B'; }

      // Check if next set is a super tiebreak
      const isNextSetFinal = (newState.setsA + newState.setsB) === (format.setsToWin * 2 - 2);
      if (!matchCompleted && format.superTiebreakLastSet && isNextSetFinal) {
        newState.isTiebreaker = true;
        newState.tiebreakerPointsA = 0;
        newState.tiebreakerPointsB = 0;
        newState.tiebreakFirstServer = newState.servingPlayer;
      }
    } else if (newState.gamesA === format.tiebreakAt && newState.gamesB === format.tiebreakAt) {
      // Trigger Tiebreaker
      newState.isTiebreaker = true;
      newState.tiebreakerPointsA = 0;
      newState.tiebreakerPointsB = 0;
      newState.tiebreakFirstServer = newState.servingPlayer;
    }
  }

  return { newState, matchCompleted, matchWinnerId };
}
```

### `src/lib/engine/pool.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Generates Round-Robin pools for a tournament.
 * Splits a list of teams into pools of a specified size, and generates
 * all required matches so every team plays each other once within their pool.
 */
export async function generateRoundRobinPools(tournamentId: string, poolSize: number = 4) {
  const teams = await prisma.team.findMany({
    where: { tournamentId }
  })

  if (teams.length < 2) return

  // Shuffle teams for random pool placement
  const shuffled = [...teams].sort(() => 0.5 - Math.random())
  const pools: typeof teams[] = []

  // Chunk into pools
  for (let i = 0; i < shuffled.length; i += poolSize) {
    pools.push(shuffled.slice(i, i + poolSize))
  }

  // Generate Matches for each pool
  for (const pool of pools) {
    for (let i = 0; i < pool.length; i++) {
      for (let j = i + 1; j < pool.length; j++) {
        await prisma.match.create({
          data: {
            tournamentId,
            status: 'SCHEDULED',
            teamAId: pool[i].id,
            teamBId: pool[j].id,
          }
        })
      }
    }
  }
  
  return pools
}
```

### `src/lib/engine/bracket.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Automates bracket progression. Takes a completed match and slots the winner into the next node.
 */
export async function advanceWinner(matchId: string, winningTeamId: string) {
  const match = await prisma.match.findUnique({ where: { id: matchId } })
  if (!match || !match.nextMatchId) return

  const nextMatch = await prisma.match.findUnique({ where: { id: match.nextMatchId } })
  if (!nextMatch) return

  // Slot into the next match
  if (!nextMatch.teamAId) {
    await prisma.match.update({
      where: { id: nextMatch.id },
      data: { teamAId: winningTeamId }
    })
  } else if (!nextMatch.teamBId) {
    await prisma.match.update({
      where: { id: nextMatch.id },
      data: { teamBId: winningTeamId }
    })
  }
}
```

### `src/lib/engine/progression.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Pillar 36: Gamified Loyalty & Progression System
 * Awards Global XP based on match outcomes and unlocks digital badges.
 */
export async function awardMatchXP(userId: string, isWin: boolean, isTournamentFinal: boolean = false) {
  let xpGained = isWin ? 100 : 25; // 100 for win, 25 for participating
  
  if (isTournamentFinal && isWin) {
    xpGained += 500; // Bonus for winning a tournament
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  const newXp = user.globalXp + xpGained;
  const badges: string[] = JSON.parse(user.badges || '[]');

  // Badge Unlock Logic
  if (newXp >= 1000 && !badges.includes("Veteran")) {
    badges.push("Veteran");
  }
  if (isTournamentFinal && isWin && !badges.includes("Champion")) {
    badges.push("Champion");
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      globalXp: newXp,
      badges: JSON.stringify(badges)
    }
  });

  return { updatedUser, xpGained, badgesUnlocked: badges.length > JSON.parse(user.badges || '[]').length };
}
```

### `src/lib/engine/scheduler.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Time-Block Optimizer
 * Calculates the minimum rest window between matches for advancing teams.
 * Default minimum rest is 30 minutes (1800 seconds).
 */
export async function calculateRestWindow(teamId: string, tournamentId: string, minRestSeconds: number = 1800) {
  // Find the last completed match for this team
  const lastMatch = await prisma.match.findFirst({
    where: {
      tournamentId,
      status: 'COMPLETED',
      OR: [ { teamAId: teamId }, { teamBId: teamId } ]
    },
    orderBy: { updatedAt: 'desc' }
  });

  if (!lastMatch) return { isRested: true, waitTimeSec: 0 };

  const timeSinceLastMatch = Math.floor((Date.now() - lastMatch.updatedAt.getTime()) / 1000);
  const isRested = timeSinceLastMatch >= minRestSeconds;
  
  return {
    isRested,
    waitTimeSec: isRested ? 0 : minRestSeconds - timeSinceLastMatch
  };
}

/**
 * Double-Booking Preventer
 * Checks if a specific player is already scheduled for another active match across divisions.
 * In a real system, we would query the Player relation inside the Team.
 */
export async function checkDoubleBooking(_playerId: string, _tournamentId: string) {
  // Mock logic: Returns true if the player has an overlapping IN_PROGRESS match
  // const matches = await prisma.match.findMany({ where: { tournamentId: _tournamentId, ... } })
  return false;
}
```

### `src/lib/engine/staff_scheduler.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Pillar 15: Staff Rotation Engine
 * Automatically assigns "Ball Boys" to upcoming matches based on their current load.
 */
export async function assignStaffToMatches(tournamentId: string) {
  // 1. Fetch available staff
  const staff = await prisma.staff.findMany({
    where: { tournamentId, role: 'BALL_BOY' }
  });

  // 2. Fetch matches needing staff (e.g. IN_PROGRESS but no staff assigned)
  // For MVP, we'll just mock a basic rotation algorithm
  
  if (staff.length === 0) return { error: 'No staff available' };

  // Example Logic: Sort staff by who has rested the longest 
  // (In a real DB, we'd check their last assigned Match duration)
  const rotationQueue = [...staff].sort((a, b) => a.id.localeCompare(b.id)); // Mock sorting
  
  return {
    success: true,
    assignedStaff: rotationQueue[0],
    message: `Staff member ${rotationQueue[0].name} has been deployed to the next available court.`
  };
}
```

### `src/lib/engine/lfg_drafter.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Pillar 30: "Looking for Group" (LFG) Matchmaking Engine
 * Algorithms to balance teams based on solo player stats.
 */
export async function generateBlindDraw(tournamentId: string) {
  const freeAgents = await prisma.freeAgent.findMany({
    where: { tournamentId, status: 'AVAILABLE' }
  });

  if (freeAgents.length < 2) return { error: 'Not enough players for a blind draw' };

  // Advanced Algorithm: Sort by skill level, then pair top seed with bottom seed
  const sorted = [...freeAgents].sort((a, b) => b.skillLevel - a.skillLevel);

  function isWithinThreshold(playerA: { skillLevel: number; createdAt: Date }, playerB: { skillLevel: number; createdAt: Date }): boolean {
    const diff = Math.abs(playerA.skillLevel - playerB.skillLevel);
    
    // Find who has been waiting longer
    const oldestWait = new Date(Math.min(playerA.createdAt.getTime(), playerB.createdAt.getTime()));
    const waitMinutes = (Date.now() - oldestWait.getTime()) / 60000;
    
    // Base threshold is 10%. Expand by 2% every 5 minutes in queue.
    const expandedThreshold = 0.10 + Math.floor(waitMinutes / 5) * 0.02;
    // Cap at 30% to prevent extreme mismatches
    const finalThresholdPct = Math.min(expandedThreshold, 0.30);
    
    const threshold = playerA.skillLevel * finalThresholdPct;
    return diff <= threshold;
  }

  const pairings = [];
  const unmatched = [];
  let left = 0;
  let right = sorted.length - 1;

  while (left < right) {
    if (isWithinThreshold(sorted[left], sorted[right])) {
      pairings.push({ player1: sorted[left], player2: sorted[right] });
    } else {
      unmatched.push(sorted[left], sorted[right]);
    }
    left++;
    right--;
  }

  // Update their status to DRAFTED
  for (const pair of pairings) {
    await prisma.freeAgent.updateMany({
      where: { id: { in: [pair.player1.id, pair.player2.id] } },
      data: { status: 'DRAFTED' }
    });
  }

  return { success: true, pairings };
}
```

### `src/lib/engine/registration.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Handles "Blind Draw" registration.
 * Takes a list of individual players, shuffles them, pairs them up,
 * and creates Team (Franchise) records for a specific tournament.
 */
export async function generateBlindDrawTeams(tournamentId: string, playerIds: string[]) {
  if (playerIds.length % 2 !== 0) {
    throw new Error("Must have an even number of players for a doubles blind draw.")
  }

  // Shuffle players
  const shuffled = [...playerIds].sort(() => 0.5 - Math.random())

  const createdTeams = []

  // Pair them up and create Teams
  for (let i = 0; i < shuffled.length; i += 2) {
    const p1 = shuffled[i]
    const p2 = shuffled[i + 1]
    
    // In a real system, we'd have a Player -> Team join table. 
    // For now, we create the Team record with an auto-generated Franchise Name
    const team = await prisma.team.create({
      data: {
        tournamentId,
        franchiseName: `Team ${p1.substring(0, 4)}-${p2.substring(0, 4)}`,
      }
    })
    createdTeams.push(team)
  }

  return createdTeams
}
```

### `src/lib/engine/finance.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Pillar 27: Internal Revenue Splits & Co-op Distribution
 * Pillar 8: Payment & Financial Architecture
 * 
 * Automatically calculates and routes percentages of incoming revenue to Partners and "Rainmakers" (Sales reps).
 */
export async function processRegistrationRevenue(registrationFee: number, rainmakerId: string | null, tournamentId: string) {
  // Configurable platform take rate
  const platformFeePercentage = 0.10; // 10%
  const rainmakerPercentage = 0.05;   // 5%

  const platformTake = registrationFee * platformFeePercentage;
  let rainmakerCut = 0;

  // 1. If a Rainmaker closed this deal, cut them a commission
  if (rainmakerId) {
    rainmakerCut = registrationFee * rainmakerPercentage;
    
    await prisma.rainmakerFee.create({
      data: {
        tournamentId,
        brokerName: `Broker_${rainmakerId}`,
        dealAmount: registrationFee,
        feePercent: rainmakerPercentage,
        payoutAmount: rainmakerCut
      }
    });
  }

  // 2. The remaining pool goes to the Tournament Host / Prize Pool
  const netRevenue = registrationFee - platformTake - rainmakerCut;

  return {
    grossRevenue: registrationFee,
    platformTake,
    rainmakerCut,
    netRevenueToHost: netRevenue
  };
}
```

### `src/lib/engine/outlier_detection.ts`

```ts
/**
 * Pillar 31A: Algorithmic Outlier Detection (Anti-Smurfing/Botting)
 * Flags matches where score input frequency deviates from historical norms by more than 3 standard deviations (FR-4).
 */

export function detectFrequencyOutlier(
  inputTimestamps: number[],          // array of unix ms timestamps for each score entry
  historicalMeanMs: number,           // mean gap between inputs in similar matches
  historicalStdDevMs: number          // std dev of that gap
): { isFlagged: boolean; zScore: number } {
  if (inputTimestamps.length < 2) return { isFlagged: false, zScore: 0 };

  // Calculate mean gap between consecutive entries
  const gaps = inputTimestamps.slice(1).map((t, i) => t - inputTimestamps[i]);
  const meanGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;

  // Z-score: how many std devs away from historical mean
  const zScore = Math.abs(historicalMeanMs - meanGap) / historicalStdDevMs;

  return {
    isFlagged: zScore > 3,   // SRS FR-4: flag if > 3 std deviations
    zScore
  };
}

export function detectSandbagging(
  recentScores: { scoreUs: number; scoreThem: number }[],
  tier: string
): { isFlagged: boolean; blowoutCount: number; recommendedAction?: string } {
  if (recentScores.length < 3 || tier === 'ADVANCED') {
    return { isFlagged: false, blowoutCount: 0 };
  }

  let blowouts = 0;
  for (const score of recentScores) {
    if (score.scoreUs - score.scoreThem >= 5) { // Arbitrary blowout margin
      blowouts++;
    }
  }

  if (blowouts >= 3 && tier === 'NOVICE') {
    return { isFlagged: true, blowoutCount: blowouts, recommendedAction: 'PROMOTE_TO_INTERMEDIATE' };
  }

  return { isFlagged: false, blowoutCount: blowouts };
}
```

### `src/lib/engine/dispute_resolution.ts`

```ts
import { prisma } from '@/lib/prisma';

import { TennisScoreState } from './scoring';

/**
 * Pillar 11: Edge-Case Match Resolution (The Dispute Engine)
 * Pillar 37: Incident & Emergency Protocol
 */

export async function resolveScoreDispute(matchId: string, hostId: string, overrideScoreState: TennisScoreState, reason: string) {
  // 1. Log the dispute/override into the Audit Log
  await prisma.auditLog.create({
    data: {
      matchId,
      action: "SCORE_CORRECTED",
      details: `Host ${hostId} overrode score. Reason: ${reason}. New Score Sets: ${overrideScoreState.setsA}-${overrideScoreState.setsB}`
    }
  });

  // 2. Override the Match score
  const updatedMatch = await prisma.match.update({
    where: { id: matchId },
    data: {
      scoreState: JSON.stringify(overrideScoreState),
      status: "IN_PROGRESS" // Clears any DISPUTED state
    }
  });

  return updatedMatch;
}

export async function triggerMedicalTimeout(matchId: string, refereeId: string, details: string) {
  // 1. Pause the Match State Machine
  const match = await prisma.match.update({
    where: { id: matchId },
    data: {
      status: "PAUSED",
      pauseReason: "MEDICAL_EMERGENCY"
    }
  });

  // 2. Log Incident for Legal/Liability (Pillar 37)
  const incident = await prisma.incidentReport.create({
    data: {
      tournamentId: match.tournamentId,
      matchId,
      reportedBy: refereeId,
      incidentType: "MEDICAL",
      description: details
    }
  });

  return incident;
}
```

### `src/lib/engine/match-buffer.ts`

```ts
import { redis, isRedisConfigured } from '@/lib/redis';
import { prisma } from '@/lib/prisma';
import { TennisScoreState } from '@/lib/engine/scoring';

const DIRTY_MATCHES_SET = 'system:dirty_matches';

/**
 * Retrieves the live score state. Checks Redis first, falls back to DB.
 */
export async function getLiveScoreState(matchId: string): Promise<TennisScoreState | null> {
  if (isRedisConfigured) {
    const cached = await redis.get<TennisScoreState>(`match:${matchId}:state`);
    if (cached) return cached;
  }

  // Fallback to DB
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (match?.scoreState) {
    try {
      return typeof match.scoreState === 'string' ? JSON.parse(match.scoreState) : match.scoreState;
    } catch (e) {
      return null;
    }
  }
  return null;
}

/**
 * Saves the live score state to Redis, queueing it for a batch DB update.
 * If Redis is not configured, it will write directly to DB.
 */
export async function saveLiveScoreState(
  matchId: string, 
  state: TennisScoreState, 
  isCompleted: boolean = false
) {
  // If match is finished OR Redis isn't set up, save straight to DB
  if (isCompleted || !isRedisConfigured) {
    await prisma.match.update({
      where: { id: matchId },
      data: { scoreState: JSON.stringify(state) }
    });
    
    if (isRedisConfigured) {
      // Clean up Redis since it's now permanently in DB
      await redis.del(`match:${matchId}:state`);
      await redis.srem(DIRTY_MATCHES_SET, matchId);
    }
    return;
  }

  // Otherwise, buffer it in Redis (Write-Behind)
  await redis.set(`match:${matchId}:state`, state);
  await redis.sadd(DIRTY_MATCHES_SET, matchId);
}
```

### `src/lib/engine/analytics.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Calculates a player's Form Index based on recent match stats and win margins.
 * This is an advanced analytics feature (Pillar 13).
 */
export async function calculateFormIndex(playerId: string, tournamentId: string) {
  const stats = await prisma.playerStat.findMany({
    where: { playerId, tournamentId },
    orderBy: { createdAt: 'desc' },
    take: 5 // Look at last 5 matches
  });

  if (stats.length === 0) return 50; // Baseline index

  let totalIndex = 0;
  for (const stat of stats) {
    // Formula: (Winners + Aces) - (Unforced Errors + Double Faults)
    const matchImpact = (stat.winners + stat.aces) - (stat.unforcedErrors + stat.doubleFaults);
    totalIndex += matchImpact;
  }

  // Normalize to a 0-100 scale (mock implementation)
  const formIndex = Math.max(0, Math.min(100, 50 + (totalIndex * 2)));
  return formIndex;
}

/**
 * Generates a Head-to-Head matrix between two teams based on historical data.
 */
export async function getHeadToHeadMatrix(teamAId: string, teamBId: string, tournamentId: string) {
  const matches = await prisma.match.findMany({
    where: {
      tournamentId,
      status: 'COMPLETED',
      OR: [
        { teamAId: teamAId, teamBId: teamBId },
        { teamAId: teamBId, teamBId: teamAId }
      ]
    }
  });

  let teamAWins = 0;
  let teamBWins = 0;

  matches.forEach(match => {
    // Determine winner based on sets
    const state = typeof match.scoreState === 'string' ? JSON.parse(match.scoreState) : match.scoreState;
    if (state && state.setsA > state.setsB) {
      if (match.teamAId === teamAId) teamAWins++; else teamBWins++;
    } else if (state && state.setsB > state.setsA) {
      if (match.teamBId === teamBId) teamBWins++; else teamAWins++;
    }
  });

  return { teamAWins, teamBWins, totalMatches: matches.length };
}
```

### `src/lib/engine/legacy.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Pillar 23: Post-Event Archive & Legacy Engine
 * Generates a "Hall of Fame" summary when a tournament is archived.
 */
export async function generateLegacyArchive(tournamentId: string) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      teams: true,
      matches: {
        where: { status: 'COMPLETED' },
        orderBy: { updatedAt: 'desc' }
      }
    }
  });

  if (!tournament) return null;

  // Assuming the last completed match was the Final
  const _finalMatch = tournament.matches[0]; // retained for reference; champion derived from championId
  const championTeamId = tournament.championId || null; // derived at end of match

  // Mark as archived
  await prisma.tournament.update({
    where: { id: tournamentId },
    data: { isArchived: true, isActive: false, championId: championTeamId }
  });

  // Construct Hall of Fame JSON payload for future fetching
  const legacyPayload = {
    tournamentName: tournament.name,
    championId: championTeamId,
    totalMatchesPlayed: tournament.matches.length,
    archivedAt: new Date().toISOString()
  };

  return legacyPayload;
}
```

### `src/lib/engine/cinematic_ai.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Pillar 25: Generative AI Cinematic Content Pipeline
 * Transforms raw Match metrics into structured prompts for an AI Video Generator or Human Editor.
 */
export async function generateCinematicPrompt(matchId: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { teamA: true, teamB: true, auditLogs: true }
  });

  if (!match) return null;

  // Derive narrative metadata
  let state = { setsA: 0, setsB: 0, gamesA: 0, gamesB: 0 };
  try { state = typeof match.scoreState === 'string' ? JSON.parse(match.scoreState) : match.scoreState; } catch(_e){}
  const totalPoints = state.gamesA + state.gamesB;
  const isBlowout = Math.abs(state.setsA - state.setsB) >= 2 || Math.abs(state.gamesA - state.gamesB) >= 6;
  const hadDispute = match.auditLogs.some(log => log.action === "SCORE_CORRECTED");

  let narrativeStyle = "Tense & Competitive";
  if (isBlowout) narrativeStyle = "Dominant Masterclass";
  if (hadDispute) narrativeStyle = "Gritty & Controversial";

  // Auto-generate the Script Prompt
  const prompt = `
[AI EDITOR PROMPT]
Target Vibe: ${narrativeStyle}
Teams: ${match.teamA?.franchiseName || 'Team A'} vs ${match.teamB?.franchiseName || 'Team B'}
Match Score: Sets: ${state.setsA}-${state.setsB}, Games: ${state.gamesA}-${state.gamesB}

Instructions:
1. Start with a slow-motion B-roll shot of the court.
2. Cut to the winning team's celebration (Timestamp anchor around Match Completion).
3. If 'Dominant Masterclass', use high-tempo bass-heavy audio. If 'Gritty', use cinematic percussion.
`;

  return { prompt, narrativeStyle, metadata: { totalPoints, isBlowout } };
}
```

### `src/lib/engine/social_syndication.ts`

```ts
import { prisma } from '@/lib/prisma';




/**
 * Pillar 29: Automated Social Media Syndication
 * Generates ready-to-post payloads for Twitter/X and Instagram APIs based on Match Events.
 */
export async function generateSocialPayload(matchId: string, eventType: 'MATCH_START' | 'MATCH_END' | 'UPSET') {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { teamA: true, teamB: true }
  });

  if (!match) return null;

  const teamAName = match.teamA?.franchiseName || 'Team A';
  const teamBName = match.teamB?.franchiseName || 'Team B';

  let tweetText = "";
  let graphicTemplate = "standard_score_overlay";

  switch(eventType) {
    case 'MATCH_START':
      tweetText = `🚨 LIVE NOW: ${teamAName} takes on ${teamBName} on Center Court! Tune in to the Broadcast. 🎾🎥 #TennisSuite`;
      graphicTemplate = "match_preview";
      break;
    case 'MATCH_END':
      let state = { setsA: 0, setsB: 0 };
      try { state = typeof match.scoreState === 'string' ? JSON.parse(match.scoreState) : match.scoreState; } catch(_e){}
      const winner = state.setsA > state.setsB ? teamAName : teamBName;
      tweetText = `🏆 FINAL SCORE: ${winner} takes the victory ${Math.max(state.setsA, state.setsB)} sets to ${Math.min(state.setsA, state.setsB)}. What a match! #TennisSuite`;
      graphicTemplate = "final_score_card";
      break;
    case 'UPSET':
      tweetText = `🤯 UPSET ALERT! ${teamAName} vs ${teamBName} is heating up! You don't want to miss this finish. #TennisSuite`;
      graphicTemplate = "breaking_news_alert";
      break;
  }

  // In production, this would fire an axios.post() to the Twitter/Meta APIs
  return {
    platform: ['TWITTER', 'INSTAGRAM_STORY'],
    payloadText: tweetText,
    graphicTemplateId: graphicTemplate
  };
}
```

### `src/lib/engine/fabric.ts`

```ts
/**
 * Pillar 26: Calculated Fabric Engineering & Pattern Making
 * Core math utility for Parametric Yardage Calculations.
 * Kept in lib/engine to remain highly decoupled and testable (per user review).
 */

export function calculateParametricYardage(heightCm: number, chestCm: number, isCape: boolean = false) {
  // A mock algorithm determining fabric yardage based on precise measurements
  
  const baseYardage = (heightCm * 0.02) + (chestCm * 0.015);
  
  // E.g., specialized floor-length capes require an extra 1.5 yards of fabric
  const finalYardage = isCape ? baseYardage + 1.5 : baseYardage;

  return {
    calculatedYardage: parseFloat(finalYardage.toFixed(2)),
    patternGridReference: `PATT-${heightCm}-${chestCm}${isCape ? '-CAPE' : ''}`,
    manufactureReady: true
  };
}
```
