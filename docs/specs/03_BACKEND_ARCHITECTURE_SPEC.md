# 03 — Backend Architecture & Security Specification

**Repo:** `Mercy-Em-t/tennis_suite` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Base:** `origin/main` (`dd7e8b0`) | **Generated:** 2026-12-22

Authentication, RBAC, multi-tenant isolation, database client, rate limiting, payment gateways, email pathways, file uploads, and observability — with As-Is vs As-Desired V&V checklist and verbatim source code.

---

## 1. Core Backend Subsystems (As-Is)

| Subsystem | Primary Files | Implementation Summary |
|---|---|---|
| **JWT Session Auth** | `src/lib/auth.ts`, `src/lib/auth/password.ts` | HS256 JWT (`jose`) stored in `auth_token` cookie (24h TTL). Password hashing uses `bcryptjs`. |
| **RBAC API Guards** | `src/lib/auth/require-auth.ts`, `src/lib/permissions.ts` | `requireAuth(allowedRoles?)` verifies JWT + role whitelist; `requireTournamentAccess(tournamentId, allowedStaffRoles)` allows global `HOST`/`ADMIN` or approved tournament `Staff`. `verifyLifecycleAction` reads `public/3d-state-machine/permissions.json`. |
| **Multi-Tenant DB Extension** | `src/lib/prisma/tenantAwarePrisma.ts`, `scripts/eslint-plugin-tennis.mjs` | `getTenantPrisma(tournamentId)` injects `where.tournamentId` / `data.tournamentId` across 18 listed models. ESLint plugin rule `tennis/enforce-tenant-gating` currently set to `warn`. |
| **Redis & Rate Limiting** | `src/lib/redis.ts`, `src/lib/rate-limit.ts` | Upstash Redis sliding-window limiters (`checkout`: 10/60s, `ai`: 20/60s, `api`: 60/60s, `login`: 5/5m) with in-memory fallback when Upstash env vars are absent. |
| **M-Pesa Payments** | `src/app/api/payments/mpesa/stkpush/route.ts`, `callback/route.ts`, `src/lib/mpesa.ts` | Active STK Push posts to centralized `https://pay.tmsavannah.com/api/mpesa-initiate` (`GATEWAY_API_KEY`). Callback creates `Team` per category (`mpesa_receipt` fixed in `5df20b5`) and sends receipt email. Legacy direct Safaricom `src/lib/mpesa.ts` is imported in `stkpush` but unused. |
| **Stripe Payments** | `src/app/api/payments/stripe/route.ts`, `src/app/api/webhooks/stripe/route.ts` | Stripe Checkout sessions + webhook handler for team registration and `LedgerEntry` recording. |
| **Email (3 Pathways)** | `src/lib/mail/dispatch.ts`, `src/lib/email.ts`, `src/app/api/contact/route.ts` | (1) `tms-mail.tmsavannah.com` HTTP API with HS256 JWT; (2) `resend` SDK; (3) `nodemailer` raw SMTP to `tms-mail.tmsavannah.com:587` (hardcoded `to: 'memurugat@gmail.com'`). |
| **File Upload** | `src/app/api/upload/route.ts` | Writes branding images directly to `public/uploads/` on local disk. |
| **Observability** | `sentry.client.config.ts`, `sentry.server.config.ts`, `src/lib/logger.ts` | Sentry error tracking tunnelled via `/monitoring` in `next.config.ts`. |

## 2. As-Is vs As-Desired Hardening & V&V Checklist

