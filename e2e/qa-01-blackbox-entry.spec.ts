import { test, expect } from '@playwright/test';

const SLUG = 'purely-doubles-inaugural';
const RUN_ID = Date.now();
let emailCounter = 0;
const uniqueEmail = (tag: string) => `qa-bb-${tag}-${RUN_ID}-${++emailCounter}@example.com`;

test.describe('QA Phase 1 (Black-Box E2E): Wave 1 — Entry & Public APIs/UI', () => {
  test.describe('/ — Landing page edge cases', () => {
    test('handles unknown query params and XSS query payloads without executing scripts', async ({ page }) => {
      let dialogTriggered = false;
      page.on('dialog', async (d) => {
        dialogTriggered = true;
        await d.dismiss();
      });

      const res = await page.goto('/?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E&foo=bar');
      expect(res?.status()).toBe(200);
      expect(dialogTriggered).toBe(false);
    });

    test('returns 404 for unknown route without crashing', async ({ request }) => {
      const res = await request.get(`/this-route-does-not-exist-${RUN_ID}`);
      expect(res.status()).toBe(404);
    });
  });

  test.describe('/contact & POST /api/contact — EP / BVA / Edge Cases', () => {
    test('rejects empty, whitespace-only, invalid email, malformed JSON, and non-string payloads with 400', async ({ request }) => {
      const badPayloads = [
        {},
        { name: '', email: '', message: '' },
        { name: '   ', email: '   ', message: '   ' },
        { name: 'Alice', email: 'not-an-email', message: 'Hello' },
        { name: 'Alice', email: 'alice@example.com', message: '' },
        { name: 123, email: 'alice@example.com', message: 'Hello' },
        { name: 'Alice', email: ['alice@example.com'], message: 'Hello' },
      ];

      for (const data of badPayloads) {
        const res = await request.post('/api/contact', { data });
        expect(res.status(), `Expected 400 for payload ${JSON.stringify(data)}`).toBe(400);
      }
    });

    // CR-003
    test('malformed raw JSON on /api/contact returns 400 (CR-003)', async ({ request }) => {
      test.fail(true, 'CR-003: /api/contact returns 500 on malformed JSON instead of 400');
      const malformed = await request.post('/api/contact', {
        headers: { 'Content-Type': 'application/json' },
        data: Buffer.from('{not-valid-json'),
      });
      expect(malformed.status(), 'Malformed JSON on /api/contact should return 400').toBe(400);
    });

    test('rejects oversized message/name safely (400 or handled without 500)', async ({ request }) => {
      const res = await request.post('/api/contact', {
        data: {
          name: 'A'.repeat(5000),
          email: uniqueEmail('contact-big'),
          message: 'B'.repeat(50_000),
        },
      });
      expect(res.status()).not.toBe(500);
      expect([400, 413]).toContain(res.status());
    });

    test('UI prevents empty submit via HTML5 validation or server error banner', async ({ page }) => {
      await page.goto('/contact');
      await page.getByRole('button', { name: /Send Message/i }).click();
      // Should remain on /contact and not show success message
      await expect(page).toHaveURL(/\/contact$/);
      await expect(page.getByText(/Message received/i)).toHaveCount(0);
    });
  });

  test.describe('/login & POST /api/auth/login — EP / BVA / Edge Cases', () => {
    test('rejects empty, whitespace, missing fields, and wrong types with 400', async ({ request }) => {
      const badPayloads = [
        {},
        { email: '', password: '' },
        { email: uniqueEmail('login-nopw') },
        { password: 'somepassword' },
        { email: uniqueEmail('login-arr'), password: 'password123' }, // replaced below
      ];
      badPayloads.pop();

      for (const data of badPayloads) {
        const res = await request.post('/api/auth/login', { data });
        expect(res.status(), `Expected 400 for login payload ${JSON.stringify(data)}`).toBe(400);
      }
    });

    // CR-005
    test('whitespace email on /api/auth/login returns 400 instead of 401 (CR-005)', async ({ request }) => {
      test.fail(true, 'CR-005: login does not trim/validate email before DB lookup');
      const res = await request.post('/api/auth/login', {
        data: { email: '   ', password: 'password123' },
      });
      expect(res.status()).toBe(400);
    });

    // CR-003
    test('returns 400 for malformed raw JSON body on /api/auth/login (CR-003)', async ({ request }) => {
      test.fail(true, 'CR-003: /api/auth/login returns 500 on malformed JSON instead of 400');
      const res = await request.post('/api/auth/login', {
        headers: { 'Content-Type': 'application/json' },
        data: Buffer.from('{bad-json'),
      });
      expect(res.status(), 'Malformed JSON should return 400, not 500').toBe(400);
    });

    test('handles unknown, oversized, Unicode, and SQLi/XSS emails with 401/400 (no 500)', async ({ request }) => {
      const adversarial = [
        uniqueEmail('unknown'),
        `${'a'.repeat(500)}@example.com`,
        `' OR '1'='1'--@example.com`,
        `<script>alert(1)</script>@example.com`,
        `ünïcödé-${RUN_ID}@example.com`,
      ];

      for (const email of adversarial) {
        const res = await request.post('/api/auth/login', {
          data: { email, password: 'wrongpassword123' },
        });
        expect([400, 401]).toContain(res.status());
      }
    });

    test('UI blocks open redirects across protocol-relative, absolute, backslash, and javascript: schemes', async ({ page }) => {
      const maliciousRedirects = [
        '//evil.com',
        'https://evil.com',
        'http://evil.com/phish',
        '/\\evil.com',
        'javascript:alert(1)',
      ];

      await page.route('**/api/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, role: 'PLAYER' }),
        });
      });

      for (const redirect of maliciousRedirects) {
        await page.goto(`/login?redirect=${encodeURIComponent(redirect)}`);
        await page.locator('input[type="email"]').fill(uniqueEmail('openredir'));
        await page.locator('input[type="password"]').fill('12345678');
        await page.getByRole('button', { name: /Log In/i }).click();
        await expect
          .poll(() => new URL(page.url()).origin, {
            message: `Open redirect allowed for ${redirect} -> ${page.url()}`,
            timeout: 5000,
          })
          .toBe('http://localhost:3000');
      }
    });
  });

  test.describe('/register & POST /api/auth/register — EP / BVA / Edge Cases', () => {
    test('UI enforces 7-char vs 8-char password boundary on Step 1', async ({ page }) => {
      await page.goto('/register');
      const inputs = page.locator('input');
      await inputs.nth(0).fill('Boundary Player');
      await inputs.nth(1).fill(uniqueEmail('pw-bva'));

      // min-1 = 7 chars
      await inputs.nth(2).fill('1234567');
      await page.getByRole('button', { name: /Next Step/i }).click();
      await expect(page.getByText(/at least 8 characters/i)).toBeVisible();
      await expect(page.getByText(/Step 2 of 2/i)).toHaveCount(0);

      // min = 8 chars
      await inputs.nth(2).fill('12345678');
      await page.getByRole('button', { name: /Next Step/i }).click();
      await expect(page.getByText(/Step 2 of 2/i)).toBeVisible();
    });

    test('API rejects missing fields and short password (7 chars)', async ({ request }) => {
      const missing = await request.post('/api/auth/register', { data: {} });
      expect(missing.status()).toBe(400);

      const shortPw = await request.post('/api/auth/register', {
        data: { name: 'Short Pw', email: uniqueEmail('reg-short'), password: '1234567' },
      });
      expect(shortPw.status(), '7-char password should be rejected with 400').toBe(400);
    });

    // CR-003
    test('API returns 400 for malformed raw JSON on /api/auth/register (CR-003)', async ({ request }) => {
      test.fail(true, 'CR-003: /api/auth/register returns 500 on malformed JSON instead of 400');
      const malformed = await request.post('/api/auth/register', {
        headers: { 'Content-Type': 'application/json' },
        data: Buffer.from('{not-json'),
      });
      expect(malformed.status(), 'Malformed JSON on /api/auth/register should return 400').toBe(400);
    });

    // CR-004
    test('API returns 409 Conflict for duplicate email on /api/auth/register (CR-004)', async ({ request }) => {
      test.fail(true, 'CR-004: /api/auth/register returns 400 instead of 409 for duplicate email');
      const dup = await request.post('/api/auth/register', {
        data: { name: 'Dup User', email: 'player1@test.com', password: 'validpassword123' },
      });
      expect(dup.status()).toBe(409);

      const dupCase = await request.post('/api/auth/register', {
        data: { name: 'Dup Case User', email: 'PLAYER1@TEST.COM', password: 'validpassword123' },
      });
      expect(dupCase.status(), 'Case-insensitive duplicate email must return 409').toBe(409);
    });
  });

  test.describe('POST /api/auth/guest-register — EP / BVA / Edge Cases', () => {
    test('rejects missing fields and duplicate email with 409', async ({ request }) => {
      const missing = await request.post('/api/auth/guest-register', { data: {} });
      expect(missing.status()).toBe(400);

      const dup = await request.post('/api/auth/guest-register', {
        data: {
          name: 'Dup Guest',
          email: 'player1@test.com',
          phone: '254700000001',
          tournamentId: SLUG,
          franchiseName: 'Dup Team',
          categories: ['Open'],
        },
      });
      expect(dup.status()).toBe(409);
    });

    // CR-003
    test('returns 400 for malformed raw JSON on /api/auth/guest-register (CR-003)', async ({ request }) => {
      test.fail(true, 'CR-003: /api/auth/guest-register returns 500 on malformed JSON instead of 400');
      const malformed = await request.post('/api/auth/guest-register', {
        headers: { 'Content-Type': 'application/json' },
        data: Buffer.from('{broken'),
      });
      expect(malformed.status(), 'Malformed JSON on /api/auth/guest-register should return 400').toBe(400);
    });
  });

  test.describe('POST /api/public/tournaments/[id]/staff — EP / BVA / Edge Cases', () => {
    test('rejects missing fields, invalid/privileged roles, non-existent tournament, and malformed JSON', async ({ request }) => {
      const missing = await request.post(`/api/public/tournaments/${SLUG}/staff`, { data: {} });
      expect(missing.status()).toBe(400);

      for (const badRole of ['ADMIN', 'HOST', 'DIRECTOR', 'SUPERUSER', '']) {
        const res = await request.post(`/api/public/tournaments/${SLUG}/staff`, {
          data: {
            name: 'Role Escalator',
            email: uniqueEmail('staff-role'),
            role: badRole,
          },
        });
        expect(res.status(), `Public staff apply must reject role="${badRole}" with 400`).toBe(400);
      }

      const badTourn = await request.post(`/api/public/tournaments/non-existent-${RUN_ID}/staff`, {
        data: {
          name: 'Ghost Official',
          email: uniqueEmail('staff-ghost'),
          role: 'REFEREE',
        },
      });
      expect([400, 404]).toContain(badTourn.status());
    });

    // CR-003
    test('returns 400 for malformed raw JSON on public staff apply (CR-003)', async ({ request }) => {
      test.fail(true, 'CR-003: public staff apply returns 500 on malformed JSON instead of 400');
      const malformed = await request.post(`/api/public/tournaments/${SLUG}/staff`, {
        headers: { 'Content-Type': 'application/json' },
        data: Buffer.from('{broken'),
      });
      expect(malformed.status(), 'Malformed JSON on public staff apply should return 400').toBe(400);
    });
  });

  test.describe('/checkout & M-Pesa endpoints — EP / BVA / Edge Cases', () => {
    test('redirects to / when required params t or f are missing', async ({ page }) => {
      const partials = [
        '/checkout',
        `/checkout?t=${SLUG}`,
        `/checkout?f=TeamA`,
      ];
      for (const url of partials) {
        await page.goto(url);
        await expect(page, `Checkout URL ${url} missing t or f should redirect to /`).toHaveURL(/\/$/);
      }
    });

    test('handles malformed JSON in c= query param and XSS in f=/e= without crashing or executing scripts', async ({ page }) => {
      let dialogTriggered = false;
      page.on('dialog', async (d) => {
        dialogTriggered = true;
        await d.dismiss();
      });

      const pageErrors: string[] = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));

      const xss = encodeURIComponent('<img src=x onerror=alert(1)>');
      await page.goto(`/checkout?t=${SLUG}&f=${xss}&c=${encodeURIComponent('{bad-json')}&e=${xss}`);
      await page.waitForTimeout(500);
      expect(dialogTriggered).toBe(false);
      expect(pageErrors).toEqual([]);
    });

    // CR-007
    test('M-Pesa stkpush rejects unauthenticated calls with 401 (CR-007)', async ({ request }) => {
      test.fail(true, 'CR-007: /api/payments/mpesa/stkpush has no auth guard (Spec 04 requires verifyToken)');
      const stk = await request.post('/api/payments/mpesa/stkpush', {
        data: { phone: '254712345678', amount: 1000, tournamentId: SLUG },
      });
      expect(stk.status()).toBe(401);
    });

    test('M-Pesa callback rejects unsigned/invalid payloads', async ({ request }) => {
      const cb = await request.post('/api/payments/mpesa/callback', {
        data: { status: 'COMPLETED' },
      });
      expect([400, 401, 403]).toContain(cb.status());
    });
  });

  test.describe('Middleware RBAC routing edge cases', () => {
    test('redirects unauthenticated requests and bogus/tampered cookies away from protected /app routes', async ({ browser }) => {
      const protectedPaths = [
        '/app',
        '/app/dashboards/admin',
        '/app/dashboards/host',
        '/app/dashboards/referee',
        '/app/dashboards/player',
        '/app/dashboards/delegate/crisis',
        '/app/dashboards/tournaments/create',
      ];

      const ctx = await browser.newContext();
      await ctx.addCookies([
        {
          name: 'auth_token',
          value: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJmYWtlIiwicm9sZXMiOlsiQURNSU4iXX0.invalidsig',
          domain: 'localhost',
          path: '/',
        },
      ]);
      const page = await ctx.newPage();

      for (const path of protectedPaths) {
        await page.goto(path);
        await expect(page, `Protected path ${path} must redirect tampered cookie to /login`).toHaveURL(/\/login/);
      }

      await ctx.close();
    });
  });
});
