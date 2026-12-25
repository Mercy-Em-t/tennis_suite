import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextResponse } from 'next/server';
import { POST } from '../route';
import { prisma } from '@/lib/prisma';
import { checkoutLimiter } from '@/lib/rate-limit';
import { requireAuth } from '@/lib/auth/require-auth';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tournament: { findFirst: vi.fn() },
    transaction: { create: vi.fn() },
  },
}));

vi.mock('@/lib/auth/require-auth', () => ({
  requireAuth: vi.fn(),
}));

vi.mock('@/lib/rate-limit', () => ({
  checkoutLimiter: { limit: vi.fn() },
  getIpIdentifier: vi.fn(() => '127.0.0.1'),
}));

const makeReq = (body: unknown) =>
  new Request('http://localhost/api/payments/mpesa/stkpush', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('POST /api/payments/mpesa/stkpush (validated gateway initiation)', () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...origEnv };
    vi.mocked(checkoutLimiter.limit).mockResolvedValue({ success: true } as any);
    vi.mocked(requireAuth).mockResolvedValue({ id: 'user_1', role: 'PLAYER' });
  });

  afterEach(() => {
    process.env = origEnv;
    vi.unstubAllGlobals();
  });

  it('returns 401 when request is unauthenticated', async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    );
    const res = await POST(
      makeReq({ phoneNumber: '254712345678', tournamentId: 't1', name: 'Aces' })
    );
    expect(res.status).toBe(401);
    expect(prisma.transaction.create).not.toHaveBeenCalled();
  });

  it('returns 503 when GATEWAY_API_KEY is unset', async () => {
    delete process.env.GATEWAY_API_KEY;
    const res = await POST(
      makeReq({ phoneNumber: '254712345678', amount: 1500, tournamentId: 't1', name: 'Aces' })
    );
    expect(res.status).toBe(503);
  });

  it('returns 400 on invalid input payload', async () => {
    process.env.GATEWAY_API_KEY = 'gw-key';
    const res = await POST(
      makeReq({ phoneNumber: '123', amount: -5, tournamentId: '', name: '' })
    );
    expect(res.status).toBe(400);
    expect(prisma.transaction.create).not.toHaveBeenCalled();
  });

  it('returns 404 when tournament does not exist', async () => {
    process.env.GATEWAY_API_KEY = 'gw-key';
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce(null);
    const res = await POST(
      makeReq({ phoneNumber: '254712345678', tournamentId: 'missing-slug', name: 'Aces' })
    );
    expect(res.status).toBe(404);
    expect(prisma.transaction.create).not.toHaveBeenCalled();
  });

  it('derives authoritative fee server-side and generates 12-char alphanumeric sourceReference', async () => {
    process.env.GATEWAY_API_KEY = 'gw-key';
    process.env.NEXT_PUBLIC_APP_URL = 'https://sports.tmsavannah.com';

    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce({
      id: 'canon_t1',
      name: 'Savannah Open',
      registrationFee: 1500,
    } as any);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        MerchantRequestID: 'mr_1',
        CheckoutRequestID: 'cr_1',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.mocked(prisma.transaction.create).mockResolvedValue({ id: 'tx_99' } as any);

    const res = await POST(
      makeReq({
        phoneNumber: '254712345678',
        amount: 1, // tampered client amount MUST be ignored
        tournamentId: 'savannah-open',
        name: 'Ace Squad!',
        categories: ['Open'],
        email: 'player@example.com',
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ success: true, checkoutRequestId: 'cr_1', transactionId: 'tx_99' });

    const sentPayload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sentPayload.amount).toBe(1500);
    expect(sentPayload.source_reference).toMatch(/^[A-F0-9]{12}$/);

    expect(prisma.transaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        amount: 1500,
        tournamentId: 'canon_t1',
        teamName: 'Ace Squad!',
        sourceReference: sentPayload.source_reference,
      }),
    });
  });
});
