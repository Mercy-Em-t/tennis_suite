import { describe, it, expect, vi, beforeEach } from 'vitest';
import { signToken } from '@/lib/auth';

const cookieStoreMock = {
  get: vi.fn(),
  set: vi.fn(),
};

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => cookieStoreMock),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    tournament: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    staff: {
      findFirst: vi.fn(),
    },
  },
}));

vi.mock('@/lib/mail/dispatch', () => ({
  sendTemplateEmail: vi.fn(async () => ({ success: true })),
}));

import { prisma } from '@/lib/prisma';
import { POST as guestRegisterPost } from '../guest-register/route';
import { POST as tokenSwapPost } from '../token-swap/route';

describe('auth API security hardening', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('guest-register returns 409 and never issues a cookie for an existing account', async () => {
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 'existing-admin-1',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    const req = new Request('http://localhost/api/auth/guest-register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '198.51.100.1',
      },
      body: JSON.stringify({
        name: 'Attacker',
        email: 'ADMIN@example.com',
      }),
    });

    const res = await guestRegisterPost(req);
    expect(res.status).toBe(409);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'admin@example.com' },
    });
    expect(cookieStoreMock.set).not.toHaveBeenCalled();
  });

  it('token-swap denies unapproved staff and enforces status: APPROVED', async () => {
    const token = await signToken({
      sub: 'user-1',
      roles: ['PLAYER'],
      context: {
        activeRole: 'PLAYER',
        organizationId: null,
        activeTournamentId: 'tour-1',
        assignedCourtId: null,
      },
    });
    cookieStoreMock.get.mockReturnValue({ value: token });
    (prisma.staff.findFirst as any).mockResolvedValue(null);

    const req = new Request('http://localhost/api/auth/token-swap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetRole: 'REFEREE' }),
    });

    const res = await tokenSwapPost(req);
    expect(res.status).toBe(403);
    expect(prisma.staff.findFirst).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        role: 'REFEREE',
        status: 'APPROVED',
        tournamentId: 'tour-1',
      },
    });
    expect(cookieStoreMock.set).not.toHaveBeenCalled();
  });
});
