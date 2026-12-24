import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { POST } from '../route';

describe('stripe webhook security hardening', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('fails closed with 503 in production when STRIPE_WEBHOOK_SECRET is unset', async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    (process.env as Record<string, string>).NODE_ENV = 'production';

    const req = new Request('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      body: JSON.stringify({ type: 'checkout.session.completed' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(503);
  });

  it('rejects missing stripe-signature header with 400 when secret is configured', async () => {
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_real';
    (process.env as Record<string, string>).NODE_ENV = 'production';

    const req = new Request('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      body: JSON.stringify({ type: 'checkout.session.completed' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
