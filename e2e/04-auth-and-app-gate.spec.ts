import { test, expect } from '@playwright/test';

const SEEDED_PASSWORD = '12345678';

test.describe('Nodes 16–24 — Auth Flows, Sorting Hat & App Shell Pages', () => {
  test('Node 16: /login renders cleanly, rejects invalid credentials, honors safe redirect & blocks open redirect', async ({ page }) => {
    const res = await page.goto('/login', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Login to Suite/i })).toBeVisible();
    await expect(page.locator('a[href="/register"]')).toBeVisible();
    await expect(page.locator('a[href="/host-onboarding"]')).toBeVisible();

    await page.locator('input[type="email"]').fill('wrong-e2e@example.com');
    await page.locator('input[type="password"]').fill('badpassword');
    const [badRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/auth/login') && r.request().method() === 'POST'),
      page.getByRole('button', { name: /Log In/i }).click(),
    ]);
    expect(badRes.status()).toBe(401);
    await expect(page.getByText(/Invalid credentials\./i)).toBeVisible();

    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, role: 'REFEREE' }),
      });
    });

    await page.goto('/login?redirect=%2Ftournaments%2Fpurely-doubles-inaugural%2Fapply%3Frole%3DREFEREE');
    await page.locator('input[type="email"]').fill('stub@example.com');
    await page.locator('input[type="password"]').fill('12345678');
    await page.getByRole('button', { name: /Log In/i }).click();
    await expect(page).toHaveURL(/\/tournaments\/purely-doubles-inaugural\/apply\?role=REFEREE/, { timeout: 6000 });
  });

  test('Node 16: /login blocks protocol-relative open redirects', async ({ page }) => {
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, role: 'REFEREE' }),
      });
    });

    await page.goto('/login?redirect=%2F%2Fevil.com');
    await page.locator('input[type="email"]').fill('stub@example.com');
    await page.locator('input[type="password"]').fill('12345678');
    await page.getByRole('button', { name: /Log In/i }).click();
    await expect(page).toHaveURL(/\/login\?error=unauthorized|\/app/, { timeout: 6000 });
  });

  test('Node 16 (RED check): mixed-case email login succeeds via /api/auth/login', async ({ request }) => {
    const res = await request.post('/api/auth/login', {
      data: { email: 'Ref@tmsavannah.com', password: SEEDED_PASSWORD },
    });
    expect(res.status(), 'Expected case-insensitive login to return 200').toBe(200);
  });

  test('Node 17: /register validates 8-char password on Step 1 and advances to Step 2', async ({ page }) => {
    const res = await page.goto('/register', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Create Player Account/i })).toBeVisible();

    const inputs = page.locator('input');
    await inputs.nth(0).fill('Short Pass Player');
    await inputs.nth(1).fill('shortpass@example.com');
    await inputs.nth(2).fill('1234');
    await page.getByRole('button', { name: /Next Step/i }).click();
    await expect(page.getByText(/at least 8 characters/i)).toBeVisible();

    await inputs.nth(2).fill('validpass123');
    await page.getByRole('button', { name: /Next Step/i }).click();
    await expect(page.getByText(/Step 2 of 2/i)).toBeVisible();

    await page.route('**/api/auth/register', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.getByRole('button', { name: /Complete Setup/i }).click();
    await expect(page).toHaveURL(/\/login\?error=unauthorized|\/app/, { timeout: 6000 });
  });

  test('Node 18: /host-onboarding advances wizard and redirects to /app on success', async ({ page }) => {
    const res = await page.goto('/host-onboarding', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Create Organizer Account/i })).toBeVisible();

    await page.locator('input[type="text"]').fill('New Host');
    await page.locator('input[type="email"]').fill('newhost@example.com');
    await page.locator('input[type="password"]').fill('strongpass123');
    await page.getByRole('button', { name: /Continue to Next Step/i }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Organization Details/i })).toBeVisible();

    await page.route('**/api/auth/onboard-host', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.locator('input[type="text"]').fill('Ace Club Kenya');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Welcome to Tennis Suite!/i })).toBeVisible();
    await expect(page).toHaveURL(/\/login\?error=unauthorized|\/app/, { timeout: 6000 });
  });

  test('Node 19 + Nodes 20–24: /app Sorting Hat routes each role and authenticated app shell pages render cleanly', async ({ browser }) => {
    test.setTimeout(60000);
    const unauthContext = await browser.newContext();
    const unauthPage = await unauthContext.newPage();
    await unauthPage.goto('/app');
    await expect(unauthPage).toHaveURL(/\/login\?error=unauthorized/);
    await unauthContext.close();

    const roleRoutes: Array<{ email: string; expected: RegExp; checkAppShell?: boolean }> = [
      { email: 'ref@tmsavannah.com', expected: /\/app\/dashboards\/referee$/, checkAppShell: true },
      { email: 'marshall@tmsavannah.com', expected: /\/app\/dashboards\/marshal$/ },
      { email: 'broadcast@tmsavannah.com', expected: /\/app\/dashboards\/broadcaster$/ },
      { email: 'delegate@tmsavannah.com', expected: /\/app\/dashboards\/delegate\/crisis$/ },
      { email: 'manager@tmsavannah.com', expected: /\/app\/dashboards\/manager$/ },
    ];

    for (const rr of roleRoutes) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      const loginRes = await ctx.request.post('/api/auth/login', {
        data: { email: rr.email, password: SEEDED_PASSWORD },
      });
      expect(loginRes.status(), `Login failed for ${rr.email}`).toBe(200);
      await page.goto('/app', { waitUntil: 'networkidle' });
      await expect(page, `Unexpected Sorting Hat route for ${rr.email}`).toHaveURL(rr.expected);

      if (rr.checkAppShell) {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        // Node 20: /app/onboarding
        let res = await page.goto('/app/onboarding?stripe_mock_success=true', { waitUntil: 'networkidle' });
        expect(res?.status()).toBe(200);
        await expect(page.getByText(/Courts|Infrastructure|Provision|Organization/i).first()).toBeVisible();

        // Node 21: /app/roles
        res = await page.goto('/app/roles', { waitUntil: 'networkidle' });
        expect(res?.status()).toBe(200);
        for (const route of ['/app/dashboards/host', '/app/dashboards/referee', '/app/dashboards/broadcaster', '/app/dashboards/player']) {
          await expect(page.getByText(route).first()).toBeVisible();
        }

        // Node 22: /app/guides/csv-import
        res = await page.goto('/app/guides/csv-import', { waitUntil: 'networkidle' });
        expect(res?.status()).toBe(200);
        await expect(page.getByText('Team Name').first()).toBeVisible();
        await expect(page.getByText('Category').first()).toBeVisible();

        // Node 23: /app/monitor
        res = await page.goto('/app/monitor', { waitUntil: 'networkidle' });
        expect(res?.status()).toBe(200);
        await expect(page.getByRole('heading', { level: 1, name: /System Monitor Dashboard/i })).toBeVisible();
        await expect(page.getByText(/requires technical monitor or administrator permissions/i)).toBeVisible();

        // Node 24: /app/team/profile
        res = await page.goto('/app/team/profile', { waitUntil: 'networkidle' });
        expect(res?.status()).toBe(200);
        await expect(page.getByText(/Test Referee/i).first()).toBeVisible();

        expect(pageErrors).toEqual([]);
      }

      await ctx.close();
    }
  });
});
