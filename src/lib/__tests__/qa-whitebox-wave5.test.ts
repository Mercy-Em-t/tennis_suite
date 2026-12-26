import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';

/**
 * Wave 5 Phase 2 — White-Box QA Test Suite (Pools Workflow & Public APIs)
 * Covers cross-tenant IDOR, RBAC bypass, pool state-machine transition guards,
 * stored HTML/email XSS, non-integer/overflow pool bounds, unauthenticated team creation,
 * stripeSessionId / draft pool exposure, and email/whitespace validation.
 * All 13 CR-042 through CR-050 regression assertions enforced strictly.
 */

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tournament: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    pool: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), delete: vi.fn() },
    poolTeam: { create: vi.fn(), createMany: vi.fn(), update: vi.fn(), delete: vi.fn() },
    team: { findUnique: vi.fn(), create: vi.fn() },
    match: { deleteMany: vi.fn(), createMany: vi.fn(), create: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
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

vi.mock('@/lib/mail/dispatch', () => ({
  sendRawEmail: vi.fn().mockResolvedValue({ success: true }),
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
import { sendRawEmail } from '@/lib/mail/dispatch';
import { apiLimiter } from '@/lib/rate-limit';

import { POST as poolsPost } from '@/app/api/tournaments/[id]/pools/route';
import { DELETE as poolDelete } from '@/app/api/tournaments/[id]/pools/[poolId]/route';
import { POST as poolsApprovePost } from '@/app/api/tournaments/[id]/pools/approve/route';
import { POST as poolsCommitPost } from '@/app/api/tournaments/[id]/pools/commit/route';
import { POST as poolsRejectPost } from '@/app/api/tournaments/[id]/pools/reject/route';
import { POST as poolsPublishPost } from '@/app/api/tournaments/[id]/pools/publish/route';
import { POST as poolsRevertPost } from '@/app/api/tournaments/[id]/pools/revert/route';
import { POST as poolsGenMatchesPost } from '@/app/api/tournaments/[id]/pools/generate-matches/route';
import { PATCH as poolsReorderPatch } from '@/app/api/tournaments/[id]/pools/reorder/route';
import { POST as poolsDispatchEmailsPost } from '@/app/api/tournaments/[id]/pools/dispatch-emails/route';
import { POST as publicCheckoutFinalizePost } from '@/app/api/public/checkout/finalize/route';
import { GET as publicTournamentGet } from '@/app/api/public/tournaments/[id]/route';
import { POST as publicStaffPost } from '@/app/api/public/tournaments/[id]/staff/route';

const req = (url: string, opts: { method?: string; body?: unknown } = {}) =>
  new Request(url, {
    method: opts.method || 'POST',
    headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

const idParams = (id = 't1') => ({ params: Promise.resolve({ id }) });

describe('QA Wave 5 Phase 2 (White-Box): Pools Workflow Security & Invariants', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(sendRawEmail).mockResolvedValue({ success: true } as any);
    vi.mocked(apiLimiter.limit).mockResolvedValue({ success: true } as any);
  });

  // CR-042
  it('pools/approve: denies non-owning HOST from approving another tournament draw (CR-042)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    vi.mocked(prisma.pool.updateMany).mockResolvedValueOnce({ count: 2 } as any);
    const res = await poolsApprovePost(
      req('http://localhost/api/tournaments/t-victim/pools/approve', { body: { category: 'Open', versionId: 'v1.0' } }),
      idParams('t-victim')
    );
    expect(res.status).toBe(403);
  });

  // CR-042
  it('pools/commit: denies non-owning HOST from committing another tournament draw (CR-042)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({ id: 't-victim', hostId: 'host-owner' } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({ pool: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) } })
    );
    const res = await poolsCommitPost(
      req('http://localhost/api/tournaments/t-victim/pools/commit', { body: { category: 'Open', versionId: 'v1.0' } }),
      idParams('t-victim')
    );
    expect(res.status).toBe(403);
  });

  // CR-042
  it('pools/reject: denies non-owning HOST from rejecting another tournament draw (CR-042)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    vi.mocked(prisma.pool.updateMany).mockResolvedValueOnce({ count: 1 } as any);
    const res = await poolsRejectPost(
      req('http://localhost/api/tournaments/t-victim/pools/reject', { body: { category: 'Open', versionId: 'v1.0' } }),
      idParams('t-victim')
    );
    expect(res.status).toBe(403);
  });

  // CR-043
  it('pools/generate-matches: denies cross-tenant REFEREE from wiping another tournament POOL matches (CR-043)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    vi.mocked(prisma.pool.findMany).mockResolvedValueOnce([
      { id: 'p-victim', category: 'Open', isPublished: true, poolTeams: [{ teamId: 'ta' }, { teamId: 'tb' }] },
    ] as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        match: { deleteMany: vi.fn().mockResolvedValue({ count: 10 }), createMany: vi.fn().mockResolvedValue({ count: 1 }) },
      })
    );
    const res = await poolsGenMatchesPost(
      req('http://localhost/api/tournaments/t-victim/pools/generate-matches', { body: { category: 'Open', versionId: 'v1.0' } }),
      idParams('t-victim')
    );
    expect(res.status).toBe(403);
  });

  // CR-044
  it('pools/[poolId] DELETE: rejects deleting a pool belonging to another tournament (CR-044)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'ref-b', role: 'REFEREE' } as any);
    vi.mocked(prisma.pool.findUnique).mockResolvedValueOnce({
      id: 'pool-in-t-a',
      tournamentId: 't-a',
      category: 'Open',
      versionId: 'v1.0',
      poolTeams: [],
    } as any);
    vi.mocked(prisma.pool.delete).mockResolvedValueOnce({ id: 'pool-in-t-a' } as any);
    vi.mocked(prisma.pool.findMany).mockResolvedValueOnce([]);
    vi.mocked(prisma.$transaction).mockResolvedValueOnce([]);
    const res = await poolDelete(
      req('http://localhost/api/tournaments/t-b/pools/pool-in-t-a', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 't-b', poolId: 'pool-in-t-a' }) }
    );
    expect(res.status).toBe(404);
  });

  // CR-045
  it('pools/reorder PATCH: denies cross-tenant HOST/REFEREE and scopes poolTeam updates to poolId (CR-045)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    vi.mocked(prisma.pool.findFirst).mockResolvedValueOnce({ id: 'p-victim', tournamentId: 't-victim', status: 'ACTIVE', isPublished: false } as any);
    const poolTeamUpdate = vi.fn().mockResolvedValue({});
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) => fn({ poolTeam: { update: poolTeamUpdate } }));
    const res = await poolsReorderPatch(
      req('http://localhost/api/tournaments/t-victim/pools/reorder', {
        method: 'PATCH',
        body: { poolId: 'p-victim', poolTeams: ['pt-from-other-pool'] },
      }),
      idParams('t-victim')
    );
    expect(res.status).toBe(403);
  });

  // CR-046
  it('pools/revert POST: refuses to revert LOCKED pools (CR-046)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'host-1', role: 'HOST' } as any);
    vi.mocked(prisma.pool.findMany).mockResolvedValueOnce([
      { id: 'p-locked', tournamentId: 't1', status: 'LOCKED', isPublished: true },
    ] as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({ pool: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) } })
    );
    const res = await poolsRevertPost(
      req('http://localhost/api/tournaments/t1/pools/revert', { body: { category: 'Open', versionId: 'v1.0' } }),
      idParams('t1')
    );
    expect(res.status).toBe(409);
  });

  // CR-046
  it('pools/publish POST: refuses to overwrite LOCKED pools in category (CR-046)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'host-1', role: 'HOST' } as any);
    vi.mocked(prisma.pool.findMany).mockResolvedValueOnce([
      { id: 'p-new', tournamentId: 't1', status: 'ACTIVE', isPublished: false },
    ] as any);
    vi.mocked(prisma.pool.findFirst).mockResolvedValueOnce({ id: 'p-locked' } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({ pool: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) } })
    );
    const res = await poolsPublishPost(
      req('http://localhost/api/tournaments/t1/pools/publish', { body: { category: 'Open', versionId: 'v2.0' } }),
      idParams('t1')
    );
    // Should exclude status: 'LOCKED' or return 409; verifies updateMany doesn't reset LOCKED pools
    const updateManyMock = vi.mocked(prisma.$transaction).mock.calls[0];
    expect(updateManyMock).toBeUndefined(); // unreachable if route returned 409/guarded
    expect(res.status).toBe(409);
  });

  // CR-047
  it('pools/dispatch-emails POST: escapes HTML/XSS in category, pool name, and franchise name (CR-047)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'host-1', role: 'HOST' } as any);
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({
      id: 't1',
      name: 'Open',
      slug: 'open',
      contactEmail: 'host@example.com',
    } as any);
    vi.mocked(prisma.pool.findMany).mockResolvedValueOnce([
      {
        id: 'p1',
        name: '<b>Pool A</b>',
        category: '<img src=x onerror=alert(1)>',
        poolTeams: [
          {
            seed: 1,
            team: { franchiseName: '<script>alert(1)</script>', players: [{ email: 'p1@example.com' }] },
          },
        ],
      },
    ] as any);
    await poolsDispatchEmailsPost(
      req('http://localhost/api/tournaments/t1/pools/dispatch-emails'),
      idParams('t1')
    );
    const html = vi.mocked(sendRawEmail).mock.calls[0][0].html;
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
  });

  // CR-048
  it('pools POST: rejects non-integer or out-of-range numPools (e.g. 1.5 or 100) (CR-048)', async () => {
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'host-1', role: 'HOST' } as any);
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({
      id: 't1',
      poolGenerationCount: 0,
      teams: [{ id: 'tm1', categories: '["Open"]', createdAt: new Date() }],
    } as any);
    vi.mocked(prisma.pool.findMany).mockResolvedValueOnce([]);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        pool: { create: vi.fn().mockResolvedValue({ id: 'p-new' }) },
        poolTeam: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
        tournament: { update: vi.fn().mockResolvedValue({}) },
      })
    );
    const res = await poolsPost(
      req('http://localhost/api/tournaments/t1/pools', { body: { category: 'Open', numPools: 100 } }),
      idParams('t1')
    );
    expect(res.status).toBe(400);
  });
});

