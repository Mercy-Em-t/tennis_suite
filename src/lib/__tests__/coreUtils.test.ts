import { describe, it, expect } from 'vitest';
import { slugify } from '../slug';
import { MemoryLimiter, getIpIdentifier } from '../rate-limit';

describe('core lib utilities', () => {
  describe('slugify', () => {
    it('normalizes spaces, punctuation, and repeated hyphens', () => {
      expect(slugify('Summer Open 2026!')).toBe('summer-open-2026');
      expect(slugify('  --Men\'s & Women\'s   Cup--  ')).toBe('mens-womens-cup');
      expect(slugify('!!!')).toBe('');
    });
  });

  describe('MemoryLimiter', () => {
    it('allows requests up to maxRequests and blocks excess within the window', async () => {
      const limiter = new MemoryLimiter(2, '60 s');
      const r1 = await limiter.limit('user-1');
      const r2 = await limiter.limit('user-1');
      const r3 = await limiter.limit('user-1');

      expect(r1.success).toBe(true);
      expect(r1.remaining).toBe(1);
      expect(r2.success).toBe(true);
      expect(r2.remaining).toBe(0);
      expect(r3.success).toBe(false);
      expect(r3.remaining).toBe(0);

      // Independent identifier stays unblocked
      const other = await limiter.limit('user-2');
      expect(other.success).toBe(true);
    });
  });

  describe('getIpIdentifier', () => {
    it('extracts first x-forwarded-for IP, falls back to x-real-ip then 127.0.0.1', () => {
      const fwd = new Request('http://localhost', {
        headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
      });
      expect(getIpIdentifier(fwd)).toBe('203.0.113.10');

      const real = new Request('http://localhost', {
        headers: { 'x-real-ip': '198.51.100.5' },
      });
      expect(getIpIdentifier(real)).toBe('198.51.100.5');

      const none = new Request('http://localhost');
      expect(getIpIdentifier(none)).toBe('127.0.0.1');
    });
  });
});
