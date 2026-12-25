import { Ratelimit } from '@upstash/ratelimit';
import { redis, isRedisConfigured } from './redis';

export class MemoryLimiter {
  private store: Map<string, { count: number; resetAt: number }> = new Map();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number, windowStr: string) {
    this.maxRequests = maxRequests;
    const value = parseInt(windowStr.split(' ')[0], 10);
    const unit = windowStr.split(' ')[1];
    let ms = value * 1000;
    if (unit === 'm') ms *= 60;
    else if (unit === 'h') ms *= 3600;
    this.windowMs = ms;
  }

  async limit(identifier: string) {
    const now = Date.now();
    if (this.store.size > 1000) {
      for (const [key, entry] of this.store.entries()) {
        if (now > entry.resetAt) {
          this.store.delete(key);
        }
      }
    }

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

type LimiterWindow = `${number} ${'s' | 'm' | 'h'}`;

const REDIS_RETRY_COOLDOWN_MS = 60_000;
let redisDownUntil = 0;

function createResilientLimiter(
  maxRequests: number,
  windowStr: LimiterWindow,
  prefix: string
) {
  const fallback = new MemoryLimiter(maxRequests, windowStr);
  if (!isRedisConfigured) return fallback;

  const remote = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(maxRequests, windowStr),
    analytics: true,
    prefix,
  });

  return {
    async limit(identifier: string) {
      if (Date.now() < redisDownUntil) {
        return await fallback.limit(identifier);
      }
      try {
        return await remote.limit(identifier);
      } catch (err) {
        redisDownUntil = Date.now() + REDIS_RETRY_COOLDOWN_MS;
        console.warn(
          `[rate-limit] Redis unavailable for ${prefix}; falling back to MemoryLimiter for 60s:`,
          err instanceof Error ? err.message : err
        );
        return await fallback.limit(identifier);
      }
    },
  };
}

/**
 * Checkout limiter — 10 requests per user/IP per 60-second sliding window.
 * Protects against billing abuse on the Stripe checkout initiation endpoint.
 */
export const checkoutLimiter = createResilientLimiter(10, '60 s', 'ratelimit:checkout');

/**
 * AI limiter — 20 requests per user/IP per 60-second sliding window.
 * Protects against runaway LLM token spend on AI generation endpoints.
 */
export const aiLimiter = createResilientLimiter(20, '60 s', 'ratelimit:ai');

/**
 * General API limiter — 60 requests per user/IP per 60-second sliding window.
 * Broad protection for other sensitive endpoints.
 */
export const apiLimiter = createResilientLimiter(60, '60 s', 'ratelimit:api');

/**
 * Login limiter — 5 requests per user/IP per 5-minute sliding window.
 * Protects against brute-force credential stuffing on the auth endpoint.
 */
export const loginLimiter = createResilientLimiter(5, '5 m', 'ratelimit:login');

/**
 * Extracts the best available IP identifier from a Request.
 * Falls back to a constant so rate limiting degrades gracefully in local dev.
 */
export function getIpIdentifier(request: Request): string {
  const xff = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  return xff || realIp || '127.0.0.1';
}
