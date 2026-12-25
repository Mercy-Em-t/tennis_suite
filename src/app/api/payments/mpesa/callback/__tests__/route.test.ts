import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '../route';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    transaction: { findFirst: vi.fn(), updateMany: vi.fn() },
    team: { create: vi.fn() },
    ledgerEntry: { create: vi.fn() },
    tournament: { findUnique: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock('@/lib/mail/dispatch', () => ({
  sendTemplateEmail: vi.fn().mockResolvedValue({ success: true }),
}));

const makeReq = (body: unknown, authHeader?: string) =>
  new Request('http://localhost/api/payments/mpesa/callback', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(authHeader ? { authorization: authHeader } : {}),
    },
    body: JSON.stringify(body),
  });

describe('POST /api/payments/mpesa/callback (Decision D6)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GATEWAY_WEBHOOK_SECRET = 'test-webhook-secret';
  });

  it('rejects requests with missing or invalid webhook secret', async () => {
    const res = await POST(
      makeReq({ gateway_transaction_id: 'gw1', status: 'COMPLETED', source_reference: 'A1B2C3D4E5F6' })
    );
    expect(res.status).toBe(401);
  });

  it('atomically creates REGISTERED Team rows and balanced LedgerEntry records on COMPLETED using exact sourceReference match', async () => {
    vi.mocked(prisma.transaction.findFirst).mockResolvedValue({
      id: 'tx_1',
      amount: 1001,
      status: 'PENDING',
      tournamentId: 'tourney_1',
      teamName: 'Ace Squad',
      sourceReference: 'A1B2C3D4E5F6',
      categories: JSON.stringify({ list: ['Singles', 'Doubles'], email: 'a@b.com' }),
    } as any);

    const tx = {
      transaction: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      team: {
        create: vi
          .fn()
          .mockResolvedValueOnce({ id: 'team_1' })
          .mockResolvedValueOnce({ id: 'team_2' }),
      },
      ledgerEntry: { create: vi.fn().mockResolvedValue({}) },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (cb: any) => cb(tx));
    vi.mocked(prisma.tournament.findUnique).mockResolvedValue({
      id: 'tourney_1',
      name: 'Savannah Open',
    } as any);

    const res = await POST(
      makeReq(
        {
          gateway_transaction_id: 'gw_1',
          status: 'COMPLETED',
          mpesa_receipt: 'SHG123',
          source_reference: 'A1B2C3D4E5F6',
        },
        'Bearer test-webhook-secret'
      )
    );

    expect(res.status).toBe(200);
    expect(prisma.transaction.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [
          { sourceReference: 'A1B2C3D4E5F6' },
          { checkoutRequestId: 'A1B2C3D4E5F6' },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
    expect(tx.team.create).toHaveBeenCalledTimes(2);
    expect(tx.team.create.mock.calls[0][0].data.franchiseName).toBe('Ace Squad');
    expect(tx.team.create.mock.calls[0][0].data.paymentStatus).toBe('REGISTERED');
    expect(tx.team.create.mock.calls[1][0].data.paymentStatus).toBe('REGISTERED');
    expect(tx.ledgerEntry.create).toHaveBeenCalledTimes(2);

    const ledger1 = tx.ledgerEntry.create.mock.calls[0][0].data;
    const ledger2 = tx.ledgerEntry.create.mock.calls[1][0].data;
    expect(ledger1.grossAmount + ledger2.grossAmount).toBe(1001);
    expect(ledger1.platformFee + ledger1.hostPayout).toBe(ledger1.grossAmount);
    expect(ledger2.platformFee + ledger2.hostPayout).toBe(ledger2.grossAmount);
  });

  it('is idempotent on replayed COMPLETED callback (creates zero duplicate teams or ledgers)', async () => {
    vi.mocked(prisma.transaction.findFirst).mockResolvedValue({
      id: 'tx_1',
      amount: 500,
      status: 'COMPLETED',
      tournamentId: 'tourney_1',
      teamName: 'Ace Squad',
      sourceReference: 'A1B2C3D4E5F6',
      categories: JSON.stringify({ list: ['Singles'] }),
    } as any);

    const tx = {
      transaction: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
      team: { create: vi.fn() },
      ledgerEntry: { create: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (cb: any) => cb(tx));

    const res = await POST(
      makeReq(
        {
          gateway_transaction_id: 'gw_1',
          status: 'COMPLETED',
          mpesa_receipt: 'SHG123',
          source_reference: 'A1B2C3D4E5F6',
        },
        'Bearer test-webhook-secret'
      )
    );

    expect(res.status).toBe(200);
    expect(tx.team.create).not.toHaveBeenCalled();
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
  });
});
