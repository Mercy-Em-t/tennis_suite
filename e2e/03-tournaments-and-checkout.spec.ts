import { test, expect } from '@playwright/test';

const SLUG = 'purely-doubles-inaugural';

test.describe('Nodes 9–15 — Public Tournaments, Live Broadcast & Checkout', () => {
  test('Node 9: /tournaments renders directory with seeded tournament, links, and footer', async ({ page }) => {
    const pageErrors: string[] = [];
    const failedResponses: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => { if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`); });

    const res = await page.goto('/tournaments', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Tournament Directory/i })).toBeVisible();
    await expect(page.getByText('Purely Doubles Inaugural')).toBeVisible();
    await expect(page.locator(`a[href="/tournaments/${SLUG}/register"]`)).toBeVisible();
    await expect(page.locator(`a[href="/live/${SLUG}"]`)).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
    expect(pageErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });

  test('Node 10: /tournaments/[id]/profile displays details, Register CTA, back link, and footer', async ({ page }) => {
    const pageErrors: string[] = [];
    const failedResponses: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => { if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`); });

    const res = await page.goto(`/tournaments/${SLUG}/profile`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Purely Doubles Inaugural/i })).toBeVisible();
    await expect(page.getByText('Nairobi Club')).toBeVisible();
    await expect(page.getByText('$5,000')).toBeVisible();
    await expect(page.locator(`a[href="/tournaments/${SLUG}/register"]`)).toBeVisible();
    await expect(page.locator('a[href="/tournaments"]').first()).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
    expect(pageErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });

  test('Node 11: /tournaments/[id]/register blocks existing email (409) and redirects on stubbed success', async ({ page }) => {
    const res = await page.goto(`/tournaments/${SLUG}/register`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Register for Purely Doubles Inaugural/i })).toBeVisible();

    const inputs = page.locator('form input');
    await inputs.nth(0).fill('Roger Test');
    await inputs.nth(1).fill('player1@test.com');
    await inputs.nth(2).fill('254700000001');
    await page.locator('input[name="tournament-category"]').first().check();
    await page.locator('form input[placeholder*="Net Ninjas"]').fill('Existing Email Club');

    const [conflictRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/auth/guest-register') && r.request().method() === 'POST'),
      page.getByRole('button', { name: /Complete Registration & Pay/i }).click(),
    ]);
    expect(conflictRes.status()).toBe(409);
    await expect(page.locator('form')).toContainText(/already exists|already registered/i);

    await page.route('**/api/auth/guest-register', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          checkoutUrl: `/checkout?t=${SLUG}&f=Playwright+Aces&c=%5B%22Open%22%5D&e=newguest%40example.com`,
        }),
      });
    });

    await inputs.nth(1).fill('newguest@example.com');
    await page.getByRole('button', { name: /Complete Registration & Pay/i }).click();
    await expect(page).toHaveURL(/\/checkout\?/);
  });

  test('Node 12: /tournaments/[id]/apply redirects unauthenticated 401 to encoded /login?redirect=...', async ({ page }) => {
    const res = await page.goto(`/tournaments/${SLUG}/apply?role=REFEREE`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: /Apply for Staff Role/i })).toBeVisible();
    await expect(page.locator('strong', { hasText: 'REFEREE' })).toBeVisible();

    const [authRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes(`/api/tournaments/${SLUG}/staff`) && r.request().method() === 'POST'),
      page.getByRole('button', { name: /Apply to be a REFEREE/i }).click(),
    ]);
    expect(authRes.status()).toBe(401);
    await expect(page).toHaveURL(/\/login\?redirect=%2Ftournaments%2Fpurely-doubles-inaugural%2Fapply%3Frole%3DREFEREE/);
  });

  test('Node 13: /tournaments/[id]/staff/apply renders tournament form and confirms submission', async ({ page }) => {
    const res = await page.goto(`/tournaments/${SLUG}/staff/apply`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Apply to join Purely Doubles Inaugural/i })).toBeVisible();
    await expect(page.locator('select option[value="REFEREE"]')).toHaveCount(1);
    await expect(page.locator('select option[value="MARSHALL"]')).toHaveCount(1);

    await page.route(`**/api/public/tournaments/${SLUG}/staff`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, staff: { id: 'staff-test', role: 'MARSHALL', status: 'PENDING' } }),
      });
    });

    await page.locator('select').selectOption('MARSHALL');
    await page.locator('input[type="text"]').fill('Jane Official');
    await page.locator('input[type="email"]').fill('jane.official@example.com');
    await page.getByRole('button', { name: /Submit Application/i }).click();
    await expect(page.getByRole('heading', { name: /Application Submitted/i })).toBeVisible();
  });

  test('Node 14: /live/[id] renders LIVE BROADCAST tabs and seeded matches for active tournament', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const res = await page.goto(`/live/${SLUG}`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Purely Doubles Inaugural/i })).toBeVisible();
    await expect(page.getByText(/LIVE BROADCAST/i)).toBeVisible();

    await page.getByRole('button', { name: 'MATCHES' }).click();
    await expect(page.getByText(/Order of Play/i)).toBeVisible();
    await expect(page.getByText(/Williams Dynasty/i).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('Node 15: /checkout redirects missing params to / and transitions STK Push to Payment Successful', async ({ page }) => {
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/$/);

    await page.route('**/api/payments/mpesa/stkpush', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, checkoutRequestId: 'ws_CO_TEST_123' }),
      });
    });
    await page.route('**/api/payments/mpesa/status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'COMPLETED' }),
      });
    });

    const res = await page.goto(
      `/checkout?t=${SLUG}&f=Playwright+Aces&c=%5B%22Open%22%5D&e=smoke%40example.com`,
      { waitUntil: 'networkidle' }
    );
    expect(res?.status()).toBe(200);
    await expect(page.getByText('Playwright Aces')).toBeVisible();
    await expect(page.getByText('Categories (1)')).toBeVisible();

    await page.locator('input[type="tel"]').fill('254712345678');
    await page.getByRole('button', { name: /Pay with M-Pesa/i }).click();
    await expect(page.getByRole('heading', { name: /Check your phone/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Payment Successful!/i })).toBeVisible({ timeout: 10000 });
  });
});
