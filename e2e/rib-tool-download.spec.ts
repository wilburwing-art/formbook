import { test, expect } from '@playwright/test';
import * as fs from 'fs';

/**
 * Verify the rib tool SVG download contains correct content:
 * - Visible guide outline (not just hairline)
 * - Manufacturing specs
 * - Proper font sizes
 * - Laser-cutter cut layer
 */

test.describe('Rib tool SVG download', () => {
  test('rib SVG contains manufacturing specs and proper layers', async ({ page, viewport }) => {
    // Only run on desktop/tablet where download events work reliably
    if (viewport && viewport.width < 768) {
      test.skip();
      return;
    }

    await page.goto('/design', { waitUntil: 'networkidle' });
    await expect(page.locator('input[placeholder="Untitled"]')).toBeVisible({ timeout: 30000 });

    // Name the design so the SVG header has a real name
    const nameInput = page.locator('input[placeholder="Untitled"]');
    await nameInput.fill('Rib Test Bowl');
    await page.waitForTimeout(300);

    // Trigger rib tool download
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    const ribBtn = page.getByRole('button', { name: 'Rib Tool' }).first();
    await ribBtn.click();

    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('rib.svg');

    // Read the downloaded SVG content
    const savePath = await download.path();
    expect(savePath).toBeTruthy();
    const svgContent = fs.readFileSync(savePath!, 'utf-8');

    // --- Verify structure ---

    // Should be valid SVG
    expect(svgContent).toContain('<?xml version="1.0"');
    expect(svgContent).toContain('<svg xmlns="http://www.w3.org/2000/svg"');

    // Should have physical mm dimensions
    expect(svgContent).toMatch(/width="\d+(\.\d+)?mm"/);
    expect(svgContent).toMatch(/height="\d+(\.\d+)?mm"/);

    // --- Verify three layers ---

    // Guide layer (visible outline for on-screen viewing)
    expect(svgContent).toContain('id="guide"');

    // Cut layer (red hairline for laser cutter)
    expect(svgContent).toContain('id="cut"');
    expect(svgContent).toContain('#FF0000');
    expect(svgContent).toContain('stroke-width="0.01"');

    // Engrave layer (blue text for laser engraving)
    expect(svgContent).toContain('id="engrave"');
    expect(svgContent).toContain('#0000FF');

    // --- Verify manufacturing specs ---
    expect(svgContent).toContain('id="specs"');
    expect(svgContent).toContain('MANUFACTURING SPECIFICATIONS');
    expect(svgContent).toContain('Solid beech wood');
    expect(svgContent).toContain('8mm');          // body thickness
    expect(svgContent).toContain('5.5mm');        // edge thickness
    expect(svgContent).toMatch(/60/);             // edge angle
    expect(svgContent).toContain('blunt');         // edge note
    expect(svgContent).toContain('1:1');           // scale

    // --- Verify design name in header ---
    expect(svgContent).toContain('Rib Test Bowl');

    // --- Verify font sizes are readable ---
    // Header text at font-size 11
    expect(svgContent).toContain('font-size="11"');
    // Per-rib labels at font-size 8
    expect(svgContent).toContain('font-size="8"');
    // Spec text at font-size 7
    expect(svgContent).toContain('font-size="7"');

    // --- Verify guide layer has visible stroke weight ---
    // Guide strokes at 0.5mm (not hairline)
    expect(svgContent).toContain('stroke-width="0.5"');

    // --- Verify hanging hole exists ---
    expect(svgContent).toMatch(/<circle cx="\d/);

    // --- Verify rib outline path exists ---
    expect(svgContent).toMatch(/<path d="M\d/);
  });
});
