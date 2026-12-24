# 05 — Network, Routing & Realtime Specification

**Repo:** `Mercy-Em-t/tennis_suite` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Base:** `origin/main` (`dd7e8b0`) | **Generated:** 2026-12-22

Edge routing, multi-tenant subdomains, SSE/realtime fan-out architecture, offline-first sync & OSI protocol, external network boundaries, webhooks, and verbatim source code.

---

## 1. Edge Routing & Multi-Tenant Host Resolution (`src/middleware.ts`)

| Request Pattern | Behavior (As-Is) | Notes |
|---|---|---|
| `/dashboards/referee*` | Redirect to `/referee*` | Enforces Gate 2 policy. |
| `/_next/*`, `/api/*`, `/public/*`, `/login`, `/register`, `/`, `/tournaments*`, `*/marketing*` | Pass through (`NextResponse.next()`) | API routes enforce their own auth guards (`requireAuth` / `requireTournamentAccess`). |
| `/app*`, `/referee*`, `/dashboards*` | Require valid `auth_token` JWT cookie; check role-to-dashboard allowlist; redirect unauthorized (`303`) & log to `/api/audit` | Check edge audit `fetch()` latency/failure behavior under load. |
| Host starts with `app.` | Rewrite `/referee*` & `/tournaments*` to `/app/dashboards*`, else `/app*` | App subdomain multi-surface routing. |
| Host not in `ALLOWED_BASE_DOMAINS` (`localhost`, `sports.tmsavannah.com`, `tennis-suite.vercel.app`) | Rewrite to `/clubs/[hostname]/*` | Custom white-label club domains (verify `/clubs/[hostname]` route exists before onboarding custom domains!). |
| Next.js 16 Deprecation | `src/middleware.ts` prints `middleware` to `proxy` warning | Plan clean migration to `src/proxy.ts` when removing `src/middleware.ts` (never keep both). |

## 2. Realtime / Server-Sent Events (SSE) Inventory

| Endpoint | Purpose | Current Transport / Fan-Out |
|---|---|---|
| `/api/broadcast/sse` | Global / broadcast overlay score updates | In-memory `EventEmitter` |
| `/api/ticker/sse` | Public live score ticker | Check emitter / polling source |
| `/api/matches/[matchId]/stream` | Single-match live telemetry stream | Match-scoped SSE |
| `/api/pools/[poolId]/stream` | Pool standings & bracket updates | Pool-scoped SSE |
| `/api/tournaments/[id]/registration-stream` | Live registration feed in host dashboard | Tournament-scoped SSE |
| `/api/monitor/stream` | System monitor heartbeat/health stream | Monitor SSE |
| `/api/operations/stream` | Operations shift/dispatch event stream | Ops SSE |

**Serverless Scaling Risk:** In-memory `EventEmitter` (`src/lib/eventEmitter.ts`) only notifies SSE listeners connected to the **same** Node.js instance. On Vercel serverless (multiple concurrent instances), score updates will silently miss spectators on other instances unless backed by **Upstash Redis Pub/Sub**, **Ably/Pusher**, or **Supabase Realtime**.

## 3. Offline-First & OSI Layer Protocol

- **Client Queue (`src/lib/resilience/OfflineSyncManager.ts`):** Persists `SyncAction { eventId, matchId, action, timestamp, sequence }` in `localStorage` (`tennis_suite_sync_queue`), replays on `online` events and every `3000ms` via interval loop.
- **Conflict Resolution (Split-Brain):** Exposes `registerConflictHandler((serverScore, localScore, resolve) => ...)` letting the referee pick `'SERVER'` or `'LOCAL'`.
- **Server Endpoints:** `/api/sync/offline` (batch replay), `/api/osi/message` (OSI session/transport envelope), `/api/cron/flush-scores` (flushes Redis `system:dirty_matches` buffer to Postgres).
- **As-Desired V&V:** Test duplicate `eventId` idempotency, out-of-order `sequence` handling, browser tab reload mid-offline queue, and concurrent updates from Referee tablet + Watch PWA.

## 4. External Network Boundaries & Webhooks

