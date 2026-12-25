import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Phase 2 — White-Box QA Test Suite (Wave 1: Root Contracts, Middleware & Entry APIs)
 * Covers every branch, fallback, catch block, guard clause, and boundary condition.
 * Defects are preserved as `it.fails(...)` with `// CR-XXX` so the regression gate stays green.
 */

// ---------------------------------------------------------------------------
// 1. RBAC (`src/lib/auth/rbac.ts`)
// ---------------------------------------------------------------------------
import {
  ORGANIZER_ROLES,
  normalizeRole,
  isDashboardAllowed,
  resolveFallbackPath,
} from '@/lib/auth/rbac';

describe('QA Phase 2 (White-Box): src/lib/auth/rbac.ts', () => {
  it('ORGANIZER_ROLES contains the exact 5 organizer/ops roles', () => {
    expect([...ORGANIZER_ROLES].sort()).toEqual([
      'admin',
      'delegate',
      'director',
      'host',
      'manager',
    ]);
  });

  // CR-001
  it.fails('normalizeRole defaults whitespace-only input to player (CR-001)', () => {
    expect(normalizeRole('   ')).toBe('player');
    expect(normalizeRole('\t\n')).toBe('player');
  });

  it('isDashboardAllowed covers every role branch and empty/case-insensitive dash', () => {
    expect(isDashboardAllowed('player', '')).toBe(true);
    expect(isDashboardAllowed('unknown', '   ')).toBe(true);
    expect(isDashboardAllowed('HOST', 'HOST')).toBe(true);
    expect(isDashboardAllowed('admin', 'any-custom-dash')).toBe(true);

    // organizer/tournaments branch
    for (const r of ['admin', 'host', 'director', 'delegate', 'manager']) {
      expect(isDashboardAllowed(r, 'tournaments')).toBe(true);
    }
    expect(isDashboardAllowed('referee', 'tournaments')).toBe(false);

    // host
    expect(isDashboardAllowed('host', 'host')).toBe(true);
    expect(isDashboardAllowed('host', 'player')).toBe(true);
    expect(isDashboardAllowed('host', 'referee')).toBe(false);

    // player
    expect(isDashboardAllowed('player', 'player')).toBe(true);
    expect(isDashboardAllowed('player', 'host')).toBe(false);

    // referee / umpire
    for (const r of ['referee', 'umpire']) {
      expect(isDashboardAllowed(r, 'referee')).toBe(true);
      expect(isDashboardAllowed(r, 'umpire')).toBe(true);
      expect(isDashboardAllowed(r, 'player')).toBe(true);
      expect(isDashboardAllowed(r, 'marshal')).toBe(false);
    }

    // marshall / marshal
    for (const r of ['marshall', 'marshal']) {
      expect(isDashboardAllowed(r, 'marshal')).toBe(true);
      expect(isDashboardAllowed(r, 'marshall')).toBe(true);
      expect(isDashboardAllowed(r, 'player')).toBe(true);
      expect(isDashboardAllowed(r, 'referee')).toBe(false);
    }

    // director / delegate
    for (const r of ['director', 'delegate']) {
      expect(isDashboardAllowed(r, 'director')).toBe(true);
      expect(isDashboardAllowed(r, 'delegate')).toBe(true);
      expect(isDashboardAllowed(r, 'player')).toBe(true);
      expect(isDashboardAllowed(r, 'manager')).toBe(false);
    }

    // broadcast / broadcaster / network
    for (const r of ['broadcast', 'broadcaster', 'network']) {
      expect(isDashboardAllowed(r, 'broadcast')).toBe(true);
      expect(isDashboardAllowed(r, 'broadcaster')).toBe(true);
      expect(isDashboardAllowed(r, 'network')).toBe(true);
      expect(isDashboardAllowed(r, 'player')).toBe(true);
      expect(isDashboardAllowed(r, 'monitor')).toBe(false);
    }

    // monitor
    expect(isDashboardAllowed('monitor', 'monitor')).toBe(true);
    expect(isDashboardAllowed('monitor', 'player')).toBe(true);
    expect(isDashboardAllowed('monitor', 'manager')).toBe(false);

    // manager
    expect(isDashboardAllowed('manager', 'manager')).toBe(true);
    expect(isDashboardAllowed('manager', 'player')).toBe(false);

    // fallthrough
    expect(isDashboardAllowed('observer', 'player')).toBe(false);
  });

  it('resolveFallbackPath covers every branch including default template', () => {
    expect(resolveFallbackPath('referee')).toBe('/referee');
    expect(resolveFallbackPath('marshall')).toBe('/app/dashboards/marshal');
    expect(resolveFallbackPath('marshal')).toBe('/app/dashboards/marshal');
    expect(resolveFallbackPath('broadcast')).toBe('/app/dashboards/broadcaster');
    expect(resolveFallbackPath('network')).toBe('/app/dashboards/broadcaster');
    expect(resolveFallbackPath('broadcaster')).toBe('/app/dashboards/broadcaster');
    expect(resolveFallbackPath('admin')).toBe('/app/dashboards/admin');
    expect(resolveFallbackPath('manager')).toBe('/app/dashboards/manager');
  });

  // CR-001
  it.fails('resolveFallbackPath does not emit trailing slash path for whitespace role (CR-001)', () => {
    expect(resolveFallbackPath('   ')).toBe('/app/dashboards/player');
  });
});

