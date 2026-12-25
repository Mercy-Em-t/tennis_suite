# 04 — API Contracts & Route Catalog Specification

**Repo:** `Mercy-Em-t/tennis_suite` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Base:** `origin/main` (`dd7e8b0`) | **Generated:** 2026-12-22

Programmatically scanned inventory of all **161 API route handlers** in `src/app/api/**/route.ts` with HTTP methods, detected auth guards, Prisma models touched, triage tags, duplication findings, and verbatim source of flagship routes.

---

## 1. API Inventory Summary

- **Total API route files:** **161**
- **Core Production:** 137
- **Core — Audit Auth!:** 11
- **Duplicate / Legacy Candidate:** 6
- **Sandbox (Gate in Prod):** 7

### Routes Flagged for Immediate Auth Review (Sensitive Namespace, No Detected Guard)

- `/api/compliance/archive-and-prune`
- `/api/compliance/isolation-scan`
- `/api/compliance/ledger-verify`
- `/api/compliance/tax-export`
- `/api/matches/[matchId]/delegate`
- `/api/operations/clean-sessions`
- `/api/operations/diagnostics`
- `/api/operations/shift-handover`
- `/api/operations/stream`
- `/api/revenue/distribute`
- `/api/upload`

## 2. Known Duplicate / Overlapping Endpoint Groups (Consolidate in As-Desired)

| Concern | Current Routes | Recommended Canonical Route |
|---|---|---|
| **Live Match Scoring** | `/api/match/score`, `/api/matches/[matchId]/score`, `/api/tournaments/[id]/matches/[matchId]/score`, `/api/watch/score`, `/api/archive/match/score` | Canonical: `/api/tournaments/[id]/matches/[matchId]/score` (with Watch adapter delegating to it) |
| **M-Pesa Callbacks** | `/api/payments/mpesa/callback`, `/api/checkout/mpesa/callback` | Canonical: `/api/payments/mpesa/callback` (centralized `pay.tmsavannah.com` webhook) |
| **Checkout / Stripe** | `/api/checkout/*`, `/api/payments/stripe`, `/api/tournaments/[id]/checkout`, `/api/public/checkout/finalize` | Consolidate into `/api/tournaments/[id]/checkout` + `/api/webhooks/stripe` |
| **Match Stream (SSE)** | `/api/matches/[matchId]/stream`, `/api/broadcast/[matchId]`, `/api/broadcast/sse`, `/api/ticker/sse` | Document single SSE contract per audience (official vs spectator) |

## 3. Complete Route Catalog by Domain

### Auth & Onboarding (10 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/auth/guest-register` | POST | `PUBLIC / NONE` | tournament, user | Core Production |
| `/api/auth/login` | POST | `PUBLIC / NONE` | tournament, user | Core Production |
| `/api/auth/onboard-host` | POST | `PUBLIC / NONE` | user | Core Production |
| `/api/auth/register` | POST | `PUBLIC / NONE` | tournament, user | Core Production |
| `/api/auth/signout` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/auth/sso/club` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/auth/token-swap` | POST | `verifyToken` | staff | Core Production |
| `/api/onboarding/initialize-factory` | POST | `verifyToken` | club, court, tournament | Core Production |
| `/api/onboarding/stripe-link` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/user/delete` | POST | `requireAuth()` | auditLog, user | Core Production |

### Tournament Lifecycle & Registration (21 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/public/leaderboards` | GET | `PUBLIC / NONE` | user | Core Production |
| `/api/public/tournaments/[id]` | GET | `PUBLIC / NONE` | tournament | Core Production |
| `/api/public/tournaments/[id]/staff` | POST | `PUBLIC / NONE` | staff, tournament, user | Core Production |
| `/api/tenant/[clubId]` | GET | `PUBLIC / NONE` | club | Core Production |
| `/api/tournaments/[id]/broadcast` | POST | `verifyToken` | tournament | Core Production |
| `/api/tournaments/[id]/calculate-standings` | GET | `PUBLIC / NONE` | match, team | Core Production |
| `/api/tournaments/[id]/checkout` | POST | `PUBLIC / NONE` | team, tournament | Core Production |
| `/api/tournaments/[id]/courts/[courtId]/staff` | PATCH | `requireAuth(['HOST', 'ADMIN'])` | court | Core Production |
| `/api/tournaments/[id]/import` | POST | `requireAuth(['HOST', 'ADMIN'])` | team, tournament, user | Core Production |
| `/api/tournaments/[id]/launch` | POST | `verifyToken` | tournament | Core Production |
| `/api/tournaments/[id]/register` | POST | `verifyToken` | partnerPayout, rainmakerFee, team, tournament, user | Core Production |
| `/api/tournaments/[id]/registration-stream` | GET | `PUBLIC / NONE` | — | Core Production |
| `/api/tournaments/[id]` | GET, PATCH | `verifyToken` | tournament | Core Production |
| `/api/tournaments/[id]/staff` | PATCH, POST | `requireAuth(); requireAuth(['HOST', 'ADMIN'])` | staff, user | Core Production |
| `/api/tournaments/[id]/teams/[teamId]` | PATCH | `verifyToken` | team | Core Production |
| `/api/tournaments/[id]/teams/[teamId]/status` | PATCH | `verifyToken` | match, team | Core Production |
| `/api/tournaments/[id]/teams/[teamId]/withdraw` | POST | `requireAuth(['HOST', 'ADMIN'])` | auditLog, match, team | Core Production |
| `/api/tournaments/[id]/telemetry` | GET | `PUBLIC / NONE` | court | Core Production |
| `/api/tournaments/[id]/template` | GET | `requireTournamentAccess(['HOST', 'ADMIN', 'DIRECTOR'])` | tournament | Core Production |
| `/api/tournaments/active` | GET | `PUBLIC / NONE` | tournament | Core Production |
| `/api/tournaments` | GET, POST | `requireAuth(['HOST', 'ADMIN', 'PLAYER']); requireAuth(['HOST', 'ADMIN'])` | tournament | Core Production |