| # | Finding / Risk | Severity | As-Desired Target | V&V Test |
|---|---|---|---|---|
| 1 | `src/lib/auth.ts` falls back to `'fallback-super-secret-key-for-development'` | **High** | Throw on startup if `JWT_SECRET` is unset in `NODE_ENV === 'production'` | Unit test verifies missing `JWT_SECRET` fails closed in prod mode |
| 2 | `requireTournamentAccess` grants global `HOST` access to ANY `tournamentId` | **High** | Verify `tournament.hostId === user.id` for `HOST` role (only `ADMIN` bypasses) | Negative RBAC test: Host A gets `403` on Host B's tournament |
| 3 | `src/app/api/upload/route.ts` writes to local `public/uploads/` (ephemeral on Vercel) | **High** | Move to Supabase Storage, Cloudflare R2, or Vercel Blob; validate MIME type & max size | Upload test confirms persistence, rejects executables/oversized files |
| 4 | `getTenantPrisma` includes `PoolTeam` (no `tournamentId` col) and omits `Transaction` | **High** | Scope `PoolTeam` via `pool: { tournamentId }` and include `Transaction` | DB isolation test proves cross-tenant queries return empty / throw |
| 5 | 3 competing email implementations + hardcoded recipient in `contact/route.ts` | **Medium** | Consolidate onto `src/lib/mail/dispatch.ts` (`tms-mail`) with env-configured contact inbox | Integration test mocks `tms-mail` HTTP endpoint for all mail triggers |
| 6 | `mpesa/callback/route.ts` doesn't check idempotency before updating `status` / doesn't write `LedgerEntry` or link `User` | **High** | Wrap update + team creation + `LedgerEntry` in `prisma.$transaction` with atomic `where: { id, status: { not: 'COMPLETED' } }` guard & webhook HMAC verification | Replay test confirms duplicate callback creates 1 team + 1 ledger entry |
| 7 | Legacy `src/lib/mpesa.ts` imported but unused in `stkpush/route.ts` | **Low** | Remove unused import & archive legacy direct-Safaricom client once confirmed unused | Dead-code audit + green build |
| 8 | `eslint.config.mjs` sets `tennis/enforce-tenant-gating` to `warn` | **Medium** | Resolve violations and re-promote `tennis/enforce-tenant-gating` to `error` in CI | `npm run lint` exits 0 with rule at `error` |

## 3. Environment Variables Reference (Names Only — No Values)

| Group | Variable Names |
|---|---|
| **Database** | `DATABASE_URL`, `DIRECT_URL` |
| **Supabase** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Auth & App** | `JWT_SECRET`, `NEXT_PUBLIC_APP_URL`, `ALLOWED_BASE_DOMAINS` |
| **Redis / Ratelimit** | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| **Sentry** | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` |
| **M-Pesa Gateway** | `GATEWAY_API_KEY`, `GATEWAY_WEBHOOK_SECRET`, `MPESA_ENVIRONMENT`, `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY` |
| **Mail Gateway** | `MAIL_SERVER_URL`, `MAIL_CLIENT_ID`, `MAIL_SECRET` |

## 4. Source Code Appendix — Key Backend & Security Modules

### `src/lib/auth.ts`

```ts
import { SignJWT, jwtVerify } from 'jose';

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-super-secret-key-for-development'
);

export interface TennisSuiteToken {
  sub: string;
  roles: string[];
  context: {
    activeRole: string;
    organizationId: string | null;
    activeTournamentId: string | null;
    assignedCourtId: string | null;
    hasClub?: boolean;
  };
}

export async function signToken(payload: TennisSuiteToken) {
  return new SignJWT(payload as any)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(secret);
}

export async function verifyToken(token: string): Promise<TennisSuiteToken | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as TennisSuiteToken;
  } catch (_error) {
    return null;
  }
}
```

### `src/lib/auth/require-auth.ts`

```ts
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

export interface AuthPayload {
  id: string;
  role: string;
}

/**
 * Reusable server-side authentication guard for API Route Handlers.
 *
 * Usage (inside any route.ts):
 *   const authResult = await requireAuth(['HOST', 'ADMIN']);
 *   if (authResult instanceof NextResponse) return authResult;
 *   const { id: userId, role } = authResult;
 *
 * @param allowedRoles - Optional whitelist of roles (uppercase). If omitted, any authenticated
 *   user is permitted. If provided, a valid token with a non-matching role returns 403.
 * @returns AuthPayload on success, or a NextResponse (401/403) on failure.
 */
