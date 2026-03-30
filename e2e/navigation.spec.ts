import { test, expect } from '@playwright/test';

test.describe('Navigation flows', () => {
  test('landing → library → auth redirect', async ({ page }) => {
    await page.goto('/');
    await page.click('a[href="/library"]');
    await page.waitForURL(/\/auth/, { timeout: 10000 });
  });
});