### Pools & Brackets (17 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/pools/[poolId]/stream` | GET | `PUBLIC / NONE` | — | Core Production |
| `/api/tournaments/[id]/bracket/draft` | POST | `requireTournamentAccess(['REFEREE'])` | match, pool | Core Production |
| `/api/tournaments/[id]/bracket` | GET | `PUBLIC / NONE` | match, pool | Core Production |
| `/api/tournaments/[id]/generate-bracket` | POST | `requireTournamentAccess(['REFEREE'])` | match, team | Core Production |
| `/api/tournaments/[id]/pools/[poolId]` | DELETE | `requireTournamentAccess(['REFEREE'])` | pool | Core Production |
| `/api/tournaments/[id]/pools/add` | POST | `requireTournamentAccess(['REFEREE'])` | pool | Core Production |
| `/api/tournaments/[id]/pools/approve` | POST | `requireAuth(['HOST', 'ADMIN'])` | pool | Core Production |
| `/api/tournaments/[id]/pools/commit` | POST | `requireAuth(['HOST', 'ADMIN'])` | pool, tournament | Core Production |
| `/api/tournaments/[id]/pools/dispatch-emails` | POST | `requireAuth(['HOST', 'ADMIN'])` | pool, tournament | Core Production |
| `/api/tournaments/[id]/pools/generate-matches` | POST | `requireAuth(['HOST', 'ADMIN', 'REFEREE'])` | match, pool | Core Production |
| `/api/tournaments/[id]/pools/move` | PATCH | `requireAuth(['HOST', 'ADMIN', 'REFEREE'])` | match, pool, poolTeam, team | Core Production |
| `/api/tournaments/[id]/pools/publish` | POST | `requireAuth(['HOST', 'ADMIN'])` | pool | Core Production |
| `/api/tournaments/[id]/pools/reject` | POST | `requireAuth(['HOST', 'ADMIN'])` | pool | Core Production |
| `/api/tournaments/[id]/pools/reorder` | PATCH | `requireAuth(['HOST', 'ADMIN', 'REFEREE'])` | pool, poolTeam | Core Production |
| `/api/tournaments/[id]/pools/revert` | POST | `requireAuth(['HOST', 'ADMIN'])` | pool | Core Production |
| `/api/tournaments/[id]/pools` | GET, POST | `requireTournamentAccess(['REFEREE'])` | pool, poolTeam, tournament | Core Production |
| `/api/tournaments/[id]/pools/submit` | POST | `requireTournamentAccess(['HOST', 'ADMIN', 'REFEREE'])` | pool | Core Production |

### Matches, Dispatch & Officiating (19 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/match/score` | POST | `verifyToken` | match | Duplicate / Legacy Candidate |
| `/api/match/undo` | POST | `verifyToken` | match | Duplicate / Legacy Candidate |
| `/api/matches/[matchId]/audit` | GET | `requireTournamentAccess(['REFEREE', 'DIRECTOR', 'ADMIN'])` | auditLog, match | Core Production |
| `/api/matches/[matchId]/delegate` | POST | `PUBLIC / NONE` | match | Core — Audit Auth! |
| `/api/matches/[matchId]/finalize` | POST | `PUBLIC / NONE` | court, match, pool, poolTeam | Core Production |
| `/api/matches/[matchId]/score` | POST | `requireAuth(['REFEREE', 'ADMIN', 'PLAYER', 'HOST'])` | match, staff | Duplicate / Legacy Candidate |
| `/api/matches/[matchId]/stream` | GET | `PUBLIC / NONE` | — | Core Production |
| `/api/referee/hub` | GET | `requireAuth(['REFEREE', 'ADMIN', 'HOST'])` | staff, tournament | Core Production |
| `/api/referee/matches/[id]/umpire-pin` | POST | `requireAuth(['HOST', 'REFEREE'])` | match | Core Production |
| `/api/tournaments/[id]/dispatch` | POST | `PUBLIC / NONE` | court, match, team | Core Production |
| `/api/tournaments/[id]/matches/[matchId]/auto-dispatch` | POST | `requireTournamentAccess(['REFEREE'])` | court, match | Core Production |
| `/api/tournaments/[id]/matches/[matchId]/call-referee` | POST | `verifyToken` | match | Core Production |
| `/api/tournaments/[id]/matches/[matchId]/forfeit` | POST | `requireTournamentAccess(['HOST', 'REFEREE'])` | auditLog, match, pool | Core Production |
| `/api/tournaments/[id]/matches/[matchId]/incident` | POST | `requireTournamentAccess(['HOST', 'REFEREE'])` | auditLog, incidentReport, team, user | Core Production |
| `/api/tournaments/[id]/matches/[matchId]/intervention` | POST | `requireTournamentAccess(['HOST', 'REFEREE'])` | auditLog, match | Core Production |
| `/api/tournaments/[id]/matches/[matchId]/override` | POST | `requireTournamentAccess(['REFEREE'])` | auditLog, match | Core Production |
| `/api/tournaments/[id]/matches/[matchId]/score` | PATCH | `verifyToken` | match, pool, user | Core Production |
| `/api/tournaments/[id]/matches/assign` | PATCH | `requireAuth(['HOST', 'ADMIN'])` | match | Core Production |
| `/api/tournaments/[id]/matches/generate` | POST | `requireAuth(['HOST', 'ADMIN'])` | match, tournament | Core Production |

