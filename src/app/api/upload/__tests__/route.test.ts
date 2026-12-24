import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextResponse } from 'next/server';
import { POST } from '../route';
import * as requireAuthModule from '@/lib/auth/require-auth';

vi.mock('@/lib/auth/require-auth', () => ({
  requireAuth: vi.fn(),
}));

function makeUploadRequest(file?: File) {
  const formData = new FormData();
  if (file) formData.append('file', file);
  return new Request('http://localhost/api/upload', {
    method: 'POST',
    body: formData,
  });
}

describe('POST /api/upload (hardened storage & RBAC)', () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...origEnv };
  });

  afterEach(() => {
    process.env = origEnv;
    vi.unstubAllGlobals();
  });

  it('rejects unauthenticated requests with 401 and forbidden roles with 403', async () => {
    vi.mocked(requireAuthModule.requireAuth).mockResolvedValueOnce(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    );
    expect((await POST(makeUploadRequest())).status).toBe(401);

    vi.mocked(requireAuthModule.requireAuth).mockResolvedValueOnce(
      NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    );
    expect((await POST(makeUploadRequest())).status).toBe(403);
  });

  it('rejects invalid MIME types with 400 and oversized files with 413', async () => {
    vi.mocked(requireAuthModule.requireAuth).mockResolvedValue({ id: 'h1', role: 'HOST' });

    const badMime = new File(['console.log(1)'], 'evil.js', { type: 'application/javascript' });
    expect((await POST(makeUploadRequest(badMime))).status).toBe(400);

    const hugeBytes = new Uint8Array(5 * 1024 * 1024 + 10);
    const hugePng = new File([hugeBytes], 'big.png', { type: 'image/png' });
    expect((await POST(makeUploadRequest(hugePng))).status).toBe(413);
  });

  it('uploads to Supabase Storage REST API when configured', async () => {
    vi.mocked(requireAuthModule.requireAuth).mockResolvedValue({ id: 'h1', role: 'HOST' });
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://demo.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
    process.env.SUPABASE_STORAGE_BUCKET = 'logos';

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);

    const png = new File([new Uint8Array([1, 2, 3])], 'club logo.png', { type: 'image/png' });
    const res = await POST(makeUploadRequest(png));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.url).toMatch(/^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/public\/logos\/\d+-club_logo\.png$/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns 503 in production when object storage is unconfigured', async () => {
    vi.mocked(requireAuthModule.requireAuth).mockResolvedValue({ id: 'h1', role: 'HOST' });
    (process.env as any).NODE_ENV = 'production';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const png = new File([new Uint8Array([1, 2, 3])], 'logo.png', { type: 'image/png' });
    const res = await POST(makeUploadRequest(png));
    expect(res.status).toBe(503);
  });
});
