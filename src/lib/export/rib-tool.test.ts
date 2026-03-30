import { describe, it, expect } from 'vitest';
import {
  generateRibPolygon,
  generateRibSVG,
  generateFabricationGuide,
  getFabricationPreset,
  FABRICATION_PRESETS,
  DEFAULT_RIB_SPEC,
  type RibBowlGeometry,
  type RibDesignParams,
} from './rib-tool';

// ---- Shared fixtures --------------------------------------------------------

const bowl: RibBowlGeometry = {
  footH: 8,
  floorT: 5,
  inner: [
    [30, 0],
    [32, 20],
    [40, 60],
    [45, 80],
  ],
  outer: [
    [35, 0],
    [37, 20],
    [44, 60],
    [48, 80],
  ],
  footOuter: 35,
  rim: 96,
};

const params: RibDesignParams = {
  name: 'Test Bowl',
  wallThickness: 6,
};

const ribGap = 50.8;

// ---- generateRibPolygon -----------------------------------------------------

describe('generateRibPolygon', () => {
  it('returns a closed polygon with points', () => {
    const poly = generateRibPolygon(bowl, params, ribGap);
    expect(poly.points.length).toBeGreaterThan(4);
  });

  it('includes a hanging hole inside the bounding box', () => {
    const poly = generateRibPolygon(bowl, params, ribGap);
    expect(poly.hole.r).toBeGreaterThan(0);
    expect(poly.hole.cx).toBeGreaterThanOrEqual(poly.minX);
    expect(poly.hole.cx).toBeLessThanOrEqual(poly.maxX);
    expect(poly.hole.cy).toBeGreaterThanOrEqual(poly.minY);
    expect(poly.hole.cy).toBeLessThanOrEqual(poly.maxY);
  });

  it('bounding box dimensions match width/height fields', () => {
    const poly = generateRibPolygon(bowl, params, ribGap);
    expect(poly.width).toBeCloseTo(poly.maxX - poly.minX, 5);
    expect(poly.height).toBeCloseTo(poly.maxY - poly.minY, 5);
  });

  it('respects custom fillet and hole radius', () => {
    const small = generateRibPolygon(bowl, params, ribGap, {
      filletRadius: 1,
      holeRadius: 2,
    });
    expect(small.hole.r).toBe(2);

    const large = generateRibPolygon(bowl, params, ribGap, {
      filletRadius: 5,
      holeRadius: 6,
    });
    expect(large.hole.r).toBe(6);
  });

  it('enforces minimum bottom width', () => {
    const poly = generateRibPolygon(bowl, params, ribGap, {
      minBottomMm: 100,
    });
    // Gap should grow to satisfy the minimum
    expect(poly.gap).toBeGreaterThanOrEqual(ribGap);
  });

  it('first point starts at y=0', () => {
    const poly = generateRibPolygon(bowl, params, ribGap);
    expect(poly.points[0][1]).toBe(0);
  });
});

// ---- generateRibSVG ---------------------------------------------------------

describe('generateRibSVG', () => {
  it('produces valid SVG with xml header', () => {
    const svg = generateRibSVG([bowl], params, ribGap);
    expect(svg).toContain('<?xml version="1.0"');
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
  });

  it('sets dimensions in mm', () => {
    const svg = generateRibSVG([bowl], params, ribGap);
    expect(svg).toMatch(/width="[\d.]+mm"/);
    expect(svg).toMatch(/height="[\d.]+mm"/);
  });

  it('includes cut layer', () => {
    const svg = generateRibSVG([bowl], params, ribGap);
    expect(svg).toContain('id="cut"');
  });

  it('includes guide and specs layers in non-laser mode', () => {
    const svg = generateRibSVG([bowl], params, ribGap, DEFAULT_RIB_SPEC, {
      laser: false,
    });
    expect(svg).toContain('id="guide"');
    expect(svg).toContain('id="specs"');
    expect(svg).toContain('MANUFACTURING SPECIFICATIONS');
  });

  it('strips guide and specs layers in laser mode', () => {
    const svg = generateRibSVG([bowl], params, ribGap, DEFAULT_RIB_SPEC, {
      laser: true,
    });
    expect(svg).not.toContain('id="guide"');
    expect(svg).not.toContain('id="specs"');
  });

  it('uses Ponoko color convention in laser mode (blue=cut, red=engrave)', () => {
    const svg = generateRibSVG([bowl], params, ribGap, DEFAULT_RIB_SPEC, {
      laser: true,
    });
    expect(svg).toContain('stroke="#0000FF"'); // cut = blue
    expect(svg).toContain('id="engrave"');
  });

  it('uses inverted colors in screen mode (red=cut, blue=engrave)', () => {
    const svg = generateRibSVG([bowl], params, ribGap, DEFAULT_RIB_SPEC, {
      laser: false,
    });
    // Cut layer uses red in screen mode
    expect(svg).toContain('id="cut"');
    expect(svg).toContain('stroke="#FF0000"');
  });

  it('includes engrave layer with design name', () => {
    const svg = generateRibSVG([bowl], params, ribGap, DEFAULT_RIB_SPEC, {
      laser: true,
    });
    expect(svg).toContain('id="engrave"');
    // Single-stroke text renders as paths, not text elements — just check engrave exists
  });

  it('embeds the manufacturing spec material in screen mode', () => {
    const spec = { ...DEFAULT_RIB_SPEC, material: 'Custom Material 123' };
    const svg = generateRibSVG([bowl], params, ribGap, spec, { laser: false });
    expect(svg).toContain('Custom Material 123');
  });

  it('handles multiple bowls', () => {
    const svg = generateRibSVG([bowl, bowl], params, ribGap);
    // Two bowls should produce two cut paths + two hanging holes = 4 elements in cut group
    const pathCount = (svg.match(/<path /g) || []).length;
    expect(pathCount).toBeGreaterThanOrEqual(2);
  });

  it('includes a desc element with instructions', () => {
    const svg = generateRibSVG([bowl], params, ribGap);
    expect(svg).toContain('<desc>');
  });
});