export async function requireAuth(
  allowedRoles?: string[]
): Promise<AuthPayload | NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  if (!token) {
    return NextResponse.json(
      { error: 'Unauthorized: No session token found.' },
      { status: 401 }
    );
  }

  const payload = await verifyToken(token);

  if (!payload) {
    return NextResponse.json(
      { error: 'Unauthorized: Invalid or expired session.' },
      { status: 401 }
    );
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = (payload.roles[0] || 'PLAYER').toUpperCase();
    if (!allowedRoles.map(r => r.toUpperCase()).includes(role)) {
      return NextResponse.json(
        {
          error: `Forbidden: Role '${role}' does not have permission to access this resource.`,
        },
        { status: 403 }
      );
    }
  }

  return { id: payload.sub, role: (payload.roles[0] || 'PLAYER').toUpperCase() };
}




export interface TournamentAuthPayload extends AuthPayload {
  staffRole?: string; // If they are accessing via a staff role instead of global role
}

/**
 * Reusable server-side authentication guard for Tournament-specific resources.
 * Allows access if the user is a global HOST/ADMIN, OR if they are an approved
 * staff member for the tournament with one of the allowed roles.
 */
export async function requireTournamentAccess(
  tournamentId: string,
  allowedStaffRoles: string[] = ['REFEREE']
): Promise<TournamentAuthPayload | NextResponse> {
  // 1. Basic Auth check (allow any logged-in user initially to inspect their identity)
  const baseAuth = await requireAuth();
  if (baseAuth instanceof NextResponse) return baseAuth;
  
  const user = baseAuth as AuthPayload;
  
  // 2. Global Role Fast-Path
  if (user.role === 'HOST' || user.role === 'ADMIN') {
    return { ...user };
  }

  // 3. Tournament Staff Check
  const staffRecord = await prisma.staff.findFirst({
    where: {
      userId: user.id,
      tournamentId,
      status: 'APPROVED',
      role: { in: allowedStaffRoles }
    }
  });

  if (staffRecord) {
    return { ...user, staffRole: staffRecord.role };
  }

  // 4. Deny Access
  return NextResponse.json(
    { error: 'Forbidden: You do not have permission to access this tournament.' },
    { status: 403 }
  );
}
```

### `src/lib/auth/password.ts`

```ts
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

/**
 * Hashes a plain-text password using bcrypt.
 * Use during registration / password-change flows only.
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/**
 * Compares a plain-text password against a stored bcrypt hash.
 * Returns true if they match, false otherwise.
 */
export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
```

### `src/lib/permissions.ts`

```ts
import * as fs from 'fs';
import * as path from 'path';

let permissionsCache: any = null;

function loadPermissions() {
  if (!permissionsCache) {
    try {
      const filePath = path.join(process.cwd(), 'public', '3d-state-machine', 'permissions.json');
      const data = fs.readFileSync(filePath, 'utf8');
      permissionsCache = JSON.parse(data);
    } catch (e) {
      console.error('Failed to load permissions.json', e);
      permissionsCache = { stages: {} };
    }
  }
  return permissionsCache;
}

/**
 * Validates whether a specific user role is allowed to perform an action
 * during the given lifecycle stage.
 * 
 * @param lifecyclePhase - The current lifecycle phase of the tournament (e.g., 'PRE_TOURNAMENT')
 * @param action - The action the user is attempting (e.g., 'Record Score')
 * @param userRole - The authenticated role of the user (e.g., 'REFEREE')
 * @returns boolean indicating whether the action is permitted
 */
export function verifyLifecycleAction(
  lifecyclePhase: string,
  action: string,
  userRole: string
): boolean {
  const perms = loadPermissions();
  
  const stage = perms.stages[lifecyclePhase];
  if (!stage) {
    console.warn(`[Permissions] Unknown lifecycle phase: ${lifecyclePhase}`);
    return false;
  }
  
  const actionPerms = stage.actions[action];
  if (!actionPerms) {
    console.warn(`[Permissions] Unknown action: ${action} in phase ${lifecyclePhase}`);
    return false;
  }
  
  const allowedRoles: string[] = actionPerms.allowedRoles || [];
  return allowedRoles.includes(userRole.toUpperCase());
}
```

### `src/lib/prisma.ts`

```ts
import { PrismaClient } from '@prisma/client';
import { matchEventEmitter } from './eventEmitter';

