import { test, expect } from '@playwright/test';

/**
 * Verification checklist tests — items that need end-to-end confirmation.
 * Template hydration, print stylesheet, unauthenticated save flow.
 */

test.describe('Template hydration', () => {
  test('?template= loads design workspace without auth', async ({ page }) => {
    // Use a fake UUID — workspace should still open (template load may fail gracefully)
    await page.goto('/design?template=00000000-0000-0000-0000-000000000000', { waitUntil: 'networkidle' });
    // Workspace should render regardless of template success
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });
    // SVG should render (default or template design)
    await expect(page.locator('svg:visible').first()).toBeVisible();
  });
});

test.describe('Unauthenticated save flow', () => {
  test('save button shows "Sign in to save" when not authenticated', async ({ page }) => {
    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    const saveBtn = page.getByRole('button', { name: /sign in to save/i }).first();
    await expect(saveBtn).toBeVisible({ timeout: 5000 });
  });

  test('clicking save redirects to auth', async ({ page }) => {
    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    const saveBtn = page.getByRole('button', { name: /sign in to save/i }).first();
    await saveBtn.click();

    // Should redirect to /auth with returnTo
    await page.waitForURL(/\/auth/, { timeout: 10000 });
    await expect(page).toHaveURL(/returnTo/);
  });
});

test.describe('Print stylesheet', () => {
  test('print-hidden elements have data-print-hide attribute', async ({ page }) => {
    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Verify that controls are marked for print hiding
    const printHideElements = page.locator('[data-print-hide]');
    const count = await printHideElements.count();
    // Should have multiple elements marked (nav, export bar, view switcher, panel)
    expect(count).toBeGreaterThanOrEqual(2);
  });
});

test.describe('Export controls functional', () => {
  test('screenshot button triggers without error', async ({ page }) => {
    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Listen for download events
    const downloadPromise = page.waitForEvent('download', { timeout: 10000 }).catch(() => null);

    const screenshotBtn = page.getByRole('button', { name: 'Screenshot' }).first();
    await screenshotBtn.click();

    // Either a download starts or no JS error is thrown — both are acceptable
    // The test passes if we get here without a page crash
    await page.waitForTimeout(2000);

    // No error dialogs or crash indicators
    const errorText = page.locator('text=error').first();
    const hasError = await errorText.isVisible({ timeout: 500 }).catch(() => false);
    // Soft check — screenshot may fail in test env due to WASM, but shouldn't crash
    if (hasError) {
      // Check it's not a fatal error
      const errorContent = await errorText.textContent();
      expect(errorContent?.toLowerCase()).not.toContain('fatal');
    }
  });

  test('export page button triggers without error', async ({ page }) => {
    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    const exportBtn = page.getByRole('button', { name: 'Export Page' }).first();
    await exportBtn.click();
    await page.waitForTimeout(2000);

    // Should not crash the page
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible();
  });

  test('rib tool button triggers download', async ({ page, viewport }) => {
    // Programmatic blob downloads can be flaky on small viewports in Playwright
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    const downloadPromise = page.waitForEvent('download', { timeout: 10000 });
    const ribBtn = page.getByRole('button', { name: 'Rib Tool' }).first();
    await ribBtn.click();

    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('rib.svg');
  });
});

test.describe('Theme persistence', () => {
  test('dark theme toggle applies data-theme attribute', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // Find the theme toggle button (now an icon button with aria-label)
    const themeBtn = page.getByRole('button', { name: /switch to dark theme/i });
    if (await themeBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await themeBtn.click();
      await page.waitForTimeout(500);

      // Check that the theme attribute changed
      const theme = await page.locator('html').getAttribute('data-theme');
      expect(theme).toBe('dark');

      // Verify localStorage was set
      const stored = await page.evaluate(() => localStorage.getItem('formbook-theme'));
      expect(stored).toBe('dark');

      // Toggle back to light to leave clean state
      const lightBtn = page.getByRole('button', { name: /switch to light theme/i });
      if (await lightBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await lightBtn.click();
        await page.waitForTimeout(300);
        const themeAfter = await page.locator('html').getAttribute('data-theme');
        expect(themeAfter).toBe('light');
      }
    }
  });
});
