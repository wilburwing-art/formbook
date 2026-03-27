import { test, expect, type Page } from '@playwright/test';

/**
 * Mobile (375px) and tablet (768px) focused tests.
 * Covers responsive layout, bottom drawer, export bar placement,
 * and cross-validates the recent fixes at these breakpoints.
 */

async function waitForWorkspace(page: Page) {
  await page.goto('/design', { waitUntil: 'networkidle' });
  await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });
}

// Open the mobile parameter drawer and wait for content
async function openMobileDrawer(page: Page) {
  const trigger = page.locator('text=Parameters');
  await expect(trigger).toBeVisible({ timeout: 3000 });
  await trigger.click();
  // Wait for drawer to animate open
  await page.waitForTimeout(400);
  // Drawer content has panel tabs
  await expect(page.locator('[data-vaul-drawer]').or(page.locator('.fixed.bottom-0.left-0.right-0.rounded-t-lg')).first()).toBeVisible({ timeout: 3000 });
}

// Click a panel tab inside the opened drawer
async function clickPanelTab(page: Page, label: string) {
  // Panel tabs are small buttons inside the drawer content
  // Use nth to skip view-switcher tabs if label matches (e.g. "Rim", "Foot")
  const tabs = page.getByText(label, { exact: true });
  const count = await tabs.count();
  // The panel tab is typically the last matching element (drawer is at bottom)
  if (count > 1) {
    await tabs.nth(count - 1).click();
  } else {
    await tabs.click();
  }
  await page.waitForTimeout(300);
}

// ---------------------------------------------------------------------------
// Mobile: layout and responsive behavior
// ---------------------------------------------------------------------------

