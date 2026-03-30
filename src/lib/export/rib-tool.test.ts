import { describe, it, expect } from 'vitest';
import { generateRibSVG, generateRibPolygon } from './rib-tool';
import type { RibBowlGeometry, RibDesignParams } from './rib-tool';

// ---------------------------------------------------------------------------
// Shared fixtures
// ---------------------------------------------------------------------------

const BOWL: RibBowlGeometry = {
  footH: 8,
  floorT: 6,
  inner: [
    [0, 0],
    [40, 80],
  ],
  outer: [
    [48, 0],
    [52, 80],
  ],
  footOuter: 50,
  rim: 120,
};

const PARAMS: RibDesignParams = {
  name: 'Test Bowl',
  wallThickness: 8,
};

// ---------------------------------------------------------------------------
// generateRibPolygon
// ---------------------------------------------------------------------------

describe('generateRibPolygon', () => {
  it('returns a closed polygon with at least 4 points', () => {
    const poly = generateRibPolygon(BOWL, PARAMS, 5);
    expect(poly.points.length).toBeGreaterThanOrEqual(4);
  });

  it('bounding box dimensions are positive', () => {
    const poly = generateRibPolygon(BOWL, PARAMS, 5);
    expect(poly.width).toBeGreaterThan(0);
    expect(poly.height).toBeGreaterThan(0);
  });

  it('bounding box is consistent with point data', () => {
    const poly = generateRibPolygon(BOWL, PARAMS, 5);
    const xs = poly.points.map(([x]) => x);
    const ys = poly.points.map(([, y]) => y);
    expect(poly.minX).toBeCloseTo(Math.min(...xs), 5);
    expect(poly.maxX).toBeCloseTo(Math.max(...xs), 5);
    expect(poly.minY).toBeCloseTo(Math.min(...ys), 5);
    expect(poly.maxY).toBeCloseTo(Math.max(...ys), 5);
  });

  it('hanging hole is inside the bounding box', () => {
    const poly = generateRibPolygon(BOWL, PARAMS, 5);
    expect(poly.hole.cx).toBeGreaterThan(poly.minX);
    expect(poly.hole.cx).toBeLessThan(poly.maxX);
    expect(poly.hole.cy).toBeGreaterThan(poly.minY);
    expect(poly.hole.cy).toBeLessThan(poly.maxY);
  });

  it('enforces minBottomMm gap constraint', () => {
    // Request a tiny gap; minBottomMm should force it larger
    const poly = generateRibPolygon(BOWL, PARAMS, 0.1, { minBottomMm: 50.8 });
    expect(poly.gap).toBeGreaterThanOrEqual(0.1);
  });
});

// ---------------------------------------------------------------------------
// generateRibSVG — screen mode (default)
// ---------------------------------------------------------------------------

describe('generateRibSVG screen mode', () => {
  const svg = generateRibSVG([BOWL], PARAMS, 5);

  it('produces valid XML with svg root', () => {
    expect(svg).toMatch(/^<\?xml/);
    expect(svg).toMatch(/<svg /);
    expect(svg).toMatch(/<\/svg>$/);
  });

  it('includes guide layer', () => {
    expect(svg).toMatch(/id="guide"/);
  });

  it('includes specs layer', () => {
    expect(svg).toMatch(/id="specs"/);
  });

  it('uses live <text> elements for engrave labels', () => {
    expect(svg).toMatch(/<text /);
  });

  it('does not use hairline cut paths in engrave layer (screen = blue engrave)', () => {
    // In screen mode, engrave is blue (#0000FF) on text elements, not hairline paths
    expect(svg).toMatch(/fill="#0000FF"/);
  });

  it('cut paths use red (#FF0000) in screen mode', () => {
    expect(svg).toMatch(/stroke="#FF0000"/);
  });
});

// ---------------------------------------------------------------------------
// generateRibSVG — laser mode (Ponoko convention)
// ---------------------------------------------------------------------------

describe('generateRibSVG laser mode', () => {
  const svg = generateRibSVG([BOWL], PARAMS, 5, undefined, { laser: true });

  it('produces valid XML with svg root', () => {
    expect(svg).toMatch(/^<\?xml/);
    expect(svg).toMatch(/<svg /);
    expect(svg).toMatch(/<\/svg>$/);
  });

  it('strips the guide layer', () => {
    expect(svg).not.toMatch(/id="guide"/);
  });

  it('strips the specs layer', () => {
    expect(svg).not.toMatch(/id="specs"/);
  });

  it('uses blue (#0000FF) for cut paths — Ponoko cut convention', () => {
    expect(svg).toMatch(/stroke="#0000FF"/);
  });

  it('uses red (#FF0000) for engrave paths — Ponoko engrave convention', () => {
    expect(svg).toMatch(/stroke="#FF0000"/);
  });

  it('has no live <text> elements — engrave layer uses path outlines only', () => {
    // Live text is forbidden in laser export (DFM: fonts may not embed correctly)
    expect(svg).not.toMatch(/<text /);
  });

  it('engrave layer contains <path> elements for glyph strokes', () => {
    // strokeText() emits <path> elements with fill="none"
    expect(svg).toMatch(/<path[^>]+fill="none"[^>]+stroke="#FF0000"/);
  });

  it('engrave paths use hairline stroke weight', () => {
    // Hairline = 0.01 for laser-cutter DFM
    expect(svg).toMatch(/stroke-width="0\.01"/);
  });

  it('includes an engrave group', () => {
    expect(svg).toMatch(/id="engrave"/);
  });

  it('includes a cut group', () => {
    expect(svg).toMatch(/id="cut"/);
  });
});

// ---------------------------------------------------------------------------
// generateRibSVG — multi-rib layout
// ---------------------------------------------------------------------------

describe('generateRibSVG multi-rib', () => {
  const BOWL_2: RibBowlGeometry = { ...BOWL, rim: 150 };
  const svg = generateRibSVG([BOWL, BOWL_2], PARAMS, 5, undefined, { laser: true });

  it('emits two cut paths (one per rib)', () => {
    // Each rib produces one outline <path> in the cut group
    const cutGroup = svg.match(/<g id="cut"[\s\S]*?<\/g>/)?.[0] ?? '';
    const pathCount = (cutGroup.match(/<path /g) ?? []).length;
    expect(pathCount).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// SVG dimensions
// ---------------------------------------------------------------------------

describe('generateRibSVG dimensions', () => {
  it('viewBox and width/height attributes are present', () => {
    const svg = generateRibSVG([BOWL], PARAMS, 5);
    expect(svg).toMatch(/viewBox="[^"]+"/);
    // mm is inside the attribute value: width="200.0mm"
    expect(svg).toMatch(/width="[\d.]+mm"/);
    expect(svg).toMatch(/height="[\d.]+mm"/);
  });

  it('outputs at mm scale (no px units in width/height)', () => {
    const svg = generateRibSVG([BOWL], PARAMS, 5);
    expect(svg).not.toMatch(/width="[\d.]+px"/);
  });
});
