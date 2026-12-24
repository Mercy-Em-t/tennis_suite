import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';
import { requireTournamentAccess } from '../require-auth';
import { prisma } from '@/lib/prisma';
import * as authLib from '@/lib/auth';

const mockCookies = { get: vi.fn() };
vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => mockCookies),
}));

vi.mock('@/lib/auth', () => ({
  verifyToken: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tournament: { findFirst: vi.fn() },
    staff: { findFirst: vi.fn() },
  },
}));

describe('requireTournamentAccess (cross-host IDOR protection)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCookies.get.mockReturnValue({ value: 'valid-jwt' });
  });

  it('allows global ADMIN access to any tournament without ownership lookup', async () => {
    vi.mocked(authLib.verifyToken).mockResolvedValue({ sub: 'admin_1', roles: ['ADMIN'] } as any);

    const res = await requireTournamentAccess('tourney_other');
    expect(res).not.toBeInstanceOf(NextResponse);
    expect(res).toMatchObject({ id: 'admin_1', role: 'ADMIN' });
    expect(prisma.tournament.findFirst).not.toHaveBeenCalled();
  });

  it('allows owning HOST access to their own tournament', async () => {
    vi.mocked(authLib.verifyToken).mockResolvedValue({ sub: 'host_1', roles: ['HOST'] } as any);
    vi.mocked(prisma.tournament.findFirst).mockResolvedValue({ id: 'tourney_1' } as any);

    const res = await requireTournamentAccess('tourney_1');
    expect(res).not.toBeInstanceOf(NextResponse);
    expect(res).toMatchObject({ id: 'host_1', role: 'HOST' });
  });

  it('rejects non-owning HOST with 403 when they are not approved staff', async () => {
    vi.mocked(authLib.verifyToken).mockResolvedValue({ sub: 'host_2', roles: ['HOST'] } as any);
    vi.mocked(prisma.tournament.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.staff.findFirst).mockResolvedValue(null);

    const res = await requireTournamentAccess('tourney_1');
    expect(res).toBeInstanceOf(NextResponse);
    expect((res as NextResponse).status).toBe(403);
  });

  it('allows APPROVED REFEREE staff and rejects PENDING/unassigned staff', async () => {
    vi.mocked(authLib.verifyToken).mockResolvedValue({ sub: 'ref_1', roles: ['REFEREE'] } as any);
    vi.mocked(prisma.staff.findFirst).mockResolvedValueOnce({ role: 'REFEREE' } as any);

    const allowed = await requireTournamentAccess('tourney_1', ['REFEREE']);
    expect(allowed).not.toBeInstanceOf(NextResponse);
    expect(allowed).toMatchObject({ id: 'ref_1', staffRole: 'REFEREE' });

    vi.mocked(prisma.staff.findFirst).mockResolvedValueOnce(null);
    const denied = await requireTournamentAccess('tourney_1', ['REFEREE']);
    expect(denied).toBeInstanceOf(NextResponse);
    expect((denied as NextResponse).status).toBe(403);
  });
});
