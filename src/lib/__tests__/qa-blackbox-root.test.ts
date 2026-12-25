import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  normalizeRole,
  isDashboardAllowed,
  resolveFallbackPath,
} from '@/lib/auth/rbac';
import {
  UserRoleSchema,
  RegistrationPhaseSchema,
  TournamentStageSchema,
  PoolStatusSchema,
  MatchStatusSchema,
  safeParseScoreState,
  safeParseCategories,
  safeParseTransactionCategories,
  safeParsePoolTeamStats,
  safeParseBadges,
  safeParseAvailability,
  MpesaCallbackPayloadSchema,
} from '@/lib/schemas';
import { slugify } from '@/lib/slug';
import { MemoryLimiter, getIpIdentifier } from '@/lib/rate-limit';

/**
 * Phase 1 — Black-Box QA Test Suite (Wave 1: Root Contracts & Core Libraries)
 * Techniques: Equivalence Partitioning (EP), Boundary Value Analysis (BVA), Edge Cases.
 * Derived strictly from docs/specs/ and public module contracts before white-box inspection.
 */

describe('QA Phase 1 (Black-Box): rbac', () => {
  describe('normalizeRole — EP / BVA / Edge Cases', () => {
    it('EP valid partitions: canonical role names in varying casing', () => {
      expect(normalizeRole('PLAYER')).toBe('player');
      expect(normalizeRole('Host')).toBe('host');
      expect(normalizeRole('REFEREE')).toBe('referee');
      expect(normalizeRole('MARSHALL')).toBe('marshall');
      expect(normalizeRole('ADMIN')).toBe('admin');
      expect(normalizeRole('DIRECTOR')).toBe('director');
      expect(normalizeRole('DELEGATE')).toBe('delegate');
      expect(normalizeRole('BROADCASTER')).toBe('broadcaster');
      expect(normalizeRole('MANAGER')).toBe('manager');
      expect(normalizeRole('MONITOR')).toBe('monitor');
    });

    // CR-001 (fixed)
    it('BVA empty / whitespace / null / undefined default to player (CR-001)', () => {
      expect(normalizeRole(undefined)).toBe('player');
      expect(normalizeRole(null)).toBe('player');
      expect(normalizeRole('')).toBe('player');
      expect(normalizeRole('   ')).toBe('player');
      expect(normalizeRole('\t\n\r')).toBe('player');
    });

    it('Edge cases: Unicode, XSS, oversized strings normalize without throwing', () => {
      const longRole = 'A'.repeat(10_000);
      expect(normalizeRole(longRole)).toBe('a'.repeat(10_000));
      expect(normalizeRole('  <script>alert(1)</script>  ')).toBe('<script>alert(1)</script>');
      expect(normalizeRole('RÊFÉRÉE')).toBe('rêférée');
    });
  });

  describe('isDashboardAllowed — EP / BVA / Edge Cases', () => {
    it('EP: privilege-escalation attempts by low-privilege roles are denied', () => {
      const restricted = ['admin', 'host', 'director', 'delegate', 'tournaments', 'manager', 'monitor', 'referee', 'marshal', 'broadcaster'];
      for (const dash of restricted) {
        expect(isDashboardAllowed('PLAYER', dash), `PLAYER must not access ${dash}`).toBe(false);
        expect(isDashboardAllowed(null, dash), `null role must not access ${dash}`).toBe(false);
        expect(isDashboardAllowed('', dash), `empty role must not access ${dash}`).toBe(false);
      }
    });

    it('Edge cases: uppercase/whitespace dashboard segment or XSS/traversal segment', () => {
      expect(isDashboardAllowed('PLAYER', 'ADMIN')).toBe(false);
      expect(isDashboardAllowed('PLAYER', '../host')).toBe(false);
      expect(isDashboardAllowed('PLAYER', 'host/sub')).toBe(false);
      expect(isDashboardAllowed('ADMIN', '../anything')).toBe(true);
      expect(isDashboardAllowed('HOST', 'HOST')).toBe(true); // dashboard segment is normalized
    });

    it('Edge cases: unknown role denied even on player dashboard', () => {
      expect(isDashboardAllowed('SUPERADMIN', 'player')).toBe(false);
      expect(isDashboardAllowed('GUEST', 'player')).toBe(false);
      expect(isDashboardAllowed('admin ', 'admin')).toBe(true);
      expect(isDashboardAllowed('__proto__', 'player')).toBe(false);
      expect(isDashboardAllowed('constructor', 'player')).toBe(false);
      expect(isDashboardAllowed('toString', 'player')).toBe(false);
    });
  });

  describe('resolveFallbackPath — EP / Edge Cases', () => {
    it('never emits javascript: or protocol-relative URLs for adversarial roles', () => {
      const adversarial = [
        '//evil.com',
        'https://evil.com',
        'javascript:alert(1)',
        '../../etc/passwd',
        '<script>alert(1)</script>',
        'A'.repeat(1000),
      ];
      for (const role of adversarial) {
        const result = resolveFallbackPath(role);
        expect(result.startsWith('/'), `fallback for ${role.slice(0, 20)} must be relative path`).toBe(true);
        expect(result.startsWith('//'), `fallback for ${role.slice(0, 20)} must not be protocol-relative`).toBe(false);
      }
    });

    // CR-001 (fixed)
    it('handles missing / null / whitespace values safely (CR-001)', () => {
      expect(resolveFallbackPath(undefined)).toBe('/app/dashboards/player');
      expect(resolveFallbackPath(null)).toBe('/app/dashboards/player');
      expect(resolveFallbackPath('   ')).toBe('/app/dashboards/player');
    });
  });
});

