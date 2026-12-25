import { test, expect } from '@playwright/test';

test.describe('Node 1 — Entry Point: / (Landing Page)', () => {
  test('renders HTTP 200 with zero console/page errors and zero failed network requests', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    const response = await page.goto('/', { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Tennis Suite/i);

    expect(pageErrors, `Uncaught pageerrors: ${pageErrors.join(' | ')}`).toEqual([]);
    expect(consoleErrors, `Console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(failedResponses, `Failed HTTP responses: ${failedResponses.join(' | ')}`).toEqual([]);
  });

  test('displays hero headline and primary CTAs', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('The Ultimate Tournament');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Management System');

    await expect(page.locator('a[href="/host-onboarding"]').filter({ hasText: 'Start Hosting Today' })).toBeVisible();
    await expect(page.locator('a[href="#tournaments"]').filter({ hasText: 'Browse Tournaments' })).toBeVisible();
  });

  test('exposes all MarketingNavbar and MarketingFooter links cleanly', async ({ page }) => {
    await page.goto('/');

    const nav = page.locator('nav');
    for (const href of ['/', '/features', '/pricing', '/leaderboards', '/tournaments', '/login', '/register', '/host-onboarding']) {
      await expect(nav.locator(`a[href="${href}"]`).first(), `Missing nav link ${href}`).toBeVisible();
    }

    const footer = page.locator('footer');
    for (const href of ['/about', '/pricing', '/contact', '/terms', '/privacy']) {
      await expect(footer.locator(`a[href="${href}"]`).first(), `Missing footer link ${href}`).toBeVisible();
    }
  });

  test('renders seeded active tournament with working links and View All navigation', async ({ page }) => {
    await page.goto('/');

    const section = page.locator('#tournaments');
    await expect(section).toContainText('Purely Doubles');
    await expect(section).toContainText('Inaugural');

    const registerLink = section.locator('a[href="/tournaments/purely-doubles-inaugural/register"]');
    const liveLink = section.locator('a[href="/live/purely-doubles-inaugural"]');
    await expect(registerLink).toBeVisible();
    await expect(liveLink).toBeVisible();

    const viewAll = section.locator('a[href="/tournaments"]');
    await expect(viewAll).toBeVisible();
    await viewAll.click();
    await expect(page).toHaveURL(/\/tournaments$/);
  });
});
