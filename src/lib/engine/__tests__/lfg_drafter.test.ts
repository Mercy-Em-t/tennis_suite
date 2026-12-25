import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateBlindDraw } from '../lfg_drafter';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/prisma', () => {
  const freeAgent = {
    findMany: vi.fn(),
    updateMany: vi.fn().mockResolvedValue({ count: 2 }),
  };
  const mockPrisma = {
    freeAgent,
    $transaction: vi.fn(async (cb: any) => cb(mockPrisma)),
  };
  return { prisma: mockPrisma };
});

describe('LFG Drafter Engine (Pillar 30)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('pairs highest and lowest seeds when skill gap is within threshold', async () => {
    const now = new Date();
    vi.mocked(prisma.freeAgent.findMany).mockResolvedValue([
      { id: '1', skillLevel: 10.0, status: 'AVAILABLE', createdAt: now },
      { id: '2', skillLevel: 9.1, status: 'AVAILABLE', createdAt: now },
      { id: '3', skillLevel: 9.6, status: 'AVAILABLE', createdAt: now },
      { id: '4', skillLevel: 9.2, status: 'AVAILABLE', createdAt: now },
    ] as any);

    const result = await generateBlindDraw('tourney_1');

    expect(result.pairings).toBeDefined();
    expect(result.pairings).toHaveLength(2);
    expect(result.pairings?.[0].player1.skillLevel).toBe(10.0);
    expect(result.pairings?.[0].player2.skillLevel).toBe(9.1);
    expect(result.pairings?.[1].player1.skillLevel).toBe(9.6);
    expect(result.pairings?.[1].player2.skillLevel).toBe(9.2);
    expect(result.unmatched).toHaveLength(0);
    expect(prisma.freeAgent.updateMany).toHaveBeenCalledTimes(2);
  });

  it('rejects extreme skill mismatches and handles missing createdAt safely', async () => {
    vi.mocked(prisma.freeAgent.findMany).mockResolvedValue([
      { id: '1', skillLevel: 10, status: 'AVAILABLE' },
      { id: '2', skillLevel: 2, status: 'AVAILABLE' },
    ] as any);

    const result = await generateBlindDraw('tourney_1');

    expect(result.pairings).toHaveLength(0);
    expect(result.unmatched).toHaveLength(2);
    expect(prisma.freeAgent.updateMany).not.toHaveBeenCalled();
  });
});