describe('QA Phase 1 (Black-Box): schemas/index', () => {
  describe('Enum schemas — EP & BVA', () => {
    it('rejects empty, lowercase, whitespace-padded, null, undefined, and non-string values', () => {
      const schemas = [
        UserRoleSchema,
        RegistrationPhaseSchema,
        TournamentStageSchema,
        PoolStatusSchema,
        MatchStatusSchema,
      ];
      const invalids: unknown[] = ['', '   ', 'player', 'early', 'pool', 'active', 'pending', null, undefined, 0, 123, true, {}, []];
      for (const schema of schemas) {
        for (const bad of invalids) {
          expect(schema.safeParse(bad).success).toBe(false);
        }
      }
    });
  });

  describe('safeParseScoreState — BVA & malformed payloads', () => {
    it('rejects negative games/sets, non-numeric games/sets, NaN, Infinity', () => {
      expect(safeParseScoreState({ pointsA: '0', pointsB: '0', gamesA: -1, gamesB: 0, setsA: 0, setsB: 0 })).toBeNull();
      expect(safeParseScoreState({ pointsA: '0', pointsB: '0', gamesA: 0, gamesB: -1, setsA: 0, setsB: 0 })).toBeNull();
      expect(safeParseScoreState({ pointsA: '0', pointsB: '0', gamesA: 0, gamesB: 0, setsA: -1, setsB: 0 })).toBeNull();
      expect(safeParseScoreState({ pointsA: '0', pointsB: '0', gamesA: 0, gamesB: 0, setsA: 0, setsB: -1 })).toBeNull();
      expect(safeParseScoreState({ pointsA: '0', pointsB: '0', gamesA: NaN, gamesB: 0, setsA: 0, setsB: 0 })).toBeNull();
      expect(safeParseScoreState({ pointsA: '0', pointsB: '0', gamesA: Infinity, gamesB: 0, setsA: 0, setsB: 0 })).toBeNull();
      expect(safeParseScoreState({ pointsA: '0', pointsB: '0', gamesA: 1.5, gamesB: 0, setsA: 0, setsB: 0 })).toBeNull();
    });

    it('accepts zero boundary values and valid tennis points including tiebreak strings', () => {
      expect(safeParseScoreState({ pointsA: '0', pointsB: '0', gamesA: 0, gamesB: 0, setsA: 0, setsB: 0 })).not.toBeNull();
      expect(safeParseScoreState({ pointsA: '15', pointsB: '40', gamesA: 6, gamesB: 6, setsA: 2, setsB: 2 })).not.toBeNull();
      expect(safeParseScoreState({ pointsA: 'AD', pointsB: '40', gamesA: 5, gamesB: 5, setsA: 1, setsB: 1 })).not.toBeNull();
    });

    it('handles empty, whitespace, primitives, arrays, and truncated JSON without throwing', () => {
      const badInputs: unknown[] = ['', '   ', 'null', '[]', '123', '"str"', '{', '{"pointsA":', undefined, null, 42, true, []];
      for (const bad of badInputs) {
        expect(safeParseScoreState(bad)).toBeNull();
      }
    });
  });

  describe('safeParseCategories & safeParseTransactionCategories — EP / BVA', () => {
    it('returns empty array on invalid, non-string-array, null, or malformed inputs', () => {
      const bad: unknown[] = ['', '   ', '{}', 'null', '123', '[1, 2, 3]', '[null]', '{bad', undefined, null];
      for (const input of bad) {
        expect(safeParseCategories(input as string)).toEqual([]);
      }
    });

    it('preserves Unicode and special characters inside valid category strings', () => {
      const input = JSON.stringify(["Men's Open", 'Dames — 35+', '日本語']);
      expect(safeParseCategories(input)).toEqual(["Men's Open", 'Dames — 35+', '日本語']);
    });

    it('handles empty array boundary and legacy/object transaction categories', () => {
      expect(safeParseCategories('[]')).toEqual([]);
      expect(safeParseTransactionCategories('[]')).toEqual({ list: [], email: undefined });
      expect(safeParseTransactionCategories('{"list":[]}')).toEqual({ list: [], email: undefined });
      expect(safeParseTransactionCategories('{"list":["Open"],"email":"a@b.com"}')).toEqual({
        list: ['Open'],
        email: 'a@b.com',
      });
      expect(safeParseTransactionCategories('null')).toEqual({ list: [] });
      expect(safeParseTransactionCategories(undefined)).toEqual({ list: [] });
      expect(safeParseTransactionCategories('')).toEqual({ list: [] });
    });
  });

  describe('safeParsePoolTeamStats, safeParseBadges, safeParseAvailability', () => {
    it('returns safe defaults on null, undefined, empty, malformed, and wrong-type inputs', () => {
      for (const bad of [null, undefined, '', '   ', '{bad', '[]', '123', '"x"']) {
        expect(safeParsePoolTeamStats(bad as string)).toMatchObject({ wins: 0, losses: 0 });
        expect(safeParseBadges(bad as string)).toEqual([]);
        expect(safeParseAvailability(bad as string)).toEqual({});
      }
    });

    it('rejects negative wins/losses in PoolTeamStats and falls back safely', () => {
      const parsed = safeParsePoolTeamStats('{"wins":-3,"losses":-1}');
      expect(parsed.wins).toBeGreaterThanOrEqual(0);
      expect(parsed.losses).toBeGreaterThanOrEqual(0);
    });

    it('rejects non-string badge elements and wrong availability shapes', () => {
      expect(safeParseBadges('[123, true, null]')).toEqual([]);
      expect(safeParseAvailability('{"mon": 123}')).toEqual({});
      expect(safeParseAvailability('{"mon": [123]}')).toEqual({});
    });
  });

  describe('MpesaCallbackPayloadSchema — EP / BVA', () => {
    it('accepts valid COMPLETED and FAILED payloads with optional fields omitted', () => {
      expect(
        MpesaCallbackPayloadSchema.safeParse({
          gateway_transaction_id: 'gw_001',
          status: 'COMPLETED',
          source_reference: 'TeamAlpha',
        }).success
      ).toBe(true);
      expect(
        MpesaCallbackPayloadSchema.safeParse({
          gateway_transaction_id: 'gw_002',
          status: 'FAILED',
          source_reference: 'TeamAlpha',
        }).success
      ).toBe(true);
    });

    it('rejects empty gateway_transaction_id, missing status, null, or malformed types', () => {
      expect(
        MpesaCallbackPayloadSchema.safeParse({ gateway_transaction_id: '', status: 'COMPLETED' }).success
      ).toBe(false);
      expect(
        MpesaCallbackPayloadSchema.safeParse({ gateway_transaction_id: 'gw_1' }).success
      ).toBe(false);
      expect(
        MpesaCallbackPayloadSchema.safeParse({ gateway_transaction_id: 123, status: 'COMPLETED' }).success
      ).toBe(false);
      expect(MpesaCallbackPayloadSchema.safeParse(null).success).toBe(false);
      expect(MpesaCallbackPayloadSchema.safeParse({}).success).toBe(false);
    });
  });
});

