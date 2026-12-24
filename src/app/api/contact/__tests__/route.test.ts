import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '../route';
import { sendRawEmail } from '@/lib/mail/dispatch';
import { apiLimiter } from '@/lib/rate-limit';

vi.mock('@/lib/mail/dispatch', () => ({
  sendRawEmail: vi.fn(),
}));

vi.mock('@/lib/rate-limit', () => ({
  apiLimiter: { limit: vi.fn() },
  getIpIdentifier: vi.fn(() => '127.0.0.1'),
}));

const makeReq = (body: unknown) =>
  new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('POST /api/contact (unified tms-mail + XSS escaping)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiLimiter.limit).mockResolvedValue({
      success: true,
      limit: 60,
      remaining: 59,
      reset: Date.now() + 60000,
    } as any);
    process.env.CONTACT_INBOX_EMAIL = 'desk@tmsavannah.com';
  });

  it('rejects invalid input with 400', async () => {
    const res = await POST(makeReq({ name: '', email: 'not-an-email', message: '' }));
    expect(res.status).toBe(400);
    expect(sendRawEmail).not.toHaveBeenCalled();
  });

  it('returns 429 when rate limited', async () => {
    vi.mocked(apiLimiter.limit).mockResolvedValueOnce({ success: false } as any);
    const res = await POST(
      makeReq({ name: 'Alice', email: 'alice@example.com', message: 'Hello' })
    );
    expect(res.status).toBe(429);
    expect(sendRawEmail).not.toHaveBeenCalled();
  });

  it('sends HTML-escaped email via sendRawEmail to configured inbox with replyTo', async () => {
    vi.mocked(sendRawEmail).mockResolvedValueOnce({ success: true } as any);

    const res = await POST(
      makeReq({
        name: 'Alice <script>',
        email: 'alice@example.com',
        message: 'Need help with <b>brackets</b>',
      })
    );

    expect(res.status).toBe(200);
    expect(sendRawEmail).toHaveBeenCalledTimes(1);
    const arg = vi.mocked(sendRawEmail).mock.calls[0][0];
    expect(arg.to).toBe('desk@tmsavannah.com');
    expect(arg.replyTo).toBe('alice@example.com');
    expect(arg.html).toContain('&lt;script&gt;');
    expect(arg.html).toContain('&lt;b&gt;brackets&lt;/b&gt;');
    expect(arg.html).not.toContain('<script>');
  });
});
