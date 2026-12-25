import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    lead: { create: vi.fn() },
    partnerPayout: { findMany: vi.fn() },
    rainmakerFee: { findMany: vi.fn() },
    ledgerEntry: { findMany: vi.fn() },
    user: { update: vi.fn() },
    auditLog: { create: vi.fn() },
    court: { findMany: vi.fn() },
    match: { findMany: vi.fn() },
  },
}));

vi.mock('@/lib/auth/require-auth', () => ({
  requireAuth: vi.fn(),
  requireTournamentAccess: vi.fn(),
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({ set: vi.fn(), get: vi.fn() })),
}));

import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { GET as financeGet } from '@/app/api/finance/route';
import { POST as leadsPost } from '@/app/api/leads/route';
import { POST as userDeletePost } from '@/app/api/user/delete/route';
import { GET as complianceIsolationGet } from '@/app/api/compliance/isolation-scan/route';
import { GET as complianceLedgerGet } from '@/app/api/compliance/ledger-verify/route';
import { GET as opsDiagnosticsGet } from '@/app/api/operations/diagnostics/route';

/**
 * Wave 4 Phase 1 — Black-Box QA Test Suite (Remaining Backend APIs)
 * Techniques: EP, BVA, Edge Cases (auth gating, missing params, bad confirmation, invalid lead inputs).
 */

const jsonPost = (url: string, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('QA Wave 4 Phase 1 (Black-Box): Auth & Input Boundaries', () => {
  beforeEach(() => vi.resetAllMocks());

  it('rejects unauthenticated requests (401) across finance, compliance, diagnostics, and user/delete', async () => {
    vi.mocked(requireAuth).mockResolvedValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));

    expect((await financeGet(new Request('http://localhost/api/finance?tournamentId=t1'))).status).toBe(401);
    expect((await complianceIsolationGet(new Request('http://localhost/api/compliance/isolation-scan?tournamentId=t1'))).status).toBe(401);
    expect((await complianceLedgerGet(new Request('http://localhost/api/compliance/ledger-verify?tournamentId=t1'))).status).toBe(401);
    expect((await opsDiagnosticsGet(new Request('http://localhost/api/operations/diagnostics?tournamentId=t1'))).status).toBe(401);
    expect((await userDeletePost(jsonPost('http://localhost/api/user/delete', { confirmation: 'DELETE' }))).status).toBe(401);
  });

  it('returns 400 when tournamentId query param is missing', async () => {
    vi.mocked(requireAuth).mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as any);

    expect((await financeGet(new Request('http://localhost/api/finance'))).status).toBe(400);
    expect((await complianceIsolationGet(new Request('http://localhost/api/compliance/isolation-scan'))).status).toBe(400);
    expect((await complianceLedgerGet(new Request('http://localhost/api/compliance/ledger-verify'))).status).toBe(400);
    expect((await opsDiagnosticsGet(new Request('http://localhost/api/operations/diagnostics'))).status).toBe(400);
  });

  it('user/delete rejects wrong/lowercase/whitespace confirmation strings with 400', async () => {
    vi.mocked(requireAuth).mockResolvedValue({ id: 'u1', role: 'PLAYER' } as any);

    for (const bad of ['', 'delete', 'DELETE ', 'CONFIRM', null, 123]) {
      const res = await userDeletePost(jsonPost('http://localhost/api/user/delete', { confirmation: bad }));
      expect(res.status, `confirmation=${JSON.stringify(bad)} must return 400`).toBe(400);
    }
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('compliance/isolation-scan detects cross-tenant match leakage and returns SECURE when clean', async () => {
    vi.mocked(requireAuth).mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as any);

    vi.mocked(prisma.match.findMany).mockResolvedValueOnce([
      { id: 'm1', teamA: { id: 'ta', tournamentId: 't1' }, teamB: { id: 'tb', tournamentId: 't1' } },
    ] as any);
    const clean = await (await complianceIsolationGet(new Request('http://localhost/api/compliance/isolation-scan?tournamentId=t1'))).json();
    expect(clean.status).toBe('SECURE');
    expect(clean.leakageViolations).toEqual([]);

    vi.mocked(prisma.match.findMany).mockResolvedValueOnce([
      { id: 'm2', teamA: { id: 'ta', tournamentId: 't1' }, teamB: { id: 'tb', tournamentId: 't-OTHER' } },
    ] as any);
    const leaked = await (await complianceIsolationGet(new Request('http://localhost/api/compliance/isolation-scan?tournamentId=t1'))).json();
    expect(leaked.status).toBe('LEAKAGE_DETECTED');
    expect(leaked.leakageViolations).toHaveLength(1);
  });

  it('compliance/ledger-verify detects imbalanced gross != platformFee + hostPayout', async () => {
    vi.mocked(requireAuth).mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as any);
    vi.mocked(requireTournamentAccess).mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as any);
    vi.mocked(prisma.ledgerEntry.findMany).mockResolvedValueOnce([
      { id: 'le1', grossAmount: 1000, platformFee: 50, hostPayout: 900, team: { franchiseName: 'Drift Team' } },
    ] as any);
    const res = await (await complianceLedgerGet(new Request('http://localhost/api/compliance/ledger-verify?tournamentId=t1'))).json();
    expect(res.status).toBe('CRITICAL_AUDIT_FLAG');
    expect(res.violations).toHaveLength(1);
  });

  // CR-039
  it('POST /api/leads rejects invalid email and missing service with 400 (CR-039)', async () => {
    const res = await leadsPost(jsonPost('http://localhost/api/leads', { email: 'not-an-email', name: 'X', service: '' }));
    expect(res.status).toBe(400);
    expect(prisma.lead.create).not.toHaveBeenCalled();
  });
});