const prismaClientSingleton = () => {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  }).$extends({
    query: {
      match: {
        async update({ args, query }) {
          const result = await query(args);
          // Emit an event that this match was updated
          matchEventEmitter.emit(`matchUpdated:${result.id}`, result);
          return result;
        },
      },
    },
  });
};

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined;
};

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

### `src/lib/prisma/tenantAwarePrisma.ts`

```ts
import { prisma } from '../prisma';

export function getTenantPrisma(tournamentId: string) {
  if (!tournamentId) {
    throw new Error('tournamentId is required for tenant isolation');
  }

  // Create an extension that automatically injects tournamentId into where clauses
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const modelsRequiringTenantId = [
            'Team', 'Pool', 'Match', 'Court', 'Staff', 'AuditLog', 
            'PreOrder', 'PlayerStat', 'FanPrediction', 'RainmakerFee', 
            'PartnerPayout', 'LedgerEntry', 'SponsorROI', 'Equipment', 
            'BallCan', 'FreeAgent', 'IncidentReport', 'PoolTeam'
          ];

          if (modelsRequiringTenantId.includes(model)) {
            if (['findUnique', 'findFirst', 'findMany', 'count', 'update', 'updateMany', 'delete', 'deleteMany'].includes(operation)) {
              if (!args) {
                args = { where: {} } as any;
              } else if (!(args as any).where) {
                (args as any).where = {};
              }
              // Enforce tournamentId
              (args as any).where.tournamentId = tournamentId;
            } else if (['create', 'createMany'].includes(operation)) {
              if (operation === 'create') {
                  if (!(args as any).data) (args as any).data = {};
                  (args as any).data.tournamentId = tournamentId;
              } else if (operation === 'createMany') {
                  if (Array.isArray((args as any).data)) {
                      (args as any).data = (args as any).data.map((item: any) => ({ ...item, tournamentId }));
                  }
              }
            }
          }
          return query(args);
        },
      },
    },
  });
}
```

### `src/lib/redis.ts`

```ts
import { Redis } from '@upstash/redis';

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || '';
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || '';
export const isRedisConfigured = redisUrl.startsWith('https');

/**
 * Shared Upstash Redis client.
 */
export const redis = isRedisConfigured
  ? new Redis({ url: redisUrl, token: redisToken })
  : (null as unknown as Redis);
```

### `src/lib/rate-limit.ts`

```ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

/**
 * Shared Redis client for all rate limiters.
 * Requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in the environment.
 */
const redisUrl = process.env.UPSTASH_REDIS_REST_URL || '';
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || '';
const isRedisConfigured = redisUrl.startsWith('https');

const redis = isRedisConfigured
  ? new Redis({ url: redisUrl, token: redisToken })
  : (null as unknown as Redis); // We won't use it if not configured

class MemoryLimiter {
  private store: Map<string, { count: number; resetAt: number }> = new Map();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number, windowStr: string) {
    this.maxRequests = maxRequests;
    const value = parseInt(windowStr.split(' ')[0]);
    const unit = windowStr.split(' ')[1];
    let ms = value * 1000;
    if (unit === 'm') ms *= 60;
    else if (unit === 'h') ms *= 3600;
    this.windowMs = ms;
  }

  async limit(identifier: string) {
    const now = Date.now();
    let record = this.store.get(identifier);

    if (!record || now > record.resetAt) {
      record = { count: 0, resetAt: now + this.windowMs };
    }

    record.count++;
    this.store.set(identifier, record);

    const success = record.count <= this.maxRequests;
    const remaining = Math.max(0, this.maxRequests - record.count);

    return { success, limit: this.maxRequests, remaining, reset: record.resetAt };
  }
}

/**
 * Checkout limiter — 10 requests per user/IP per 60-second sliding window.
 * Protects against billing abuse on the Stripe checkout initiation endpoint.
 */
export const checkoutLimiter = isRedisConfigured ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '60 s'),
  analytics: true,
  prefix: 'ratelimit:checkout',
}) : new MemoryLimiter(10, '60 s');

/**
 * AI limiter — 20 requests per user/IP per 60-second sliding window.
 * Protects against runaway LLM token spend on AI generation endpoints.
 */
export const aiLimiter = isRedisConfigured ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, '60 s'),
  analytics: true,
  prefix: 'ratelimit:ai',
}) : new MemoryLimiter(20, '60 s');

/**
 * General API limiter — 60 requests per user/IP per 60-second sliding window.
 * Broad protection for other sensitive endpoints.
 */
export const apiLimiter = isRedisConfigured ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(60, '60 s'),
  analytics: true,
  prefix: 'ratelimit:api',
}) : new MemoryLimiter(60, '60 s');

/**
 * Login limiter — 5 requests per user/IP per 5-minute sliding window.
 * Protects against brute-force credential stuffing on the auth endpoint.
 */
export const loginLimiter = isRedisConfigured ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '5 m'),
  analytics: true,
  prefix: 'ratelimit:login',
}) : new MemoryLimiter(5, '5 m');

/**
 * Extracts the best available IP identifier from a Request.
 * Falls back to a constant so rate limiting degrades gracefully in local dev.
 */
export function getIpIdentifier(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    request.headers.get('x-real-ip') ??
    '127.0.0.1'
  );
}
```

### `src/lib/mail/dispatch.ts`

```ts
import * as jose from 'jose';

const MAIL_SERVER_URL = process.env.MAIL_SERVER_URL || 'https://tms-mail.tmsavannah.com';
const CLIENT_ID = process.env.MAIL_CLIENT_ID || '';
const CLIENT_SECRET = process.env.MAIL_SECRET || '';

/**
 * Generates a short-lived JWT for authenticating with the mail server.
 */
async function getHighwayToken() {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('Mail server credentials are not configured.');
  }

  const secret = new TextEncoder().encode(CLIENT_SECRET);
  const alg = 'HS256';

  return await new jose.SignJWT({ client_id: CLIENT_ID, domain: 'sports.tmsavannah.com' })
    .setProtectedHeader({ alg })
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(secret);
}

/**
 * Dispatches an email using a predefined template on the mail server.
 */
export async function sendTemplateEmail({
  to,
  template,
  variables = {},
  messageType = 'transactional'
}: {
  to: string;
  template: string;
  variables?: Record<string, string | number | boolean>;
  messageType?: string;
}) {
  try {
    const token = await getHighwayToken();
    const response = await fetch(`${MAIL_SERVER_URL}/api/dispatch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-highway-token': token
      },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        to,
        template,
        variables,
        message_type: messageType
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Mail Server Error (${response.status}):`, errorText);
      return { success: false, error: errorText };
    }

    const result = await response.json();
    return { success: true, result };
  } catch (error) {
    console.error('Failed to send template email:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

/**
 * Dispatches a raw HTML email.
 */
export async function sendRawEmail({
  to,
  subject,
  html,
  messageType = 'transactional',
  from,
  cc,
  replyTo,
  isNoReply
}: {
  to: string;
  subject: string;
  html: string;
  messageType?: string;
  from?: string;
  cc?: string;
  replyTo?: string;
  isNoReply?: boolean;
}) {
  try {
    const token = await getHighwayToken();
    const response = await fetch(`${MAIL_SERVER_URL}/api/dispatch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-highway-token': token
      },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        to,
        subject,
        html,
        message_type: messageType,
        ...(from && { from }),
        ...(cc && { cc }),
        ...(replyTo && { replyTo }),
        ...(isNoReply !== undefined && { isNoReply })
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Mail Server Error (${response.status}):`, errorText);
      return { success: false, error: errorText };
    }

    const result = await response.json();
    return { success: true, result };
  } catch (error) {
    console.error('Failed to send raw email:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
```

### `src/lib/email.ts`

