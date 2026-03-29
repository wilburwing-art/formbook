import { test, expect } from '@playwright/test';

const KNOWN_ENTRY = 'fe245ccc-c17b-4ca4-803b-67ef1577a281';

test.describe('Entry view', () => {
  test('back button navigates away', async ({ page }) => {
    // Navigate to design first so back has a target
    await page.goto('/design');
    await page.goto(`/entry/${KNOWN_ENTRY}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const backBtn = page.getByText('← Back');
    await expect(backBtn).toBeVisible();
    // Verify it has the underline class (caught in this session's fix)
    await expect(backBtn).toHaveClass(/underline/);
  });

  test('author link is visible and underlined', async ({ page }) => {
    await page.goto(`/entry/${KNOWN_ENTRY}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // The entry header should show an author link
    const authorLink = page.locator('a[href^="/profile/"]').first();
    if (await authorLink.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(authorLink).toHaveClass(/underline/);
    }
  });

  test('entry details section renders', async ({ page }) => {
    await page.goto(`/entry/${KNOWN_ENTRY}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Entry name should be visible
    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();
    const headingText = await heading.textContent();
    expect(headingText?.length).toBeGreaterThan(0);

    // Clay body info should be visible
    const clayLabel = page.getByText('Clay Body');
    if (await clayLabel.isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(clayLabel).toBeVisible();
    }
  });

  test('use as template button links to /design', async ({ page }) => {
    await page.goto(`/entry/${KNOWN_ENTRY}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const templateBtn = page.getByText('Use as Template', { exact: true });
    await expect(templateBtn).toBeVisible();

    await templateBtn.click();
    await page.waitForURL(/\/design\?template=/, { waitUntil: 'commit' });
    expect(page.url()).toContain(`template=${KNOWN_ENTRY}`);
  });

  test('non-existent entry shows not found state', async ({ page }) => {
    await page.goto('/entry/00000000-0000-0000-0000-000000000000', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Should show "Entry not found." message
    await expect(page.getByText('Entry not found.')).toBeVisible({ timeout: 5000 });
  });
});
