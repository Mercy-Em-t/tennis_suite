import { describe, it, expect } from 'vitest';
import {
  computePlayerWinRate,
  computeCountdown,
  getTeamCategoriesAndAvailable,
  groupScheduleMatches,
} from '../playerStats';

describe('playerStats helpers', () => {
  describe('computePlayerWinRate', () => {
    it('returns 0 cleanly when schedule is empty or has no completed matches', () => {
      expect(computePlayerWinRate([], 't1')).toBe(0);
      expect(computePlayerWinRate([{ status: 'SCHEDULED' }], 't1')).toBe(0);
    });

    it('computes rounded integer win percentage across completed matches', () => {
      const schedule = [
        { status: 'COMPLETED', winnerId: 't1' },
        { status: 'COMPLETED', winnerId: 't2' },
        { status: 'COMPLETED', winnerId: 't1' },
        { status: 'SCHEDULED', winnerId: null },
      ];
      expect(computePlayerWinRate(schedule, 't1')).toBe(67);
    });
  });

  describe('computeCountdown', () => {
    it('clamps past, missing, and invalid dates to zeroes', () => {
      expect(computeCountdown(null, 1000)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
      expect(computeCountdown('not-a-date', 1000)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
      expect(computeCountdown('2026-01-01T00:00:00.000Z', Date.parse('2026-01-02T00:00:00.000Z'))).toEqual({
        d: 0,
        h: 0,
        m: 0,
        s: 0,
      });
    });

    it('breaks future delta into days, hours, minutes, and seconds', () => {
      const now = Date.parse('2026-08-01T00:00:00.000Z');
      const target = '2026-08-02T03:04:05.000Z';
      expect(computeCountdown(target, now)).toEqual({ d: 1, h: 3, m: 4, s: 5 });
    });
  });

  describe('getTeamCategoriesAndAvailable', () => {
    it('parses safely on corrupt team JSON and enforces max 3 multi-category cap', () => {
      const corrupt = getTeamCategoriesAndAvailable(
        { categories: 'Singles, Doubles', allowMultiCategory: true },
        { categories: '{bad' }
      );
      expect(corrupt.teamCategories).toEqual([]);
      expect(corrupt.availableCategories).toEqual(['Singles', 'Doubles']);
      expect(corrupt.canAddMore).toBe(true);

      const capped = getTeamCategoriesAndAvailable(
        { categories: 'A, B, C, D', allowMultiCategory: true },
        { categories: '["A","B","C"]' }
      );
      expect(capped.canAddMore).toBe(false);
    });
  });

  describe('groupScheduleMatches', () => {
    it('groups matches into Today, Tomorrow, and Upcoming buckets', () => {
      const groups = groupScheduleMatches([
        { id: 'm1', status: 'SCHEDULED' },
        { id: 'm2', status: 'SCHEDULED' },
        { id: 'm3', status: 'READY' },
        { id: 'm4', status: 'PENDING' },
      ]);

      expect(groups[0].matches.map((m) => m.id)).toEqual(['m1', 'm3']);
      expect(groups[1].matches.map((m) => m.id)).toEqual(['m2']);
      expect(groups[2].matches.map((m) => m.id)).toEqual(['m3', 'm4']);
    });
  });
});
