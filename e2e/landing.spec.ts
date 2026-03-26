import { test, expect } from '@playwright/test';

test.describe('Landing page', () => {
  test('renders heading and CTA links', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Formbook');
    // Use getByRole to avoid strict mode violations (nav also has /design link)
    await expect(page.getByRole('link', { name: 'Get started' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Browse forms' })).toBeVisible();
  });

  test('hero preview SVG renders', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('svg').first()).toBeVisible();
  });
});
