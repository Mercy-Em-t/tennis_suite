import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tournament: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    pool: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), delete: vi.fn() },
    poolTeam: { create: vi.fn(), createMany: vi.fn(), update: vi.fn(), delete: vi.fn() },
    team: { findUnique: vi.fn(), create: vi.fn() },
    match: { deleteMany: vi.fn(), createMany: vi.fn() },
    user: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn() },
    staff: { findFirst: vi.fn(), create: vi.fn() },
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
  cookies: vi.fn(async () => ({ get: vi.fn() })),
}));

vi.mock('@/lib/rate-limit', () => ({
  apiLimiter: { limit: vi.fn().mockResolvedValue({ success: true }) },
  getIpIdentifier: vi.fn(() => '127.0.0.1'),
}));

vi.mock('@/lib/auth/password', () => ({
  hashPassword: vi.fn().mockResolvedValue('hashed'),
}));

import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';

import { GET as poolsGet, POST as poolsPost } from '@/app/api/tournaments/[id]/pools/route';
import { POST as poolsAddPost } from '@/app/api/tournaments/[id]/pools/add/route';
import { POST as poolsApprovePost } from '@/app/api/tournaments/[id]/pools/approve/route';
import { POST as poolsCommitPost } from '@/app/api/tournaments/[id]/pools/commit/route';
import { POST as poolsPublishPost } from '@/app/api/tournaments/[id]/pools/publish/route';
import { POST as poolsRejectPost } from '@/app/api/tournaments/[id]/pools/reject/route';
import { PATCH as poolsReorderPatch } from '@/app/api/tournaments/[id]/pools/reorder/route';
import { POST as poolsRevertPost } from '@/app/api/tournaments/[id]/pools/revert/route';
import { POST as poolsSubmitPost } from '@/app/api/tournaments/[id]/pools/submit/route';
import { POST as poolsGenMatchesPost } from '@/app/api/tournaments/[id]/pools/generate-matches/route';
import { GET as publicLeaderboardsGet } from '@/app/api/public/leaderboards/route';
import { GET as publicTournamentGet } from '@/app/api/public/tournaments/[id]/route';
import { POST as publicCheckoutFinalizePost } from '@/app/api/public/checkout/finalize/route';
import { POST as publicStaffPost } from '@/app/api/public/tournaments/[id]/staff/route';
import { apiLimiter } from '@/lib/rate-limit';

/**
 * Wave 5 Phase 1 — Black-Box QA Test Suite (Pools Workflow & Public APIs)
 * Techniques: Equivalence Partitioning (EP), Boundary Value Analysis (BVA), Edge Cases.
 */

const makeReq = (url: string, body?: unknown) =>
  new Request(url, {
    method: body !== undefined ? 'POST' : 'GET',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });

const idParams = (id = 't1') => ({ params: Promise.resolve({ id }) });

