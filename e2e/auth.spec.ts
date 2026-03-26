import { test, expect } from '@playwright/test';

test.describe('Auth page', () => {
  test('renders sign-in form', async ({ page }) => {
    await page.goto('/auth');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('has sign-up toggle', async ({ page }) => {
    await page.goto('/auth');
    // Look for a link or button to switch to sign-up mode
    const toggle = page.getByText(/sign up/i);
    await expect(toggle.first()).toBeVisible();
  });
});