### Payments, Treasury & Compliance (16 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/checkout/mpesa/callback` | POST | `webhook/secret` | team | Duplicate / Legacy Candidate |
| `/api/checkout/process` | POST | `verifyToken` | ledgerEntry, partnerPayout, rainmakerFee, team, tournament, user | Core Production |
| `/api/checkout/session` | POST | `requireAuth(['PLAYER', 'HOST', 'ADMIN'])` | team | Core Production |
| `/api/compliance/archive-and-prune` | POST | `PUBLIC / NONE` | ledgerEntry, match, team, tournament | Core — Audit Auth! |
| `/api/compliance/isolation-scan` | GET | `PUBLIC / NONE` | match | Core — Audit Auth! |
| `/api/compliance/ledger-verify` | GET | `PUBLIC / NONE` | ledgerEntry | Core — Audit Auth! |
| `/api/compliance/tax-export` | GET | `PUBLIC / NONE` | ledgerEntry | Core — Audit Auth! |
| `/api/finance` | GET | `requireAuth(['HOST', 'ADMIN'])` | ledgerEntry, partnerPayout, rainmakerFee | Core Production |
| `/api/payments/mpesa/callback` | POST | `webhook/secret` | team, tournament, transaction | Core Production |
| `/api/payments/mpesa` | POST | `PUBLIC / NONE` | — | Duplicate / Legacy Candidate |
| `/api/payments/mpesa/status` | GET | `PUBLIC / NONE` | transaction | Core Production |
| `/api/payments/mpesa/stkpush` | POST | `verifyToken` | transaction | Core Production |
| `/api/payments/stripe` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/public/checkout/finalize` | POST | `verifyToken` | team, tournament | Core Production |
| `/api/revenue/distribute` | POST | `PUBLIC / NONE` | partnerPayout, rainmakerFee | Core — Audit Auth! |
| `/api/webhooks/stripe` | POST | `webhook/secret` | ledgerEntry, partnerPayout, rainmakerFee, team | Core Production |

### Director, Delegate, Monitor & Operations (26 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/audit` | POST | `PUBLIC / NONE` | auditLog | Core Production |
| `/api/delegate/override` | POST | `verifyToken` | auditLog, match | Core Production |
| `/api/director/archive` | POST | `verifyToken` | auditLog, match, tournament | Core Production |
| `/api/director/audit` | GET | `verifyToken` | auditLog | Core Production |
| `/api/director/broadcast-alert` | POST | `verifyToken` | auditLog | Core Production |
| `/api/director/broadcast-override` | POST | `verifyToken` | auditLog | Core Production |
| `/api/director/broadcast` | POST | `verifyToken` | auditLog, tournament | Core Production |
| `/api/director/disputes` | POST | `verifyToken` | auditLog, incidentReport, match | Core Production |
| `/api/director/disqualify` | POST | `verifyToken` | auditLog, match, team | Core Production |
| `/api/director/health` | GET | `verifyToken` | auditLog, incidentReport, match | Core Production |
| `/api/director/killswitch` | POST | `verifyToken` | auditLog, match, tournament | Core Production |
| `/api/director/ledger` | POST | `verifyToken` | auditLog, team | Core Production |
| `/api/director/override-score` | POST | `verifyToken` | auditLog, match | Core Production |
| `/api/director/payouts` | POST | `verifyToken` | auditLog, partnerPayout, tournament | Core Production |
| `/api/director/reseed-bracket` | POST | `verifyToken` | auditLog, match | Core Production |
| `/api/director/settings` | POST | `verifyToken` | auditLog, tournament | Core Production |
| `/api/director/staff` | POST | `verifyToken` | auditLog, court | Core Production |
| `/api/monitor/intervene` | POST | `requireAuth(['ADMIN', 'HOST'])` | — | Core Production |
| `/api/monitor/ping` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/monitor/stream` | GET | `PUBLIC / NONE` | — | Core Production |
| `/api/monitor/telemetry` | GET | `requireAuth(['ADMIN', 'HOST'])` | — | Core Production |
| `/api/operations/clean-sessions` | POST | `PUBLIC / NONE` | — | Core — Audit Auth! |
| `/api/operations/diagnostics` | GET | `PUBLIC / NONE` | court | Core — Audit Auth! |
| `/api/operations/shift-handover` | POST | `PUBLIC / NONE` | user | Core — Audit Auth! |
| `/api/operations/stream` | GET | `PUBLIC / NONE` | — | Core — Audit Auth! |
| `/api/validation/execute` | POST | `PUBLIC / NONE` | match, team, tournament, user | Core Production |

### Broadcast, Watch, IoT & Sync (12 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/broadcast/[matchId]` | GET | `PUBLIC / NONE` | match | Core Production |
| `/api/broadcast/latest` | GET | `PUBLIC / NONE` | match | Core Production |
| `/api/broadcast/sse` | GET | `PUBLIC / NONE` | match | Core Production |
| `/api/cron/flush-scores` | GET | `webhook/secret` | match | Core Production |
| `/api/iot/scoreboard` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/osi/message` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/sync/offline` | POST | `requireAuth(['REFEREE', 'ADMIN'])` | match, staff | Core Production |
| `/api/system/status` | GET | `PUBLIC / NONE` | auditLog, tournament | Core Production |
| `/api/ticker/sse` | GET | `PUBLIC / NONE` | match | Core Production |
| `/api/video/sync` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/watch/match/[matchId]` | GET | `PUBLIC / NONE` | match | Core Production |
| `/api/watch/score` | POST | `PUBLIC / NONE` | match | Core Production |

### Player, LFG, Social, AI & Misc (33 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/agents/resolution` | POST | `PUBLIC / NONE` | auditLog, incidentReport, match | Core Production |
| `/api/agents/scheduler` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/agents/support` | POST | `PUBLIC / NONE` | user | Core Production |
| `/api/ai/agent/query` | POST | `PUBLIC / NONE` | match | Core Production |
| `/api/ai/agent/reschedule` | POST | `PUBLIC / NONE` | court, match | Core Production |
| `/api/ai/hype-reel` | POST | `requireAuth()` | — | Core Production |
| `/api/ai/storytelling` | POST | `requireAuth()` | — | Core Production |
| `/api/archive/match/score` | POST | `requireAuth(['REFEREE', 'ADMIN'])` | match, staff | Duplicate / Legacy Candidate |
| `/api/archive` | POST | `PUBLIC / NONE` | auditLog, match, tournament | Core Production |
| `/api/contact` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/crm/webhook` | POST | `PUBLIC / NONE` | user | Core Production |
| `/api/disputes` | POST | `requireAuth(['REFEREE', 'ADMIN'])` | auditLog, match | Core Production |
| `/api/incidents` | POST | `requireAuth(['REFEREE', 'ADMIN'])` | incidentReport, match | Core Production |
| `/api/inventory` | POST | `PUBLIC / NONE` | ballCan, equipment | Core Production |
| `/api/leads` | POST | `PUBLIC / NONE` | lead | Core Production |
| `/api/leads/webhook` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/lfg` | GET | `PUBLIC / NONE` | freeAgent | Core Production |
| `/api/notifications/push` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/notifications` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/player/dashboard` | GET | `verifyToken` | tournament, user | Core Production |
| `/api/player/history` | GET | `verifyToken` | user | Core Production |
| `/api/player/tournaments/[id]/categories` | POST | `verifyToken` | team | Core Production |
| `/api/player/tournaments/[id]/checkin` | POST | `verifyToken` | team | Core Production |
| `/api/player/tournaments/[id]` | GET | `verifyToken` | team | Core Production |
| `/api/player/umpire/claim` | POST | `verifyToken` | match | Core Production |
| `/api/players` | GET | `PUBLIC / NONE` | user | Core Production |
| `/api/predictions` | POST | `PUBLIC / NONE` | fanPrediction | Core Production |
| `/api/reviews` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/schedule` | GET | `PUBLIC / NONE` | match | Core Production |
| `/api/social/publish` | POST | `PUBLIC / NONE` | — | Core Production |
| `/api/upload` | POST | `PUBLIC / NONE` | — | Core — Audit Auth! |
| `/api/upsell` | POST | `verifyToken` | preOrder, rainmakerFee, user | Core Production |
| `/api/vip` | POST | `PUBLIC / NONE` | — | Core Production |