| External Service | Direction | Protocol / Auth | Env Vars / Config |
|---|---|---|---|
| **Supabase PostgreSQL** | Outbound | Postgres TCP / pooled (`DATABASE_URL`) + direct (`DIRECT_URL`) | `DATABASE_URL`, `DIRECT_URL` |
| **Upstash Redis** | Outbound | HTTPS REST (`@upstash/redis`) | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| **TMS Pay Gateway (`pay.tmsavannah.com`)** | Outbound + Inbound Webhook | HTTPS Bearer `GATEWAY_API_KEY`; callback to `/api/payments/mpesa/callback` | `GATEWAY_API_KEY`, `GATEWAY_WEBHOOK_SECRET` |
| **Stripe** | Outbound + Inbound Webhook | HTTPS SDK; webhook `/api/webhooks/stripe` | Stripe signature verification required |
| **TMS Mail (`tms-mail.tmsavannah.com`)** | Outbound | HTTPS `/api/dispatch` w/ 5m HS256 JWT (`x-highway-token`); also SMTP `:587` in `contact/route.ts` | `MAIL_SERVER_URL`, `MAIL_CLIENT_ID`, `MAIL_SECRET` |
| **Sentry** | Outbound (tunnelled) | Next.js tunnel route `/monitoring` (bypasses ad-blockers) | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` |

## 5. Source Code Appendix — Network, Realtime & Resilience

### `src/middleware.ts`

```ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';

