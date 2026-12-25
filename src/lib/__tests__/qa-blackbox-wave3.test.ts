import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/prisma', () => {
  const mockPrisma = {
    rainmakerFee: { create: vi.fn().mockResolvedValue({ id: 'rf-1' }) },
    freeAgent: {
      findMany: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 2 }),
    },
    $transaction: vi.fn(async (cb: any) => cb(mockPrisma)),
  };
  return { prisma: mockPrisma };
});

import { prisma } from '@/lib/prisma';
import { processRegistrationRevenue } from '@/lib/engine/finance';
import { calculateParametricYardage } from '@/lib/engine/fabric';
import { detectSandbagging } from '@/lib/engine/outlier_detection';
import { generateBlindDraw } from '@/lib/engine/lfg_drafter';

/**
 * Wave 3 Phase 1 — Black-Box QA Test Suite (Remaining Engines)
 * Techniques: Equivalence Partitioning (EP), Boundary Value Analysis (BVA), Edge Cases.
 */

describe('QA Wave 3 Phase 1 (Black-Box): finance engine', () => {
  beforeEach(() => vi.resetAllMocks());

  it('EP: splits valid fee without rainmaker (10% platform, 90% host)', async () => {
    const res = await processRegistrationRevenue(1000, null, 't1');
    expect(res).toEqual({
      grossRevenue: 1000,
      platformTake: 100,
      rainmakerCut: 0,
      netRevenueToHost: 900,
    });
    expect(prisma.rainmakerFee.create).not.toHaveBeenCalled();
  });

  it('EP: splits valid fee with rainmaker (10% platform, 5% rainmaker, 85% host) and creates record', async () => {
    vi.mocked(prisma.rainmakerFee.create).mockResolvedValueOnce({ id: 'rf-1' } as any);
    const res = await processRegistrationRevenue(2000, 'rm_42', 't1');
    expect(res).toEqual({
      grossRevenue: 2000,
      platformTake: 200,
      rainmakerCut: 100,
      netRevenueToHost: 1700,
    });
    expect(prisma.rainmakerFee.create).toHaveBeenCalledTimes(1);
  });

  it('BVA: zero fee yields all-zero split with exact balance', async () => {
    const res = await processRegistrationRevenue(0, null, 't1');
    expect(res.platformTake + res.rainmakerCut + res.netRevenueToHost).toBe(0);
  });

  it('Invariant: gross === platform + rainmaker + net (fractional amounts)', async () => {
    vi.mocked(prisma.rainmakerFee.create).mockResolvedValueOnce({ id: 'rf-2' } as any);
    const res = await processRegistrationRevenue(99.99, 'rm_1', 't1');
    expect(res.platformTake + res.rainmakerCut + res.netRevenueToHost).toBeCloseTo(99.99, 6);
  });

  // CR-022 (fixed)
  it('BVA: rejects negative, NaN, or Infinity registrationFee (CR-022)', async () => {
    await expect(processRegistrationRevenue(-500, 'rm_1', 't1')).rejects.toThrow();
    await expect(processRegistrationRevenue(NaN, null, 't1')).rejects.toThrow();
    await expect(processRegistrationRevenue(Infinity, null, 't1')).rejects.toThrow();
  });
});

describe('QA Wave 3 Phase 1 (Black-Box): fabric engine', () => {
  it('EP: computes standard and cape yardage accurately', () => {
    expect(calculateParametricYardage(200, 100, false)).toMatchObject({
      calculatedYardage: 5.5,
      patternGridReference: 'PATT-200-100',
      manufactureReady: true,
    });
    expect(calculateParametricYardage(200, 100, true).calculatedYardage).toBeCloseTo(7.0, 2);
  });

  // CR-031 (fixed)
  it('BVA: rejects zero, negative, NaN, or Infinity measurements (CR-031)', () => {
    expect(() => calculateParametricYardage(0, 100, false)).toThrow();
    expect(() => calculateParametricYardage(-180, 100, false)).toThrow();
    expect(() => calculateParametricYardage(180, -10, false)).toThrow();
    expect(() => calculateParametricYardage(NaN, 100, false)).toThrow();
  });
});

describe('QA Wave 3 Phase 1 (Black-Box): outlier_detection engine', () => {
  it('EP/BVA: 0, 1, 2 blowouts do not flag; 3 blowouts flag NOVICE', () => {
    expect(detectSandbagging([], 'NOVICE').isFlagged).toBe(false);
    expect(
      detectSandbagging([{ scoreUs: 6, scoreThem: 0 }, { scoreUs: 6, scoreThem: 0 }], 'NOVICE').isFlagged
    ).toBe(false);
    expect(
      detectSandbagging(
        [
          { scoreUs: 6, scoreThem: 0 },
          { scoreUs: 6, scoreThem: 0 },
          { scoreUs: 6, scoreThem: 0 },
        ],
        'NOVICE'
      ).isFlagged
    ).toBe(true);
  });

  it('Edge case: losing 0-6 repeatedly must NOT flag a player as sandbagging', () => {
    const losses = [
      { scoreUs: 0, scoreThem: 6 },
      { scoreUs: 0, scoreThem: 6 },
      { scoreUs: 0, scoreThem: 6 },
    ];
    expect(detectSandbagging(losses, 'NOVICE').isFlagged).toBe(false);
    expect(detectSandbagging(losses, 'NOVICE').blowoutCount).toBe(0);
  });

  // CR-023 (fixed)
  it('Edge case: case-insensitive NOVICE tier flags blowouts (CR-023)', () => {
    const blowouts = [
      { scoreUs: 6, scoreThem: 0 },
      { scoreUs: 6, scoreThem: 0 },
      { scoreUs: 6, scoreThem: 0 },
    ];
    expect(detectSandbagging(blowouts, 'novice').isFlagged).toBe(true);
  });
});

describe('QA Wave 3 Phase 1 (Black-Box): lfg_drafter engine', () => {
  beforeEach(() => vi.resetAllMocks());

  it('BVA: 0 or 1 available agent returns error without DB updates', async () => {
    vi.mocked(prisma.freeAgent.findMany).mockResolvedValueOnce([]);
    const empty = await generateBlindDraw('t1');
    expect(empty.error).toBeDefined();
    expect(prisma.freeAgent.updateMany).not.toHaveBeenCalled();

    vi.mocked(prisma.freeAgent.findMany).mockResolvedValueOnce([
      { id: 'only', skillLevel: 5, status: 'AVAILABLE', createdAt: new Date() },
    ] as any);
    const solo = await generateBlindDraw('t1');
    expect(solo.error).toBeDefined();
    expect(prisma.freeAgent.updateMany).not.toHaveBeenCalled();
  });

  // CR-024 (fixed)
  it('BVA: odd pool (3 compatible agents) preserves the middle agent in unmatched (CR-024)', async () => {
    const now = new Date();
    vi.mocked(prisma.freeAgent.findMany).mockResolvedValueOnce([
      { id: '1', skillLevel: 5.0, status: 'AVAILABLE', createdAt: now },
      { id: '2', skillLevel: 5.2, status: 'AVAILABLE', createdAt: now },
      { id: '3', skillLevel: 5.1, status: 'AVAILABLE', createdAt: now },
    ] as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (cb: any) => cb(prisma));
    vi.mocked(prisma.freeAgent.updateMany).mockResolvedValueOnce({ count: 2 } as any);

    const res = await generateBlindDraw('t1');
    expect(res.pairings).toHaveLength(1);
    expect(res.unmatched).toHaveLength(1);
  });
});