### Sandbox (7 routes)

| Endpoint | Methods | Detected Auth Guard | Prisma Models | Triage |
|---|---|---|---|---|
| `/api/sandbox/compliance` | POST | `PUBLIC / NONE` | ledgerEntry, match, team, tournament | Sandbox (Gate in Prod) |
| `/api/sandbox/delegate` | GET | `PUBLIC / NONE` | match, pool, poolTeam, team, tournament, user | Sandbox (Gate in Prod) |
| `/api/sandbox/hardcode` | GET | `PUBLIC / NONE` | court, match, pool, poolTeam, team, tournament | Sandbox (Gate in Prod) |
| `/api/sandbox/operations` | GET | `PUBLIC / NONE` | court, tournament, user | Sandbox (Gate in Prod) |
| `/api/sandbox/play6ump` | GET | `PUBLIC / NONE` | match, team, tournament, user | Sandbox (Gate in Prod) |
| `/api/sandbox/score` | GET | `PUBLIC / NONE` | match | Sandbox (Gate in Prod) |
| `/api/sandbox/treasury` | GET | `PUBLIC / NONE` | team, tournament | Sandbox (Gate in Prod) |

## 4. As-Desired API Contract & V&V Standards

- Add Zod request validation to every `POST`/`PUT`/`PATCH` handler returning structured `400 { error, issues }`.
- Enforce `requireAuth` / `requireTournamentAccess` (with `hostId` ownership check) on all non-public routes; gate `/api/sandbox/*` behind `ENABLE_SANDBOX === 'true'`.
- Generate OpenAPI 3.1 spec from Zod schemas and run contract + RBAC negative tests (401 unauth, 403 wrong role, 403 wrong host/tenant, 200 happy path).
- Fix the 2 failing tests in `src/app/api/tournaments/__tests__/route.test.ts` (update fixture with `contactEmail` or reorder validation intentionally).

## 5. Source Code Appendix — Flagship API Route Handlers

### `src/app/api/auth/login/route.ts`

```ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

import { signToken } from '@/lib/auth';
import { verifyPassword } from '@/lib/auth/password';
import { loginLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';



export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    // Rate Limiting Protection against Brute Force
    const ip = getIpIdentifier(request);
    // Track both IP and email to prevent distributed credential stuffing on a single account
    const identifier = `${ip}:${email}`;
    const { success } = await loginLimiter.limit(identifier);
    
    if (!success) {
      logger.warn('Login rate limit exceeded', { email, ip });
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again in 5 minutes.' },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // Return a generic message to avoid leaking whether the email exists
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    // Reject legacy dev-seed rows that were created without a password
    if (!user.passwordHash) {
      logger.warn('Login attempt on account with no password hash', { email });
      return NextResponse.json(
        { error: 'Account requires password setup. Contact an administrator.' },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    // Check if the user is a HOST and has hosted any tournaments
    let organizationId = null;
    if (user.role === 'HOST') {
      const clubCheck = await prisma.tournament.findFirst({ where: { hostId: user.id } });
      if (clubCheck) organizationId = clubCheck.clubId || 'legacy_org';
    }

    const tokenPayload = {
      sub: user.id,
      roles: [user.role],
      context: {
        activeRole: user.role,
        organizationId: organizationId,
        activeTournamentId: null,
        assignedCourtId: null,
        hasClub: !!organizationId
      }
    };

    const token = await signToken(tokenPayload);

    const response = NextResponse.json({
      success: true,
      message: 'Logged in successfully',
      role: user.role,
      hasClub: !!organizationId
    });

    response.cookies.set({
      name: 'auth_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    });

    logger.info('User logged in', { userId: user.id, role: user.role });
    return response;
  } catch (error: any) {
    logger.error('[auth/login] Login failed', {}, error);
    
    // "Handle them kindly": Provide a gentle message for database timeouts/connection issues
    if (error?.name === 'PrismaClientInitializationError' || error?.message?.includes('Can\'t reach database server')) {
      return NextResponse.json(
        { error: 'Our database is currently taking a quick breather. Please try logging in again in a few moments.' }, 
        { status: 503 }
      );
    }

    return NextResponse.json({ error: 'An unexpected error occurred during login. Please try again.' }, { status: 500 });
  }
}
```

### `src/app/api/tournaments/route.ts`

```ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/require-auth';
import { logger } from '@/lib/logger';
import { generateUniqueSlug } from '@/lib/slug';

export async function POST(request: Request) {
  const authResult = await requireAuth(['HOST', 'ADMIN', 'PLAYER']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const data = await request.json();
    const { 
      name, startDate, endDate, location, sportType,
      formatType, matchDuration, scoringRules, categories,
      numCourts, surfaceType, logoUrl, sponsorUrl,
      contactEmail, contactPhone, registrationFee, registrationStart, registrationEnd, allowMultiCategory
    } = data;

    // Validate required fields
    if (!name?.trim()) return NextResponse.json({ error: 'Tournament name is required' }, { status: 400 });
    if (!startDate) return NextResponse.json({ error: 'Start date is required' }, { status: 400 });
    if (!endDate) return NextResponse.json({ error: 'End date is required' }, { status: 400 });
    if (!location?.trim()) return NextResponse.json({ error: 'Location is required' }, { status: 400 });
    if (!formatType) return NextResponse.json({ error: 'Format type is required' }, { status: 400 });
    if (!categories?.trim()) return NextResponse.json({ error: 'Categories are required' }, { status: 400 });
    if (!numCourts || parseInt(numCourts) <= 0) return NextResponse.json({ error: 'Number of courts must be at least 1' }, { status: 400 });
    if (!surfaceType) return NextResponse.json({ error: 'Surface type is required' }, { status: 400 });
    if (!contactPhone?.trim()) return NextResponse.json({ error: 'Contact phone is required' }, { status: 400 });
    if (!contactEmail?.trim()) return NextResponse.json({ error: 'Contact email is required' }, { status: 400 });

    if (new Date(endDate) < new Date(startDate)) {
      return NextResponse.json({ error: 'End date cannot be before start date' }, { status: 400 });
    }

    // Generate court data for the transaction
    const numCourtsInt = parseInt(numCourts) || 1;
    const courtsData = Array.from({ length: numCourtsInt }).map((_, i) => ({
      name: `Court ${i + 1}`,
      courtType: surfaceType === 'Grass' ? 'TENNIS_GRASS' : surfaceType === 'Clay' ? 'TENNIS_CLAY' : 'TENNIS_HARD'
    }));

    // Generate a unique slug from the name
    const slug = await generateUniqueSlug(name);

    // Atomic transaction for provisioning Tournament & Courts
    const newTournament = await prisma.$transaction(async (tx) => {
      return await tx.tournament.create({
        data: {
          slug,
          name: name || 'Untitled Tournament',
          sportType: sportType || 'TENNIS',
          formatType: formatType || 'Round Robin',
          maxTeams: 16,
          isActive: false,
          hostId: authResult.id,
          startDate: startDate ? new Date(startDate) : null,
          endDate: endDate ? new Date(endDate) : null,
          registrationStart: registrationStart ? new Date(registrationStart) : null,
          registrationEnd: registrationEnd ? new Date(registrationEnd) : null,
          registrationPhase: (registrationStart && new Date(registrationStart) > new Date()) ? 'PRE_REGISTRATION' : 'EARLY',
          location,
          matchDuration: parseInt(matchDuration) || null,
          registrationFee: parseInt(registrationFee) || null,
          scoringRules,
          categories,
          allowMultiCategory: Boolean(allowMultiCategory),
          surfaceType,
          contactPhone,
          contactEmail,
          logoUrl,
          sponsorUrl,
          courts: {
            create: courtsData,
          },
        },
      });
    });

    logger.info('Tournament provisioned', { tournamentId: newTournament.id, createdBy: authResult.id });
    return NextResponse.json({ success: true, tournament: newTournament });
  } catch (error) {
    logger.error('[tournaments/POST] Failed to provision tournament', {}, error);
    return NextResponse.json({ error: 'Failed to provision tournament' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const authResult = await requireAuth(['HOST', 'ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const tournaments = await prisma.tournament.findMany({
      where: { hostId: authResult.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        name: true,
        isActive: true,
        isArchived: true,
        formatType: true,
        maxTeams: true,
        _count: {
          select: { teams: true, matches: true, courts: true },
        },
      },
    });

    return NextResponse.json({ success: true, tournaments });
  } catch (error) {
    logger.error('[tournaments/GET] Failed to fetch tournaments', {}, error);
    return NextResponse.json({ error: 'Failed to fetch tournaments' }, { status: 500 });
  }
}
```