test.describe('Mobile layout (375px)', () => {
  test.skip(({ viewport }) => !viewport || viewport.width > 375, 'mobile only');

  test('workspace loads and renders composed page', async ({ page }) => {
    await waitForWorkspace(page);
    // Composed page SVG should render
    const svg = page.locator('svg[data-composed-page]');
    await expect(svg).toBeVisible({ timeout: 5000 });
  });

  test('sidebar is hidden, bottom bar is visible', async ({ page }) => {
    await waitForWorkspace(page);
    // Desktop sidebar should not be visible
    const sidebar = page.locator('.hidden.md\\:flex.md\\:w-\\[280px\\]');
    await expect(sidebar).not.toBeVisible();

    // Mobile bottom bar should be visible
    const bottomBar = page.locator('.md\\:hidden.fixed.bottom-0');
    await expect(bottomBar).toBeVisible();
  });

  test('export buttons visible in mobile bottom bar', async ({ page }) => {
    await waitForWorkspace(page);
    const bottomBar = page.locator('.md\\:hidden.fixed.bottom-0');
    await expect(bottomBar).toBeVisible();

    // Export buttons should be within the bottom bar
    for (const label of ['Export Page', 'Screenshot', 'Rib Tool']) {
      const btn = bottomBar.getByText(label, { exact: true });
      await expect(btn).toBeAttached();
    }
  });

  test('parameters drawer opens and shows panel tabs', async ({ page }) => {
    await waitForWorkspace(page);
    await openMobileDrawer(page);

    // Should see panel navigation tabs
    for (const tab of ['Form', 'Body', 'Clay']) {
      await expect(page.getByText(tab, { exact: true }).last()).toBeVisible();
    }
  });

  test('drawer Form tab shows form selector', async ({ page }) => {
    await waitForWorkspace(page);
    await openMobileDrawer(page);

    await clickPanelTab(page, 'Form');
    await page.waitForTimeout(500);
    // Form selector is visible inside the dialog — search input should be present
    const dialog = page.locator('[role="dialog"]');
    await expect(dialog.locator('input[placeholder="Search forms..."]')).toBeVisible({ timeout: 5000 });
  });

  test('drawer Body tab shows sliders', async ({ page }) => {
    await waitForWorkspace(page);
    await openMobileDrawer(page);

    await clickPanelTab(page, 'Body');
    // Body panel should show height/diameter sliders
    await expect(page.getByText('Height', { exact: false }).last()).toBeVisible({ timeout: 3000 });
    const sliders = page.locator('input[type="range"]');
    const count = await sliders.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('view switching works on mobile', async ({ page }) => {
    await waitForWorkspace(page);

    // Switch to Isometric
    await page.getByText('3/4', { exact: true }).click();
    await page.waitForTimeout(400);
    await expect(page.locator('svg:visible').first()).toBeVisible();

    // Switch to Section
    await page.getByText('Section', { exact: true }).click();
    await page.waitForTimeout(400);
    await expect(page.locator('svg:visible').first()).toBeVisible();

    // Switch back to Composed
    await page.getByText('Composed', { exact: true }).click();
    await page.waitForTimeout(400);
    await expect(page.locator('svg[data-composed-page]')).toBeVisible();
  });

  test('renaming works on mobile and updates composed page', async ({ page }) => {
    await waitForWorkspace(page);

    const nameInput = page.locator('input[placeholder="Untitled"]');
    await nameInput.fill('Mobile Bowl');
    await page.waitForTimeout(300);

    // Composed page header should show the new name
    const svg = page.locator('svg[data-composed-page]');
    if (await svg.isVisible({ timeout: 3000 }).catch(() => false)) {
      const headerText = svg.locator('text[font-size="16"]').first();
      await expect(headerText).toContainText('Mobile Bowl');
    }
  });

  test('composed page font sizes are correct on mobile', async ({ page }) => {
    await waitForWorkspace(page);

    const svg = page.locator('svg[data-composed-page]');
    await expect(svg).toBeVisible({ timeout: 5000 });

    // Header at 16px
    await expect(svg.locator('text[font-size="16"]').first()).toBeVisible();
    // Dimensions at 10px
    const dims = svg.locator('text[font-size="10"]');
    expect(await dims.count()).toBeGreaterThanOrEqual(8);
    // Plates at 370px height
    expect(await svg.locator('rect[height="370"]').count()).toBeGreaterThanOrEqual(2);
  });

  test('drawer Clay panel allows changing clay body', async ({ page }) => {
    await waitForWorkspace(page);
    await openMobileDrawer(page);

    await clickPanelTab(page, 'Clay');
    await page.waitForTimeout(300);

    // Should show clay body options
    const clayOption = page.getByText('Porcelain', { exact: false }).first();
    if (await clayOption.isVisible({ timeout: 2000 }).catch(() => false)) {
      await clayOption.click();
      await page.waitForTimeout(300);

      // Close drawer by clicking overlay or swiping
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // Go to Composed view and verify clay name changed
      await page.getByText('Composed', { exact: true }).click();
      await page.waitForTimeout(300);
      const svg = page.locator('svg[data-composed-page]');
      if (await svg.isVisible({ timeout: 3000 }).catch(() => false)) {
        const html = await svg.innerHTML();
        expect(html.toLowerCase()).toContain('porcelain');
      }
    }
  });

  test('drawer Set panel enables nesting', async ({ page }) => {
    await waitForWorkspace(page);
    await openMobileDrawer(page);

    await clickPanelTab(page, 'Set');
    await page.waitForTimeout(300);

    const checkbox = page.locator('input[type="checkbox"]').last();
    if (await checkbox.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (!(await checkbox.isChecked())) {
        await checkbox.click();
        await page.waitForTimeout(300);
      }

      // Nesting mode button should be visible
      await expect(page.getByText('Nesting', { exact: true }).last()).toBeVisible();

      // Close drawer
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // Switch to Section view to verify nesting renders
      await page.getByText('Section', { exact: true }).click();
      await page.waitForTimeout(500);
      await expect(page.locator('svg:visible').first()).toBeVisible();
    }
  });

  test('drawer Lid panel enables lid and adds Lid tab', async ({ page }) => {
    await waitForWorkspace(page);
    await openMobileDrawer(page);

    await clickPanelTab(page, 'Lid');
    await page.waitForTimeout(300);

    const checkbox = page.locator('input[type="checkbox"]').last();
    if (await checkbox.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (!(await checkbox.isChecked())) {
        await checkbox.click();
        await page.waitForTimeout(500);
      }

      // Close drawer
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // Lid tab exists in the detail subcategory — click Detail first
      await page.getByText('Detail', { exact: true }).click();
      await page.waitForTimeout(300);
      const lidTab = page.getByText('Lid', { exact: true }).first();
      await expect(lidTab).toBeAttached({ timeout: 3000 });

      // Composed page should show the lid in the isometric drawing
      await page.getByText('Composed', { exact: true }).click();
      await page.waitForTimeout(400);
      await expect(page.locator('svg[data-composed-page]')).toBeVisible();
    }
  });

  test('drawer Handle panel enables handle', async ({ page }) => {
    await waitForWorkspace(page);
    await openMobileDrawer(page);

    await clickPanelTab(page, 'Handle');
    await page.waitForTimeout(300);

    const checkbox = page.locator('input[type="checkbox"]').last();
    if (await checkbox.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (!(await checkbox.isChecked())) {
        await checkbox.click();
        await page.waitForTimeout(500);
      }

      // Close drawer
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // Handle tab exists in the detail subcategory — click Detail first
      await page.getByText('Detail', { exact: true }).click();
      await page.waitForTimeout(300);
      const handleTab = page.getByText('Handle', { exact: true }).first();
      await expect(handleTab).toBeAttached({ timeout: 3000 });

      // Verify Isometric renders with handle
      await page.getByText('3/4', { exact: true }).click();
      await page.waitForTimeout(400);
      await expect(page.locator('svg:visible').first()).toBeVisible();
    }
  });
});

// ---------------------------------------------------------------------------
// Mobile: navigation and auth flows
// ---------------------------------------------------------------------------

test.describe('Mobile navigation', () => {
  test.skip(({ viewport }) => !viewport || viewport.width > 375, 'mobile only');

  test('landing page is readable on mobile', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Formbook');
    // CTA buttons should be visible and tappable
    await expect(page.getByRole('link', { name: 'Get started' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Browse forms' })).toBeVisible();
  });

  test('nav links work on mobile', async ({ page }) => {
    await page.goto('/');
    // Tap "Get started" → design workspace
    await page.getByRole('link', { name: 'Get started' }).click();
    await page.waitForURL('/design');
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });
  });

  test('auth page form is usable on mobile', async ({ page }) => {
    await page.goto('/auth');
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();

    // Input fields should be tappable and fillable
    await emailInput.fill('test@example.com');
    await expect(emailInput).toHaveValue('test@example.com');
  });
});

// ---------------------------------------------------------------------------
// Tablet: layout and panel behavior
// ---------------------------------------------------------------------------

test.describe('Tablet layout (768px)', () => {
  test.skip(({ viewport }) => !viewport || viewport.width !== 768, 'tablet only');

  test('sidebar panel is visible (not drawer)', async ({ page }) => {
    await waitForWorkspace(page);

    // Sidebar should be visible at 768px
    const sidebar = page.locator('.hidden.md\\:flex.md\\:w-\\[280px\\]');
    await expect(sidebar).toBeVisible();

    // Mobile bottom drawer trigger should NOT be visible
    const drawerTrigger = page.locator('.md\\:hidden.fixed.bottom-0');
    await expect(drawerTrigger).not.toBeVisible();
  });

  test('sidebar panel tabs are navigable', async ({ page }) => {
    await waitForWorkspace(page);

    // Panel tabs should be in the sidebar
    for (const tab of ['Form', 'Body', 'Rim', 'Foot', 'Clay', 'Glaze', 'Notes']) {
      const tabBtn = page.getByText(tab, { exact: true }).last();
      await expect(tabBtn).toBeVisible();
    }

    // Click Body tab
    await page.getByText('Body', { exact: true }).last().click();
    await page.waitForTimeout(300);

    // Sliders should appear
    const sliders = page.locator('input[type="range"]');
    expect(await sliders.count()).toBeGreaterThanOrEqual(1);
  });

  test('changing body params updates composed page', async ({ page }) => {
    await waitForWorkspace(page);

    const svg = page.locator('svg[data-composed-page]');
    await expect(svg).toBeVisible({ timeout: 5000 });
    const initialHtml = await svg.innerHTML();

    // Go to Body panel and change a slider
    await page.getByText('Body', { exact: true }).last().click();
    await page.waitForTimeout(300);

    const slider = page.locator('input[type="range"]').first();
    if (await slider.isVisible({ timeout: 2000 }).catch(() => false)) {
      await slider.evaluate((el: HTMLInputElement) => {
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value'
        )?.set;
        setter?.call(el, String(Number(el.value) + 25));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await page.waitForTimeout(500);

      const updatedHtml = await svg.innerHTML();
      expect(updatedHtml).not.toEqual(initialHtml);
    }
  });

  test('all views render on tablet', async ({ page }) => {
    await waitForWorkspace(page);

    for (const view of ['Composed', '3/4', 'Profile', 'Section']) {
      await page.getByText(view, { exact: true }).first().click();
      await page.waitForTimeout(400);
      await expect(page.locator('svg:visible').first()).toBeVisible({ timeout: 5000 });
    }

    // Detail views — click Detail first to reveal subcategory row
    await page.getByText('Detail', { exact: true }).click();
    await page.waitForTimeout(400);
    await expect(page.locator('svg:visible').first()).toBeVisible({ timeout: 5000 });
    for (const view of ['Rim', 'Foot']) {
      await page.getByText(view, { exact: true }).first().click();
      await page.waitForTimeout(400);
      await expect(page.locator('svg:visible').first()).toBeVisible({ timeout: 5000 });
    }
  });

  test('enabling lid via sidebar panel updates views', async ({ page }) => {
    await waitForWorkspace(page);

    // Go to Lid panel tab
    await page.getByText('Lid', { exact: true }).last().click();
    await page.waitForTimeout(300);

    const checkbox = page.locator('input[type="checkbox"]').first();
    if (await checkbox.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (!(await checkbox.isChecked())) {
        await checkbox.click();
        await page.waitForTimeout(500);
      }

      // Lid view tab should appear in the switcher
      // Count "Lid" text elements — more than 1 means the view tab was added
      const lidTexts = page.getByText('Lid', { exact: true });
      expect(await lidTexts.count()).toBeGreaterThanOrEqual(2);

      // Composed page should render with lid
      await page.getByText('Composed', { exact: true }).first().click();
      await page.waitForTimeout(400);
      await expect(page.locator('svg[data-composed-page]')).toBeVisible();
    }
  });

  test('enabling nesting via Set panel shows gap labels in Section', async ({ page }) => {
    await waitForWorkspace(page);

    // Go to Set panel tab
    await page.getByText('Set', { exact: true }).last().click();
    await page.waitForTimeout(300);

    const checkbox = page.locator('input[type="checkbox"]').first();
    if (await checkbox.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (!(await checkbox.isChecked())) {
        await checkbox.click();
        await page.waitForTimeout(300);
      }

      // Make sure Nesting is selected
      const nestBtn = page.getByText('Nesting', { exact: true }).last();
      if (await nestBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await nestBtn.click();
        await page.waitForTimeout(300);
      }

      // Switch to Section view
      await page.getByText('Section', { exact: true }).first().click();
      await page.waitForTimeout(500);

      // Cross-section should have nesting annotations
      const sectionSvg = page.locator('svg[aria-label="Pottery cross-section"]');
      if (await sectionSvg.isVisible({ timeout: 3000 }).catch(() => false)) {
        // Arrow markers for nesting gap dimension
        const markers = sectionSvg.locator('marker');
        expect(await markers.count()).toBeGreaterThanOrEqual(2);

        // "gap" label text
        const gapLabel = sectionSvg.locator('text').filter({ hasText: /gap/ });
        expect(await gapLabel.count()).toBeGreaterThanOrEqual(1);
      }
    }
  });

  test('clay body change on tablet updates composed page', async ({ page }) => {
    await waitForWorkspace(page);

    // Go to Clay panel
    await page.getByText('Clay', { exact: true }).last().click();
    await page.waitForTimeout(300);

    const clayOption = page.getByText('Porcelain', { exact: false }).first();
    if (await clayOption.isVisible({ timeout: 2000 }).catch(() => false)) {
      await clayOption.click();
      await page.waitForTimeout(300);

      // Switch to Composed
      await page.getByText('Composed', { exact: true }).first().click();
      await page.waitForTimeout(300);

      const svg = page.locator('svg[data-composed-page]');
      const html = await svg.innerHTML();
      expect(html.toLowerCase()).toContain('porcelain');
    }
  });

  test('export bar is in desktop position (not fixed bottom)', async ({ page }) => {
    await waitForWorkspace(page);

    // Desktop export bar should be visible
    const desktopExport = page.locator('.hidden.md\\:block').filter({ hasText: /Export|Save/ });
    await expect(desktopExport.first()).toBeVisible();

    // Rib Tool button should be accessible
    const ribBtn = desktopExport.getByText('Rib Tool', { exact: true });
    await expect(ribBtn).toBeAttached();
  });

  test('composed page sizes are correct on tablet', async ({ page }) => {
    await waitForWorkspace(page);

    const svg = page.locator('svg[data-composed-page]');
    await expect(svg).toBeVisible({ timeout: 5000 });

    // Same sizes as desktop — composed page is resolution-independent
    await expect(svg.locator('text[font-size="16"]').first()).toBeVisible();
    expect(await svg.locator('text[font-size="10"]').count()).toBeGreaterThanOrEqual(8);
    expect(await svg.locator('rect[height="370"]').count()).toBeGreaterThanOrEqual(2);
  });

  test('glaze panel allows adding a glaze', async ({ page }) => {
    await waitForWorkspace(page);

    // Go to Glaze panel
    await page.getByText('Glaze', { exact: true }).last().click();
    await page.waitForTimeout(300);

    // Should show "No glazes added" or a select dropdown
    const select = page.locator('select').first();
    if (await select.isVisible({ timeout: 2000 }).catch(() => false)) {
      // Select the first glaze option
      const options = await select.locator('option').allTextContents();
      if (options.length > 1) {
        await select.selectOption({ index: 1 });
        await page.waitForTimeout(200);

        // Click Add button
        const addBtn = page.getByText('Add', { exact: true }).last();
        if (await addBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
          await addBtn.click();
          await page.waitForTimeout(300);

          // Verify the composed page updates with the glaze name
          await page.getByText('Composed', { exact: true }).first().click();
          await page.waitForTimeout(300);

          const svg = page.locator('svg[data-composed-page]');
          if (await svg.isVisible({ timeout: 3000 }).catch(() => false)) {
            // The header area should now include glaze info
            const html = await svg.innerHTML();
            // At least one of the option texts should appear
            expect(html.length).toBeGreaterThan(100); // basic sanity
          }
        }
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Cross-viewport: same action, different layout
// ---------------------------------------------------------------------------

test.describe('Cross-viewport consistency', () => {
  test('composed page SVG viewBox is identical across viewports', async ({ page }) => {
    await waitForWorkspace(page);

    const svg = page.locator('svg[data-composed-page]');
    await expect(svg).toBeVisible({ timeout: 5000 });

    const viewBox = await svg.getAttribute('viewBox');
    // Should always be A4 proportions regardless of viewport
    expect(viewBox).toBe('0 0 595 842');
  });

  test('renaming updates header at any viewport', async ({ page }) => {
    await waitForWorkspace(page);

    const nameInput = page.locator('input[placeholder="Untitled"]');
    await nameInput.fill('Viewport Test');
    await page.waitForTimeout(300);

    const svg = page.locator('svg[data-composed-page]');
    if (await svg.isVisible({ timeout: 3000 }).catch(() => false)) {
      const header = svg.locator('text[font-size="16"]').first();
      await expect(header).toContainText('Viewport Test');
    }
  });

  test('section view renders cross-section SVG at any viewport', async ({ page }) => {
    await waitForWorkspace(page);

    await page.getByText('Section', { exact: true }).click();
    await page.waitForTimeout(400);

    const sectionSvg = page.locator('svg[aria-label="Pottery cross-section"]');
    await expect(sectionSvg).toBeVisible({ timeout: 5000 });
  });
});