// ---------------------------------------------------------------------------
// 2. Schemas (`src/lib/schemas/index.ts`)
// ---------------------------------------------------------------------------
import {
  TournamentLifecyclePhaseSchema,
  TournamentGlobalStateSchema,
  TeamStatusSchema,
  PaymentStatusSchema,
  CourtStatusSchema,
  StaffRoleSchema,
  StaffStatusSchema,
  TransactionStatusSchema,
  IncidentTypeSchema,
  CurrencySchema,
  ScoreStateSchema,
  safeParseScoreState,
  safeParseCategories,
  safeParseTransactionCategories,
  safeParsePoolTeamStats,
  safeParseBadges,
  safeParseAvailability,
  MpesaCallbackPayloadSchema,
  ContactSubmissionSchema,
  MpesaStkPushInputSchema,
  escapeHtml,
} from '@/lib/schemas';

describe('QA Phase 2 (White-Box): src/lib/schemas/index.ts', () => {
  it('validates all remaining canonical enum schemas', () => {
    expect(TournamentLifecyclePhaseSchema.safeParse('ARCHIVED').success).toBe(true);
    expect(TournamentLifecyclePhaseSchema.safeParse('BAD').success).toBe(false);
    expect(TournamentGlobalStateSchema.safeParse('SUSPENDED').success).toBe(true);
    expect(TournamentGlobalStateSchema.safeParse('PAUSED').success).toBe(false);
    expect(TeamStatusSchema.safeParse('DISQUALIFIED').success).toBe(true);
    expect(PaymentStatusSchema.safeParse('PENDING_PAYMENT').success).toBe(true);
    expect(CourtStatusSchema.safeParse('MAINTENANCE').success).toBe(true);
    expect(StaffRoleSchema.safeParse('ADMIN').success).toBe(true);
    expect(StaffRoleSchema.safeParse('HOST').success).toBe(false);
    expect(StaffStatusSchema.safeParse('APPROVED').success).toBe(true);
    expect(TransactionStatusSchema.safeParse('FAILED').success).toBe(true);
    expect(IncidentTypeSchema.safeParse('CODE_VIOLATION').success).toBe(true);
    expect(CurrencySchema.safeParse('KES').success).toBe(true);
    expect(CurrencySchema.safeParse('EUR').success).toBe(false);
  });

  it('covers ScoreStateSchema defaults and optional server fields', () => {
    const res = ScoreStateSchema.parse({});
    expect(res).toEqual({
      pointsA: '0',
      pointsB: '0',
      gamesA: 0,
      gamesB: 0,
      setsA: 0,
      setsB: 0,
      isTiebreaker: false,
      tiebreakerPointsA: 0,
      tiebreakerPointsB: 0,
    });
    expect(
      safeParseScoreState({
        servingPlayer: 'A',
        tiebreakFirstServer: 'B',
        isTiebreaker: true,
        tiebreakerPointsA: 7,
        tiebreakerPointsB: 5,
      })
    ).toMatchObject({ servingPlayer: 'A', tiebreakFirstServer: 'B', isTiebreaker: true });
    expect(safeParseScoreState(123)).toBeNull();
    expect(safeParseScoreState('')).toBeNull();
  });

  it('covers safeParseCategories, safeParseTransactionCategories, and safeParsePoolTeamStats branches', () => {
    expect(safeParseCategories('[""]')).toEqual([]);
    expect(safeParseTransactionCategories('{"list":["Open"],"email":"not-an-email"}')).toEqual({
      list: [],
    });
    expect(safeParseTransactionCategories('{"list":[""]}')).toEqual({ list: [] });
    expect(safeParseTransactionCategories(null)).toEqual({ list: [] });
    expect(safeParsePoolTeamStats('{"wins":1,"losses":0,"custom":true}')).toMatchObject({
      wins: 1,
      losses: 0,
      custom: true,
    });
    expect(safeParsePoolTeamStats('{"wins":-1}')).toEqual({ wins: 0, losses: 0 });
    expect(safeParseBadges('["A","B"]')).toEqual(['A', 'B']);
    expect(safeParseAvailability('{"fri":["18:00"]}')).toEqual({ fri: ['18:00'] });
  });

  it('covers MpesaCallbackPayloadSchema optional/nullable/union branches', () => {
    expect(
      MpesaCallbackPayloadSchema.safeParse({
        gateway_transaction_id: 'gw_1',
        status: 'COMPLETED',
        amount: 500,
        mpesa_receipt: null,
        raw_result_code: 0,
        raw_result_desc: 'OK',
        source_reference: 'TeamAlpha',
      }).success
    ).toBe(true);
    expect(
      MpesaCallbackPayloadSchema.safeParse({
        gateway_transaction_id: 'gw_1',
        status: 'FAILED',
        raw_result_code: '1032',
        source_reference: 'TeamAlpha',
      }).success
    ).toBe(true);
    // Missing required source_reference
    expect(
      MpesaCallbackPayloadSchema.safeParse({
        gateway_transaction_id: 'gw_1',
        status: 'COMPLETED',
      }).success
    ).toBe(false);
  });

  it('covers ContactSubmissionSchema BVA boundaries (name 120/121, message 5000/5001)', () => {
    expect(
      ContactSubmissionSchema.safeParse({
        name: 'A'.repeat(120),
        email: '  test@example.com  ',
        message: 'B'.repeat(5000),
      }).success
    ).toBe(true);
    expect(
      ContactSubmissionSchema.safeParse({
        name: 'A'.repeat(121),
        email: 'test@example.com',
        message: 'ok',
      }).success
    ).toBe(false);
    expect(
      ContactSubmissionSchema.safeParse({
        name: 'ok',
        email: 'test@example.com',
        message: 'B'.repeat(5001),
      }).success
    ).toBe(false);
  });

  it('covers MpesaStkPushInputSchema BVA boundaries (phone 8/9/20/21, amount coercion)', () => {
    const base = { tournamentId: 't1', name: 'Aces', phoneNumber: '123456789', amount: '100' };
    expect(MpesaStkPushInputSchema.safeParse(base).success).toBe(true);
    expect(MpesaStkPushInputSchema.safeParse({ ...base, phoneNumber: '12345678' }).success).toBe(false);
    expect(MpesaStkPushInputSchema.safeParse({ ...base, phoneNumber: '1'.repeat(20) }).success).toBe(true);
    expect(MpesaStkPushInputSchema.safeParse({ ...base, phoneNumber: '1'.repeat(21) }).success).toBe(false);
    expect(MpesaStkPushInputSchema.safeParse({ ...base, amount: 0 }).success).toBe(false);
    expect(MpesaStkPushInputSchema.safeParse({ ...base, amount: 'abc' }).success).toBe(false);
    const parsed = MpesaStkPushInputSchema.parse(base);
    expect(parsed.amount).toBe(100);
    expect(parsed.categories).toEqual([]);
  });

  it('escapeHtml encodes all 5 HTML metacharacters', () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;'
    );
  });
});

