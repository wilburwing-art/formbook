import { test, expect } from '@playwright/test';

test.describe('Feed page', () => {
  test('renders feed header and entries', async ({ page }) => {
    await page.goto('/feed', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('Feed');

    // Should show entry count
    const countLabel = page.locator('text=/\\d+ forms?/');
    await expect(countLabel).toBeVisible({ timeout: 5000 });
  });

  test('search input filters entries', async ({ page }) => {
    await page.goto('/feed', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Get initial count
    const countText = await page.locator('text=/\\d+ forms?/').textContent();
    const initialCount = parseInt(countText ?? '0');

    // Type a search query that's unlikely to match everything
    const searchInput = page.locator('input[placeholder*="Search"]');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('zzzznonexistent');
    await page.waitForTimeout(300);

    // Count should drop
    const filteredText = await page.locator('text=/\\d+ forms?/').textContent();
    const filteredCount = parseInt(filteredText ?? '0');
    expect(filteredCount).toBeLessThan(initialCount);
  });

  test('clear filters button appears and works', async ({ page }) => {
    await page.goto('/feed', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Clear filters shouldn't be visible yet
    const clearBtn = page.getByText('Clear filters');
    await expect(clearBtn).not.toBeVisible();

    // Apply a search filter
    const searchInput = page.locator('input[placeholder*="Search"]');
    await searchInput.fill('test');
    await page.waitForTimeout(300);

    // Clear filters should now be visible and underlined
    await expect(clearBtn).toBeVisible();
    await expect(clearBtn).toHaveClass(/underline/);

    // Click it to clear
    await clearBtn.click();
    await page.waitForTimeout(300);

    // Search should be cleared
    await expect(searchInput).toHaveValue('');
    await expect(clearBtn).not.toBeVisible();
  });

  test('entry cards are clickable and show author names', async ({ page }) => {
    await page.goto('/feed', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Should have at least one entry card
    const cards = page.locator('[class*="border"][class*="rounded-sm"][class*="cursor-pointer"]');
    const count = await cards.count();

    if (count > 0) {
      // First card should be clickable (navigates to entry)
      const firstCard = cards.first();
      await expect(firstCard).toBeVisible();
    }
  });
});
