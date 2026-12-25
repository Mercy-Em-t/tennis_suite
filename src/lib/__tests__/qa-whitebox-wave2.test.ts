import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextResponse } from 'next/server';

/**
 * Wave 2 Phase 2 — White-Box QA Test Suite
 * Covers branches, guards, catch/fallback paths, IDOR, cross-tenant checks,
 * scoring/pool invariants, and malformed JSON for Wave 2 libraries and API routes.
 * Genuine production defects are marked `it.fails(...)` with `// CR-009+`.
 */

// ---------------------------------------------------------------------------
// Mocks for API Route Tests
// ---------------------------------------------------------------------------
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn() },
    tournament: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    team: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    court: { findUnique: vi.fn(), update: vi.fn() },
    match: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn(), create: vi.fn() },
    pool: { findUnique: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
    poolTeam: { create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    staff: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock('@/lib/auth', () => ({
  verifyToken: vi.fn(),
}));

vi.mock('@/lib/auth/require-auth', () => ({
  requireAuth: vi.fn(),
  requireTournamentAccess: vi.fn(),
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(),
}));

vi.mock('@/lib/mail/dispatch', () => ({
  sendRawEmail: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock('@/lib/eventEmitter', () => ({
  matchEventEmitter: { emit: vi.fn() },
}));

vi.mock('@/lib/slug', () => ({
  generateUniqueSlug: vi.fn().mockResolvedValue('updated-slug'),
}));

import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { cookies } from 'next/headers';
import { sendRawEmail } from '@/lib/mail/dispatch';

// ---------------------------------------------------------------------------
// 1. Core Libraries — White-Box Branch & Defect Tests
// ---------------------------------------------------------------------------
import {
  getXpLevel,
  parseUserBadges,
  filterMyTournaments,
  filterDiscoverTournaments,
} from '@/lib/player/hubHelpers';
import {
  advanceScore,
  createInitialScoreState,
  DEFAULT_MATCH_FORMAT,
} from '@/lib/engine/scoring';
import {
  computePlayerWinRate,
  getTeamCategoriesAndAvailable,
} from '@/lib/tournaments/playerStats';
import {
  extractTournamentCategories,
  computePoolDragResult,
} from '@/lib/tournaments/poolsWorkspace';
import {
  validateRosterRows,
  getMissingLaunchFields,
} from '@/lib/tournaments/rosterImport';
import {
  buildInitialSettingsForm,
  buildSettingsPatchPayload,
} from '@/lib/tournaments/settingsForm';
import {
  INITIAL_FACTORY_FORM,
  validateFactoryStep,
} from '@/lib/tournaments/factoryValidation';

describe('QA Wave 2 Phase 2 (White-Box): Core Libraries', () => {
  it('hubHelpers: covers exact level cap boundary, parseUserBadges non-string/array, filterMyTournaments unknown tab', () => {
    expect(getXpLevel(2500)).toEqual({ level: 7, prevThreshold: 2500, nextThreshold: 3500, progress: 0 });
    expect(getXpLevel(99999).progress).toBe(100);
    expect(parseUserBadges(42)).toEqual([]);
    const t = [{ tournamentId: '1', tournamentName: 'A', isActive: false, registrationPhase: 'EARLY', franchiseName: 'F', matchesPlayed: 0, nextMatchText: '' }];
    expect(filterMyTournaments(t, 'UNKNOWN' as any)).toHaveLength(1);
    expect(
      filterDiscoverTournaments(
        [{ id: '1', name: 'X', categories: 'Open', location: 'Nairobi', startDate: '2026-08-10T12:00:00Z' }],
        { category: 'Open', location: 'Nairobi', date: 'this_week' },
        new Date('2026-08-10T10:00:00Z')
      )
    ).toHaveLength(1);
    // Out-of-range this_week & this_month
    expect(
      filterDiscoverTournaments(
        [{ id: '1', name: 'X', categories: 'Open', location: 'Nairobi', startDate: '2026-09-20T12:00:00Z' }],
        { category: '', location: '', date: 'this_week' },
        new Date('2026-08-10T10:00:00Z')
      )
    ).toHaveLength(0);
    expect(
      filterDiscoverTournaments(
        [{ id: '1', name: 'X', categories: 'Open', location: 'Nairobi', startDate: '2026-09-20T12:00:00Z' }],
        { category: '', location: '', date: 'this_month' },
        new Date('2026-08-10T10:00:00Z')
      )
    ).toHaveLength(0);
  });

  // CR-009 (fixed)
  it('hubHelpers: getXpLevel clamps negative XP progress to 0 (CR-009)', () => {
    expect(getXpLevel(-100).progress).toBe(0);
  });

  // CR-010 (fixed)
  it('hubHelpers: filterDiscoverTournaments excludes null categories when category filter active (CR-010)', () => {
    const res = filterDiscoverTournaments(
      [{ id: 'missing', name: 'No Cats', categories: null, location: null, startDate: null }],
      { category: 'Open', location: '', date: '' }
    );
    expect(res).toEqual([]);
  });

  it('scoring: covers AD->win, opponent AD->deuce, super tiebreak 10pt win-by-2, fallback server flip', () => {
    // Player A has AD, wins game
    let s = createInitialScoreState('A');
    s.pointsA = 'AD';
    s.pointsB = '40';
    s = advanceScore(s, 'A').newState;
    expect(s.gamesA).toBe(1);
    expect(s.servingPlayer).toBe('B');

    // Opponent has AD, A wins -> back to 40-40
    s.pointsA = '40';
    s.pointsB = 'AD';
    s = advanceScore(s, 'A').newState;
    expect(s.pointsA).toBe('40');
    expect(s.pointsB).toBe('40');

    // Super tiebreak final set (10 pts, win by 2)
    let stb = createInitialScoreState('A');
    stb.setsA = 1;
    stb.setsB = 1;
    stb.isTiebreaker = true;
    stb.tiebreakerPointsA = 9;
    stb.tiebreakerPointsB = 9;
    stb.tiebreakFirstServer = undefined;
    stb.servingPlayer = 'A';
    const r1 = advanceScore(stb, 'A', { ...DEFAULT_MATCH_FORMAT, superTiebreakLastSet: true });
    expect(r1.matchCompleted).toBe(false);
    const r2 = advanceScore(r1.newState, 'A', { ...DEFAULT_MATCH_FORMAT, superTiebreakLastSet: true });
    expect(r2.matchCompleted).toBe(true);
    expect(r2.matchWinnerId).toBe('A');
    expect(r2.newState.servingPlayer).toBe('A'); // flipped fallback when tiebreakFirstServer unset
  });

  // CR-011 (fixed)
  it('playerStats: computePlayerWinRate only counts wins from COMPLETED matches (CR-011)', () => {
    const rate = computePlayerWinRate(
      [
        { status: 'COMPLETED', winnerId: 't1' },
        { status: 'DISPUTED', winnerId: 't1' },
      ],
      't1'
    );
    expect(rate).toBeLessThanOrEqual(100);
    expect(rate).toBe(100);
  });

  it('playerStats: getTeamCategoriesAndAvailable falls back to DEFAULT_TOURNAMENT_CATEGORIES when null', () => {
    const res = getTeamCategoriesAndAvailable({ categories: null, allowMultiCategory: true }, { categories: '[]' });
    expect(res.allCategories).toContain("Men's Singles");
    expect(res.canAddMore).toBe(true);
  });

  it('poolsWorkspace: covers null tournament, corrupt JSON starting with "[", append-only reorder noop, pool-to-unassigned move', () => {
    expect(extractTournamentCategories(null)).toEqual([]);
    expect(extractTournamentCategories({ categories: '[broken', teams: [] })).toEqual(['Open']);

    const pools = [
      { id: 'p1', poolTeams: [{ id: 'pt1', teamId: 't1', seed: 1 }, { id: 'pt2', teamId: 't2', seed: 2 }] },
      { id: 'p2', poolTeams: [{ id: 'pt3', teamId: 't3', seed: 1 }] },
    ];
    expect(
      computePoolDragResult({
        localPools: pools,
        visiblePools: pools,
        unassignedTeams: [],
        activeIdStr: 'pt1',
        overIdStr: 'pt2',
        isAppendOnly: true,
      }).kind
    ).toBe('noop');

    const toUnassigned = computePoolDragResult({
      localPools: pools,
      visiblePools: pools,
      unassignedTeams: [],
      activeIdStr: 'pt1',
      overIdStr: 'unassigned',
      isAppendOnly: false,
    });
    expect(toUnassigned.kind).toBe('move');
    expect(toUnassigned.movePayload?.targetPoolId).toBeNull();

    // Pool to pool move
    const p1ToP2 = computePoolDragResult({
      localPools: pools,
      visiblePools: pools,
      unassignedTeams: [],
      activeIdStr: 'pt1',
      overIdStr: 'pt3',
      isAppendOnly: false,
    });
    expect(p1ToP2.kind).toBe('move');
    expect(p1ToP2.movePayload?.sourcePoolId).toBe('p1');
    expect(p1ToP2.movePayload?.targetPoolId).toBe('p2');
    expect(p1ToP2.nextPools[1].poolTeams[0].teamId).toBe('t1');
  });

  it('rosterImport: covers Player 2 already registered and default Open category', () => {
    const res = validateRosterRows(
      [{ 'Team Name': 'New Team', 'Player 1 Name': 'A', 'Player 1 Email': 'a@x.com', 'Player 2 Email': 'taken@x.com' }],
      [{ franchiseName: 'Old', players: [{ email: 'taken@x.com' }] }]
    );
    expect(res[0].category).toBe('Open');
    expect(res[0].errors).toContain('Player 2 already registered');
  });

  // CR-012 (fixed)
  it('rosterImport: getMissingLaunchFields rejects whitespace-only fields (CR-012)', () => {
    expect(
      getMissingLaunchFields({ startDate: '2026-08-01', endDate: '2026-08-02', location: '   ', contactEmail: '   ' })
    ).toEqual(['Location', 'Contact Email']);
  });

  // CR-013 (fixed)
  it('settingsForm: buildInitialSettingsForm preserves registrationFee = 0 (CR-013)', () => {
    expect(buildInitialSettingsForm({ registrationFee: 0 }).registrationFee).toBe('0');
  });

  // CR-013 (fixed)
  it('settingsForm: buildSettingsPatchPayload avoids NaN on invalid int strings (CR-013)', () => {
    const p = buildSettingsPatchPayload({
      form: { maxTeams: 'abc' },
      contactEmailType: 'custom',
      scoringRules: { setsToWin: '2', gamesPerSet: '6', tiebreakAt: '6', advantage: 'Standard' },
      categories: [],
    });
    expect(Number.isNaN(p.maxTeams)).toBe(false);
  });

  // CR-014 (fixed)
  it('factoryValidation: rejects invalid contactEmail format and whitespace surfaceType (CR-014)', () => {
    const e1 = validateFactoryStep(
      1,
      {
        ...INITIAL_FACTORY_FORM,
        name: 'Cup',
        startDate: '2026-08-01T10:00',
        endDate: '2026-08-02T10:00',
        location: 'Club',
        contactEmail: 'invalid-email',
        contactPhone: '123456',
      },
      []
    );
    expect(e1.contactEmail).toBeDefined();

    const e3 = validateFactoryStep(3, { ...INITIAL_FACTORY_FORM, surfaceType: '   ' }, []);
    expect(e3.surfaceType).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// 2. Player API Routes (`src/app/api/player/**`)
// ---------------------------------------------------------------------------
import { GET as playerDashboardGet } from '@/app/api/player/dashboard/route';
import { POST as playerCategoriesPost } from '@/app/api/player/tournaments/[id]/categories/route';
import { POST as playerUmpireClaimPost } from '@/app/api/player/umpire/claim/route';

const reqWithCookie = (url: string, opts: { method?: string; body?: unknown; cookie?: string } = {}) => {
  const headers: Record<string, string> = {};
  if (opts.cookie) headers.cookie = `auth_token=${opts.cookie}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  return new Request(url, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body)) : undefined,
  });
};

describe('QA Wave 2 Phase 2 (White-Box): src/app/api/player/**', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(sendRawEmail).mockResolvedValue({ success: true } as any);
  });

  it('player/dashboard: returns 401 without token or invalid token, 404 when user missing', async () => {
    expect((await playerDashboardGet(reqWithCookie('http://localhost/api/player/dashboard'))).status).toBe(401);

    vi.mocked(verifyToken).mockResolvedValueOnce(null);
    expect((await playerDashboardGet(reqWithCookie('http://localhost/api/player/dashboard', { cookie: 'bad' }))).status).toBe(401);

    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'u1', roles: ['PLAYER'] } as any);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
    expect((await playerDashboardGet(reqWithCookie('http://localhost/api/player/dashboard', { cookie: 'ok' }))).status).toBe(404);
  });

  // CR-016 (fixed)
  it('player/dashboard: handles corrupt user.badges JSON without 500 (CR-016)', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'u1', roles: ['PLAYER'] } as any);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: 'u1',
      name: 'Corrupt',
      avatarUrl: null,
      globalXp: 0,
      badges: '{corrupt-json',
      teams: [],
    } as any);
    vi.mocked(prisma.tournament.findMany).mockResolvedValueOnce([]);
    const res = await playerDashboardGet(reqWithCookie('http://localhost/api/player/dashboard', { cookie: 'ok' }));
    errSpy.mockRestore();
    expect(res.status).toBe(200);
  });

  // CR-016 (fixed)
  it('player/tournaments/[id]/categories: rejects categories not configured in tournament (CR-016)', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'u1', roles: ['PLAYER'] } as any);
    vi.mocked(prisma.team.findFirst).mockResolvedValueOnce({
      id: 'team1',
      categories: '["Open"]',
      tournament: { allowMultiCategory: true, categories: 'Open, Doubles' },
    } as any);
    vi.mocked(prisma.team.update).mockResolvedValueOnce({ id: 'team1' } as any);
    const res = await playerCategoriesPost(
      reqWithCookie('http://localhost/api/player/tournaments/t1/categories', {
        method: 'POST',
        cookie: 'ok',
        body: { category: '<script>alert(1)</script>' },
      }),
      { params: Promise.resolve({ id: 't1' }) }
    );
    expect(res.status).toBe(400);
  });

  // CR-015 (fixed)
  it('player/umpire/claim: checks auth (401) BEFORE validating body/PIN (CR-015)', async () => {
    const res = await playerUmpireClaimPost(
      reqWithCookie('http://localhost/api/player/umpire/claim', {
        method: 'POST',
        body: { pin: '123', tournamentId: '' },
      })
    );
    expect(res.status).toBe(401);
  });

  // CR-015 (fixed)
  it('player/umpire/claim: rejects non-string/array PIN of length 6 (CR-015)', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'u1', roles: ['PLAYER'] } as any);
    vi.mocked(prisma.match.findFirst).mockResolvedValueOnce(null);
    const res = await playerUmpireClaimPost(
      reqWithCookie('http://localhost/api/player/umpire/claim', {
        method: 'POST',
        cookie: 'ok',
        body: { pin: [1, 2, 3, 4, 5, 6], tournamentId: 't1' },
      })
    );
    expect(res.status).toBe(400);
  });

  // CR-015 (fixed)
  it('player/umpire/claim: blocks overwriting an already-assigned umpireId (CR-015)', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'attacker', roles: ['PLAYER'] } as any);
    vi.mocked(prisma.match.findFirst).mockResolvedValueOnce({
      id: 'm1',
      tournamentId: 't1',
      umpireId: 'legit-umpire',
      umpireCode: '123456',
    } as any);
    vi.mocked(prisma.match.update).mockResolvedValueOnce({ id: 'm1' } as any);
    const res = await playerUmpireClaimPost(
      reqWithCookie('http://localhost/api/player/umpire/claim', {
        method: 'POST',
        cookie: 'ok',
        body: { pin: '123456', tournamentId: 't1' },
      })
    );
    expect(res.status).toBe(409);
  });
});

// ---------------------------------------------------------------------------
// 3. Tournament Core API Routes (`src/app/api/tournaments/[id]/**`)
// ---------------------------------------------------------------------------
import { GET as tournamentGet, PATCH as tournamentPatch } from '@/app/api/tournaments/[id]/route';
import { POST as dispatchPost } from '@/app/api/tournaments/[id]/dispatch/route';
import { POST as tournamentCheckoutPost } from '@/app/api/tournaments/[id]/checkout/route';
import { PATCH as matchScorePatch } from '@/app/api/tournaments/[id]/matches/[matchId]/score/route';
import { PATCH as tournamentStaffPatch } from '@/app/api/tournaments/[id]/staff/route';
import { PATCH as poolsMovePatch } from '@/app/api/tournaments/[id]/pools/move/route';

describe('QA Wave 2 Phase 2 (White-Box): src/app/api/tournaments/[id]/**', () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.resetAllMocks();
    process.env = { ...origEnv };
    vi.mocked(sendRawEmail).mockResolvedValue({ success: true } as any);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  });

  afterEach(() => {
    process.env = origEnv;
    vi.unstubAllGlobals();
  });

  // CR-017 (fixed)
  it('matches/[matchId]/score: uses ESM auth/cookies imports and denies cross-tenant HOST (CR-017)', async () => {
    vi.mocked(cookies).mockResolvedValueOnce({ get: () => ({ value: 'host-b-tok' }) } as any);
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'host-b', roles: ['HOST'] } as any);
    vi.mocked(prisma.match.findFirst).mockResolvedValueOnce({
      id: 'm1',
      tournamentId: 't-a',
      status: 'IN_PROGRESS',
      teamAId: 'teamA',
      teamBId: 'teamB',
    } as any);
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce(null);
    vi.mocked(prisma.staff.findFirst).mockResolvedValueOnce(null);
    const res = await matchScorePatch(
      reqWithCookie('http://localhost/api/tournaments/t-a/matches/m1/score', {
        method: 'PATCH',
        body: { status: 'COMPLETED', winnerId: 'teamA' },
      }),
      { params: Promise.resolve({ id: 't-a', matchId: 'm1' }) }
    );
    expect(res.status).toBe(403);
  });

  // CR-018 (fixed)
  it('dispatch: rejects match belonging to a DIFFERENT tournament (cross-tenant IDOR) (CR-018)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'ref-b', role: 'REFEREE' });
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        court: {
          findUnique: vi.fn().mockResolvedValue({ id: 'c-b', tournamentId: 't-b', status: 'IDLE', name: 'Court B' }),
          update: vi.fn().mockResolvedValue({ id: 'c-b', status: 'WARMUP', name: 'Court B' }),
        },
        match: {
          findUnique: vi.fn().mockResolvedValue({ id: 'm-a', tournamentId: 't-a', status: 'SCHEDULED' }),
          update: vi.fn().mockResolvedValue({ id: 'm-a', court: { name: 'Court B' } }),
        },
      })
    );
    const res = await dispatchPost(
      reqWithCookie('http://localhost/api/tournaments/t-b/dispatch', {
        method: 'POST',
        body: { matchId: 'm-a', courtId: 'c-b' },
      }),
      { params: Promise.resolve({ id: 't-b' }) }
    );
    expect(res.status).toBe(400);
  });

  // CR-019 (fixed)
  it('tournaments/[id]/checkout: rejects unauthenticated callers with 401 (CR-019)', async () => {
    delete process.env.STRIPE_SECRET_KEY;
    vi.mocked(requireAuth).mockResolvedValueOnce(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    );
    const res = await tournamentCheckoutPost(
      reqWithCookie('http://localhost/api/tournaments/t1/checkout', {
        method: 'POST',
        body: { teamId: 'tm1' },
      }),
      { params: Promise.resolve({ id: 't1' }) }
    );
    expect(res.status).toBe(401);
  });

  // CR-020 (fixed)
  it('tournaments/[id]/GET: does NOT expose staff user passwordHash (CR-020)', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'host-1', roles: ['HOST'] } as any);
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce({
      id: 't1',
      hostId: 'host-1',
      matches: [],
      staff: [{ id: 's1', userId: 'u-staff', user: { id: 'u-staff', name: 'Ref', email: 'ref@x.com', role: 'REFEREE', avatarUrl: null } }],
    } as any);
    const res = await tournamentGet(
      reqWithCookie('http://localhost/api/tournaments/t1', { cookie: 'ok' }),
      { params: Promise.resolve({ id: 't1' }) }
    );
    expect(prisma.tournament.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          staff: {
            include: {
              user: {
                select: { id: true, name: true, email: true, role: true, avatarUrl: true },
              },
            },
          },
        }),
      })
    );
    const json = await res.json();
    expect(JSON.stringify(json)).not.toContain('passwordHash');
  });

  // CR-020 (fixed)
  it('tournaments/[id]/PATCH: prevents non-admin HOST from unlocking ARCHIVED tournament (CR-020)', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'host-1', roles: ['HOST'] } as any);
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce({
      id: 't1',
      name: 'Old Open',
      slug: 'old-open',
      lifecyclePhase: 'ARCHIVED',
      hostId: 'host-1',
    } as any);
    vi.mocked(prisma.tournament.update).mockResolvedValueOnce({ id: 't1', lifecyclePhase: 'POST_TOURNAMENT' } as any);
    const res = await tournamentPatch(
      reqWithCookie('http://localhost/api/tournaments/t1', {
        method: 'PATCH',
        cookie: 'ok',
        body: { lifecyclePhase: 'POST_TOURNAMENT' },
      }),
      { params: Promise.resolve({ id: 't1' }) }
    );
    expect(res.status).toBe(403);
  });

  // CR-021 (fixed)
  it('tournaments/[id]/staff PATCH: enforces tournament ownership (cross-tenant IDOR) (CR-021)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    const res = await tournamentStaffPatch(
      reqWithCookie('http://localhost/api/tournaments/t-a/staff', {
        method: 'PATCH',
        body: { staffId: 's-from-t-a', status: 'APPROVED' },
      }),
      { params: Promise.resolve({ id: 't-a' }) }
    );
    expect(res.status).toBe(403);
  });

  // CR-021 (fixed)
  it('tournaments/[id]/pools/move PATCH: rejects moving team into pool of another tournament (CR-021)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'ref-b', role: 'REFEREE' });
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        pool: {
          findUnique: vi.fn().mockResolvedValue({ id: 'pool-in-t-a', tournamentId: 't-a', status: 'DRAFT', poolTeams: [] }),
        },
        poolTeam: { create: vi.fn().mockResolvedValue({ id: 'new-pt' }) },
      })
    );
    const res = await poolsMovePatch(
      reqWithCookie('http://localhost/api/tournaments/t-b/pools/move', {
        method: 'PATCH',
        body: { teamId: 'team-b', sourcePoolId: null, targetPoolId: 'pool-in-t-a' },
      }),
      { params: Promise.resolve({ id: 't-b' }) }
    );
    expect(res.status).toBe(403);
  });

  it('tournaments/[id]/pools/move PATCH: sends notification email with escaped content', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'ref-1', role: 'REFEREE' });
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        pool: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'p1',
            tournamentId: 't1',
            name: 'Pool A',
            status: 'COMMITTED',
            poolTeams: [],
          }),
        },
        poolTeam: { create: vi.fn().mockResolvedValue({ id: 'pt-new' }) },
        team: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'tm1',
            tournamentId: 't1',
            franchiseName: 'Evil',
            players: [{ email: 'p@x.com' }],
          }),
        },
        match: { create: vi.fn() },
      })
    );
    const res = await poolsMovePatch(
      reqWithCookie('http://localhost/api/tournaments/t1/pools/move', {
        method: 'PATCH',
        body: { teamId: 'tm1', sourcePoolId: null, targetPoolId: 'p1' },
      }),
      { params: Promise.resolve({ id: 't1' }) }
    );
    expect(res.status).toBe(200);
    expect(sendRawEmail).toHaveBeenCalledTimes(1);
  });

  // CR-021 (fixed — email XSS check)
  it('tournaments/[id]/pools/move PATCH: escapes HTML in addedTeamName/poolName email body (CR-021)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'ref-1', role: 'REFEREE' });
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        pool: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'p1',
            tournamentId: 't1',
            name: '<b>Pool</b>',
            status: 'COMMITTED',
            poolTeams: [],
          }),
        },
        poolTeam: { create: vi.fn().mockResolvedValue({ id: 'pt-new' }) },
        team: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'tm1',
            tournamentId: 't1',
            franchiseName: '<script>alert(1)</script>',
            players: [{ email: 'p@x.com' }],
          }),
        },
        match: { create: vi.fn() },
      })
    );
    await poolsMovePatch(
      reqWithCookie('http://localhost/api/tournaments/t1/pools/move', {
        method: 'PATCH',
        body: { teamId: 'tm1', sourcePoolId: null, targetPoolId: 'p1' },
      }),
      { params: Promise.resolve({ id: 't1' }) }
    );
    const html = vi.mocked(sendRawEmail).mock.calls[0][0].html;
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<b>Pool</b>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});
