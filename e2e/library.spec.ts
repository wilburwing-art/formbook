import { test, expect } from '@playwright/test';

test.describe('Library page (unauthenticated)', () => {
  test('redirects to auth when not logged in', async ({ page }) => {
    await page.goto('/library');
    // Library requires auth — should redirect to /auth with returnTo
    await page.waitForURL(/\/auth/, { timeout: 10000 });
    await expect(page).toHaveURL(/returnTo/);
  });
});
