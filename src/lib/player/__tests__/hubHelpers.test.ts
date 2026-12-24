import { describe, it, expect } from 'vitest';
import {
  getXpLevel,
  parseUserBadges,
  buildPlayerSandboxTournaments,
  filterMyTournaments,
  filterDiscoverTournaments,
} from '../hubHelpers';

describe('player hubHelpers', () => {
  describe('getXpLevel', () => {
    it('calculates levels and progress accurately', () => {
      expect(getXpLevel(0)).toEqual({
        level: 1,
        prevThreshold: 0,
        nextThreshold: 100,
        progress: 0,
      });
      expect(getXpLevel(50)).toEqual({
        level: 1,
        prevThreshold: 0,
        nextThreshold: 100,
        progress: 50,
      });
      expect(getXpLevel(100)).toEqual({
        level: 2,
        prevThreshold: 100,
        nextThreshold: 250,
        progress: 0,
      });
      expect(getXpLevel(2500)).toEqual({
        level: 7,
        prevThreshold: 2500,
        nextThreshold: 3500,
        progress: 0,
      });
      expect(getXpLevel(3000)).toEqual({
        level: 7,
        prevThreshold: 2500,
        nextThreshold: 3500,
        progress: 50,
      });
    });
  });

  describe('parseUserBadges', () => {
    it('handles arrays, JSON strings, malformed strings, and null', () => {
      expect(parseUserBadges(['First Win', 'Ace'])).toEqual(['First Win', 'Ace']);
      expect(parseUserBadges(['Valid', 123])).toEqual(['Valid']);
      expect(parseUserBadges('["Champion","MVP"]')).toEqual(['Champion', 'MVP']);
      expect(parseUserBadges('{bad json')).toEqual([]);
      expect(parseUserBadges(null)).toEqual([]);
    });
  });

  describe('buildPlayerSandboxTournaments', () => {
    it('returns three deterministic sandbox tournaments', () => {
      const items = buildPlayerSandboxTournaments('Mercy');
      expect(items.map((i) => i.tournamentId)).toEqual([
        'mock-sandbox-pools',
        'mock-sandbox-knockouts',
        'mock-sandbox-complete',
      ]);
      expect(items[0].franchiseName).toBe('Mercy Team');
    });
  });

  describe('filterMyTournaments', () => {
    const items = [
      { tournamentId: '1', tournamentName: 'A', isActive: true, registrationPhase: 'CLOSED', franchiseName: 'T', matchesPlayed: 1, nextMatchText: '' },
      { tournamentId: '2', tournamentName: 'U', isActive: false, registrationPhase: 'EARLY', franchiseName: 'T', matchesPlayed: 0, nextMatchText: '' },
      { tournamentId: '3', tournamentName: 'P', isActive: false, registrationPhase: 'CLOSED', franchiseName: 'T', matchesPlayed: 4, nextMatchText: '' },
    ];

    it('splits active, upcoming, and past tournaments', () => {
      expect(filterMyTournaments(items, 'ACTIVE').map((t) => t.tournamentId)).toEqual(['1']);
      expect(filterMyTournaments(items, 'UPCOMING').map((t) => t.tournamentId)).toEqual(['2']);
      expect(filterMyTournaments(items, 'PAST').map((t) => t.tournamentId)).toEqual(['3']);
    });
  });

  describe('filterDiscoverTournaments', () => {
    const now = new Date('2026-08-10T10:00:00.000Z');
    const items = [
      { id: 'today', name: 'Today Open', categories: "Men's Singles", location: 'Nairobi', startDate: '2026-08-10T15:00:00.000Z' },
      { id: 'week', name: 'Week Cup', categories: "Women's Doubles", location: 'Mombasa', startDate: '2026-08-15T10:00:00.000Z' },
      { id: 'month', name: 'Month Slam', categories: "Mixed Doubles", location: 'Nairobi', startDate: '2026-08-28T10:00:00.000Z' },
      { id: 'next_month', name: 'Sept Classic', categories: "Men's Singles", location: 'Kisumu', startDate: '2026-09-05T10:00:00.000Z' },
    ];

    it('filters by category and location case-insensitively', () => {
      expect(
        filterDiscoverTournaments(items, { category: 'singles', location: 'nairobi', date: '' }, now).map((t) => t.id)
      ).toEqual(['today']);
    });

    it('filters by today, this_week, and this_month relative to now', () => {
      expect(
        filterDiscoverTournaments(items, { category: '', location: '', date: 'today' }, now).map((t) => t.id)
      ).toEqual(['today']);
      expect(
        filterDiscoverTournaments(items, { category: '', location: '', date: 'this_week' }, now).map((t) => t.id)
      ).toEqual(['today', 'week']);
      expect(
        filterDiscoverTournaments(items, { category: '', location: '', date: 'this_month' }, now).map((t) => t.id)
      ).toEqual(['today', 'week', 'month']);
    });
  });
});
