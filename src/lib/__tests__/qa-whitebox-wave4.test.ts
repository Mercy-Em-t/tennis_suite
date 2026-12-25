import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextResponse } from 'next/server';

/**
 * Wave 4 Phase 2 — White-Box QA Test Suite (Remaining Backend APIs)
 * Covers cross-tenant IDOR, missing RBAC, runtime auth-shape crashes, path traversal,
 * PII/passwordHash leaks, incomplete GDPR erasure, and connection-pool anti-patterns.
 * Genuine defects preserved as `it.fails(...)` with `// CR-032+`.
 */

const mockDirectorPrisma = vi.hoisted(() => {
  const client: any = {
    tournament: { update: vi.fn(), findUnique: vi.fn() },
    match: { update: vi.fn(), updateMany: vi.fn(), findUnique: vi.fn(), findMany: vi.fn() },
    team: { update: vi.fn() },
    partnerPayout: { update: vi.fn() },
    court: { update: vi.fn() },
    auditLog: { create: vi.fn(), findFirst: vi.fn() },
    $transaction: vi.fn(async (fn: any) => fn(client)),
    $disconnect: vi.fn().mockResolvedValue(undefined),
  };
  return client;
});

vi.mock('@prisma/client', () => {
  class MockPrismaClient {
    tournament = mockDirectorPrisma.tournament;
    match = mockDirectorPrisma.match;
    team = mockDirectorPrisma.team;
    partnerPayout = mockDirectorPrisma.partnerPayout;
    court = mockDirectorPrisma.court;
    auditLog = mockDirectorPrisma.auditLog;
    $transaction = mockDirectorPrisma.$transaction;
    $disconnect = mockDirectorPrisma.$disconnect;
  }
  return { PrismaClient: MockPrismaClient };
});