```ts
import { logger } from './logger';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

/**
 * Scaffolding for the active SMTP server.
 * The user will wire this into their provider (e.g. Resend, SendGrid) later.
 */
export async function sendEmail(payload: EmailPayload) {
  logger.info(`[Email Scaffolding] Sending Email to ${payload.to}`, {
    subject: payload.subject,
    htmlPreview: payload.html.substring(0, 150) + '...'
  });
  
  // Simulate success
  return true;
}
```

### `src/lib/mpesa.ts`

```ts
export const MPESA_ENV = process.env.MPESA_ENVIRONMENT || 'sandbox';
export const CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY || '';
export const CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET || '';
export const PASSKEY = process.env.MPESA_PASSKEY || '';
export const SHORTCODE = process.env.MPESA_SHORTCODE || '174379';
export const TILL_NUMBER = process.env.MPESA_TILL_NUMBER || '';

const BASE_URL = MPESA_ENV === 'live' 
  ? 'https://api.safaricom.co.ke' 
  : 'https://sandbox.safaricom.co.ke';

export async function getMpesaAccessToken(): Promise<string> {
  if (!CONSUMER_KEY || !CONSUMER_SECRET) {
    throw new Error(`Missing M-Pesa Credentials. KEY: ${!!CONSUMER_KEY}, SECRET: ${!!CONSUMER_SECRET}`);
  }
  const credentials = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString('base64');

  try {
    const res = await fetch(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${credentials}`,
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Safaricom API Error: ${res.status} ${res.statusText} - ${errorText}`);
    }

    const data = await res.json();
    return data.access_token;
  } catch (error: any) {
    throw new Error(`M-Pesa token generation error: ${error.message}`);
  }
}

function generatePassword(timestamp: string): string {
  return Buffer.from(`${SHORTCODE}${PASSKEY}${timestamp}`).toString('base64');
}

export async function initiateStkPush(phoneNumber: string, amount: number, accountReference: string, transactionDesc: string) {
  const token = await getMpesaAccessToken();

  // Phone number needs to be in 2547XXXXXXXX format
  let formattedPhone = phoneNumber.replace(/[^0-9]/g, '');
  if (formattedPhone.startsWith('0')) formattedPhone = `254${formattedPhone.substring(1)}`;
  if (formattedPhone.startsWith('+')) formattedPhone = formattedPhone.substring(1);

  const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').substring(0, 14);
  const password = generatePassword(timestamp);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://tennis-suite.vercel.app';
  const callbackUrl = `${baseUrl}/api/payments/mpesa/callback`;

  // For Buy Goods, PartyB is the Till Number, but BusinessShortCode (and Password) uses the Head Office Shortcode.
  const isBuyGoods = !!TILL_NUMBER && TILL_NUMBER !== SHORTCODE;

  const payload = {
    BusinessShortCode: SHORTCODE,
    Password: password,
    Timestamp: timestamp,
    TransactionType: isBuyGoods ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
    Amount: amount,
    PartyA: formattedPhone,
    PartyB: isBuyGoods ? TILL_NUMBER : SHORTCODE,
    PhoneNumber: formattedPhone,
    CallBackURL: callbackUrl,
    AccountReference: accountReference,
    TransactionDesc: transactionDesc,
  };

  const response = await fetch(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.errorMessage || 'M-Pesa STK Push failed');
  }

  return data;
}
```

### `src/app/api/payments/mpesa/stkpush/route.ts`

```ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { initiateStkPush } from '@/lib/mpesa';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { phoneNumber, amount, tournamentId, name, categories, email } = await request.json();

    if (!phoneNumber || !amount || !tournamentId || !name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Attempt the STK Push via Gateway
    const accountRef = name.substring(0, 12).replace(/[^a-zA-Z0-9]/g, '');
    const transactionDesc = `Payment for ${accountRef}`;

    const gatewayRes = await fetch('https://pay.tmsavannah.com/api/mpesa-initiate', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GATEWAY_API_KEY}`
      },
      body: JSON.stringify({
        source_app: 'sports',
        source_reference: accountRef,
        amount,
        phone_number: phoneNumber,
        webhook_url: 'https://sports.tmsavannah.com/api/payments/mpesa/callback',
        customer_email: email
      })
    });
    
    const mpesaRes = await gatewayRes.json();
    if (!gatewayRes.ok || !mpesaRes.success) {
      throw new Error(mpesaRes.error || mpesaRes.message || 'Gateway STK Push failed');
    }

    // Save the pending transaction
    const transaction = await prisma.transaction.create({
      data: {
        amount,
        phoneNumber,
        merchantRequestId: mpesaRes.MerchantRequestID,
        checkoutRequestId: mpesaRes.CheckoutRequestID,
        tournamentId,
        teamName: name,
        categories: JSON.stringify({ list: categories || [], email }),
      }
    });

    return NextResponse.json({
      success: true,
      checkoutRequestId: mpesaRes.CheckoutRequestID,
      transactionId: transaction.id
    });
  } catch (error: any) {
    console.error('[stkpush]', error);
    return NextResponse.json({ error: error.message || 'STK Push failed' }, { status: 500 });
  }
}
```

### `src/app/api/payments/mpesa/callback/route.ts`

```ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendTemplateEmail } from '@/lib/mail/dispatch';

export async function POST(request: Request) {
  try {
    // Verify Gateway Webhook Secret
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.GATEWAY_WEBHOOK_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await request.json();

    if (!payload.gateway_transaction_id) {
      console.error("Invalid Gateway Callback Payload", payload);
      return NextResponse.json({ ResultCode: 1, ResultDesc: "Invalid Payload" });
    }

    const { status, amount: gatewayAmount, mpesa_receipt, raw_result_code, raw_result_desc, source_reference } = payload;
    const isSuccess = status === 'COMPLETED';

    // Find the pending transaction using teamName (which was passed as source_reference)
    const transaction = await prisma.transaction.findFirst({
      where: { teamName: { startsWith: source_reference } },
      orderBy: { createdAt: 'desc' }
    });

    if (!transaction) {
      console.warn("Callback received for unknown source_reference", source_reference);
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted but transaction not found" });
    }

    // Update the transaction status
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: isSuccess ? 'COMPLETED' : 'FAILED',
        mpesaReceiptNumber: mpesa_receipt,
      }
    });

    // If successful, create the Team
    if (isSuccess && transaction.status !== 'COMPLETED') {
      try {
        const catData = JSON.parse(transaction.categories || '{}');
        const categoriesList: string[] = catData.list || [];
        
        if (categoriesList.length === 0) {
          // Fallback if no categories
          await prisma.team.create({
            data: {
              franchiseName: transaction.teamName,
              tournamentId: transaction.tournamentId,
              status: 'ACTIVE',
              categories: JSON.stringify(["Open"]),
            }
          });
          console.log(`[MPESA CALLBACK] Created fallback team ${transaction.teamName}`);
        } else {
          // Create a team per category
          for (const cat of categoriesList) {
            await prisma.team.create({
              data: {
                franchiseName: transaction.teamName, // Ideally the frontend sets partner name here if it's doubles
                tournamentId: transaction.tournamentId,
                status: 'ACTIVE',
                categories: JSON.stringify([cat]),
              }
            });
            console.log(`[MPESA CALLBACK] Created team ${transaction.teamName} for category ${cat}`);
          }
        }

        // Try sending confirmation email
        try {
          if (catData.email) {
            const tournament = await prisma.tournament.findUnique({ where: { id: transaction.tournamentId } });
            await sendTemplateEmail({
              to: catData.email,
              template: 'registration_success',
              variables: {
                team_name: transaction.teamName,
                tournament_name: tournament?.name || 'Tournament',
                cta_url: `https://sports.tmsavannah.com/tournaments/${tournament?.id}`,
                cta_label: 'View Tournament'
              }
            });
            console.log(`[MPESA CALLBACK] Registration email sent to ${catData.email}`);
          }
        } catch (emailErr) {
          console.error("Failed to send registration email:", emailErr);
        }

      } catch (teamError) {
        console.error("Error creating team after payment", teamError);
      }
    }

    // Safaricom requires this exact JSON response format to acknowledge receipt
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: "Accepted"
    });

  } catch (error) {
    console.error('[mpesa/callback] error', error);
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Internal Server Error" }, { status: 500 });
  }
}
```

### `src/app/api/upload/route.ts`

```ts
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Ensure the uploads directory exists
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Clean filename and add timestamp to prevent overwrites
    const originalName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const fileName = `${Date.now()}-${originalName}`;
    const filePath = path.join(uploadDir, fileName);

    // Write file to public/uploads
    fs.writeFileSync(filePath, buffer);

    // Return the public URL path
    const url = `/uploads/${fileName}`;

    return NextResponse.json({ success: true, url });
  } catch (error: any) {
    console.error('File upload error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
```

### `src/app/api/contact/route.ts`

```ts
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    
    // Connect to the SMTP server at tms-mail.tmsavannah.com
    const transporter = nodemailer.createTransport({
      host: 'tms-mail.tmsavannah.com',
      port: 587, // standard SMTP port, could also be 465 or 25
      secure: false, // true for 465, false for other ports
      // auth: { user: '...', pass: '...' } // Omitted if unauthenticated
    });

    await transporter.sendMail({
      from: '"Tennis Suite Contact" <no-reply@tennissuite.dev>',
      to: 'memurugat@gmail.com', // Updated to use the requested email
      subject: `New Contact from ${data.name}`,
      text: `Name: ${data.name}\nEmail: ${data.email}\n\nMessage:\n${data.message}`,
      html: `<p><strong>Name:</strong> ${data.name}</p><p><strong>Email:</strong> ${data.email}</p><p><strong>Message:</strong></p><p>${data.message}</p>`
    });
    
    console.log('[Contact Us Submission]', data);
    
    return NextResponse.json({ success: true, message: 'Message received. We will be in touch shortly.' });
  } catch (error) {
    console.error('Contact form error:', error);
    return NextResponse.json({ error: 'Failed to submit form' }, { status: 500 });
  }
}
```

### `scripts/eslint-plugin-tennis.mjs`

```js
const tenantModels = ['match', 'team', 'pool', 'court', 'poolTeam', 'incidentReport'];
const unsafeMethods = ['findUnique', 'update', 'delete'];