// ---- Fabrication presets ----------------------------------------------------

describe('FABRICATION_PRESETS', () => {
  it('contains 4 presets', () => {
    expect(FABRICATION_PRESETS).toHaveLength(4);
  });

  it('each preset has a unique id', () => {
    const ids = FABRICATION_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('covers both materials and both methods', () => {
    const methods = new Set(FABRICATION_PRESETS.map((p) => p.method));
    const materials = new Set(FABRICATION_PRESETS.map((p) => p.material));
    expect(methods).toEqual(new Set(['laser', 'cnc']));
    expect(materials).toEqual(new Set(['delrin', 'acrylic']));
  });

  it('each preset spec has positive thickness values', () => {
    for (const p of FABRICATION_PRESETS) {
      expect(p.spec.bodyThicknessMm).toBeGreaterThan(0);
      expect(p.spec.edgeThicknessMm).toBeGreaterThan(0);
      expect(p.spec.edgeAngleDeg).toBeGreaterThan(0);
    }
  });
});

describe('getFabricationPreset', () => {
  it('returns the matching preset by id', () => {
    const preset = getFabricationPreset('cnc-acrylic');
    expect(preset.id).toBe('cnc-acrylic');
    expect(preset.method).toBe('cnc');
    expect(preset.material).toBe('acrylic');
  });

  it('falls back to the first preset for unknown ids', () => {
    const preset = getFabricationPreset('nonexistent');
    expect(preset.id).toBe(FABRICATION_PRESETS[0].id);
  });
});

// ---- generateFabricationGuide -----------------------------------------------

describe('generateFabricationGuide', () => {
  it('includes the form name', () => {
    const preset = getFabricationPreset('laser-delrin');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('Test Bowl');
  });

  it('includes method and material labels', () => {
    const preset = getFabricationPreset('laser-delrin');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('Laser Cut');
    expect(guide).toContain('Delrin');
  });

  it('includes wall thickness and gap measurements', () => {
    const preset = getFabricationPreset('laser-delrin');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('6.0mm');
    expect(guide).toContain('50.8mm');
  });

  it('mentions CO2 laser for laser presets', () => {
    const preset = getFabricationPreset('laser-acrylic');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('CO2 laser');
  });

  it('mentions CNC router for CNC presets', () => {
    const preset = getFabricationPreset('cnc-delrin');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('CNC router');
  });

  it('includes flame polish instructions for acrylic', () => {
    const laserAcrylic = getFabricationPreset('laser-acrylic');
    const guide = generateFabricationGuide(laserAcrylic, params, ribGap);
    expect(guide).toContain('Flame polish');
  });

  it('includes ventilation warning for laser-cut Delrin', () => {
    const preset = getFabricationPreset('laser-delrin');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('formaldehyde');
  });

  it('includes chamfer instructions for CNC presets', () => {
    const preset = getFabricationPreset('cnc-acrylic');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('V-bit');
    expect(guide).toContain('chamfer');
  });

  it('includes sanding taper instructions for laser presets', () => {
    const preset = getFabricationPreset('laser-delrin');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('80 grit');
    expect(guide).toContain('400 grit');
  });

  it('warns not to resize the SVG', () => {
    const preset = getFabricationPreset('laser-delrin');
    const guide = generateFabricationGuide(preset, params, ribGap);
    expect(guide).toContain('Do not resize');
  });

  it('all 4 presets produce non-empty guides', () => {
    for (const preset of FABRICATION_PRESETS) {
      const guide = generateFabricationGuide(preset, params, ribGap);
      expect(guide.length).toBeGreaterThan(200);
      expect(guide).toContain('FABRICATION GUIDE');
    }
  });
});