// ---------------------------------------------------------------------------
// 3. Slug (`src/lib/slug.ts`)
// ---------------------------------------------------------------------------
vi.mock('@/lib/prisma', () => ({
  prisma: {
    tournament: { findUnique: vi.fn(), findFirst: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
    staff: { findFirst: vi.fn(), create: vi.fn() },
    transaction: { findFirst: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
    team: { create: vi.fn() },
    ledgerEntry: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock('@/lib/mail/dispatch', () => ({
  sendRawEmail: vi.fn(),
  sendTemplateEmail: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock('@/lib/auth/password', () => ({
  hashPassword: vi.fn().mockResolvedValue('hashed_pw'),
  verifyPassword: vi.fn().mockResolvedValue(true),
}));

vi.mock('@/lib/auth', () => ({
  signToken: vi.fn().mockResolvedValue('signed.jwt.token'),
  verifyToken: vi.fn(),
}));

import { prisma } from '@/lib/prisma';
import { slugify, generateUniqueSlug } from '@/lib/slug';

describe('QA Phase 2 (White-Box): src/lib/slug.ts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('slugify covers all regex branches', () => {
    expect(slugify('  Hello --- World!!  ')).toBe('hello-world');
    expect(slugify('a_b')).toBe('ab'); // documented: strips non-alphanumeric except spaces and hyphens
    expect(slugify('---')).toBe('');
  });

  it('generateUniqueSlug falls back to "tournament" when slugify returns empty', async () => {
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce(null);
    expect(await generateUniqueSlug('!!!')).toBe('tournament');
  });

  it('generateUniqueSlug increments suffix across collisions and honors excludeId', async () => {
    vi.mocked(prisma.tournament.findUnique)
      .mockResolvedValueOnce({ id: 't1' } as any)
      .mockResolvedValueOnce({ id: 't2' } as any)
      .mockResolvedValueOnce(null);
    expect(await generateUniqueSlug('Open')).toBe('open-3');

    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({ id: 'self' } as any);
    expect(await generateUniqueSlug('Open', 'self')).toBe('open');
  });
});

// ---------------------------------------------------------------------------
// 4. Rate Limit (`src/lib/rate-limit.ts`) — >1000 key pruning & circuit breaker
// ---------------------------------------------------------------------------
import { MemoryLimiter, getIpIdentifier } from '@/lib/rate-limit';

describe('QA Phase 2 (White-Box): src/lib/rate-limit.ts', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  it('supports s, m, and h window units', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    const sec = new MemoryLimiter(1, '5 s');
    const rSec = await sec.limit('a');
    expect(rSec.reset - Date.now()).toBe(5_000);

    const min = new MemoryLimiter(1, '2 m');
    const rMin = await min.limit('a');
    expect(rMin.reset - Date.now()).toBe(120_000);

    const hr = new MemoryLimiter(1, '1 h');
    const rHr = await hr.limit('a');
    expect(rHr.reset - Date.now()).toBe(3_600_000);
  });

  it('prunes expired keys strictly when store.size > 1000 (not at === 1000)', async () => {
    vi.useFakeTimers();
    const t0 = new Date('2026-01-01T00:00:00.000Z').getTime();
    vi.setSystemTime(t0);

    const limiter = new MemoryLimiter(1, '10 s');
    const store = (limiter as unknown as { store: Map<string, { count: number; resetAt: number }> }).store;

    // Insert 1000 entries -> at boundary 1000, pruning does NOT trigger
    for (let i = 0; i < 1000; i++) {
      await limiter.limit(`old-${i}`);
    }
    expect(store.size).toBe(1000);

    vi.setSystemTime(t0 + 11_000);
    // 1001st entry: size is 1000 (not > 1000), so no pruning yet -> size becomes 1001
    await limiter.limit('fresh-1');
    expect(store.size).toBe(1001);

    // 1002nd entry: size is 1001 (> 1000), so all 1000 expired entries are pruned!
    await limiter.limit('fresh-2');
    expect(store.size).toBe(2);
    expect(store.has('fresh-1')).toBe(true);
    expect(store.has('fresh-2')).toBe(true);
    expect(store.has('old-0')).toBe(false);
  });

  it('circuit breaker falls back to MemoryLimiter for 60s when Upstash throws, then recovers', async () => {
    vi.useFakeTimers();
    const t0 = new Date('2026-01-01T00:00:00.000Z').getTime();
    vi.setSystemTime(t0);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const remoteLimit = vi.fn();
    vi.resetModules();
    vi.doMock('@/lib/redis', () => ({ redis: {}, isRedisConfigured: true }));
    vi.doMock('@upstash/ratelimit', () => {
      class MockRatelimit {
        static slidingWindow = vi.fn(() => 'window');
        limit = remoteLimit;
      }
      return { Ratelimit: MockRatelimit };
    });

    const mod = await import('@/lib/rate-limit');
    remoteLimit.mockRejectedValueOnce(new Error('ENOTFOUND redis'));

    // First call hits remote -> throws -> trips 60s cooldown -> falls back to MemoryLimiter
    const r1 = await mod.loginLimiter.limit('cb-user');
    expect(r1.success).toBe(true);
    expect(remoteLimit).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledTimes(1);

    // Second call within 60s skips remote entirely
    const r2 = await mod.loginLimiter.limit('cb-user');
    expect(r2.success).toBe(true);
    expect(remoteLimit).toHaveBeenCalledTimes(1);

    // After 60s cooldown expires, remote is retried
    vi.setSystemTime(t0 + 60_001);
    remoteLimit.mockResolvedValueOnce({ success: true, limit: 5, remaining: 4, reset: t0 + 99_000 });
    const r3 = await mod.loginLimiter.limit('cb-user');
    expect(r3.success).toBe(true);
    expect(remoteLimit).toHaveBeenCalledTimes(2);

    warnSpy.mockRestore();
    vi.doUnmock('@/lib/redis');
    vi.doUnmock('@upstash/ratelimit');
  });

  // CR-002
  it.fails('getIpIdentifier falls back to x-real-ip when x-forwarded-for is whitespace (CR-002)', () => {
    const req = new Request('http://localhost', {
      headers: { 'x-forwarded-for': '   ', 'x-real-ip': '203.0.113.55' },
    });
    expect(getIpIdentifier(req)).toBe('203.0.113.55');
  });

  // CR-002
  it.fails('getIpIdentifier falls back to 127.0.0.1 when x-forwarded-for is empty string (CR-002)', () => {
    const req = new Request('http://localhost', {
      headers: { 'x-forwarded-for': '' },
    });
    expect(getIpIdentifier(req)).toBe('127.0.0.1');
  });
});

// ---------------------------------------------------------------------------
// 5. Middleware (`src/middleware.ts`)
// ---------------------------------------------------------------------------
import { middleware } from '@/middleware';
import { verifyToken } from '@/lib/auth';

describe('QA Phase 2 (White-Box): src/middleware.ts', () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...origEnv };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  });

  afterEach(() => {
    process.env = origEnv;
    vi.unstubAllGlobals();
  });

  const makeNextReq = (url: string, headers: Record<string, string> = {}, cookie?: string) => {
    const h = new Headers({ host: 'localhost:3000', ...headers });
    if (cookie) h.set('cookie', `auth_token=${cookie}`);
    return new NextRequest(url, { headers: h });
  };

  it('gates /app/sandbox when ENABLE_SANDBOX is not true in production', async () => {
    (process.env as Record<string, string>).NODE_ENV = 'production';
    delete process.env.ENABLE_SANDBOX;
    const res = await middleware(makeNextReq('http://localhost:3000/app/sandbox/score'));
    expect(res.status).toBe(404);
  });

  it('redirects /dashboards/referee/* to /referee/*', async () => {
    const res = await middleware(makeNextReq('http://localhost:3000/dashboards/referee/match-1'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/referee/match-1');
  });

  it('passes through excluded public routes without checking auth', async () => {
    for (const p of ['/', '/login', '/register', '/tournaments/abc', '/public/img.png', '/foo/marketing']) {
      const res = await middleware(makeNextReq(`http://localhost:3000${p}`));
      expect(res.status).toBe(200);
      expect(verifyToken).not.toHaveBeenCalled();
    }
  });

  it('redirects missing cookie (unauthorized) and invalid token (invalid_session) with 303', async () => {
    const noCookie = await middleware(makeNextReq('http://localhost:3000/app/dashboards/host'));
    expect(noCookie.status).toBe(303);
    expect(noCookie.headers.get('location')).toBe('http://localhost:3000/login?error=unauthorized');

    vi.mocked(verifyToken).mockResolvedValueOnce(null);
    const badCookie = await middleware(makeNextReq('http://localhost:3000/app/dashboards/host', {}, 'bad'));
    expect(badCookie.status).toBe(303);
    expect(badCookie.headers.get('location')).toBe('http://localhost:3000/login?error=invalid_session');
  });

  it('blocks unauthorized role, logs audit, handles audit fetch failure, and redirects to fallback', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(verifyToken).mockResolvedValueOnce({
      sub: 'user-1',
      roles: ['PLAYER'],
      context: { activeRole: 'PLAYER' },
    } as any);
    vi.mocked(fetch).mockRejectedValueOnce(new Error('audit down'));

    const res = await middleware(makeNextReq('http://localhost:3000/app/dashboards/host', {}, 'tok'));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('http://localhost:3000/app/dashboards/player?error=forbidden');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('falls back to payload.roles[0] and allows /referee for REFEREE', async () => {
    vi.mocked(verifyToken).mockResolvedValueOnce({
      sub: 'ref-1',
      roles: ['REFEREE'],
    } as any);

    const res = await middleware(makeNextReq('http://localhost:3000/referee', {}, 'tok'));
    expect(res.status).toBe(200);
  });

  it('handles app.* subdomain rewrites and custom club domain rewrites', async () => {
    // app.* /referee (auth passed)
    vi.mocked(verifyToken).mockResolvedValue({ sub: 'u1', roles: ['ADMIN'] } as any);
    const rRef = await middleware(
      makeNextReq('http://app.localhost:3000/referee', { host: 'app.localhost:3000' }, 'tok')
    );
    expect(rRef.headers.get('x-middleware-rewrite')).toBe('http://app.localhost:3000/app/dashboards/referee');

    // app.* /other
    const rOther = await middleware(
      makeNextReq('http://app.localhost:3000/settings', { host: 'app.localhost:3000' }, 'tok')
    );
    expect(rOther.headers.get('x-middleware-rewrite')).toBe('http://app.localhost:3000/app/settings');

    // app.* already starting with /app
    const rApp = await middleware(
      makeNextReq('http://app.localhost:3000/app/dashboards/admin', { host: 'app.localhost:3000' }, 'tok')
    );
    expect(rApp.headers.get('x-middleware-rewrite')).toBe('http://app.localhost:3000/app/dashboards/admin');

    // Custom club domain rewrite
    const rClub = await middleware(
      makeNextReq('http://aceclub.example.com/about', { host: 'aceclub.example.com' })
    );
    expect(rClub.headers.get('x-middleware-rewrite')).toBe(
      'http://aceclub.example.com/clubs/aceclub.example.com/about'
    );

    // ALLOWED_BASE_DOMAINS normalization skips rewrite
    process.env.ALLOWED_BASE_DOMAINS = 'https://custom.tms.test./path,';
    const rAllowed = await middleware(
      makeNextReq('http://custom.tms.test/about', { host: 'custom.tms.test' })
    );
    expect(rAllowed.headers.get('x-middleware-rewrite')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 6. Entry & Public API Routes — White-Box Branch & Defect Coverage
// ---------------------------------------------------------------------------
import { POST as contactPost } from '@/app/api/contact/route';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as registerPost } from '@/app/api/auth/register/route';
import { POST as guestRegisterPost } from '@/app/api/auth/guest-register/route';
import { POST as publicStaffPost } from '@/app/api/public/tournaments/[id]/staff/route';
import { POST as mpesaStkPushPost } from '@/app/api/payments/mpesa/stkpush/route';
import { POST as mpesaCallbackPost } from '@/app/api/payments/mpesa/callback/route';
import { sendRawEmail } from '@/lib/mail/dispatch';
import { verifyPassword } from '@/lib/auth/password';

const jsonReq = (url: string, rawBody: string, headers: Record<string, string> = {}) =>
  new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: rawBody,
  });

let ipSeq = 1;
const nextIp = () => `10.99.${Math.floor(ipSeq / 250)}.${(ipSeq++ % 250) + 1}`;

describe('QA Phase 2 (White-Box): Entry & Public API Route Branches', () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...origEnv };
    vi.mocked(verifyPassword).mockResolvedValue(true);
  });

  afterEach(() => {
    process.env = origEnv;
    vi.unstubAllGlobals();
  });

  // --- POST /api/contact ---
  it('contact: handles 502 mail failure and default inbox fallback', async () => {
    delete process.env.CONTACT_INBOX_EMAIL;
    vi.mocked(sendRawEmail).mockResolvedValueOnce({ success: false } as any);
    const res = await contactPost(
      jsonReq('http://localhost/api/contact', JSON.stringify({ name: 'A', email: 'a@b.com', message: 'hi' }), {
        'x-forwarded-for': nextIp(),
      })
    );
    expect(res.status).toBe(502);
    expect(vi.mocked(sendRawEmail).mock.calls[0][0].to).toBe('support@tmsavannah.com');
  });

  // CR-003
  it.fails('contact: returns 400 (not 500) on malformed JSON body (CR-003)', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await contactPost(
      jsonReq('http://localhost/api/contact', '{bad', { 'x-forwarded-for': nextIp() })
    );
    errSpy.mockRestore();
    expect(res.status).toBe(400);
  });

  // --- POST /api/auth/login ---
  it('login: covers no user, no passwordHash, wrong password, HOST w/ & w/o clubId, 503 DB error', async () => {
    // User not found
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
    expect(
      (await loginPost(jsonReq('http://localhost/api/auth/login', JSON.stringify({ email: 'u1@example.com', password: 'pw' }), { 'x-forwarded-for': nextIp() }))).status
    ).toBe(401);

    // No passwordHash (legacy row)
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: 'u2', email: 'u2@example.com', passwordHash: '' } as any);
    expect(
      (await loginPost(jsonReq('http://localhost/api/auth/login', JSON.stringify({ email: 'u2@example.com', password: 'pw' }), { 'x-forwarded-for': nextIp() }))).status
    ).toBe(401);

    // Invalid password
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: 'u3', email: 'u3@example.com', passwordHash: 'hash', role: 'PLAYER' } as any);
    vi.mocked(verifyPassword).mockResolvedValueOnce(false);
    expect(
      (await loginPost(jsonReq('http://localhost/api/auth/login', JSON.stringify({ email: 'u3@example.com', password: 'bad' }), { 'x-forwarded-for': nextIp() }))).status
    ).toBe(401);

    // HOST with tournament and no clubId -> hasClub true ('legacy_org')
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: 'h1', email: 'h1@example.com', passwordHash: 'hash', role: 'HOST' } as any);
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce({ id: 't1', clubId: null } as any);
    const hostRes = await loginPost(
      jsonReq('http://localhost/api/auth/login', JSON.stringify({ email: 'h1@example.com', password: 'pw' }), { 'x-forwarded-for': nextIp() })
    );
    expect(hostRes.status).toBe(200);
    expect((await hostRes.json()).hasClub).toBe(true);

    // DB initialization error -> 503
    const dbErr = Object.assign(new Error('boom'), { name: 'PrismaClientInitializationError' });
    vi.mocked(prisma.user.findUnique).mockRejectedValueOnce(dbErr);
    expect(
      (await loginPost(jsonReq('http://localhost/api/auth/login', JSON.stringify({ email: 'db@example.com', password: 'pw' }), { 'x-forwarded-for': nextIp() }))).status
    ).toBe(503);
  });

  // CR-003
  it.fails('login: returns 400 (not 500) on malformed JSON body (CR-003)', async () => {
    const res = await loginPost(
      jsonReq('http://localhost/api/auth/login', '{bad', { 'x-forwarded-for': nextIp() })
    );
    expect(res.status).toBe(400);
  });

  // --- POST /api/auth/register ---
  // CR-004
  it.fails('register: returns 409 Conflict (not 400) for duplicate email (CR-004)', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: 'existing' } as any);
    const res = await registerPost(
      jsonReq(
        'http://localhost/api/auth/register',
        JSON.stringify({ name: 'Dup', email: 'dup@example.com', password: 'password123' }),
        { 'x-forwarded-for': nextIp() }
      )
    );
    expect(res.status).toBe(409);
  });

  // CR-005
  it.fails('register: rejects whitespace-only password (CR-005)', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
    vi.mocked(prisma.user.create).mockResolvedValueOnce({ id: 'u1', name: 'WS', email: 'ws@example.com', role: 'PLAYER' } as any);
    const res = await registerPost(
      jsonReq(
        'http://localhost/api/auth/register',
        JSON.stringify({ name: 'WS', email: 'ws@example.com', password: '        ' }),
        { 'x-forwarded-for': nextIp() }
      )
    );
    expect(res.status).toBe(400);
  });

  // CR-005
  it.fails('register: rejects invalid non-numeric skillLevel instead of passing NaN to Prisma (CR-005)', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
    vi.mocked(prisma.user.create).mockResolvedValueOnce({ id: 'u1', name: 'SL', email: 'sl@example.com', role: 'PLAYER' } as any);
    const res = await registerPost(
      jsonReq(
        'http://localhost/api/auth/register',
        JSON.stringify({ name: 'SL', email: 'sl@example.com', password: 'password123', skillLevel: 'not-a-number' }),
        { 'x-forwarded-for': nextIp() }
      )
    );
    expect(res.status).toBe(400);
  });

  it('register: builds checkoutUrl using active tournament fallback when franchiseName set', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
    vi.mocked(prisma.user.create).mockResolvedValueOnce({ id: 'u9', name: 'Neo', email: 'neo@example.com', role: 'PLAYER' } as any);
    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce({ id: 'active-t1' } as any);
    const res = await registerPost(
      jsonReq(
        'http://localhost/api/auth/register',
        JSON.stringify({
          name: 'Neo',
          email: 'Neo@Example.com',
          password: 'password123',
          franchiseName: 'Aces',
          categories: ['Open'],
        }),
        { 'x-forwarded-for': nextIp() }
      )
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.checkoutUrl).toContain('/checkout?t=active-t1&f=Aces');
  });

  // --- POST /api/auth/guest-register ---
  it('guest-register: blocks CLOSED and PRE_REGISTRATION phases when matched by tournament id', async () => {
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({
      id: 't-closed',
      registrationPhase: 'CLOSED',
    } as any);
    expect(
      (
        await guestRegisterPost(
          jsonReq(
            'http://localhost/api/auth/guest-register',
            JSON.stringify({ name: 'G', email: 'g1@example.com', tournamentId: 't-closed' }),
            { 'x-forwarded-for': nextIp() }
          )
        )
      ).status
    ).toBe(403);

    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce({
      id: 't-pre',
      registrationPhase: 'PRE_REGISTRATION',
    } as any);
    expect(
      (
        await guestRegisterPost(
          jsonReq(
            'http://localhost/api/auth/guest-register',
            JSON.stringify({ name: 'G', email: 'g2@example.com', tournamentId: 't-pre' }),
            { 'x-forwarded-for': nextIp() }
          )
        )
      ).status
    ).toBe(403);
  });

  // CR-006
  it.fails('guest-register: enforces CLOSED phase when tournamentId is passed as slug (CR-006)', async () => {
    // Route only queries `where: { id: tournamentId }`, missing `slug`
    vi.mocked(prisma.tournament.findUnique).mockResolvedValueOnce(null);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: 'existing' } as any);
    const res = await guestRegisterPost(
      jsonReq(
        'http://localhost/api/auth/guest-register',
        JSON.stringify({ name: 'G', email: 'g3@example.com', tournamentId: 'closed-slug' }),
        { 'x-forwarded-for': nextIp() }
      )
    );
    expect(res.status).toBe(403);
  });

  // --- POST /api/public/tournaments/[id]/staff ---
  it('public staff: covers invalid role (400), not found (404), duplicate staff (400), existing user reuse', async () => {
    const props = { params: Promise.resolve({ id: 't-slug' }) };
    expect(
      (
        await publicStaffPost(
          jsonReq(
            'http://localhost/api/public/tournaments/t-slug/staff',
            JSON.stringify({ name: 'X', email: 'x@example.com', role: 'ADMIN' }),
            { 'x-forwarded-for': nextIp() }
          ),
          props
        )
      ).status
    ).toBe(400);

    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce(null);
    expect(
      (
        await publicStaffPost(
          jsonReq(
            'http://localhost/api/public/tournaments/t-slug/staff',
            JSON.stringify({ name: 'X', email: 'x@example.com', role: 'REFEREE' }),
            { 'x-forwarded-for': nextIp() }
          ),
          props
        )
      ).status
    ).toBe(404);

    vi.mocked(prisma.tournament.findFirst).mockResolvedValueOnce({ id: 't1' } as any);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: 'u1', name: 'Existing', email: 'x@example.com' } as any);
    vi.mocked(prisma.staff.findFirst).mockResolvedValueOnce({ id: 's1' } as any);
    expect(
      (
        await publicStaffPost(
          jsonReq(
            'http://localhost/api/public/tournaments/t-slug/staff',
            JSON.stringify({ name: 'X', email: 'x@example.com', role: 'MARSHALL' }),
            { 'x-forwarded-for': nextIp() }
          ),
          props
        )
      ).status
    ).toBe(400);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  // --- POST /api/payments/mpesa/stkpush ---
  // CR-007
  it.fails('stkpush: rejects unauthenticated requests with 401 per Spec 04 (CR-007)', async () => {
    process.env.GATEWAY_API_KEY = 'gw-key';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          MerchantRequestID: 'mr_qa',
          CheckoutRequestID: 'cr_qa',
        }),
      })
    );
    vi.mocked(prisma.transaction.create).mockResolvedValueOnce({ id: 'tx_qa' } as any);
    const res = await mpesaStkPushPost(
      jsonReq(
        'http://localhost/api/payments/mpesa/stkpush',
        JSON.stringify({ phoneNumber: '254712345678', amount: 50, tournamentId: 't1', name: 'Ace Squad' }),
        { 'x-forwarded-for': nextIp() }
      )
    );
    expect(res.status).toBe(401);
  });

  // --- POST /api/payments/mpesa/callback ---
  it('mpesa callback: rejects missing/wrong secret (401) and handles FAILED / duplicate idempotency', async () => {
    process.env.GATEWAY_WEBHOOK_SECRET = 'sec-123';
    expect(
      (
        await mpesaCallbackPost(
          jsonReq('http://localhost/api/payments/mpesa/callback', JSON.stringify({}))
        )
      ).status
    ).toBe(401);

    // Unknown source_reference -> ResultCode 0 ack
    vi.mocked(prisma.transaction.findFirst).mockResolvedValueOnce(null);
    const unknownRes = await mpesaCallbackPost(
      jsonReq(
        'http://localhost/api/payments/mpesa/callback',
        JSON.stringify({ gateway_transaction_id: 'g1', status: 'COMPLETED', source_reference: 'Nope' }),
        { authorization: 'Bearer sec-123' }
      )
    );
    expect((await unknownRes.json()).ResultCode).toBe(0);

    // Duplicate/replayed callback (updated.count === 0) -> no team created
    vi.mocked(prisma.transaction.findFirst).mockResolvedValueOnce({
      id: 'tx1',
      amount: 1000,
      tournamentId: 't1',
      teamName: 'Ace',
      categories: '["Open"]',
    } as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        transaction: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
        team: { create: prisma.team.create },
        ledgerEntry: { create: prisma.ledgerEntry.create },
      })
    );
    const replayRes = await mpesaCallbackPost(
      jsonReq(
        'http://localhost/api/payments/mpesa/callback',
        JSON.stringify({ gateway_transaction_id: 'g1', status: 'COMPLETED', source_reference: 'Ace' }),
        { authorization: 'Bearer sec-123' }
      )
    );
    expect((await replayRes.json()).ResultCode).toBe(0);
    expect(prisma.team.create).not.toHaveBeenCalled();
  });

  // CR-008
  it.fails('mpesa callback: correlates stripped accountRef back to spaced teamName (CR-008)', async () => {
    // stkpush transforms "Ace Squad" -> accountRef "AceSquad"
    // callback queries `where: { teamName: { startsWith: "AceSquad" } }`, which misses "Ace Squad"!
    process.env.GATEWAY_WEBHOOK_SECRET = 'sec-123';
    vi.mocked(prisma.transaction.findFirst).mockImplementationOnce((async (args: any) => {
      const prefix = args?.where?.teamName?.startsWith;
      return 'Ace Squad'.startsWith(prefix) ? ({ id: 'tx-space', amount: 50, tournamentId: 't1', teamName: 'Ace Squad', categories: '["Open"]' } as any) : null;
    }) as any);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) =>
      fn({
        transaction: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
        team: { create: vi.fn().mockResolvedValue({ id: 'team-1' }) },
        ledgerEntry: { create: vi.fn().mockResolvedValue({ id: 'le-1' }) },
      })
    );

    const res = await mpesaCallbackPost(
      jsonReq(
        'http://localhost/api/payments/mpesa/callback',
        JSON.stringify({ gateway_transaction_id: 'g2', status: 'COMPLETED', source_reference: 'AceSquad' }),
        { authorization: 'Bearer sec-123' }
      )
    );
    const data = await res.json();
    expect(data.ResultDesc).toBe('Accepted');
  });
});
