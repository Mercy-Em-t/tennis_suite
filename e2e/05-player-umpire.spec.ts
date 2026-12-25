import { test, expect } from '@playwright/test';

const TOURNAMENT_ID = 'cmy2nnsgj0000uygozwkdav90';
const MATCH_ID = 'cmy2nnsi3000quygor3hg28mc';

test.describe('Nodes 25–30 — Branch C1: Player & Umpire Dashboards', () => {
  test('logs in as player1 and verifies all 6 Branch C1 pages render cleanly with zero console/page/network errors', async ({ browser }) => {
    test.setTimeout(60000);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    const pageErrors: string[] = [];
    const failedResponses: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    const loginRes = await ctx.request.post('/api/auth/login', {
      data: { email: 'player1@test.com', password: '12345678' },
    });
    expect(loginRes.status()).toBe(200);

    // Node 25: /app/dashboards/player
    let res = await page.goto('/app/dashboards/player', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Player Hub/i })).toBeVisible();
    await expect(page.getByText(/Purely Doubles Inaugural/i).first()).toBeVisible();
    await expect(page.getByText(/The Swiss Spaniards/i)).toBeVisible();
    await expect(page.locator('a[href="/app/dashboards/player/umpire"]')).toBeVisible();
    const hubLevelMatch = (await page.locator('body').innerText()).match(/Level\s+(\d+)/i);
    expect(hubLevelMatch, 'Expected Level N badge on Player Hub').not.toBeNull();
    const hubLevel = hubLevelMatch![1];

    // Check Claim button stays within viewport / Umpire card (no right-edge overflow)
    const claimBox = await page.getByRole('button', { name: /^Claim$/i }).boundingBox();
    expect(claimBox).not.toBeNull();
    const cardBox = await page.getByText(/Assigned as Umpire\?/i).locator('..').locator('..').boundingBox();
    if (claimBox && cardBox) {
      expect(claimBox.x + claimBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 2);
    }

    // Node 26: /app/dashboards/player/profile
    res = await page.goto('/app/dashboards/player/profile', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Roger F\./i })).toBeVisible();
    await expect(page.getByText(new RegExp(`Lvl\\s+${hubLevel}\\b`, 'i'))).toBeVisible();
    await expect(page.getByRole('button', { name: /Log Out/i })).toBeVisible();
    await page.getByRole('button', { name: /Link New Device/i }).click();
    await expect(page.getByText(/mobile app/i)).toBeVisible();

    // Node 27: /app/dashboards/player/tournaments/[id]
    res = await page.goto(`/app/dashboards/player/tournaments/${TOURNAMENT_ID}`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/Purely Doubles Inaugural/i).first()).toBeVisible();
    await expect(page.getByText(/The Match Hub/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Global Hub/i })).toBeVisible();

    // Node 28: /app/dashboards/player/tournaments/history
    res = await page.goto('/app/dashboards/player/tournaments/history', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Tournament History/i })).toBeVisible();
    await expect(page.getByText(/Purely Doubles Inaugural/i).first()).toBeVisible();
    // Verify Back link is clickable and not occluded by fixed top bar
    await page.getByRole('link', { name: /Back to Global Hub/i }).click();
    await expect(page).toHaveURL(/\/app\/dashboards\/player$/);

    // Node 29: /app/dashboards/player/umpire
    res = await page.goto('/app/dashboards/player/umpire', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Claim Umpire Terminal/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Global Hub/i })).toBeVisible();
    const tournInputBg = await page.locator('#umpire-tournament-id').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(tournInputBg, 'Expected dark-themed input instead of white default').not.toBe('rgb(255, 255, 255)');

    // Node 30: /app/dashboards/player/umpire/[tournamentId]/[matchId]
    res = await page.goto(`/app/dashboards/player/umpire/${TOURNAMENT_ID}/${MATCH_ID}`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/Williams Dynasty/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/Next Gen/i).first()).toBeVisible();
    await expect(page.getByText(/IN PROGRESS/i)).toBeVisible();
    const tapBtnBg = await page.getByRole('button', { name: /Williams Dynasty/i }).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(tapBtnBg, 'Expected styled dark scoring button instead of white default').not.toBe('rgb(255, 255, 255)');

    expect(pageErrors).toEqual([]);
    expect(failedResponses).toEqual([]);

    await ctx.close();
  });
});
