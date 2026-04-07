/**
 * Architecture invariant tests.
 *
 * These catch recurring bug patterns that have historically been introduced
 * across multiple commits:
 *
 * 1. "Customize profile" seed points must come from the style builder, not
 *    a hardcoded generic shape. If a panel computes its own seed geometry
 *    instead of calling the exported *StyleOuterPath / *SeedPoints function,
 *    the shape will visually jump when the checkbox is toggled.
 *
 * 2. Insight overlays (balance, rule-of-thirds, etc.) must render in every
 *    interactive view that uses the profile coordinate system (tx/ty).
 *
 * 3. Every prop on CrossSection's interface must be passed at every call site.
 *    Missing props cause features (custom rim, perforations, flare) to silently
 *    not render in some views.
 */

import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

const SRC = path.resolve(__dirname, '..');

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(SRC, relPath), 'utf-8');
}

// ---------------------------------------------------------------------------
// Pattern 1: Customize profile seeds must use style builder functions
// ---------------------------------------------------------------------------

describe('customize profile seeds use style builders', () => {
  const panels = [
    { file: 'components/design/panels/rim-panel.tsx', fn: 'rimSeedPoints' },
    { file: 'components/design/panels/foot-panel.tsx', fn: 'footStyleOuterPath' },
    { file: 'components/design/panels/handle-panel.tsx', fn: 'handleStyleOuterPath' },
    { file: 'components/design/panels/spout-panel.tsx', fn: 'spoutStyleOuterPath' },
  ];

  it.each(panels)('$file calls $fn for seed points', ({ file, fn }) => {
    const src = readFile(file);
    expect(src).toContain(fn);
  });

  it.each(panels)('$file does not hardcode seed point arrays', ({ file }) => {
    const src = readFile(file);
    // Find the customize profile onChange handler and check it doesn't
    // contain a manually constructed Point[] array as seed data.
    // The pattern "seedPoints: Point[] = [" indicates a hardcoded seed.
    const hasHardcodedSeed = /seedPoints:\s*Point\[\]\s*=\s*\[/.test(src);
    expect(hasHardcodedSeed).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Pattern 2: Insight overlays render in all interactive views
// ---------------------------------------------------------------------------

describe('insight overlays render in interactive views', () => {
  const views = [
    'components/design/renderers/cross-section.tsx',
    'components/design/renderers/elevation-view.tsx',
  ];

  it.each(views)('%s imports and calls useInsights', (file) => {
    const src = readFile(file);
    expect(src).toContain('useInsights');
    expect(src).toContain('allOverlays');
  });
});

// ---------------------------------------------------------------------------
// Pattern 3: CrossSection instantiations pass all design-derived props
// ---------------------------------------------------------------------------

describe('CrossSection instantiations pass required props', () => {
  // Every place <CrossSection is used
  const sites = [
    'components/design/design-workspace.tsx',
    'components/design/renderers/composed-page.tsx',
    'components/form-spinner.tsx',
  ];

  // Props that must be passed wherever CrossSection is instantiated with
  // a full design object. These are the ones that have historically been
  // missed, causing silent rendering gaps.
  const requiredProps = [
    'rimFlare',
    'rimCustomPath',
  ];

  for (const site of sites) {
    for (const prop of requiredProps) {
      it(`${site} passes ${prop}`, () => {
        const src = readFile(site);
        // The prop should appear as a JSX attribute assignment
        expect(src).toContain(prop);
      });
    }
  }
});