describe('QA Wave 5 Phase 1 (Black-Box): Pools Workflow Auth & BVA', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(apiLimiter.limit).mockResolvedValue({ success: true } as any);
  });

  it('rejects unauthenticated requests (401) across all Pools endpoints', async () => {
    const unauth = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    vi.mocked(requireAuth).mockResolvedValue(unauth);
    vi.mocked(requireTournamentAccess).mockResolvedValue(unauth);

    expect((await poolsGet(makeReq('http://localhost/api/tournaments/t1/pools'), idParams())).status).toBe(401);
    expect((await poolsPost(makeReq('http://localhost/api/tournaments/t1/pools', { category: 'Open', numPools: 2 }), idParams())).status).toBe(401);
    expect((await poolsAddPost(makeReq('http://localhost/api/tournaments/t1/pools/add', { category: 'Open', versionId: 'v1.0' }), idParams())).status).toBe(401);
    expect((await poolsApprovePost(makeReq('http://localhost/api/tournaments/t1/pools/approve', { category: 'Open', versionId: 'v1.0' }), idParams())).status).toBe(401);
    expect((await poolsCommitPost(makeReq('http://localhost/api/tournaments/t1/pools/commit', { category: 'Open', versionId: 'v1.0' }), idParams())).status).toBe(401);
    expect((await poolsPublishPost(makeReq('http://localhost/api/tournaments/t1/pools/publish', { category: 'Open', versionId: 'v1.0' }), idParams())).status).toBe(401);
    expect((await poolsRejectPost(makeReq('http://localhost/api/tournaments/t1/pools/reject', { category: 'Open', versionId: 'v1.0' }), idParams())).status).toBe(401);
    expect((await poolsReorderPatch(new Request('http://localhost/api/tournaments/t1/pools/reorder', { method: 'PATCH', body: '{}' }), idParams())).status).toBe(401);
    expect((await poolsRevertPost(makeReq('http://localhost/api/tournaments/t1/pools/revert', { category: 'Open', versionId: 'v1.0' }), idParams())).status).toBe(401);
    expect((await poolsSubmitPost(makeReq('http://localhost/api/tournaments/t1/pools/submit', { category: 'Open', versionId: 'v1.0' }), idParams())).status).toBe(401);
    expect((await poolsGenMatchesPost(makeReq('http://localhost/api/tournaments/t1/pools/generate-matches', { category: 'Open', versionId: 'v1.0' }), idParams())).status).toBe(401);
  });

  it('validates missing category/versionId/poolTeams with 400', async () => {
    vi.mocked(requireAuth).mockResolvedValue({ id: 'host-1', role: 'HOST' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValue({ id: 'host-1', role: 'HOST' } as any);

    expect((await poolsAddPost(makeReq('http://localhost/api/tournaments/t1/pools/add', {}), idParams())).status).toBe(400);
    expect((await poolsApprovePost(makeReq('http://localhost/api/tournaments/t1/pools/approve', {}), idParams())).status).toBe(400);
    expect((await poolsCommitPost(makeReq('http://localhost/api/tournaments/t1/pools/commit', {}), idParams())).status).toBe(400);
    expect((await poolsPublishPost(makeReq('http://localhost/api/tournaments/t1/pools/publish', {}), idParams())).status).toBe(400);
    expect((await poolsRejectPost(makeReq('http://localhost/api/tournaments/t1/pools/reject', {}), idParams())).status).toBe(400);
    expect((await poolsRevertPost(makeReq('http://localhost/api/tournaments/t1/pools/revert', {}), idParams())).status).toBe(400);
    expect((await poolsSubmitPost(makeReq('http://localhost/api/tournaments/t1/pools/submit', {}), idParams())).status).toBe(400);
    expect((await poolsGenMatchesPost(makeReq('http://localhost/api/tournaments/t1/pools/generate-matches', {}), idParams())).status).toBe(400);
    expect(
      (await poolsReorderPatch(
        new Request('http://localhost/api/tournaments/t1/pools/reorder', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ poolId: 'p1', poolTeams: 'not-an-array' }),
        }),
        idParams()
      )).status
    ).toBe(400);
  });

  it('pools POST enforces max-5 generation limit and rejects empty category / numPools < 1', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValue({ id: 'host-1', role: 'HOST' } as any);

    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({ id: 't1', poolGenerationCount: 5, teams: [] } as any);
    expect((await poolsPost(makeReq('http://localhost/api/tournaments/t1/pools', { category: 'Open', numPools: 2 }), idParams())).status).toBe(400);

    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({ id: 't1', poolGenerationCount: 0, teams: [] } as any);
    expect((await poolsPost(makeReq('http://localhost/api/tournaments/t1/pools', { category: 'Open', numPools: 0 }), idParams())).status).toBe(400);

    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({ id: 't1', poolGenerationCount: 0, teams: [] } as any);
    expect((await poolsPost(makeReq('http://localhost/api/tournaments/t1/pools', { category: 'Open', numPools: 1.5 }), idParams())).status).toBe(400);

    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({ id: 't1', poolGenerationCount: 0, teams: [] } as any);
    expect((await poolsPost(makeReq('http://localhost/api/tournaments/t1/pools', { category: 'Open', numPools: 2 }), idParams())).status).toBe(400);
  });

  it('public/leaderboards returns top players cleanly and 500 on DB failure', async () => {
    vi.mocked(prisma.user.findMany).mockResolvedValueOnce([{ id: 'u1', name: 'Ace', globalXp: 500, badges: '[]' }] as any);
    const ok = await publicLeaderboardsGet();
    expect(ok.status).toBe(200);
    expect((await ok.json()).leaderboard).toHaveLength(1);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(prisma.user.findMany).mockRejectedValueOnce(new Error('db down'));
    expect((await publicLeaderboardsGet()).status).toBe(500);
    errSpy.mockRestore();
  });

  it('public/tournaments/[id] returns 404 when not found', async () => {
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce(null);
    expect((await publicTournamentGet(makeReq('http://localhost/api/public/tournaments/nope'), idParams('nope'))).status).toBe(404);
  });

  it('public/checkout/finalize returns 400 on missing fields and 404 on unknown tournament', async () => {
    vi.mocked(requireAuth).mockResolvedValue({ id: 'u1', role: 'PLAYER' } as any);
    expect((await publicCheckoutFinalizePost(makeReq('http://localhost/api/public/checkout/finalize', {}))).status).toBe(400);
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce(null);
    expect((await publicCheckoutFinalizePost(makeReq('http://localhost/api/public/checkout/finalize', { tournamentId: 'missing', name: 'Team' }))).status).toBe(404);
  });

  it('public staff apply returns 400 on malformed JSON and 400 on privileged roles', async () => {
    expect((await publicStaffPost(makeReq('http://localhost/api/public/tournaments/t1/staff', '{bad'), idParams())).status).toBe(400);
    expect(
      (await publicStaffPost(makeReq('http://localhost/api/public/tournaments/t1/staff', { name: 'A', email: 'a@b.com', role: 'HOST' }), idParams())).status
    ).toBe(400);
  });
});
