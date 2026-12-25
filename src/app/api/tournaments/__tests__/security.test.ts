import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';

const mockRequireTournamentAccess = vi.fn();
const mockRequireAuth = vi.fn();
vi.mock('@/lib/auth/require-auth', () => ({
  requireTournamentAccess: (...args: any[]) => mockRequireTournamentAccess(...args),
  requireAuth: (...args: any[]) => mockRequireAuth(...args),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tournament: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    team: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

vi.mock('@/lib/slug', () => ({
  generateUniqueSlug: vi.fn(async () => 'updated-slug'),
}));

import { prisma } from '@/lib/prisma';
import { POST as dispatchPost } from '../[id]/dispatch/route';
import { POST as forfeitPost } from '../[id]/matches/[matchId]/forfeit/route';
import { POST as overridePost } from '../[id]/matches/[matchId]/override/route';
import { DELETE as deletePool } from '../[id]/pools/[poolId]/route';
import { POST as addPoolPost } from '../[id]/pools/add/route';
import { POST as draftBracketPost } from '../[id]/bracket/draft/route';
import { PATCH as patchTournament } from '../[id]/route';
import { POST as checkoutPost } from '../[id]/checkout/route';

describe('tournament API security hardening (Batch 5B)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    mockRequireTournamentAccess.mockResolvedValue(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    );
    mockRequireAuth.mockResolvedValue({ id: 'player-1', role: 'PLAYER' });
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('rejects unauthenticated requests with 401 on protected mutation routes', async () => {
    const idParams = Promise.resolve({ id: 'tour-1' });
    const matchParams = Promise.resolve({ id: 'tour-1', matchId: 'match-1' });
    const poolParams = Promise.resolve({ id: 'tour-1', poolId: 'pool-1' });

    const req = () =>
      new Request('http://localhost/api/tournaments/tour-1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

    expect((await dispatchPost(req(), { params: idParams })).status).toBe(401);
    expect((await forfeitPost(req(), { params: matchParams })).status).toBe(401);
    expect((await overridePost(req(), { params: matchParams })).status).toBe(401);
    expect((await deletePool(req(), { params: poolParams })).status).toBe(401);
    expect((await addPoolPost(req(), { params: idParams })).status).toBe(401);
    expect((await draftBracketPost(req(), { params: idParams })).status).toBe(401);
  });

  it('PATCH /api/tournaments/[id] strips protected fields like hostId and clubId', async () => {
    const hostToken = await signToken({
      sub: 'host-1',
      roles: ['HOST'],
      context: {
        activeRole: 'HOST',
        organizationId: null,
        activeTournamentId: null,
        assignedCourtId: null,
      },
    });

    (prisma.tournament.findFirst as any).mockResolvedValue({
      id: 'tour-1',
      name: 'Old Name',
      slug: 'old-name',
      lifecyclePhase: 'PRE_TOURNAMENT',
      hostId: 'host-1',
    });
    (prisma.tournament.update as any).mockResolvedValue({ id: 'tour-1', name: 'New Name' });

    const req = new Request('http://localhost/api/tournaments/tour-1', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        cookie: `auth_token=${hostToken}`,
      },
      body: JSON.stringify({
        name: 'New Name',
        location: 'Nairobi',
        hostId: 'attacker-id',
        clubId: 'evil-club',
        poolGenerationCount: 999,
      }),
    });

    const res = await patchTournament(req, { params: Promise.resolve({ id: 'tour-1' }) });
    expect(res.status).toBe(200);

    const updateCall = (prisma.tournament.update as any).mock.calls[0][0];
    expect(updateCall.data).toMatchObject({
      name: 'New Name',
      location: 'Nairobi',
      slug: 'updated-slug',
    });
    expect(updateCall.data).not.toHaveProperty('hostId');
    expect(updateCall.data).not.toHaveProperty('clubId');
    expect(updateCall.data).not.toHaveProperty('poolGenerationCount');
  });

  it('POST /api/tournaments/[id]/checkout fails closed with 503 in production when Stripe key unset', async () => {
    delete process.env.STRIPE_SECRET_KEY;
    (process.env as Record<string, string>).NODE_ENV = 'production';

    (prisma.tournament.findUnique as any).mockResolvedValue({
      id: 'tour-1',
      name: 'Open',
      registrationFee: 50,
    });
    (prisma.team.findUnique as any).mockResolvedValue({
      id: 'team-1',
      tournamentId: 'tour-1',
      franchiseName: 'Alpha',
      paymentStatus: 'PENDING_PAYMENT',
      players: [{ id: 'player-1' }],
    });

    const req = new Request('http://localhost/api/tournaments/tour-1/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teamId: 'team-1' }),
    });

    const res = await checkoutPost(req, { params: Promise.resolve({ id: 'tour-1' }) });
    expect(res.status).toBe(503);
  });
});