describe('QA Phase 1 (Black-Box): slugify', () => {
  it('EP: standard titles, numbers, mixed case, apostrophes', () => {
    expect(slugify('Nairobi Open 2026')).toBe('nairobi-open-2026');
    expect(slugify("Women's Doubles Invitational")).toBe('womens-doubles-invitational');
    expect(slugify('12345')).toBe('12345');
  });

  it('BVA: empty, whitespace-only, single char, symbols-only, oversized string', () => {
    expect(slugify('')).toBe('');
    expect(slugify('     \t\n  ')).toBe('');
    expect(slugify('A')).toBe('a');
    expect(slugify('!@#$%^&*()_+-=')).toBe('');
    expect(slugify('a'.repeat(5000))).toBe('a'.repeat(5000));
  });

  it('Edge cases: XSS payloads, leading/trailing separators, repeated underscores/spaces', () => {
    expect(slugify('<script>alert(1)</script>')).toBe('scriptalert1script');
    expect(slugify('---hello___world---')).toBe('helloworld'); // documented: strips non-alphanumeric except spaces/hyphens
    expect(slugify('foo   ---   bar')).toBe('foo-bar');
    expect(slugify('Café Münchën')).toMatch(/^[a-z0-9-]+$/);
  });
});

describe('QA Phase 1 (Black-Box): MemoryLimiter & getIpIdentifier', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('BVA: maxRequests = 1 allows exactly 1 and rejects 2nd', async () => {
    const limiter = new MemoryLimiter(1, '60 s');
    const first = await limiter.limit('single-key');
    const second = await limiter.limit('single-key');
    expect(first.success).toBe(true);
    expect(first.remaining).toBe(0);
    expect(second.success).toBe(false);
    expect(second.remaining).toBe(0);
  });

  it('BVA: maxRequests = 0 blocks immediately', async () => {
    const limiter = new MemoryLimiter(0, '60 s');
    const res = await limiter.limit('zero-key');
    expect(res.success).toBe(false);
    expect(res.remaining).toBe(0);
  });

  it('BVA: resets count after time window elapses', async () => {
    vi.useFakeTimers();
    const start = new Date('2026-01-01T00:00:00.000Z');
    vi.setSystemTime(start);

    const limiter = new MemoryLimiter(1, '10 s');
    expect((await limiter.limit('win-key')).success).toBe(true);
    expect((await limiter.limit('win-key')).success).toBe(false);

    vi.setSystemTime(new Date(start.getTime() + 10_001));
    const after = await limiter.limit('win-key');
    expect(after.success).toBe(true);
    expect(after.remaining).toBe(0);
  });

  it('Edge cases: empty key, Unicode/XSS key, and header IP extraction boundaries', async () => {
    const limiter = new MemoryLimiter(1, '30 s');
    expect((await limiter.limit('')).success).toBe(true);
    expect((await limiter.limit('')).success).toBe(false);
    expect((await limiter.limit('<script>alert(1)</script>:日本語')).success).toBe(true);

    // XFF precedence and whitespace trimming
    const both = new Request('http://localhost', {
      headers: {
        'x-forwarded-for': '  198.51.100.7 , 10.0.0.1',
        'x-real-ip': '203.0.113.9',
      },
    });
    expect(getIpIdentifier(both)).toBe('198.51.100.7');
  });

  // CR-002 (fixed)
  it('BVA: empty/whitespace x-forwarded-for falls back to x-real-ip (CR-002)', () => {
    const emptyXff = new Request('http://localhost', {
      headers: {
        'x-forwarded-for': '   ',
        'x-real-ip': '203.0.113.9',
      },
    });
    expect(getIpIdentifier(emptyXff)).toBe('203.0.113.9');
  });
});
