import { describe, it, expect, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { isSandboxEnabled, sandboxDisabledResponse } from '../gate';
import { middleware } from '@/middleware';

describe('sandbox gate (production protection)', () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it('enables sandbox in test/development environments', () => {
    (process.env as any).NODE_ENV = 'test';
    delete process.env.ENABLE_SANDBOX;
    expect(isSandboxEnabled()).toBe(true);
    expect(sandboxDisabledResponse()).toBeNull();
  });

  it('returns 404 in production unless ENABLE_SANDBOX=true', async () => {
    (process.env as any).NODE_ENV = 'production';
    delete process.env.ENABLE_SANDBOX;
    expect(isSandboxEnabled()).toBe(false);
    expect(sandboxDisabledResponse()?.status).toBe(404);

    const req = new NextRequest('https://sports.tmsavannah.com/app/sandbox/host');
    const res = await middleware(req);
    expect(res.status).toBe(404);

    process.env.ENABLE_SANDBOX = 'true';
    expect(isSandboxEnabled()).toBe(true);
    expect(sandboxDisabledResponse()).toBeNull();
  });
});