### `src/app/api/tournaments/[id]/register/route.ts`

```ts
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';

import { verifyToken } from '@/lib/auth';
import { sendTemplateEmail } from '@/lib/mail/dispatch';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const tokenMatch = cookieHeader.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const payload = await verifyToken(token);
    if (!payload || !payload.sub) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { franchiseName, categories } = await request.json();
    const { id: tournamentId } = await params;

    if (!tournamentId || !franchiseName) {
      return NextResponse.json({ error: 'Missing checkout context' }, { status: 400 });
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { registrationPhase: true, updatedAt: true, name: true }
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    let isLateRegistration = false;

    if (tournament.registrationPhase === 'CLOSED') {
      return NextResponse.json({ error: 'Registration is closed for this tournament.' }, { status: 403 });
    } else if (tournament.registrationPhase === 'PRE_REGISTRATION') {
      return NextResponse.json({ error: 'Registration has not opened yet.' }, { status: 403 });
    } else if (tournament.registrationPhase === 'LATE') {
      isLateRegistration = true;
    }

    const categoryList: string[] = categories || [];

    // Wrap in a transaction to ensure atomic Ledger writing + Team creation
    // Using Serializable isolation level to guarantee absolute consistency for financial ledgers
    await prisma.$transaction(async (tx) => {
      // 1. Finalize Team
      if (categoryList.length === 0) {
        await tx.team.create({
          data: {
            franchiseName,
            tournamentId,
            categories: JSON.stringify(["Open"]),
            isLateRegistration,
            players: { connect: { id: payload.sub } }
          }
        });
      } else {
        for (const cat of categoryList) {
          await tx.team.create({
            data: {
              franchiseName,
              tournamentId,
              categories: JSON.stringify([cat]),
              isLateRegistration,
              players: { connect: { id: payload.sub } }
            }
          });
        }
      }

      // 2. Automate Ledgers (Simulating $150 entry fee, $7.50 platform cut)
      const ENTRY_FEE = 150;
      const PLATFORM_FEE_PERCENT = 5.0;
      const platformCut = ENTRY_FEE * (PLATFORM_FEE_PERCENT / 100);

      await tx.rainmakerFee.create({
        data: {
          tournamentId,
          brokerName: 'Stripe Gateway (Mock)',
          dealAmount: ENTRY_FEE,
          feePercent: PLATFORM_FEE_PERCENT,
          payoutAmount: platformCut
        }
      });

      // 3. Mock Partner Payout (e.g., local club gets 10%)
      await tx.partnerPayout.create({
        data: {
          tournamentId,
          partnerName: 'Local Country Club',
          service: 'FACILITY_FEE',
          amountOwed: ENTRY_FEE * 0.10,
          status: 'PENDING'
        }
      });
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000, // default is 2000
      timeout: 10000 // default is 5000
    });

    // Send registration confirmation asynchronously
    prisma.user.findUnique({ where: { id: payload.sub } }).then(user => {
      if (user) {
        sendTemplateEmail({
          to: user.email,
          template: 'system_notification',
          variables: {
            brand_name: 'Tennis Suite',
            alert_title: 'Tournament Registration Confirmed',
            alert_body: `You have successfully registered for ${tournament.name || 'the tournament'} with team: ${franchiseName}.`,
            timestamp: new Date().toISOString()
          }
        }).catch(e => console.error('Failed to send registration confirmation:', e));
      }
    });

    return NextResponse.json({ success: true, message: 'Checkout and ledgering complete' });
  } catch (error) {
    console.error('[tournaments/[id]/register/POST]', error);
    return NextResponse.json({ error: 'Payment processing failed' }, { status: 500 });
  }
}
```

### `src/app/api/tournaments/[id]/launch/route.ts`

```ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { sendRawEmail } from '@/lib/mail/dispatch';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const cookieHeader = request.headers.get('cookie') || '';
    const tokenMatch = cookieHeader.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload || !payload.roles.some(r => ['HOST', 'ADMIN'].includes(r))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const tournament = await prisma.tournament.findFirst({
      where: { OR: [{ slug: params.id }, { id: params.id }] },
      include: { host: true }
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    if (tournament.isArchived) {
      return NextResponse.json({ error: 'Cannot launch an archived tournament.' }, { status: 400 });
    }

    if (tournament.isActive) {
      return NextResponse.json({ error: 'Tournament is already launched and active.' }, { status: 400 });
    }

    // Validate mandatory fields
    const missingFields = [];
    if (!tournament.startDate) missingFields.push('Start Date');
    if (!tournament.endDate) missingFields.push('End Date');
    if (!tournament.location) missingFields.push('Location');
    if (!tournament.contactEmail) missingFields.push('Contact Email');

    if (missingFields.length > 0) {
      return NextResponse.json({ 
        error: `Cannot launch. Missing mandatory settings: ${missingFields.join(', ')}` 
      }, { status: 400 });
    }

    // Update tournament to active
    const updated = await prisma.tournament.update({
      where: { id: tournament.id },
      data: { isActive: true }
    });

    // Send real email to host
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sports.tmsavannah.com';
    const registerLink = `${origin}/tournaments/${tournament.slug || tournament.id}/register`;
    const staffLink = `${origin}/tournaments/${tournament.slug || tournament.id}/apply-staff`;

    const hostEmail = tournament.contactEmail || tournament.host?.email;
    if (hostEmail) {
      const html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #2e7d32;">🚀 Tournament Launched: ${tournament.name}</h2>
          <p>Congratulations! Your tournament <strong>"${tournament.name}"</strong> is now LIVE.</p>
          <ul>
            <li><strong>Location:</strong> ${tournament.location}</li>
            <li><strong>Dates:</strong> ${tournament.startDate?.toISOString().split('T')[0]} to ${tournament.endDate?.toISOString().split('T')[0]}</li>
            <li><strong>Format:</strong> ${tournament.formatType}</li>
          </ul>
          <hr style="border: 1px solid #eee; margin: 20px 0;" />
          <p><strong>Share this Magic Link with players to register:</strong></p>
          <p><a href="${registerLink}" style="background: #2e7d32; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Player Registration</a></p>
          <br />
          <p><strong>Share this link to recruit referees and marshalls:</strong></p>
          <p><a href="${staffLink}" style="color: #2e7d32; text-decoration: none; border-bottom: 1px solid #2e7d32;">Staff Application</a></p>
        </div>
      `;

      sendRawEmail({
        to: hostEmail,
        subject: `🚀 Tournament Launched: ${tournament.name}`,
        html
      }).catch(e => console.error('Failed to send launch email', e));
    }

    return NextResponse.json({ success: true, tournament: updated });
  } catch (error) {
    console.error('[tournaments/id/launch]', error);
    return NextResponse.json({ error: 'Failed to launch tournament' }, { status: 500 });
  }
}
```

### `src/app/api/tournaments/[id]/dispatch/route.ts`

```ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { matchEventEmitter } from '@/lib/eventEmitter';
import { logger } from '@/lib/logger';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const { matchId, courtId } = await request.json();

    if (!matchId || !courtId) {
      return NextResponse.json({ error: 'Missing matchId or courtId' }, { status: 400 });
    }

    // Wrap in an atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // Validation: Check if Court exists, belongs to this tournament, and is available
      const court = await tx.court.findUnique({
        where: { id: courtId }
      });

      if (!court || court.tournamentId !== params.id) {
        throw new Error('Invalid court for this tournament');
      }

      if (court.status === 'IN_PROGRESS' || court.status === 'MAINTENANCE') {
        throw new Error(`Court is currently occupied (Status: ${court.status}).`);
      }

      // Validation: Check if Match is SCHEDULED or PENDING
      const targetMatch = await tx.match.findUnique({
        where: { id: matchId }
      });

      if (!targetMatch || !['SCHEDULED', 'PENDING'].includes(targetMatch.status)) {
        throw new Error('Target match must be in PENDING or SCHEDULED state to be dispatched.');
      }

      // Validation: Check for player double-booking (scheduling collision)
      if (targetMatch.teamAId && targetMatch.teamBId) {
        const teams = await tx.team.findMany({
          where: { id: { in: [targetMatch.teamAId, targetMatch.teamBId] } },
          include: { players: true }
        });
        
        const playerIds = teams.flatMap(t => t.players.map(p => p.id));
        
        if (playerIds.length > 0) {
          const activeMatches = await tx.match.findMany({
            where: {
              status: { in: ['IN_PROGRESS', 'WARMUP'] },
              OR: [
                { teamA: { players: { some: { id: { in: playerIds } } } } },
                { teamB: { players: { some: { id: { in: playerIds } } } } }
              ]
            }
          });
          
          if (activeMatches.length > 0) {
            throw new Error('Player double-booking detected. One or more players are currently in an active match.');
          }
        }
      }

      // Atomic State Mutation
      const updatedMatch = await tx.match.update({
        where: { id: matchId },
        data: {
          courtId: courtId,
          status: 'READY'
        },
        include: { court: true }
      });

      const updatedCourt = await tx.court.update({
        where: { id: courtId },
        data: { status: 'WARMUP' }
      });

      return { match: updatedMatch, court: updatedCourt };
    });

    // Broadcast the update to SSE listeners (Player Command Center)
    matchEventEmitter.emit(`matchUpdated:${matchId}`, {
      ...result.match,
      _dispatch_event: true,
      _court_status: result.court.status
    });

    // Fire Phase 4.3 Automated Alert for Referee PWA
    const origin = request.headers.get('origin') || 'https://sports.tmsavannah.com';
    fetch(`${origin}/api/notifications/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        matchId: result.match.id,
        courtName: result.match.court?.name || 'TBD',
        action: 'REPORT_TO_COURT'
      })
    }).catch(e => logger.warn("Failed to fire push notification webhook", e));

    return NextResponse.json({ 
      success: true, 
      message: `Match ${matchId} dispatched to Court ${result.court.name}. Status updated to READY.`,
      match: result.match 
    });

  } catch (error: any) {
    logger.error('[tournaments/dispatch/POST]', error.message);
    const status = error.message.includes('occupied') || error.message.includes('SCHEDULED') || error.message.includes('double-booking') ? 409 : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
}
```

### `src/app/api/tournaments/[id]/matches/[matchId]/score/route.ts`

```ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { logger } from '@/lib/logger';



export async function PATCH(request: Request, { params }: { params: Promise<{ id: string, matchId: string }> }) {
  try {
    const { id, matchId } = await params;
    
    const { status, winnerId, scoreState } = await request.json();

    // Custom RBAC Logic to allow PLAYER_UMP
    const cookieStore = await require('next/headers').cookies();
    const token = cookieStore.get('auth_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const payload = await require('@/lib/auth').verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid Token' }, { status: 401 });

    const matchToVerify = await prisma.match.findFirst({
      where: { id: matchId, tournamentId: id }
    });

    if (!matchToVerify) return NextResponse.json({ error: 'Match not found' }, { status: 404 });

    // Authorization Matrix
    let authorized = false;
    if (payload.roles.includes('HOST') || payload.roles.includes('REFEREE')) {
      // Could still verify tournament access for extra safety, but skipping for brevity
      authorized = true; 
    } else if (payload.roles.includes('PLAYER')) {
      // The Player-Ump Security Bridge
      if (matchToVerify.umpireId === payload.sub) {
        authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: 'Forbidden. Not the designated umpire.' }, { status: 403 });
    }

    await prisma.$transaction(async (tx) => {

      // Time Tracking
      const updateData: any = {
        status,
        winnerId,
        scoreState: scoreState ? JSON.stringify(scoreState) : undefined,
      };

      if (status === 'IN_PROGRESS' && !matchToVerify.startedAt) {
        updateData.startedAt = new Date();
      } else if (status === 'COMPLETED' && !matchToVerify.completedAt) {
        updateData.completedAt = new Date();
      }

      // 1. Update the Match
      const updatedMatch = await tx.match.update({
        where: { id: matchId },
        data: updateData,
        include: { 
          teamA: { include: { players: true } },
          teamB: { include: { players: true } }
        }
      });

      // 1.5 Give XP if match just completed
      if (status === 'COMPLETED' && winnerId) {
        // Winner gets +10 XP, Loser gets +2 XP
        const loserId = winnerId === updatedMatch.teamAId ? updatedMatch.teamBId : updatedMatch.teamAId;
        
        const winnerTeam = winnerId === updatedMatch.teamAId ? updatedMatch.teamA : updatedMatch.teamB;
        const loserTeam = loserId === updatedMatch.teamAId ? updatedMatch.teamA : updatedMatch.teamB;

        if (winnerTeam) {
          for (const player of winnerTeam.players) {
            await tx.user.update({
              where: { id: player.id },
              data: { globalXp: { increment: 10 } }
            });
          }
        }
        
        if (loserTeam) {
          for (const player of loserTeam.players) {
            await tx.user.update({
              where: { id: player.id },
              data: { globalXp: { increment: 2 } }
            });
          }
        }
      }

      // 2. Progression Engine: Pool Lockdown
      if (status === 'COMPLETED' && updatedMatch.poolId) {
        // Fetch pool explicitly
        const pool = await tx.pool.findFirst({
          where: { id: updatedMatch.poolId, tournamentId: id },
          include: { poolTeams: true }
        });

        if (pool) {
          // Check if all matches in this pool are completed
          const poolMatches = await tx.match.findMany({
            where: { poolId: updatedMatch.poolId }
          });

          const allCompleted = poolMatches.every(m => m.status === 'COMPLETED');
          if (allCompleted && pool.status !== 'LOCKED') {
          // Lock the pool
          await tx.pool.updateMany({
            where: { id: updatedMatch.poolId, tournamentId: id },
            data: { status: 'LOCKED' }
          });

          // Calculate rankings for the pool (simplified MVP: count wins)
          const teamWins: Record<string, number> = {};
          poolMatches.forEach(m => {
            if (m.winnerId) {
              teamWins[m.winnerId] = (teamWins[m.winnerId] || 0) + 1;
            }
          });

          // Sort pool teams by wins
          const rankedTeams = [...pool.poolTeams].sort((a, b) => {
            const winsA = teamWins[a.teamId] || 0;
            const winsB = teamWins[b.teamId] || 0;
            return winsB - winsA;
          });

          const top2 = rankedTeams.slice(0, 2);

          // Find knockouts that have placeholders for this pool
          // e.g. "Pool A Pos 1" -> we need pool.name + " Pos 1"
          const poolName = pool.name;
          const pos1Placeholder = `${poolName} Pos 1`;
          const pos2Placeholder = `${poolName} Pos 2`;

          if (top2.length > 0) {
            const firstPlace = top2[0].teamId;
            // Update placeholders for Pos 1
            const matchesA1 = await tx.match.findMany({ where: { tournamentId: id, stage: 'KNOCKOUTS', placeholderA: pos1Placeholder } });
            for (const m of matchesA1) {
              await tx.match.update({
                where: { id: m.id },
                data: { teamAId: firstPlace, placeholderA: null, status: m.teamBId ? 'SCHEDULED' : 'PENDING' }
              });
            }

            const matchesB1 = await tx.match.findMany({ where: { tournamentId: id, stage: 'KNOCKOUTS', placeholderB: pos1Placeholder } });
            for (const m of matchesB1) {
              await tx.match.update({
                where: { id: m.id },
                data: { teamBId: firstPlace, placeholderB: null, status: m.teamAId ? 'SCHEDULED' : 'PENDING' }
              });
            }
          }

          if (top2.length > 1) {
            const secondPlace = top2[1].teamId;
            // Update placeholders for Pos 2
            const matchesA2 = await tx.match.findMany({ where: { tournamentId: id, stage: 'KNOCKOUTS', placeholderA: pos2Placeholder } });
            for (const m of matchesA2) {
              await tx.match.update({
                where: { id: m.id },
                data: { teamAId: secondPlace, placeholderA: null, status: m.teamBId ? 'SCHEDULED' : 'PENDING' }
              });
            }

            const matchesB2 = await tx.match.findMany({ where: { tournamentId: id, stage: 'KNOCKOUTS', placeholderB: pos2Placeholder } });
            for (const m of matchesB2) {
              await tx.match.update({
                where: { id: m.id },
                data: { teamBId: secondPlace, placeholderB: null, status: m.teamAId ? 'SCHEDULED' : 'PENDING' }
              });
            }
          }

          logger.info(`Pool ${poolName} LOCKED. Knockout placeholders updated.`);
        }
      }
    }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'You are not assigned as the Referee for this court.' }, { status: 403 });
    }
    logger.error('[matches/score/PATCH] Failed', {}, error);
    return NextResponse.json({ error: error.message || 'Scoring update failed' }, { status: 500 });
  }
}
```