const enforceTenantGating = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce row-level context gating for tenant models in tournament routes',
    },
    messages: {
      unsafeMethod: "Cross-contamination risk: Avoid using '{{method}}' on tenant model '{{model}}'. Use '{{safeMethod}}' and include tournamentId in the where clause.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        // Only run on files within tournaments/[id] or similar tenant contexts
        const filename = context.filename || context.getFilename();
        const normalized = filename.replace(/\\/g, '/');
        
        // Target specifically the tournament contexts where IDOR is a risk
        if (!normalized.includes('api/tournaments/[id]')) {
          return;
        }

        // Look for prisma.[model].[method] or tx.[model].[method]
        if (node.callee.type === 'MemberExpression') {
          const methodNode = node.callee.property;
          if (methodNode && methodNode.type === 'Identifier') {
            const method = methodNode.name;
            if (unsafeMethods.includes(method)) {
              
              // Check the object it's called on
              const objectNode = node.callee.object;
              if (objectNode && objectNode.type === 'MemberExpression') {
                const modelNode = objectNode.property;
                if (modelNode && modelNode.type === 'Identifier') {
                  const model = modelNode.name;
                  
                  if (tenantModels.includes(model)) {
                    // It's an unsafe method on a tenant model within a tenant context
                    const safeMethod = method === 'findUnique' ? 'findFirst' : `${method}Many`;
                    
                    context.report({
                      node,
                      messageId: 'unsafeMethod',
                      data: {
                        method,
                        model,
                        safeMethod,
                      }
                    });
                  }
                }
              }
            }
          }
        }
      }
    };
  }
};

export const rules = {
  'enforce-tenant-gating': enforceTenantGating,
};

export default {
  rules
};
```
