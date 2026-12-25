import { test, expect } from '@playwright/test';

const TOURNAMENT_ID = 'cmy2nnsgj0000uygozwkdav90';
const MATCH_ID = 'cmy2nnsi3000quygor3hg28mc';

async function loginAs(ctx: any, email: string) {
  const res = await ctx.request.post('/api/auth/login', {
    data: { email, password: '12345678' },
  });
  expect(res.status(), `Login failed for ${email}`).toBe(200);
}

test.describe('Nodes 56–69 — Branches C6–C7 & D: Delegate, Manager, Validation & Watch PWA', () => {
  test('verifies all 14 remaining production UI routes across their real roles with zero page/network errors', async ({ browser }) => {
    test.setTimeout(90000);

    // ── Branch C6: Delegate / Director (Nodes 56–64) ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors: string[] = [];
      const failedResponses: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
      });

      await loginAs(ctx, 'delegate@tmsavannah.com');

      // Node 56: /app/dashboards/delegate -> redirects to /app/dashboards/delegate/crisis
      await page.goto('/app/dashboards/delegate', { waitUntil: 'networkidle' });
      await expect(page).toHaveURL(/\/app\/dashboards\/delegate\/crisis/);
      await expect(page.getByRole('heading', { level: 1, name: /CRISIS CONTROL/i })).toBeVisible();

      // Node 57: /app/dashboards/delegate/[tournamentId]
      let res = await page.goto(`/app/dashboards/delegate/${TOURNAMENT_ID}`, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('link', { name: /Back to Command Center/i })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: /Tournament Director/i })).toBeVisible();
      const genBtnBg = await page.getByRole('button', { name: /Execute Progression Engine/i }).evaluate((el) => getComputedStyle(el).backgroundImage);
      expect(genBtnBg, 'Expected styled gradient button on Node 57').toContain('linear-gradient');

      // Node 58: /app/dashboards/delegate/crisis
      res = await page.goto('/app/dashboards/delegate/crisis', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /CRISIS CONTROL/i })).toBeVisible();

      // Node 59: /app/dashboards/delegate/operations
      res = await page.goto('/app/dashboards/delegate/operations', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /OPERATIONS & HEALTH/i })).toBeVisible();

      // Node 60: /app/dashboards/delegate/audit
      res = await page.goto('/app/dashboards/delegate/audit', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /System Audit Log/i })).toBeVisible();

      // Node 61: /app/dashboards/delegate/compliance
      res = await page.goto('/app/dashboards/delegate/compliance', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /ARCHIVE & COMPLIANCE/i })).toBeVisible();

      // Node 62: /app/dashboards/delegate/financials
      res = await page.goto('/app/dashboards/delegate/financials', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /FINANCIALS/i })).toBeVisible();

      // Node 63: /app/dashboards/delegate/ledger
      res = await page.goto('/app/dashboards/delegate/ledger', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /Financial Ledger & Payouts/i })).toBeVisible();

      // Node 64: /app/dashboards/delegate/settings
      res = await page.goto('/app/dashboards/delegate/settings', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /Recursive Settings Override/i })).toBeVisible();

      expect(pageErrors, 'Delegate pageErrors').toEqual([]);
      expect(failedResponses, 'Delegate failedResponses').toEqual([]);
      await ctx.close();
    }

    // ── Branch C7a: Manager (Node 65) ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors: string[] = [];
      const failedResponses: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
      });

      await loginAs(ctx, 'manager@tmsavannah.com');
      const res = await page.goto('/app/dashboards/manager', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /Platform Manager/i })).toBeVisible();
      await expect(page.getByText(/Total Registered Users/i)).toBeVisible();

      expect(pageErrors, 'Manager pageErrors').toEqual([]);
      expect(failedResponses, 'Manager failedResponses').toEqual([]);
      await ctx.close();
    }

    // ── Branch C7b: Validation Sandbox (Node 66) ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors: string[] = [];
      const failedResponses: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
      });

      await loginAs(ctx, 'host@tmsavannah.com');
      const res = await page.goto('/app/dashboards/validation', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('link', { name: /Back to Host Control Center/i })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: /Interactive Blueprint Validation Sandbox/i })).toBeVisible();

      expect(pageErrors, 'Validation pageErrors').toEqual([]);
      expect(failedResponses, 'Validation failedResponses').toEqual([]);
      await ctx.close();
    }

    // ── Branch D: Smartwatch PWA (Nodes 67–69) ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors: string[] = [];
      const failedResponses: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
      });

      await loginAs(ctx, 'ref@tmsavannah.com');

      // Node 67: /watch
      let res = await page.goto('/watch', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      const bezelBox = await page.getByTestId('watch-bezel').boundingBox();
      expect(bezelBox).not.toBeNull();
      expect(bezelBox!.width).toBeGreaterThanOrEqual(400);
      await expect(page.getByRole('heading', { level: 1, name: /Tennis Suite/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /Score Match/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /Tournament Status/i })).toBeVisible();

      // Node 68: /watch/score/[matchId]
      res = await page.goto(`/watch/score/${MATCH_ID}`, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('button', { name: /SRV/i })).toBeVisible({ timeout: 10000 });
      await expect(page.getByRole('button', { name: /RCV/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /Home/i })).toBeVisible();

      // Node 69: /watch/status
      res = await page.goto('/watch/status', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByText(/active/i)).toBeVisible();
      await expect(page.getByRole('link', { name: /^Back$/i })).toBeVisible();

      expect(pageErrors, 'Watch pageErrors').toEqual([]);
      expect(failedResponses, 'Watch failedResponses').toEqual([]);
      await ctx.close();
    }
  });
});