// Helper to record audit logs via the edge-compatible API route
async function logUnauthorizedAccess(req: NextRequest, role: string, sub: string) {
  try {
    const auditPayload = {
      userId: sub,
      role: role,
      action: 'UNAUTHORIZED_ACCESS',
      resource: req.nextUrl.pathname,
      ipAddress: req.headers.get('x-forwarded-for') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
      details: 'User attempted to access a restricted dashboard without correct role.',
    };

    const baseUrl = req.nextUrl.origin;
    await fetch(`${baseUrl}/api/audit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(auditPayload),
    });
  } catch (error) {
    console.warn('[Middleware] Failed to log unauthorized access:', error);
  }
}

const defaultBaseDomains = ['localhost', 'sports.tmsavannah.com', 'tennis-suite.vercel.app'];

function normalizeDomain(domain: string) {
  return domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/\.$/, '');
}

function getAllowedDomains() {
  const configuredDomains = process.env.ALLOWED_BASE_DOMAINS
    ?.split(',')
    .map((domain) => normalizeDomain(domain))
    .filter(Boolean);

  return Array.from(new Set([...(configuredDomains ?? []), ...defaultBaseDomains.map(normalizeDomain)]));
}

export async function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const pathname = req.nextUrl.pathname || '/';
  url.pathname = pathname;

  // Gate 2 Policy: Enforce /referee
  if (pathname.startsWith('/dashboards/referee')) {
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = pathname.replace(/^\/dashboards\/referee/, '/referee');
    return NextResponse.redirect(redirectUrl);
  }

  // Exclude API routes, static assets, marketing, login, register, and tournament public profiles
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/public') ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/' ||
    pathname.startsWith('/tournaments') ||
    pathname.includes('/marketing')
  ) {
    return NextResponse.next();
  }

  // Guard the /app private routes
  if (pathname.startsWith('/app') || pathname.startsWith('/referee') || pathname.startsWith('/dashboards')) {
    const token = req.cookies.get('auth_token')?.value;

    if (!token) {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(loginUrl, { status: 303 });
    }

    const payload = await verifyToken(token);
    
    if (!payload) {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('error', 'invalid_session');
      return NextResponse.redirect(loginUrl, { status: 303 });
    }

    // Determine Role
    let role = 'PLAYER';
    if (payload.context?.activeRole) {
      role = payload.context.activeRole.toLowerCase();
    } else if (payload.roles && payload.roles.length > 0) {
      role = payload.roles[0].toLowerCase();
    }
    
    // RBAC Routing Checks
    let requestedDashboard = '';
    const pathSegments = pathname.split('/');
    if (pathname.startsWith('/app/dashboards/')) {
      requestedDashboard = pathSegments[3]; 
    } else if (pathname.startsWith('/dashboards/')) {
      requestedDashboard = pathSegments[2];
    } else if (pathname.startsWith('/referee')) {
      requestedDashboard = 'referee';
    }

    if (requestedDashboard) {
      let isAllowed = false;

      if (requestedDashboard === 'tournaments') {
        isAllowed = true;
      } else if (role === 'admin') {
        isAllowed = true;
      } else if (role === 'host') {
        if (requestedDashboard === 'host' || requestedDashboard === 'player') isAllowed = true;
      } else if (role === 'player') {
        if (requestedDashboard === 'player' || requestedDashboard === 'host') isAllowed = true;
      } else if (role === 'referee' || role === 'umpire') {
        if (requestedDashboard === 'referee' || requestedDashboard === 'player' || requestedDashboard === 'umpire') isAllowed = true;
      } else if (role === 'marshall') {
        if (requestedDashboard === 'marshall' || requestedDashboard === 'player') isAllowed = true;
      } else if (role === 'director' || role === 'delegate') {
        if (requestedDashboard === 'director' || requestedDashboard === 'player' || requestedDashboard === 'delegate') isAllowed = true;
      } else if (role === 'broadcast' || role === 'broadcaster' || role === 'network') {
        if (requestedDashboard === 'broadcast' || requestedDashboard === 'broadcaster' || requestedDashboard === 'network' || requestedDashboard === 'player') isAllowed = true;
      } else if (role === 'monitor') {
        if (requestedDashboard === 'monitor' || requestedDashboard === 'player') isAllowed = true;
      } else if (role === 'manager') {
        if (requestedDashboard === 'manager') isAllowed = true;
      }

      if (!isAllowed) {
        await logUnauthorizedAccess(req, role, payload.sub);
        // Special redirect for referee due to Gate 2 policy
        let fallbackPath = `/app/dashboards/${role}`;
        if (role === 'referee') {
          fallbackPath = '/referee';
        } else if (role === 'broadcast' || role === 'network') {
          fallbackPath = '/app/dashboards/broadcaster';
        }
        
        const fallbackUrl = new URL(fallbackPath, req.url);
        fallbackUrl.searchParams.set('error', 'forbidden');
        return NextResponse.redirect(fallbackUrl, { status: 303 });
      }
    }
  }

  // 2. Subdomain Routing Logic
  let hostname = req.headers.get('host') || '';
  hostname = normalizeDomain(hostname.split(':')[0]); // normalize port

  const allowedDomains = getAllowedDomains();
  const isAppSubdomain = hostname.startsWith('app.');

  // App Subdomain Routing
  if (isAppSubdomain) {
    if (url.pathname.startsWith('/referee')) {
      url.pathname = `/app/dashboards${url.pathname}`;
    } else if (url.pathname.startsWith('/tournaments')) {
      url.pathname = `/app/dashboards${url.pathname}`;
    } else if (!url.pathname.startsWith('/app')) {
      url.pathname = `/app${url.pathname}`;
    }
    return NextResponse.rewrite(url);
  }

  // Custom Multi-Tenant Club Domains
  const isBaseDomain = allowedDomains.some(domain => hostname === domain);
  if (!isBaseDomain && !isAppSubdomain) {
    url.pathname = `/clubs/${hostname}${url.pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

### `src/lib/eventEmitter.ts`

```ts
import { EventEmitter } from 'events';

// Create a global singleton event emitter to survive Next.js HMR in development
// and provide a simple in-memory pub/sub mechanism.
const globalForEvents = global as unknown as { matchEventEmitter: EventEmitter };

export const matchEventEmitter =
  globalForEvents.matchEventEmitter || new EventEmitter();

if (process.env.NODE_ENV !== 'production') {
  globalForEvents.matchEventEmitter = matchEventEmitter;
}
```

### `src/lib/resilience/OfflineSyncManager.ts`

```ts
export interface SyncAction {
  eventId: string;
  matchId: string;
  action: string;
  timestamp: number;
  sequence: number;
}

export type ConflictResolutionHandler = (
  serverScore: any,
  localScore: any,
  resolve: (choice: 'SERVER' | 'LOCAL') => void
) => void;

class OfflineSyncManagerClass {
  private queueKey = 'tennis_suite_sync_queue';
  private syncInterval: ReturnType<typeof setInterval> | null = null;
  private isSyncing = false;
  private conflictHandler: ConflictResolutionHandler | null = null;
  private currentSequence = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const q = this.getQueue();
      if (q.length > 0) {
        this.currentSequence = Math.max(...q.map(a => a.sequence)) + 1;
      }
    }
  }

  public registerConflictHandler(handler: ConflictResolutionHandler) {
    this.conflictHandler = handler;
  }

  public startSyncLoop(intervalMs = 3000) {
    if (typeof window === 'undefined') return;
    if (this.syncInterval) clearInterval(this.syncInterval);
    
    this.syncInterval = setInterval(() => this.syncNow(), intervalMs);
    window.addEventListener('online', () => this.syncNow());
  }

  public stopSyncLoop() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  private getQueue(): SyncAction[] {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem(this.queueKey) || '[]');
    } catch {
      return [];
    }
  }

  private setQueue(queue: SyncAction[]) {
    localStorage.setItem(this.queueKey, JSON.stringify(queue));
  }

  public pushAction(matchId: string, action: string) {
    const q = this.getQueue();
    const eventId = crypto.randomUUID();
    const syncAction: SyncAction = {
      eventId,
      matchId,
      action,
      timestamp: Date.now(),
      sequence: this.currentSequence++,
    };
    q.push(syncAction);
    this.setQueue(q);
    
    // Attempt immediate sync
    if (navigator.onLine) {
      this.syncNow();
    }
  }

  public async syncNow() {
    if (this.isSyncing || typeof window === 'undefined' || !navigator.onLine) return;
    const queue = this.getQueue();
    if (queue.length === 0) return;

    this.isSyncing = true;

    // Group by matchId
    const byMatch = queue.reduce((acc, act) => {
      if (!acc[act.matchId]) acc[act.matchId] = [];
      acc[act.matchId].push(act);
      return acc;
    }, {} as Record<string, SyncAction[]>);

    let itemsToRemove: string[] = [];

    for (const [matchId, events] of Object.entries(byMatch)) {
      try {
        // We use the watch/score endpoint, updated to handle batch events
        const res = await fetch('/api/watch/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            matchId,
            events, // Pass the entire stream
            isBatch: true,
          }),
        });

        const data = await res.json();

        if (res.ok) {
          itemsToRemove.push(...events.map(e => e.eventId));
        } else if (res.status === 409 && data.errorCode === 'SPLIT_BRAIN_CONFLICT') {
          // Pause sync on this match, trigger conflict handler
          if (this.conflictHandler) {
            this.conflictHandler(data.serverScore, data.localScore, async (choice) => {
              if (choice === 'LOCAL') {
                // Force overwrite server
                await fetch('/api/watch/score', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ matchId, forceOverride: true, score: data.localScore })
                });
                // Remove from queue after forcing
                this.removeEvents(events.map(e => e.eventId));
              } else {
                // Accept server, wipe queue for this match
                this.removeEvents(events.map(e => e.eventId));
              }
            });
          }
        } else if (res.status === 400 || res.status === 403) {
          // Hard reject, abort and rollback
          console.error('Server rejected offline sync stream. Rolling back.', data);
          itemsToRemove.push(...events.map(e => e.eventId));
          // Dispatch a custom event to tell SWR to revalidate
          window.dispatchEvent(new CustomEvent(`sync-rollback-${matchId}`));
        }

      } catch (err) {
        console.warn('Offline sync failed, will retry later:', err);
      }
    }

    if (itemsToRemove.length > 0) {
      this.removeEvents(itemsToRemove);
    }

    this.isSyncing = false;
  }

  private removeEvents(eventIds: string[]) {
    const q = this.getQueue();
    this.setQueue(q.filter(act => !eventIds.includes(act.eventId)));
  }
}

export const OfflineSyncManager = new OfflineSyncManagerClass();
```

### `src/lib/resilience/SyncReconciliationModule.ts`

```ts
import { MessageObject, OsiError, OsiErrorCode } from '../osi/types';
import { edgeClientLayer } from './EdgeClientModule';
import { transportLayer } from '../osi/TransportModule';

/**
 * SyncReconciliationModule: The "Outbox" Pattern
 * Manages the background syncing of the `sync_buffer` when network drops.
 */
export class SyncReconciliationModule {
  private isSyncing = false;

  /**
   * Attempts to flush the locally cached outbox to the server.
   */
  public async sync_buffer(onProgress?: (left: number) => void): Promise<void> {
    if (this.isSyncing) return;
    this.isSyncing = true;

    const outbox = edgeClientLayer.getOutbox();
    if (outbox.length === 0) {
      this.isSyncing = false;
      return;
    }

    console.log(`[SyncModule] Attempting to flush ${outbox.length} messages...`);

    for (const msg of outbox) {
      try {
        await this.transmitSingle(msg);
        edgeClientLayer.clearMessage(msg.header.timestamp);
        if (onProgress) onProgress(edgeClientLayer.getOutbox().length);
      } catch (err: any) {
        console.warn(`[SyncModule] Sync failed. Network still unreachable.`);
        break; // Stop syncing, wait for next heartbeat
      }
    }

    this.isSyncing = false;
  }

  /**
   * Helper to wrap Transport transmit in a Promise
   */
  private transmitSingle(message: MessageObject): Promise<void> {
    return new Promise((resolve, reject) => {
      // In a real OSI flow, we'd go up to Session, but here we are bypassing
      // specifically for raw payload resyncing via Transport.
      // Alternatively, we use `fetch` directly or refactor transportLayer.
      // Since transportLayer is a singleton that accepts parameters, we can call it.
      
      const transportLayerInstance = new (require('../osi/TransportModule').TransportModule)();
      
      transportLayerInstance.transmit_message(
        {
          session_id: message.header.session_id,
          payload: message.payload,
          priority: 1,
          metadata: {
            sender_id: message.header.sender_id,
            recipient_id: message.header.recipient_id,
            timestamp: message.header.timestamp
          }
        },
        {
          on_success: () => resolve(),
          on_failure: (error: OsiError) => {
            if (error.error_code === OsiErrorCode.ERR_TRANSPORT_TIMEOUT || error.error_code === OsiErrorCode.ERR_TRANSPORT_LOST) {
              reject(error);
            } else {
              // Non-network errors (like Session Expired) mean we shouldn't retry silently
              resolve(); 
            }
          }
        }
      );
    });
  }
}

export const syncReconciliationLayer = new SyncReconciliationModule();
```

### `src/lib/resilience/StateRehydrationModule.ts`

```ts
/**
 * StateRehydrationModule: Event-Sourcing Logic
 * Replays a sequence of granular match events to rebuild the final match state.
 */

// Define standard match object based on Phase 3 Encapsulation rules
export interface StandardMatchObject {
  meta: {
    match_id: string;
    referee_id: string;
    timestamp: string;
  };
  state: {
    score: any;
    set: number;
    status: 'SCHEDULED' | 'WARMUP' | 'IN_PROGRESS' | 'COMPLETED';
  };
  event: {
    type: 'POINT_SCORED' | 'FAULT' | 'MEDICAL_TIMEOUT' | 'MATCH_START' | 'CORRECTION';
    details: any;
  };
}

export class StateRehydrationModule {
  
  /**
   * Rehydrates a match state from a sequence of events.
   * This guarantees that even if a server crashes, the exact state can be 
   * rebuilt deterministically from the immutable logs.
   */
  public rehydrate(events: StandardMatchObject[]): StandardMatchObject['state'] {
    // Sort chronologically by timestamp
    const sortedEvents = [...events].sort((a, b) => 
      new Date(a.meta.timestamp).getTime() - new Date(b.meta.timestamp).getTime()
    );

    // Initial default state
    let currentState: StandardMatchObject['state'] = {
      score: { teamA: 0, teamB: 0 },
      set: 1,
      status: 'SCHEDULED'
    };

    // Replay each event
    for (const evt of sortedEvents) {
      currentState = this.applyEvent(currentState, evt);
    }

    return currentState;
  }

  private applyEvent(state: StandardMatchObject['state'], evt: StandardMatchObject): StandardMatchObject['state'] {
    // Clone state to prevent mutation
    const nextState = JSON.parse(JSON.stringify(state));

    switch (evt.event.type) {
      case 'MATCH_START':
        nextState.status = 'IN_PROGRESS';
        break;
      case 'POINT_SCORED':
        // For simplicity in this mock, we just increment based on team detail
        const team = evt.event.details.team; // 'teamA' or 'teamB'
        if (team) {
          nextState.score[team] += 15; // Mock tennis scoring
        }
        break;
      case 'CORRECTION':
        // Overrides the score completely based on a referee correction
        if (evt.event.details.newScore) {
          nextState.score = evt.event.details.newScore;
        }
        break;
    }

    // Keep the status from the event if it's explicitly changing it
    if (evt.state.status && evt.event.type !== 'POINT_SCORED' && evt.event.type !== 'CORRECTION') {
      nextState.status = evt.state.status;
    }

    return nextState;
  }

  /**
   * Conflict Resolution: `on_conflict`
   * Handles cases where two devices report conflicting scores.
   * Resolves by prioritizing the Referee's ID or strict chronological order.
   */
  public on_conflict(incomingEvent: StandardMatchObject, existingLatestEvent: StandardMatchObject): 'ACCEPT' | 'REJECT' {
    // 1. Session Locking: Only the assigned referee can mutate
    if (incomingEvent.meta.referee_id !== existingLatestEvent.meta.referee_id) {
      // If a System Monitor is overriding, we might allow it, but otherwise reject.
      if (incomingEvent.meta.referee_id !== 'SYSTEM_MONITOR') {
        return 'REJECT';
      }
    }

    // 2. Strict Chronology: Reject older events to prevent out-of-order race conditions
    const incomingTime = new Date(incomingEvent.meta.timestamp).getTime();
    const existingTime = new Date(existingLatestEvent.meta.timestamp).getTime();

    if (incomingTime <= existingTime) {
      return 'REJECT';
    }

    return 'ACCEPT';
  }
}

export const stateRehydrationLayer = new StateRehydrationModule();
```

### `src/lib/osi/types.ts`

```ts
// Standardized Error Codes for Inter-Layer Communication
export enum OsiErrorCode {
  ERR_SESSION_EXPIRED = 'ERR_SESSION_EXPIRED',
  ERR_SESSION_MISMATCH = 'ERR_SESSION_MISMATCH',
  ERR_TRANSPORT_TIMEOUT = 'ERR_TRANSPORT_TIMEOUT',
  ERR_TRANSPORT_LOST = 'ERR_TRANSPORT_LOST',
  ERR_PAYLOAD_MALFORMED = 'ERR_PAYLOAD_MALFORMED',
  ERR_RETRY = 'ERR_RETRY',
  ERR_SYNC_CONFLICT = 'ERR_SYNC_CONFLICT',
  ERR_CRITICAL_DISCONNECT = 'ERR_CRITICAL_DISCONNECT',
}

export interface OsiError {
  status: 'failure';
  error_code: OsiErrorCode;
  message: string;
  suggested_action: string;
}

export interface MessageMetadata {
  sender_id: string;
  recipient_id: string;
  timestamp: string; // ISO-8601
}

// Encapsulated Message Object
export interface MessageObject<T = any> {
  header: {
    session_id: string;
  } & MessageMetadata;
  payload: T;
}

// Session-to-Transport Interface API Contract
export interface SessionToTransportInterface {
  interface_version: '1.0';
  source_layer: 'Layer 5 (Session)';
  target_layer: 'Layer 4 (Transport)';
  method: 'transmit_message';
  parameters: {
    session_id: string;
    payload: any;
    priority: number;
    metadata: MessageMetadata;
  };
  callback_handlers: {
    on_success: (data?: any) => void;
    on_failure: (error: OsiError) => void;
  };
}
```

### `src/lib/osi/TransportModule.ts`

```ts
// Layer 4: Transport Module
import { OsiError, OsiErrorCode, SessionToTransportInterface } from './types';

export class TransportModule {
  /**
   * transmit_message is called by Layer 5 to send a message over the network.
   * This module is purely responsible for reliable message delivery via HTTP.
   */
  public async transmit_message(
    params: SessionToTransportInterface['parameters'],
    callbacks: SessionToTransportInterface['callback_handlers']
  ) {
    try {
      // Execute the real network transport
      const response = await fetch('/api/osi/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw { code: OsiErrorCode.ERR_TRANSPORT_TIMEOUT };
      }

      const data = await response.json();
      
      // If the server-side OSI stack returns an encapsulated failure (e.g. Session Expired)
      if (data.status === 'failure') {
        return callbacks.on_failure(data as OsiError);
      }

      // We expect the server to return the payload in a standard structure
      callbacks.on_success(data.payload);
    } catch (e: any) {
      // Catch transport-level HTTP/Network errors and bubble them up
      if (e.code === OsiErrorCode.ERR_TRANSPORT_TIMEOUT || e.name === 'TypeError') { // TypeError usually means fetch network fail
        callbacks.on_failure({
          status: 'failure',
          error_code: OsiErrorCode.ERR_TRANSPORT_TIMEOUT,
          message: 'The network path is unreachable or slow.',
          suggested_action: 'Check Network latency/routing.',
        });
      } else {
        callbacks.on_failure({
          status: 'failure',
          error_code: OsiErrorCode.ERR_TRANSPORT_LOST,
          message: 'Packet loss encountered during transmission.',
          suggested_action: 'Retry after backoff or check connection status.',
        });
      }
    }
  }
}

export const transportLayer = new TransportModule();
```

### `src/app/api/broadcast/sse/route.ts`

```ts
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tournamentId = searchParams.get('tournamentId');

  if (!tournamentId) {
    return new Response(JSON.stringify({ error: 'Tournament context is required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const encoder = new TextEncoder();
  let lastScoreState = '';
  let lastMatchId = '';

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: object) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      // Push initial state immediately on connect
      try {
        const match = await prisma.match.findFirst({
          where: { tournamentId },
          orderBy: { updatedAt: 'desc' },
          include: { teamA: true, teamB: true }
        });

        if (match) {
          lastMatchId = match.id;
          lastScoreState = match.scoreState as string;
          send('score_update', {
            matchId: match.id,
            scoreState: JSON.parse(lastScoreState || '{}'),
            teamA: { id: match.teamA?.id, name: match.teamA?.franchiseName },
            teamB: { id: match.teamB?.id, name: match.teamB?.franchiseName },
            status: match.status,
          });
        }
      } catch (e) {
        send('error', { message: 'Failed to load initial state' });
      }

      // Poll DB every 400ms and push delta only on change
      const intervalId = setInterval(async () => {
        try {
          const match = await prisma.match.findFirst({
            where: { tournamentId },
            orderBy: { updatedAt: 'desc' },
            include: { teamA: true, teamB: true }
          });

          if (!match) return;

          const currentState = match.scoreState as string;

          if (currentState !== lastScoreState || match.id !== lastMatchId) {
            lastScoreState = currentState;
            lastMatchId = match.id;

            send('score_update', {
              matchId: match.id,
              scoreState: JSON.parse(currentState || '{}'),
              teamA: { id: match.teamA?.id, name: match.teamA?.franchiseName },
              teamB: { id: match.teamB?.id, name: match.teamB?.franchiseName },
              status: match.status,
            });
          }
        } catch (e) {
          // Silent — keep stream alive through transient DB errors
        }
      }, 400);

      // Clean up when client disconnects
      request.signal.addEventListener('abort', () => {
        clearInterval(intervalId);
        controller.close();
      });
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Prevent nginx from buffering the stream
    }
  });
}
```

### `src/app/api/sync/offline/route.ts`

```ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

import { advanceScore, TennisScoreState, createInitialScoreState } from '@/lib/engine/scoring';
import { requireAuth } from '@/lib/auth/require-auth';



export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['REFEREE', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;
    const user = (authResult as any).user;

    const { syncPayloads } = await request.json();
    
    if (!syncPayloads || !Array.isArray(syncPayloads)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    let successCount = 0;

    // Sort by timestamp ascending to replay in strict temporal order
    const sorted = [...syncPayloads].sort((a, b) => (a.offlineVersion ?? 0) - (b.offlineVersion ?? 0));

    for (const payload of sorted) {
      const { matchId, teamScored } = payload;
      if (!matchId || !teamScored) continue;

      const match = await prisma.match.findUnique({ where: { id: matchId } });
      if (!match || match.status === 'COMPLETED') continue;

      // Verify RBAC for this match's tournament
      const isHost = user.role === 'HOST' || user.role === 'ADMIN';
      const tournamentStaff = await prisma.staff.findFirst({
        where: {
          userId: user.id,
          tournamentId: match.tournamentId,
          role: 'REFEREE',
          status: 'APPROVED'
        }
      });

      if (!isHost && !tournamentStaff) continue; // Skip if unauthorized

      let currentState: TennisScoreState = createInitialScoreState();
      try { 
        const parsed = typeof match.scoreState === 'string' ? JSON.parse(match.scoreState) : match.scoreState; 
        if (parsed && parsed.pointsA !== undefined) currentState = parsed;
      } catch(e){}

      const { newState, matchCompleted } = advanceScore(currentState, teamScored as 'A' | 'B');

      await prisma.match.update({
        where: { id: matchId },
        data: { 
          scoreState: JSON.stringify(newState),
          status: matchCompleted ? 'COMPLETED' : match.status,
          lastSyncedAt: new Date(),
        }
      });
      successCount++;
    }

    return NextResponse.json({ success: true, synced: successCount });
  } catch (error) {
    console.error('[sync/offline]', error);
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}
```

### `src/app/api/webhooks/stripe/route.ts`

```ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { matchEventEmitter } from '@/lib/eventEmitter';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_dummy', {
  apiVersion: '2026-06-24.dahlia',
});

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_dummy';

export async function POST(request: Request) {
  const body = await request.text();
  const sig = request.headers.get('stripe-signature');

  let event: Stripe.Event;

  try {
    if (!sig) throw new Error('No signature provided');
    const currentSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_dummy';
    event = stripe.webhooks.constructEvent(body, sig as string, currentSecret);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Webhook signature error';
    console.error(`Webhook Error: ${message}`);
    const currentSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_dummy';
    if (process.env.NODE_ENV === 'development' || currentSecret === 'whsec_dummy') {
      console.warn("Bypassing Stripe signature verification in dev with dummy secret.");
      event = JSON.parse(body);
    } else {
      return NextResponse.json({ error: `Webhook Error: ${message}` }, { status: 400 });
    }
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    
    const teamId = session.metadata?.teamId;
    const tournamentId = session.metadata?.tournamentId;
    const totalAmount = session.amount_total || parseInt(session.metadata?.grossAmount || '0') || 0;

    if (teamId && tournamentId) {
      try {
        const result = await prisma.$transaction(async (tx) => {
          // 1. Update Team to REGISTERED
          const updatedTeam = await tx.team.update({
            where: { id: teamId },
            data: { 
              paymentStatus: 'REGISTERED',
              stripeSessionId: session.id
            }
          });

          // 2. Calculate Revenue Splits
          const rainmakerFeePercent = 0.10;
          const partnerPayoutPercent = 0.05;

          const rainmakerAmount = Math.round(totalAmount * rainmakerFeePercent);
          const partnerAmount = Math.round(totalAmount * partnerPayoutPercent);
          const hostPayout = totalAmount - rainmakerAmount - partnerAmount;

          // 3. Write to RainmakerFee ledger
          if (rainmakerAmount > 0) {
            await tx.rainmakerFee.create({
              data: {
                tournamentId,
                brokerName: "Tennis Suite Platform",
                dealAmount: totalAmount,
                feePercent: rainmakerFeePercent,
                payoutAmount: rainmakerAmount
              }
            });
          }

          // 4. Write to PartnerPayout ledger
          if (partnerAmount > 0) {
            await tx.partnerPayout.create({
              data: {
                tournamentId: tournamentId,
                partnerName: "Broadcasting / Videography Team",
                service: "MEDIA_AND_TELEMETRY",
                amountOwed: partnerAmount,
                status: "PENDING"
              }
            });
          }

          // 5. Write to the new LedgerEntry table (Stage 9 Requirement)
          await tx.ledgerEntry.create({
            data: {
              tournamentId,
              teamId,
              grossAmount: totalAmount,
              platformFee: rainmakerAmount + partnerAmount,
              hostPayout: hostPayout
            }
          });

          return { team: updatedTeam };
        });
        
        console.log(`[Stripe Webhook] Successfully registered team ${teamId} and recorded ledger entry.`);

        // 6. Broadcast SSE Event to Host Dashboard (SLOT_OCCUPIED)
        matchEventEmitter.emit(`registrationUpdated:${tournamentId}`, {
          type: 'SLOT_OCCUPIED',
          team: result.team
        });

      } catch (txError) {
        console.error('[Stripe Webhook] Transaction failed:', txError);
        return NextResponse.json({ error: 'Database transaction failed' }, { status: 500 });
      }
    }
  }

  return NextResponse.json({ received: true });
}
```
