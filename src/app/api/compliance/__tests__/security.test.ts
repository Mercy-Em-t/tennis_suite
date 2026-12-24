import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextResponse } from 'next/server';

const mockRequireAuth = vi.fn();
const mockRequireTournamentAccess = vi.fn();

vi.mock('@/lib/auth/require-auth', () => ({
  requireAuth: (...args: any[]) => mockRequireAuth(...args),
  requireTournamentAccess: (...args: any[]) => mockRequireTournamentAccess(...args),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    match: {
      findUnique: vi.fn(),
    },
    tournament: {
      findFirst: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    staff: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  },
}));

import { prisma } from '@/lib/prisma';
import { POST as archiveAndPrunePost } from '../archive-and-prune/route';
import { GET as taxExportGet } from '../tax-export/route';
import { POST as cleanSessionsPost } from '../../operations/clean-sessions/route';
import { POST as archivePost } from '../../archive/route';
import { POST as delegatePost } from '../../matches/[matchId]/delegate/route';
import { POST as validationPost } from '../../validation/execute/route';
import { POST as publicStaffPost } from '../../public/tournaments/[id]/staff/route';

describe('Batch 5C API security hardening', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    mockRequireAuth.mockResolvedValue(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    );
    mockRequireTournamentAccess.mockResolvedValue(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    );
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('rejects unauthenticated requests with 401 across compliance, ops, archive, and delegate routes', async () => {
    const jsonReq = (body: Record<string, unknown>) =>
      new Request('http://localhost/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

    expect((await archiveAndPrunePost(jsonReq({ tournamentId: 't1' }))).status).toBe(401);
    expect(
      (await taxExportGet(new Request('http://localhost/api/compliance/tax-export?tournamentId=t1'))).status
    ).toBe(401);
    expect((await cleanSessionsPost()).status).toBe(401);
    expect((await archivePost(jsonReq({ tournamentId: 't1' }))).status).toBe(401);

    (prisma.match.findUnique as any).mockResolvedValue({
      id: 'm1',
      tournamentId: 't1',
      status: 'SCHEDULED',
    });
    expect(
      (await delegatePost(jsonReq({ umpireId: 'u1', action: 'ASSIGN' }), {
        params: Promise.resolve({ matchId: 'm1' }),
      })).status
    ).toBe(401);
  });

  it('POST /api/validation/execute returns 404 in production when ENABLE_SANDBOX is unset', async () => {
    (process.env as Record<string, string>).NODE_ENV = 'production';
    delete process.env.ENABLE_SANDBOX;

    const req = new Request('http://localhost/api/validation/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'GATE_1_DB_INTEGRITY' }),
    });

    const res = await validationPost(req);
    expect(res.status).toBe(404);
  });

  it('POST /api/public/tournaments/[id]/staff rejects ADMIN role applications with 400', async () => {
    const req = new Request('http://localhost/api/public/tournaments/tour-1/staff', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.55',
      },
      body: JSON.stringify({
        name: 'Sneaky',
        email: 'sneaky@example.com',
        role: 'ADMIN',
      }),
    });

    const res = await publicStaffPost(req, { params: Promise.resolve({ id: 'tour-1' }) });
    expect(res.status).toBe(400);
    expect(prisma.staff.create).not.toHaveBeenCalled();
  });
});
