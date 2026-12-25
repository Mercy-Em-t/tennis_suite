import { test, expect } from '@playwright/test';

const PUBLIC_INFO_PAGES = [
  { path: '/features', heading: /Engineered for\s*Scale/i },
  { path: '/pricing', heading: /Only pay when you play/i },
  { path: '/about', heading: /Sports Organizers/i },
  { path: '/contact', heading: /Get in\s*Touch/i },
  { path: '/leaderboards', heading: /Global Leaderboards/i },
  { path: '/privacy', heading: /Privacy Policy/i },
  { path: '/terms', heading: /Terms of Service/i },
];

test.describe('Nodes 2–8 — Public Info Pages', () => {
  for (const pageDef of PUBLIC_INFO_PAGES) {
    test(`${pageDef.path} renders HTTP 200 with zero errors, full navbar, footer, and link back to /`, async ({ page }) => {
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

      const res = await page.goto(pageDef.path, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(pageDef.heading);
      await expect(page.locator('nav a[href="/"]').first(), `Missing nav link back to / on ${pageDef.path}`).toBeVisible();
      await expect(page.locator('footer'), `Missing footer on ${pageDef.path}`).toBeVisible();

      expect(pageErrors, `Uncaught pageerrors on ${pageDef.path}: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(consoleErrors, `Console errors on ${pageDef.path}: ${consoleErrors.join(' | ')}`).toEqual([]);
      expect(failedResponses, `Failed HTTP responses on ${pageDef.path}: ${failedResponses.join(' | ')}`).toEqual([]);
    });
  }

  test('/pricing exposes player and organizer CTAs', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.locator('a[href="/register"]').filter({ hasText: 'Create Player Profile' })).toBeVisible();
    await expect(page.locator('a[href="/host-onboarding"]').filter({ hasText: 'Initialize Factory' })).toBeVisible();
  });

  test('/about Join the Revolution CTA navigates to /host-onboarding', async ({ page }) => {
    await page.goto('/about');
    await page.getByRole('button', { name: /Join the Revolution/i }).click();
    await expect(page).toHaveURL(/\/host-onboarding$/);
  });

  test('/contact supports accessible labels, success state, and graceful 502 error banner', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.route('**/api/contact', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Message received. We will be in touch shortly.' }),
      });
    });

    await page.goto('/contact');
    await page.getByLabel('Name').fill('Playwright Smoke');
    await page.getByLabel('Email Address').fill('smoke@example.com');
    await page.getByLabel('Message').fill('Checking contact form end-to-end delivery.');
    await page.getByRole('button', { name: /Send Message/i }).click();

    await expect(page.getByText(/Message received/i)).toBeVisible();
    await expect(page.getByLabel('Name')).toHaveValue('');

    await page.unroute('**/api/contact');
    await page.route('**/api/contact', async (route) => {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Failed to deliver message. Please try again later.' }),
      });
    });

    await page.getByLabel('Name').fill('Retry User');
    await page.getByLabel('Email Address').fill('retry@example.com');
    await page.getByLabel('Message').fill('Testing fail-closed mail error banner.');
    await page.getByRole('button', { name: /Send Message/i }).click();

    await expect(page.getByText('Failed to deliver message. Please try again later.')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('/leaderboards renders seeded players with XP and Level badges', async ({ page }) => {
    await page.goto('/leaderboards', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Roger F\.|Rafa N\.|Novak D\./).first()).toBeVisible();
    await expect(page.getByText(/Level \d+/).first()).toBeVisible();
    await expect(page.getByText('XP').first()).toBeVisible();
  });

  test('/privacy and /terms expose Login CTA', async ({ page }) => {
    for (const p of ['/privacy', '/terms']) {
      await page.goto(p);
      await expect(page.locator('a[href="/login"]').first(), `Missing /login link on ${p}`).toBeVisible();
    }
  });
});
