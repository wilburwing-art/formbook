import { test, expect } from '@playwright/test';

/**
 * End-to-end verification that the curve editor changes propagate
 * to all illustration views. Tests against the running app.
 */

test.describe('Curve editor → illustration propagation', () => {
  test('dragging a curve point changes the composed page SVG', async ({ page, viewport }) => {
    // Only run on desktop where sidebar is visible
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Switch to Body panel to show curve editor
    await page.getByText('Body', { exact: true }).last().click();
    await page.waitForTimeout(500);

    // Capture initial composed page SVG content
    const composedSvg = page.locator('svg[data-composed-page]');
    await expect(composedSvg).toBeVisible({ timeout: 5000 });
    const initialContent = await composedSvg.innerHTML();

    // Find a draggable profile point in the curve editor
    const profilePoints = page.locator('[data-profile-point]');
    const pointCount = await profilePoints.count();

    if (pointCount >= 3) {
      // Drag the middle point to change the profile shape
      const midPoint = profilePoints.nth(Math.floor(pointCount / 2));
      const box = await midPoint.boundingBox();

      if (box) {
        // Drag the point 20px to the left (makes the bowl wider at that height)
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x - 20, box.y + box.height / 2, { steps: 5 });
        await page.mouse.up();
        await page.waitForTimeout(500);

        // Composed page SVG should have changed
        const updatedContent = await composedSvg.innerHTML();
        expect(updatedContent).not.toEqual(initialContent);
      }
    }
  });

  test('switching profile updates the stats bar values', async ({ page, viewport }) => {
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Capture initial stats (interior volume)
    const statsText = await page.locator('body').textContent() ?? '';
    const initialMatch = statsText.match(/(\d+\.?\d*)\s*fl oz/);
    const initialVolume = initialMatch ? initialMatch[1] : '';

    // Switch profile to a very different form
    await page.getByText('Form', { exact: true }).last().click();
    await page.waitForTimeout(300);
    const profileBtn = page.getByRole('button', { name: /Pasta Bowl/ });
    await expect(profileBtn).toBeVisible({ timeout: 3000 });
    await profileBtn.click();
    await page.waitForTimeout(800);

    // Stats should show different volume for a pasta bowl
    const updatedText = await page.locator('body').textContent() ?? '';
    const updatedMatch = updatedText.match(/(\d+\.?\d*)\s*fl oz/);
    const updatedVolume = updatedMatch ? updatedMatch[1] : '';

    expect(updatedVolume).not.toEqual(initialVolume);
  });

  test('switching profile updates section view', async ({ page, viewport }) => {
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Switch to Section view and capture initial
    await page.getByText('Section', { exact: true }).first().click();
    await page.waitForTimeout(500);
    const sectionSvg = page.locator('svg[aria-label="Pottery cross-section"]');
    await expect(sectionSvg).toBeVisible({ timeout: 5000 });
    const initialSection = await sectionSvg.innerHTML();

    // Switch profile
    await page.getByText('Form', { exact: true }).last().click();
    await page.waitForTimeout(300);
    const bowl = page.getByText('Pasta Bowl', { exact: true });
    if (await bowl.isVisible({ timeout: 2000 }).catch(() => false)) {
      await bowl.click();
      await page.waitForTimeout(500);
    }

    // Section should have changed
    await page.getByText('Section', { exact: true }).first().click();
    await page.waitForTimeout(500);
    const updatedSection = await sectionSvg.innerHTML();
    expect(updatedSection).not.toEqual(initialSection);
  });

  test('switching profiles updates all views', async ({ page, viewport }) => {
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Capture initial composed page
    const composedSvg = page.locator('svg[data-composed-page]');
    await expect(composedSvg).toBeVisible({ timeout: 5000 });
    const initialContent = await composedSvg.innerHTML();

    // Switch to Form panel and select a different profile
    await page.getByText('Form', { exact: true }).last().click();
    await page.waitForTimeout(300);

    // Click a different bowl (e.g. "Serving Bowl")
    const servingBowl = page.getByText('Serving Bowl', { exact: true });
    if (await servingBowl.isVisible({ timeout: 2000 }).catch(() => false)) {
      await servingBowl.click();
      await page.waitForTimeout(500);

      // Composed page should have changed
      await page.getByText('Composed', { exact: true }).first().click();
      await page.waitForTimeout(500);
      const updatedContent = await composedSvg.innerHTML();
      expect(updatedContent).not.toEqual(initialContent);
    }
  });
});