vi.mock('fs/promises', () => ({
  default: {
    mkdir: vi.fn().mockResolvedValue(undefined),
    writeFile: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    partnerPayout: { findMany: vi.fn(), updateMany: vi.fn() },
    rainmakerFee: { findMany: vi.fn() },
    ledgerEntry: { findMany: vi.fn() },
    match: { findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    auditLog: { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
    incidentReport: { create: vi.fn() },
    staff: { findFirst: vi.fn() },
    user: { findUnique: vi.fn(), update: vi.fn() },
    tournament: { findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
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

vi.mock('@/lib/engine/match-buffer', () => ({
  getLiveScoreState: vi.fn().mockResolvedValue(null),
  saveLiveScoreState: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/monitor/EmergencyInterventionService', () => ({
  emergencyIntervention: {
    hotSwapStream: vi.fn(),
    forceConnectionReset: vi.fn(),
  },
}));

vi.mock('@/lib/eventEmitter', () => ({
  matchEventEmitter: { emit: vi.fn() },
}));

vi.mock('@/lib/external/twilio', () => ({
  dispatchEmergencySMS: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/external/fcm', () => ({
  pushEmergencyNotification: vi.fn().mockResolvedValue(undefined),
}));

import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { cookies } from 'next/headers';
import { emergencyIntervention } from '@/lib/monitor/EmergencyInterventionService';

import { GET as financeGet } from '@/app/api/finance/route';
import { GET as ledgerVerifyGet } from '@/app/api/compliance/ledger-verify/route';
import { POST as disputesPost } from '@/app/api/disputes/route';
import { POST as incidentsPost } from '@/app/api/incidents/route';
import { POST as legacyMatchScorePost } from '@/app/api/match/score/route';
import { POST as legacyMatchUndoPost } from '@/app/api/match/undo/route';
import { POST as archiveMatchScorePost } from '@/app/api/archive/match/score/route';
import { POST as archivePost } from '@/app/api/archive/route';
import { POST as directorPayoutsPost } from '@/app/api/director/payouts/route';
import { POST as directorKillswitchPost } from '@/app/api/director/killswitch/route';
import { POST as shiftHandoverPost } from '@/app/api/operations/shift-handover/route';
import { POST as userDeletePost } from '@/app/api/user/delete/route';
import { POST as monitorIntervenePost } from '@/app/api/monitor/intervene/route';

const req = (url: string, opts: { method?: string; body?: unknown; cookie?: string } = {}) => {
  const headers: Record<string, string> = {};
  if (opts.cookie) headers.cookie = `auth_token=${opts.cookie}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  return new Request(url, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
};

describe('QA Wave 4 Phase 2 (White-Box): Cross-Tenant IDOR, Auth, Crashes & Leaks', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockDirectorPrisma.$transaction.mockImplementation(async (fn: any) => fn(mockDirectorPrisma));
    mockDirectorPrisma.$disconnect.mockResolvedValue(undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  // CR-032
  it('finance GET: denies non-owning HOST from reading another tournament ledger (CR-032)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'host-b', role: 'HOST' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    const res = await financeGet(req('http://localhost/api/finance?tournamentId=t-victim'));
    expect(res.status).toBe(403);
    expect(prisma.ledgerEntry.findMany).not.toHaveBeenCalled();
  });

  // CR-032
  it('compliance/ledger-verify GET: denies non-owning HOST from reading another tournament revenue (CR-032)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'host-b', role: 'HOST' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    const res = await ledgerVerifyGet(req('http://localhost/api/compliance/ledger-verify?tournamentId=t-victim'));
    expect(res.status).toBe(403);
    expect(prisma.ledgerEntry.findMany).not.toHaveBeenCalled();
  });

  // CR-033
  it('disputes POST: denies cross-tournament REFEREE from pausing another tournament match (CR-033)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'ref-b', role: 'REFEREE' } as any);
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({ id: 'm-in-t-a', tournamentId: 't-a' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    const res = await disputesPost(
      req('http://localhost/api/disputes', {
        method: 'POST',
        body: { matchId: 'm-in-t-a', action: 'MATCH_PAUSED', details: 'hijack' },
      })
    );
    expect(res.status).toBe(403);
    expect(prisma.match.update).not.toHaveBeenCalled();
  });

  // CR-033
  it('incidents POST: denies cross-tournament REFEREE from logging incident on foreign match (CR-033)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'ref-b', role: 'REFEREE' } as any);
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({ tournamentId: 't-a' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    const res = await incidentsPost(
      req('http://localhost/api/incidents', {
        method: 'POST',
        body: { matchId: 'm-in-t-a', reportedBy: 'ref-b', incidentType: 'DISPUTE', description: 'spoof' },
      })
    );
    expect(res.status).toBe(403);
    expect(prisma.incidentReport.create).not.toHaveBeenCalled();
  });

  // CR-034
  it('match/score POST: denies plain PLAYER role from scoring arbitrary match (CR-034)', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'random-player', roles: ['PLAYER'] } as any);
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({
      id: 'm1',
      tournamentId: 't1',
      teamAId: 'a',
      teamBId: 'b',
      umpireId: 'other-user',
      scoreState: '{}',
      status: 'IN_PROGRESS',
    } as any);
    vi.mocked(prisma.staff.findFirst).mockResolvedValueOnce(null);
    const res = await legacyMatchScorePost(
      req('http://localhost/api/match/score', {
        method: 'POST',
        cookie: 'player-tok',
        body: { matchId: 'm1', scoringTeam: 'A' },
      })
    );
    expect(res.status).toBe(403);
  });

  // CR-034
  it('match/undo POST: denies plain PLAYER role from reverting completed match (CR-034)', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({ sub: 'random-player', roles: ['PLAYER'] } as any);
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({
      id: 'm1',
      tournamentId: 't1',
      umpireId: 'other-user',
      status: 'COMPLETED',
      winnerId: 'a',
      scoreState: '{"pointsA":"40","pointsB":"0"}',
    } as any);
    vi.mocked(prisma.staff.findFirst).mockResolvedValueOnce(null);
    const res = await legacyMatchUndoPost(
      req('http://localhost/api/match/undo', {
        method: 'POST',
        cookie: 'player-tok',
        body: { matchId: 'm1' },
      })
    );
    expect(res.status).toBe(403);
    expect(prisma.match.update).not.toHaveBeenCalled();
  });

  // CR-035
  it('archive/match/score POST: reads authResult.{id,role} instead of crashing on undefined .user (CR-035)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' } as any);
    vi.mocked(prisma.match.findUnique).mockResolvedValueOnce({
      id: 'm1',
      tournamentId: 't1',
      status: 'IN_PROGRESS',
      scoreState: '{}',
      teamA: {},
      teamB: {},
    } as any);
    vi.mocked(prisma.match.update).mockResolvedValueOnce({ id: 'm1' } as any);
    const res = await archiveMatchScorePost(
      req('http://localhost/api/archive/match/score', {
        method: 'POST',
        body: { matchId: 'm1', scoringTeam: 'A' },
      })
    );
    expect(res.status).toBe(200);
  });

  // CR-036
  it('archive POST: rejects path traversal in tournamentId before writing file (CR-036)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' } as any);
    const res = await archivePost(
      req('http://localhost/api/archive', {
        method: 'POST',
        body: { tournamentId: '../../traversal-probe' },
      })
    );
    expect(res.status).toBe(400);
  });

  // CR-037
  it('director/payouts POST: rejects marking partnerPayout belonging to another tournament (CR-037)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'dir-b', role: 'DIRECTOR' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValueOnce({ id: 'dir-b', role: 'DIRECTOR' } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) => fn(prisma));
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({ id: 't-b', currentStage: 'FINALS' } as any);
    vi.mocked(prisma.partnerPayout.updateMany).mockResolvedValueOnce({ count: 0 } as any);
    const res = await directorPayoutsPost(
      req('http://localhost/api/director/payouts', {
        method: 'POST',
        body: { tournamentId: 't-b', payoutData: [{ id: 'payout-in-t-a' }], reason: 'cross-tenant' },
      })
    );
    expect(res.status).toBe(403);
  });

  // CR-037
  it('director/killswitch POST: rejects unknown action instead of silently resuming tournament (CR-037)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'dir-1', role: 'DIRECTOR' } as any);
    const res = await directorKillswitchPost(
      req('http://localhost/api/director/killswitch', {
        method: 'POST',
        body: { tournamentId: 't1', action: 'BOGUS', reason: 'typo' },
      })
    );
    expect(res.status).toBe(400);
  });

  // CR-038
  it('operations/shift-handover POST: does NOT leak passwordHash in activeDirector response (CR-038)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' } as any);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: 'dir-2',
      name: 'New Dir',
      email: 'dir2@example.com',
      role: 'DIRECTOR',
    } as any);
    const res = await shiftHandoverPost(
      req('http://localhost/api/operations/shift-handover', {
        method: 'POST',
        body: { currentDirectorId: 'dir-1', newDirectorId: 'dir-2' },
      })
    );
    const body = await res.text();
    expect(body).not.toContain('passwordHash');
    expect(vi.mocked(prisma.user.findUnique).mock.calls[0][0]).toMatchObject({
      select: { id: true, name: true, email: true, role: true },
    });
  });

  // CR-040
  it('user/delete POST: clears PII fields (avatarUrl, socialHandle, emergencyContact) atomically (CR-040)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'u1', role: 'PLAYER' } as any);
    vi.mocked(cookies).mockResolvedValueOnce({ set: vi.fn() } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) => fn(prisma));
    vi.mocked(prisma.user.update).mockResolvedValueOnce({ id: 'u1' } as any);
    vi.mocked(prisma.auditLog.create).mockResolvedValueOnce({ id: 'al-1' } as any);
    await userDeletePost(req('http://localhost/api/user/delete', { method: 'POST', body: { confirmation: 'DELETE' } }));
    const updateData = vi.mocked(prisma.user.update).mock.calls[0][0].data;
    expect(updateData).toMatchObject({
      avatarUrl: null,
      socialHandle: null,
      emergencyContact: null,
      availability: '{}',
      badges: '[]',
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  // CR-041
  it('monitor/intervene POST: attributes intervention to authenticated user id instead of "Unknown Admin" (CR-041)', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: 'admin-42', role: 'ADMIN' } as any);
    await monitorIntervenePost(
      req('http://localhost/api/monitor/intervene', {
        method: 'POST',
        body: { action: 'RESET_CONN', clientId: 'client-1' },
      })
    );
    expect(vi.mocked(emergencyIntervention.forceConnectionReset).mock.calls[0][1]).toBe('ADMIN:admin-42');
  });
});
