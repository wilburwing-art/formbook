import { test, expect } from '@playwright/test';

test.describe('Navigation flows', () => {
  test('landing → design workspace', async ({ page }) => {
    await page.goto('/');
    await page.click('a[href="/design"]');
    await page.waitForURL('/design');
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 15000 });
  });

  test('landing → library → auth redirect', async ({ page }) => {
    await page.goto('/');
    await page.click('a[href="/library"]');
    await page.waitForURL(/\/auth/, { timeout: 10000 });
  });
});
