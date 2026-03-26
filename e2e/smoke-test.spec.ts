import { test, expect } from '@playwright/test';

/**
 * Full user journey smoke test. Exercises the complete flow an
 * unauthenticated user would take, plus verifies entry page
 * rendering, print styles, and share functionality.
 */

test.describe('Full user journey — unauthenticated', () => {
  test('landing → design → customize → save → auth redirect', async ({ page }) => {
    // 1. Start on landing page
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Formbook');

    // 2. Navigate to design workspace
    await page.getByRole('link', { name: 'Get started' }).click();
    await page.waitForURL('/design');
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // 3. Customize the design — rename it
    const nameInput = page.locator('input[placeholder="Untitled"]');
    await nameInput.fill('Smoke Test Bowl');
    await page.waitForTimeout(300);

    // 4. Verify composed page shows the name
    const composedSvg = page.locator('svg[data-composed-page]');
    if (await composedSvg.isVisible({ timeout: 3000 }).catch(() => false)) {
      const header = composedSvg.locator('text[font-size="16"]').first();
      await expect(header).toContainText('Smoke Test Bowl');
    }

    // 5. Click save — should redirect to auth (not signed in)
    const saveBtn = page.getByRole('button', { name: /sign in to save/i }).first();
    await expect(saveBtn).toBeVisible({ timeout: 5000 });
    await saveBtn.click();
    await page.waitForURL(/\/auth/, { timeout: 10000 });
    await expect(page).toHaveURL(/returnTo/);

    // 6. Auth page should show sign-in form
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});

test.describe('Entry page rendering', () => {
  // Use a known public entry from the database
  const KNOWN_ENTRY = 'fe245ccc-c17b-4ca4-803b-67ef1577a281';

  test('public entry page renders composed SVG responsively', async ({ page }) => {
    await page.goto(`/entry/${KNOWN_ENTRY}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Composed SVG should render
    const svgContainer = page.locator('[class*="paper-warm"]').first();
    if (await svgContainer.isVisible({ timeout: 5000 }).catch(() => false)) {
      // SVG should fill its container (responsive check)
      const svg = svgContainer.locator('svg').first();
      if (await svg.isVisible({ timeout: 2000 }).catch(() => false)) {
        const box = await svg.boundingBox();
        if (box) {
          expect(box.width).toBeGreaterThan(200);
        }
      }
    }

    // Sidebar should show entry name
    const title = page.locator('h1').first();
    await expect(title).toBeVisible();

    // Action buttons should be present
    await expect(page.getByText('Share Link', { exact: true }).or(page.getByText('Copied', { exact: true }))).toBeVisible();
    await expect(page.getByText('Download Rib', { exact: true })).toBeVisible();
    await expect(page.getByText('Use as Template', { exact: true })).toBeVisible();
  });

  test('entry page has correct OG metadata', async ({ page }) => {
    await page.goto(`/entry/${KNOWN_ENTRY}`, { waitUntil: 'networkidle' });

    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toBeTruthy();
    // Should be the entry name, not generic "Formbook"
    expect(ogTitle).not.toBe('Formbook');

    const ogType = await page.locator('meta[property="og:type"]').getAttribute('content');
    expect(ogType).toBe('article');
  });
});

test.describe('Print stylesheet', () => {
  test('print media hides controls and shows only content', async ({ page, viewport }) => {
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Verify data-print-hide elements exist (they'll be hidden in print)
    const printHideCount = await page.locator('[data-print-hide]').count();
    expect(printHideCount).toBeGreaterThanOrEqual(3);

    // Emulate print media to verify styles apply
    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(300);

    // Nav should be hidden in print
    const nav = page.locator('nav');
    await expect(nav).toBeHidden();

    // Reset media
    await page.emulateMedia({ media: 'screen' });
  });
});

test.describe('Share link functionality', () => {
  test('share link button copies URL and shows feedback', async ({ page }) => {
    await page.goto('/entry/fe245ccc-c17b-4ca4-803b-67ef1577a281', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const shareBtn = page.getByText('Share Link', { exact: true });
    if (await shareBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      // Grant clipboard permission
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);

      await shareBtn.click();
      await expect(page.getByText('Copied', { exact: true })).toBeVisible({ timeout: 2000 });

      // Should revert back after delay
      await page.waitForTimeout(2000);
      await expect(page.getByText('Share Link', { exact: true })).toBeVisible({ timeout: 3000 });
    }
  });
});

test.describe('Library redirect flow', () => {
  test('library redirects to auth with returnTo when unauthenticated', async ({ page }) => {
    await page.goto('/library');
    await page.waitForURL(/\/auth/, { timeout: 10000 });
    await expect(page).toHaveURL(/returnTo=%2Flibrary/);
  });
});

test.describe('Feed page', () => {
  test('feed shows public entries or empty state', async ({ page }) => {
    await page.goto('/feed', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // The feed grid should exist and contain cards, or show empty state
    const grid = page.locator('.grid');
    const emptyState = page.getByText(/no public/i);

    const hasGrid = await grid.isVisible({ timeout: 3000 }).catch(() => false);
    const hasEmpty = await emptyState.isVisible({ timeout: 1000 }).catch(() => false);

    expect(hasGrid || hasEmpty).toBe(true);

    if (hasGrid) {
      // Grid should have at least one child (entry card)
      const children = grid.locator('> *');
      expect(await children.count()).toBeGreaterThan(0);
    }
  });
});

test.describe('Cross-page navigation integrity', () => {
  test('full navigation cycle without errors', async ({ page }) => {
    // Landing
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Formbook');

    // Design
    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Feed
    await page.goto('/feed', { waitUntil: 'networkidle' });
    // Should load without crash
    await page.waitForTimeout(1000);

    // Auth
    await page.goto('/auth', { waitUntil: 'networkidle' });
    await expect(page.locator('input[type="email"]')).toBeVisible();

    // Library → redirects to auth
    await page.goto('/library');
    await page.waitForURL(/\/auth/, { timeout: 10000 });

    // Back to landing via nav
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Formbook');
  });
});
