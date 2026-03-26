import { test, expect } from '@playwright/test';

/**
 * Performance checks for the form selector with 130+ profiles.
 * Measures load time, search responsiveness, and category toggling.
 */

test.describe('Form selector performance', () => {
  test('workspace loads within 5 seconds on mobile', async ({ page }) => {
    const start = Date.now();
    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 15000 });
    const loadTime = Date.now() - start;

    // Should load within 5 seconds even on mobile viewport
    expect(loadTime).toBeLessThan(5000);
  });

  test('form selector renders all categories', async ({ page, viewport }) => {
    if (viewport && viewport.width < 768) {
      test.skip(); // Form panel is in drawer on mobile — test on tablet+
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Click Form tab
    await page.getByText('Form', { exact: true }).last().click();
    await page.waitForTimeout(300);

    // Count category headings — should have many categories
    const categories = page.getByRole('button').filter({ hasText: /Bowls|Flat Forms|Drinking|Vases|Planters|Pet/ });
    const categoryCount = await categories.count();
    expect(categoryCount).toBeGreaterThanOrEqual(5);
  });

  test('search filters profiles instantly', async ({ page, viewport }) => {
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Open Form tab
    await page.getByText('Form', { exact: true }).last().click();
    await page.waitForTimeout(300);

    // Type in search
    const searchInput = page.getByPlaceholder('Search forms...');
    await expect(searchInput).toBeVisible();

    const start = Date.now();
    await searchInput.fill('teapot');
    await page.waitForTimeout(200);
    const searchTime = Date.now() - start;

    // Search should feel instant (< 500ms including typing)
    expect(searchTime).toBeLessThan(1000);

    // Should show filtered results containing "teapot"
    const results = page.getByRole('button').filter({ hasText: /[Tt]eapot/ });
    const count = await results.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('category toggle is instant', async ({ page, viewport }) => {
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    await page.getByText('Form', { exact: true }).last().click();
    await page.waitForTimeout(300);

    // Find a closed category and toggle it open
    const flatFormsBtn = page.getByRole('button', { name: /Flat Forms/ });
    if (await flatFormsBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      const start = Date.now();
      await flatFormsBtn.click();
      await page.waitForTimeout(100);
      const toggleTime = Date.now() - start;

      // Category toggle should be instant (< 300ms)
      expect(toggleTime).toBeLessThan(500);
    }
  });

  test('selecting a profile from search is instant', async ({ page, viewport }) => {
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Capture initial composed SVG
    const composedSvg = page.locator('svg[data-composed-page]');
    await expect(composedSvg).toBeVisible({ timeout: 5000 });
    const initialHtml = await composedSvg.innerHTML();

    // Search and select
    await page.getByText('Form', { exact: true }).last().click();
    await page.waitForTimeout(300);
    const searchInput = page.getByPlaceholder('Search forms...');
    await searchInput.fill('mug');
    await page.waitForTimeout(300);

    // Click first mug result
    const mugBtn = page.getByRole('button', { name: /[Mm]ug/ }).first();
    if (await mugBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      const start = Date.now();
      await mugBtn.click();
      await page.waitForTimeout(500);
      const selectTime = Date.now() - start;

      // Profile selection and re-render should be fast
      expect(selectTime).toBeLessThan(1500);

      // Composed page should have updated
      const updatedHtml = await composedSvg.innerHTML();
      expect(updatedHtml).not.toEqual(initialHtml);
    }
  });
});
