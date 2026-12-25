import { test, expect } from '@playwright/test';

const TOURNAMENT_ID = 'cmy2nnsgj0000uygozwkdav90';
const MATCH_ID = 'cmy2nnsi3000quygor3hg28mc';

async function loginAs(ctx: any, email: string) {
  const res = await ctx.request.post('/api/auth/login', {
    data: { email, password: '12345678' },
  });
  expect(res.status(), `Login failed for ${email}`).toBe(200);
}

test.describe('Nodes 46–55 — Branches C3–C5: Referee, Marshal, Broadcaster & Network', () => {
  test('verifies all 10 Branch C3–C5 routes across their real roles with zero page/network errors', async ({ browser }) => {
    test.setTimeout(90000);

    // ── Branch C3: Referee (Nodes 46–48) ──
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

      // Node 46: /app/dashboards/referee
      let res = await page.goto('/app/dashboards/referee', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /Referee Hub/i })).toBeVisible();
      await expect(page.getByText(/Purely Doubles Inaugural/i)).toBeVisible();

      // Node 47: /app/dashboards/referee/tournaments/[tournamentId]
      res = await page.goto(`/app/dashboards/referee/tournaments/${TOURNAMENT_ID}`, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('link', { name: /Back to Hub/i })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: /Purely Doubles Inaugural/i })).toBeVisible();
      await page.getByRole('button', { name: /Match Queue & Scoring/i }).click();
      await expect(page.getByText(/Williams Dynasty/i).first()).toBeVisible();

      // Node 48: /app/dashboards/referee/matches/[tournamentId]/[matchId]
      res = await page.goto(`/app/dashboards/referee/matches/${TOURNAMENT_ID}/${MATCH_ID}`, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByText(/Williams Dynasty/i).first()).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Next Gen/i).first()).toBeVisible();
      await expect(page.getByText(/IN PROGRESS/i)).toBeVisible();

      expect(pageErrors, 'Referee pageErrors').toEqual([]);
      expect(failedResponses, 'Referee failedResponses').toEqual([]);
      await ctx.close();
    }

    // ── Branch C4: Marshal (Nodes 49–50) ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors: string[] = [];
      const failedResponses: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
      });

      await loginAs(ctx, 'marshall@tmsavannah.com');

      // Node 49: /app/dashboards/marshal
      let res = await page.goto('/app/dashboards/marshal', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /Court Marshal Hub/i })).toBeVisible();
      await expect(page.getByText(/Purely Doubles Inaugural/i)).toBeVisible();

      // Node 50: /app/dashboards/marshal/[tournamentId]
      res = await page.goto(`/app/dashboards/marshal/${TOURNAMENT_ID}`, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('link', { name: /Back to Court Marshal Hub/i })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: /Court Dispatcher/i })).toBeVisible();
      const selectBg = await page.locator('select').first().evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(selectBg, 'Expected dark-themed select on Marshal Dispatcher').not.toBe('rgb(255, 255, 255)');

      expect(pageErrors, 'Marshal pageErrors').toEqual([]);
      expect(failedResponses, 'Marshal failedResponses').toEqual([]);
      await ctx.close();
    }

    // ── Branch C5: Broadcaster & Network (Nodes 51–55) ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors: string[] = [];
      const failedResponses: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
      });

      await loginAs(ctx, 'broadcast@tmsavannah.com');

      // Node 51: /app/dashboards/broadcaster
      let res = await page.goto('/app/dashboards/broadcaster', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /Broadcaster Control Desk/i })).toBeVisible();

      // Node 52: /app/dashboards/broadcaster/output
      res = await page.goto('/app/dashboards/broadcaster/output', { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('link', { name: /Control Desk/i })).toBeVisible();
      await expect(page.getByText(/TENNIS SUITE NETWORK/i)).toBeVisible();
      const overflow52 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow52, 'Expected no horizontal overflow on Node 52').toBeLessThanOrEqual(2);

      // Node 53: /app/dashboards/broadcaster/output/v2
      res = await page.goto('/app/dashboards/broadcaster/output/v2', { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);
      await expect(page.getByText(/TENNIS SUITE NETWORK/i)).toBeVisible();
      await expect(page.getByText(/LIVE COURT CAMERA FEED/i)).toBeVisible();
      const overflow53 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow53, 'Expected no horizontal overflow on Node 53').toBeLessThanOrEqual(2);

      // Node 54: /app/dashboards/broadcast
      res = await page.goto('/app/dashboards/broadcast', { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);
      await expect(page.getByText(/PURELY DOUBLES/i)).toBeVisible();
      const overflow54 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow54, 'Expected no horizontal overflow on Node 54').toBeLessThanOrEqual(2);

      expect(pageErrors, 'Broadcaster pageErrors').toEqual([]);
      expect(failedResponses, 'Broadcaster failedResponses').toEqual([]);
      await ctx.close();
    }

    // ── Node 55: Network Operations Center ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors: string[] = [];
      const failedResponses: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
      });

      await loginAs(ctx, 'network@tmsavannah.com');
      const res = await page.goto('/app/dashboards/network', { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: /Network Operations Center/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /Open Live Telemetry Monitor/i })).toBeVisible();

      expect(pageErrors, 'Network pageErrors').toEqual([]);
      expect(failedResponses, 'Network failedResponses').toEqual([]);
      await ctx.close();
    }
  });
});
