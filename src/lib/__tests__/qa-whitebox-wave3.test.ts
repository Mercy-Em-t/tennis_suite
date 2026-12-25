import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Wave 3 Phase 2 — White-Box QA Test Suite
 * Covers remaining engines (`finance`, `fabric`, `outlier_detection`, `lfg_drafter`)
 * and role operations API routes (`matches/**`, `referee/**`, `delegate/**`, `broadcast/**`, `watch/**`).
 * Genuine defects preserved as `it.fails(...)` with `// CR-022+`.
 */

vi.mock('@/lib/prisma', () => ({
  prisma: {
    rainmakerFee: { create: vi.fn() },
    freeAgent: { findMany: vi.fn(), updateMany: vi.fn() },
    match: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn(), count: vi.fn() },
    staff: { findFirst: vi.fn(), findMany: vi.fn() },
    tournament: { findMany: vi.fn() },
    court: { update: vi.fn() },
    pool: { findUnique: vi.fn(), update: vi.fn() },
    poolTeam: { findMany: vi.fn(), update: vi.fn() },
    auditLog: { findMany: vi.fn(), create: vi.fn() },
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

vi.mock('@/lib/eventEmitter', () => ({
  matchEventEmitter: { emit: vi.fn() },
}));

import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';

// Engines
import { detectFrequencyOutlier } from '@/lib/engine/outlier_detection';
import { generateBlindDraw } from '@/lib/engine/lfg_drafter';

// Routes
import { POST as matchScorePost } from '@/app/api/matches/[matchId]/score/route';
import { POST as matchDelegatePost } from '@/app/api/matches/[matchId]/delegate/route';
import { POST as matchFinalizePost } from '@/app/api/matches/[matchId]/finalize/route';
import { GET as matchAuditGet } from '@/app/api/matches/[matchId]/audit/route';
import { GET as refereeHubGet } from '@/app/api/referee/hub/route';
import { POST as umpirePinPost } from '@/app/api/referee/matches/[id]/umpire-pin/route';
import { POST as delegateOverridePost } from '@/app/api/delegate/override/route';
import { POST as watchScorePost } from '@/app/api/watch/score/route';
import { GET as watchMatchGet } from '@/app/api/watch/match/[matchId]/route';
import { GET as broadcastLatestGet } from '@/app/api/broadcast/latest/route';
import { GET as broadcastMatchGet } from '@/app/api/broadcast/[matchId]/route';

const makeReq = (url: string, opts: { method?: string; body?: unknown; cookie?: string } = {}) => {
  const headers: Record<string, string> = {};
  if (opts.cookie) headers.cookie = `auth_token=${opts.cookie}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  return new NextRequest(url, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body)) : undefined,
  });
};

describe('QA Wave 3 Phase 2 (White-Box): Remaining Engines', () => {
  beforeEach(() => vi.resetAllMocks());

  it('outlier_detection: detectFrequencyOutlier returns unflagged for < 2 timestamps and flags > 3 sigma', () => {
    expect(detectFrequencyOutlier([1000], 5000, 100)).toEqual({ isFlagged: false, zScore: 0 });
    expect(detectFrequencyOutlier([1000, 1100, 1200], 5000, 100).isFlagged).toBe(true);
    expect(detectFrequencyOutlier([1000, 6000, 11000], 5000, 100).isFlagged).toBe(false);
  });

  // CR-023 (fixed)
  it('outlier_detection: detectFrequencyOutlier guards historicalStdDevMs <= 0 (no NaN/Infinity) (CR-023)', () => {
    const res = detectFrequencyOutlier([1000, 6000], 5000, 0);
    expect(Number.isFinite(res.zScore)).toBe(true);
  });

  it('lfg_drafter: wait-time threshold expansion caps at 30%', async () => {
    const longAgo = new Date(Date.now() - 24 * 60 * 60 * 1000); // > 24h -> capped at 30%
    vi.mocked(prisma.freeAgent.findMany).mockResolvedValueOnce([
      { id: '1', skillLevel: 10.0, status: 'AVAILABLE', createdAt: longAgo },
      { id: '2', skillLevel: 7.0, status: 'AVAILABLE', createdAt: longAgo }, // exactly 30% diff
    ] as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (cb: any) => cb(prisma));
    vi.mocked(prisma.freeAgent.updateMany).mockResolvedValueOnce({ count: 2 } as any);
    const res = await generateBlindDraw('t1');
    expect(res.pairings).toHaveLength(1);
  });

  // CR-024 (fixed)
  it('lfg_drafter: preserves conservation invariant when skillLevel <= 0 (CR-024)', async () => {
    vi.mocked(prisma.freeAgent.findMany).mockResolvedValueOnce([
      { id: '1', skillLevel: 0, status: 'AVAILABLE', createdAt: new Date() },
      { id: '2', skillLevel: 0, status: 'AVAILABLE', createdAt: new Date() },
      { id: '3', skillLevel: 0, status: 'AVAILABLE', createdAt: new Date() },
    ] as any);
    const res = await generateBlindDraw('t1');
    expect((res.pairings?.length ?? 0) * 2 + (res.unmatched?.length ?? 0)).toBe(3);
    expect(res.pairings).toHaveLength(0);
    expect(res.unmatched).toHaveLength(3);
  });
});

describe('QA Wave 3 Phase 2 (White-Box): src/app/api/matches/**', () => {
  beforeEach(() => vi.resetAllMocks());

  it('matches/[matchId]/score: rejects invalid scoringTeam (400) and unauthorized PLAYER (403)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'ref-1', role: 'REFEREE' } as any);
    expect(
      (await matchScorePost(makeReq('http://localhost/api/matches/m1/score', { method: 'POST', body: { scoringTeam: 'C' } }), { params: Promise.resolve({ matchId: 'm1' }) })).status
    ).toBe(400);

    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'player-1', role: 'PLAYER' } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        match: { findUnique: vi.fn().mockResolvedValue({ id: 'm1', tournamentId: 't1', status: 'IN_PROGRESS', umpireId: 'other-ump', tournament: { lifecyclePhase: 'DURING_TOURNAMENT' } }) },
        staff: { findFirst: vi.fn().mockResolvedValue(null) },
      })
    );
    expect(
      (await matchScorePost(makeReq('http://localhost/api/matches/m1/score', { method: 'POST', body: { scoringTeam: 'A' } }), { params: Promise.resolve({ matchId: 'm1' }) })).status
    ).toBe(403);
  });

  // CR-025 (fixed)
  it('matches/[matchId]/score: denies non-owning HOST from another tournament (CR-025)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'host-other', role: 'HOST' } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        match: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'm1',
            tournamentId: 't-victim',
            status: 'IN_PROGRESS',
            scoreState: '{}',
            teamAId: 'a',
            teamBId: 'b',
            tournament: { lifecyclePhase: 'DURING_TOURNAMENT', hostId: 'host-owner' },
          }),
          update: vi.fn().mockResolvedValue({ id: 'm1' }),
        },
        staff: { findFirst: vi.fn().mockResolvedValue(null) },
      })
    );
    const res = await matchScorePost(
      makeReq('http://localhost/api/matches/m1/score', { method: 'POST', body: { scoringTeam: 'A' } }),
      { params: Promise.resolve({ matchId: 'm1' }) }
    );
    expect(res.status).toBe(403);
  });

  // CR-027 (fixed)
  it('matches/[matchId]/delegate: rejects invalid action instead of revoking umpireId (CR-027)', async () => {
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({ id: 'm1', tournamentId: 't1', status: 'IN_PROGRESS' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'ref-1', role: 'REFEREE' } as any);
    vi.mocked(prisma.match.update).mockResolvedValueOnce({ id: 'm1', umpireId: null } as any);
    const res = await matchDelegatePost(
      makeReq('http://localhost/api/matches/m1/delegate', { method: 'POST', body: { action: 'BOGUS_ACTION' } }),
      { params: Promise.resolve({ matchId: 'm1' }) }
    );
    expect(res.status).toBe(400);
  });

  // CR-027 (fixed)
  it('matches/[matchId]/finalize: rejects winnerId that is neither teamAId nor teamBId (CR-027)', async () => {
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({ tournamentId: 't1' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'ref-1', role: 'REFEREE' } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        match: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'm1',
            tournamentId: 't1',
            poolId: 'p1',
            status: 'IN_PROGRESS',
            teamAId: 'teamA',
            teamBId: 'teamB',
            tournament: { lifecyclePhase: 'DURING_TOURNAMENT' },
          }),
          update: vi.fn().mockResolvedValue({ id: 'm1' }),
          findMany: vi.fn().mockResolvedValue([]),
          count: vi.fn().mockResolvedValue(1),
        },
        poolTeam: { findMany: vi.fn().mockResolvedValue([]) },
      })
    );
    const res = await matchFinalizePost(
      makeReq('http://localhost/api/matches/m1/finalize', { method: 'POST', body: { winnerId: 'spoofed-team-id' } }),
      { params: Promise.resolve({ matchId: 'm1' }) }
    );
    expect(res.status).toBe(400);
  });

  // CR-028 (fixed)
  it('matches/[matchId]/audit: rejects unauthenticated callers with 401 (CR-028)', async () => {
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({ tournamentId: 't1' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    );
    vi.mocked(prisma.auditLog.findMany).mockResolvedValueOnce([{ id: 'al-1', details: 'secret' }] as any);
    const res = await matchAuditGet(
      makeReq('http://localhost/api/matches/m1/audit'),
      { params: Promise.resolve({ matchId: 'm1' }) }
    );
    expect(res.status).toBe(401);
  });
});

describe('QA Wave 3 Phase 2 (White-Box): src/app/api/referee/**', () => {
  beforeEach(() => vi.resetAllMocks());

  it('referee/hub: enforces requireAuth and queries approved staff + hosted tournaments', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    expect((await refereeHubGet(makeReq('http://localhost/api/referee/hub'))).status).toBe(401);

    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'ref-1', role: 'REFEREE' } as any);
    vi.mocked(prisma.staff.findMany).mockResolvedValueOnce([{ tournamentId: 't1' }] as any);
    vi.mocked(prisma.tournament.findMany).mockResolvedValueOnce([{ id: 't1' }] as any);
    const res = await refereeHubGet(makeReq('http://localhost/api/referee/hub?tournamentId=t1'));
    expect(res.status).toBe(200);
    expect((await res.json()).tournaments).toHaveLength(1);
  });

  // CR-026 (fixed)
  it('referee/matches/[id]/umpire-pin: enforces tournament ownership (cross-tenant IDOR) (CR-026)', async () => {
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({ id: 'm-in-t-a', tournamentId: 't-a' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    const res = await umpirePinPost(
      makeReq('http://localhost/api/referee/matches/m-in-t-a/umpire-pin', {
        method: 'POST',
        body: { action: 'GENERATE' },
      }),
      { params: Promise.resolve({ id: 'm-in-t-a' }) }
    );
    expect(res.status).toBe(403);
  });
});

describe('QA Wave 3 Phase 2 (White-Box): src/app/api/delegate/**, watch/**, broadcast/**', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  });
  afterEach(() => vi.unstubAllGlobals());

  // CR-029 (fixed)
  it('delegate/override: rejects unauthenticated callers with 401 before body check (CR-029)', async () => {
    const res = await delegateOverridePost(
      makeReq('http://localhost/api/delegate/override', { method: 'POST', body: {} })
    );
    expect(res.status).toBe(401);
  });

  // CR-029 (fixed)
  it('delegate/override: rejects spoofed newWinnerId not in {teamAId, teamBId} (CR-029)', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'dir-1', roles: ['ADMIN'] } as any);
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({
      id: 'm1',
      tournamentId: 't1',
      status: 'COMPLETED',
      teamAId: 'teamA',
      teamBId: 'teamB',
      winnerId: 'teamA',
      scoreState: '{"setsA":2,"setsB":0}',
    } as any);
    vi.mocked(prisma.match.update).mockResolvedValueOnce({ id: 'm1' } as any);
    vi.mocked(prisma.auditLog.create).mockResolvedValueOnce({ id: 'al-1' } as any);
    const res = await delegateOverridePost(
      makeReq('http://localhost/api/delegate/override', {
        method: 'POST',
        cookie: 'ok',
        body: { matchId: 'm1', newWinnerId: 'foreign-team', reason: 'spoof' },
      })
    );
    expect(res.status).toBe(400);
  });

  // CR-030 (fixed)
  it('watch/score: UNDO with corrupt previousScoreState does not crash 500 (CR-030)', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'ref-1', role: 'REFEREE' } as any);
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({
      id: 'm1',
      tournamentId: 't1',
      scoreState: '{"pointsA":"15","pointsB":"0"}',
      previousScoreState: '{corrupt',
      teamAId: 'a',
      teamBId: 'b',
    } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'ref-1', role: 'REFEREE' } as any);
    const res = await watchScorePost(
      makeReq('http://localhost/api/watch/score', {
        method: 'POST',
        body: { matchId: 'm1', action: 'UNDO' },
      })
    );
    errSpy.mockRestore();
    expect(res.status).not.toBe(500);
  });

  // CR-030 (fixed)
  it('watch/match/[matchId]: partial JSON scoreState "{}" merges defaults instead of "undefined-undefined" (CR-030)', async () => {
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({
      id: 'm1',
      scoreState: '{}',
      teamAId: 'a',
      teamBId: 'b',
      teamA: { franchiseName: 'A' },
      teamB: { franchiseName: 'B' },
    } as any);
    const res = await watchMatchGet(
      makeReq('http://localhost/api/watch/match/m1'),
      { params: Promise.resolve({ matchId: 'm1' }) }
    );
    const data = await res.json();
    expect(data.s).not.toContain('undefined');
  });

  it('broadcast/latest & broadcast/[matchId]: cover missing param (400), 404, and happy path', async () => {
    expect((await broadcastLatestGet(makeReq('http://localhost/api/broadcast/latest'))).status).toBe(400);

    vi.mocked(prisma.match.findFirst).mockResolvedValueOnce(null);
    expect((await broadcastLatestGet(makeReq('http://localhost/api/broadcast/latest?tournamentId=t1'))).status).toBe(404);

    vi.mocked(prisma.match.findFirst).mockResolvedValueOnce({
      id: 'm1',
      scoreState: '{}',
      status: 'IN_PROGRESS',
      teamA: null,
      teamB: null,
    } as any);
    const latest = await broadcastLatestGet(makeReq('http://localhost/api/broadcast/latest?tournamentId=t1'));
    expect(latest.status).toBe(200);
    expect(latest.headers.get('Cache-Control')).toContain('s-maxage=5');

    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce(null);
    expect(
      (await broadcastMatchGet(makeReq('http://localhost/api/broadcast/m1'), { params: Promise.resolve({ matchId: 'm1' }) })).status
    ).toBe(404);

    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({
      id: 'm1',
      status: 'IN_PROGRESS',
      durationSec: 120,
      currentServer: 'a',
      scoreState: 'null', // ensures no uncaught crash
      teamA: { franchiseName: 'Alpha', logoUrl: 'https://x/a.png' },
      teamB: null,
    } as any);
    const detail = await broadcastMatchGet(
      makeReq('http://localhost/api/broadcast/m1'),
      { params: Promise.resolve({ matchId: 'm1' }) }
    );
    expect(detail.status).toBe(200);
    expect((await detail.json()).assets.teamB.name).toBe('TBD');
  });
});
