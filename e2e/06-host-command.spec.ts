import { test, expect } from '@playwright/test';

const TOURNAMENT_ID = 'cmy2nnsgj0000uygozwkdav90';
const MATCH_ID = 'cmy2nnsi3000quygor3hg28mc';

test.describe('Nodes 31–45 — Branch C2: Host & Tournament Command', () => {
  test('logs in as host and verifies all 15 Branch C2 pages render cleanly with C2 UI fixes verified', async ({ browser }) => {
    test.setTimeout(90000);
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
      data: { email: 'host@tmsavannah.com', password: '12345678' },
    });
    expect(loginRes.status()).toBe(200);

    // Node 31: /app/dashboards/host
    let res = await page.goto('/app/dashboards/host', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Host Control Center/i })).toBeVisible();
    await expect(page.getByText(/Purely Doubles Inaugural/i)).toBeVisible();
    // Verify KPI cards have horizontal gap (> 8px)
    const statGap = await page.getByText(/Active Tournaments/i).locator('..').locator('..').locator('..').evaluate((el) => parseFloat(getComputedStyle(el).columnGap || '0'));
    expect(statGap, 'Expected spaced KPI cards on Host Control Center').toBeGreaterThanOrEqual(12);

    // Node 32: /app/dashboards/host/profile
    res = await page.goto('/app/dashboards/host/profile', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Host Profile & Settings/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Host Control Center/i })).toBeVisible();
    await page.locator('#host-org-name').fill('Savannah Tennis Club');
    await page.locator('#host-support-email').fill('ops@tmsavannah.com');
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.getByText(/Settings saved locally for this session/i)).toBeVisible();

    // Node 33: /app/dashboards/host/lifecycle
    res = await page.goto('/app/dashboards/host/lifecycle', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Lifecycle State Machine/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Host Control Center/i })).toBeVisible();
    // Verify persona toolbar sits ABOVE the iframe (zero overlap)
    const toolbarBox = await page.getByTestId('lifecycle-persona-toolbar').boundingBox();
    const iframeBox = await page.locator('iframe[title="3D Lifecycle State Machine"]').boundingBox();
    expect(toolbarBox).not.toBeNull();
    expect(iframeBox).not.toBeNull();
    expect(toolbarBox!.y + toolbarBox!.height).toBeLessThanOrEqual(iframeBox!.y + 2);

    // Node 34: /app/dashboards/tournaments/create
    res = await page.goto('/app/dashboards/tournaments/create', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Creation Wizard/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Host Control Center/i })).toBeVisible();
    const createInputBg = await page.locator('input[name="name"]').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(createInputBg, 'Expected dark-themed input on Creation Wizard').not.toBe('rgb(255, 255, 255)');
    const submitBtnBg = await page.getByRole('button', { name: /Create & Provision Tournament/i }).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(submitBtnBg, 'Expected styled primary submit button').not.toBe('rgb(239, 239, 239)');

    // Node 35: /app/dashboards/tournaments/marshall
    res = await page.goto('/app/dashboards/tournaments/marshall', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Marshall Command/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Host Control Center/i })).toBeVisible();
    const marshallStatGap = await page.getByText(/Courts Live/i).locator('..').locator('..').locator('..').evaluate((el) => parseFloat(getComputedStyle(el).columnGap || '0'));
    expect(marshallStatGap, 'Expected spaced KPI cards on Marshall Command').toBeGreaterThanOrEqual(12);

    // Node 36: /app/dashboards/tournaments/[id]
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/Purely Doubles Inaugural/i).first()).toBeVisible();

    // Node 37: /app/dashboards/tournaments/[id]/settings
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/settings`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: /Tournament Settings/i })).toBeVisible();

    // Node 38: /app/dashboards/tournaments/[id]/staff
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/staff`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: /Role Delegation/i })).toBeVisible();

    // Node 39: /app/dashboards/tournaments/[id]/pools
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/pools`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/Registration is still Open/i)).toBeVisible();

    // Node 40: /app/dashboards/tournaments/[id]/dispatcher
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/dispatcher`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Match Dispatcher/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Command Center/i })).toBeVisible();

    // Node 41: /app/dashboards/tournaments/[id]/bracket
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/bracket`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Results & Brackets/i })).toBeVisible();
    await expect(page.getByText(/Pool Matches/i)).toBeVisible();
    await expect(page.getByText(/Williams Dynasty/i).first()).toBeVisible();

    // Node 42: /app/dashboards/tournaments/[id]/financials
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/financials`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Treasury & Financials/i })).toBeVisible();
    const kpiLeft = await page.getByText(/^Gross Revenue$/i).locator('..').boundingBox();
    const kpiMid = await page.getByText(/^Platform Fees$/i).locator('..').boundingBox();
    expect(kpiLeft).not.toBeNull();
    expect(kpiMid).not.toBeNull();
    // Side-by-side KPI cards with gap > 8px
    expect(kpiMid!.x).toBeGreaterThan(kpiLeft!.x + kpiLeft!.width + 8);

    // Node 43: /app/dashboards/tournaments/[id]/operations
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/operations`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: /Court Telemetry & Operations/i })).toBeVisible();

    // Node 44: /app/dashboards/tournaments/[id]/matches/[matchId]/score
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/matches/${MATCH_ID}/score`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: /Referee Terminal/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to Command Center/i })).toBeVisible();
    const wonBtnColor = await page.getByRole('button', { name: /Williams Dynasty Won/i }).evaluate((el) => getComputedStyle(el).color);
    expect(wonBtnColor, 'Expected high-contrast light text on dark winner button').toBe('rgb(240, 246, 252)');

    // Node 45: /app/dashboards/tournaments/[id]/matches/[matchId]/override
    res = await page.goto(`/app/dashboards/tournaments/${TOURNAMENT_ID}/matches/${MATCH_ID}/override`, { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/No Withdrawals Detected/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(failedResponses).toEqual([]);

    await ctx.close();
  });
});
