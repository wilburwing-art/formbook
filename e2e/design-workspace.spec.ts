import { test, expect } from '@playwright/test';

// Helper: find a visible SVG (skip hidden icon SVGs)
function visibleSvg(page: import('@playwright/test').Page) {
  return page.locator('svg:visible').first();
}

test.describe('Design workspace', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/design', { waitUntil: 'networkidle' });
  });

  test('workspace renders with default design', async ({ page }) => {
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });
    await expect(visibleSvg(page)).toBeVisible();
  });

  test('view switcher tabs are visible and clickable', async ({ page }) => {
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    for (const label of ['Composed', 'Isometric', 'Section']) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }

    // Switch to Isometric
    await page.getByText('Isometric', { exact: true }).click();
    await expect(visibleSvg(page)).toBeVisible();

    // Switch to Section
    await page.getByText('Section', { exact: true }).click();
    await expect(visibleSvg(page)).toBeVisible();
  });

  test('elevation view renders SVG', async ({ page }) => {
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });
    await page.getByText('Elevation', { exact: true }).click();
    await expect(visibleSvg(page)).toBeVisible();
  });

  test('parameter panel is accessible', async ({ page, viewport }) => {
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    if (viewport && viewport.width >= 768) {
      // Sidebar visible on tablet+ — contains sliders and controls
      await expect(page.locator('.hidden.md\\:flex').filter({ hasText: /Height|Rim/ }).first()).toBeVisible({ timeout: 5000 });
    } else {
      // Mobile: "PARAMETERS" drawer trigger at bottom
      const trigger = page.getByText('Parameters', { exact: false });
      if (await trigger.isVisible({ timeout: 3000 }).catch(() => false)) {
        await trigger.click();
        await page.waitForTimeout(500);
        // Drawer opens — should show panel tabs like Form, Body, Rim
        await expect(page.getByText('Search forms...', { exact: false }).or(page.getByText('Body', { exact: true }).nth(1))).toBeVisible({ timeout: 3000 });
      }
    }
  });

  test('can rename the design', async ({ page }) => {
    const nameInput = page.locator('input[placeholder="Untitled"]');
    await expect(nameInput).toBeVisible({ timeout: 30000 });
    await nameInput.fill('Test Bowl');
    await expect(nameInput).toHaveValue('Test Bowl');
  });

  test('composed page contains visible SVG', async ({ page }) => {
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });
    await expect(visibleSvg(page)).toBeVisible();
  });
});
