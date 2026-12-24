import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST } from '../route';
import { prisma } from '@/lib/prisma';
import { checkoutLimiter } from '@/lib/rate-limit';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    transaction: { create: vi.fn() },
  },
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
  });

  afterEach(() => {
    process.env = origEnv;
    vi.unstubAllGlobals();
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

  it('initiates STK Push via gateway and records pending Transaction', async () => {
    process.env.GATEWAY_API_KEY = 'gw-key';
    process.env.NEXT_PUBLIC_APP_URL = 'https://sports.tmsavannah.com';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          MerchantRequestID: 'mr_1',
          CheckoutRequestID: 'cr_1',
        }),
      })
    );
    vi.mocked(prisma.transaction.create).mockResolvedValue({ id: 'tx_99' } as any);

    const res = await POST(
      makeReq({
        phoneNumber: '254712345678',
        amount: 1500,
        tournamentId: 't1',
        name: 'Ace Squad',
        categories: ['Open'],
        email: 'player@example.com',
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ success: true, checkoutRequestId: 'cr_1', transactionId: 'tx_99' });
    expect(prisma.transaction.create).toHaveBeenCalledTimes(1);
  });
});