describe('QA Wave 5 Phase 2 (White-Box): Public APIs Security & Data Exposure', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(apiLimiter.limit).mockResolvedValue({ success: true } as any);
  });

  // CR-049
  it('public/checkout/finalize POST: rejects unauthenticated callers without creating ACTIVE team (CR-049)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    );
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({ id: 't1' } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({ team: { create: vi.fn().mockResolvedValue({ id: 'free-team', status: 'ACTIVE' }) } })
    );
    const res = await publicCheckoutFinalizePost(
      req('http://localhost/api/public/checkout/finalize', {
        body: { tournamentId: 't1', name: 'Freebie Team' },
      })
    );
    expect(res.status).toBe(401);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  // CR-050
  it('public/tournaments/[id] GET: omits stripeSessionId from public team projection (CR-050)', async () => {
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce({
      id: 't1',
      name: 'Open',
      matches: [],
      teams: [{ id: 'tm1', franchiseName: 'Aces', stripeSessionId: 'cs_live_secret_123', paymentStatus: 'REGISTERED' }],
      pools: [{ id: 'p-draft', isPublished: false, status: 'REFEREE_DRAFT', poolTeams: [] }],
    } as any);
    const res = await publicTournamentGet(
      req('http://localhost/api/public/tournaments/t1', { method: 'GET' }),
      idParams('t1')
    );
    const text = await res.text();
    expect(text).not.toContain('cs_live_secret_123');
    expect(text).not.toContain('REFEREE_DRAFT');
  });

  // CR-050
  it('public/tournaments/[id]/staff POST: rejects invalid email format and whitespace-only name (CR-050)', async () => {
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce({ id: 't1' } as any);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: 'u1', name: 'Existing', email: 'not-an-email' } as any);
    vi.mocked(prisma.staff.findFirst).mockResolvedValueOnce(null);
    vi.mocked(prisma.staff.create).mockResolvedValueOnce({ id: 's1' } as any);
    const res = await publicStaffPost(
      req('http://localhost/api/public/tournaments/t1/staff', {
        body: { name: '   ', email: 'not-an-email', role: 'REFEREE' },
      }),
      idParams('t1')
    );
    expect(res.status).toBe(400);
  });
});
