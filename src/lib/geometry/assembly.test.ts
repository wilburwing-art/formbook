import { describe, it, expect } from 'vitest';
import { composeAssembly, createDefaultDesign } from './assembly';
import type { PotteryDesign, SetConfig } from './types';

function makeDesign(overrides?: Partial<PotteryDesign>): PotteryDesign {
  const base = createDefaultDesign();
  return { ...base, ...overrides };
}

describe('composeAssembly', () => {
  it('returns 1 profile and valid footGeometry with default design', () => {
    const design = makeDesign();
    const result = composeAssembly(design);
    expect(result.profiles).toHaveLength(1);
    expect(result.footGeometry).toBeDefined();
    expect(result.footGeometry.outerPath.length).toBeGreaterThan(0);
    expect(result.footGeometry.innerPath.length).toBeGreaterThan(0);
  });

  it('nesting with count 3 returns 3 profiles with ascending radius offsets and no overlap', () => {
    const design = makeDesign();
    const config: SetConfig = {
      mode: 'nesting',
      count: 3,
      nestingGapMm: 5,
      stackingLedgeMm: 3,
    };
    const result = composeAssembly(design, config);
    expect(result.profiles).toHaveLength(3);

    const offsets = result.profiles.map((p) => p.radiusOffset);
    // Each subsequent profile should have a greater radius offset
    for (let i = 1; i < offsets.length; i++) {
      expect(offsets[i]).toBeGreaterThan(offsets[i - 1]);
    }

    // No overlap: at every height, the inner wall of copy i+1 must not intersect
    // the outer wall of copy i. Check a few sample heights.
    for (let i = 0; i < result.profiles.length - 1; i++) {
      const outer = result.profiles[i].outerWall;
      const innerNext = result.profiles[i + 1].innerWall;
      const len = Math.min(outer.length, innerNext.length);
      for (let j = 0; j < len; j++) {
        expect(innerNext[j][0]).toBeGreaterThanOrEqual(outer[j][0]);
      }
    }
  });

  it('stacking with count 3 returns 3 profiles with increasing offsetY', () => {
    const design = makeDesign();
    const config: SetConfig = {
      mode: 'stacking',
      count: 3,
      nestingGapMm: 5,
      stackingLedgeMm: 3,
    };
    const result = composeAssembly(design, config);
    expect(result.profiles).toHaveLength(3);

    const offsets = result.profiles.map((p) => p.offsetY);
    expect(offsets[0]).toBe(0);
    for (let i = 1; i < offsets.length; i++) {
      expect(offsets[i]).toBeGreaterThan(offsets[i - 1]);
    }
  });

  it('pedestal foot style produces footGeometry with pedestalPath', () => {
    const design = makeDesign({
      foot: {
        style: 'pedestal',
        heightMm: 5,
        diameterMm: 60,
        innerDiameterMm: 50,
        pedestalParams: {
          stemHeightMm: 40,
          stemDiameterMidMm: 20,
          baseDiameterMm: 70,
        },
      },
    });
    const result = composeAssembly(design);
    expect(result.footGeometry.pedestalPath).toBeDefined();
    expect(result.footGeometry.pedestalPath!.length).toBeGreaterThan(0);
  });

  it('bilateral lug handles set bilateral to true', () => {
    const design = makeDesign({
      handle: {
        style: 'lug',
        attachTop: 0.8,
        attachBottom: 0.4,
        lugParams: {
          projectionMm: 15,
          widthMm: 20,
          thicknessMm: 5,
        },
      },
    });
    const result = composeAssembly(design);
    expect(result.handleGeometry).toBeDefined();
    expect(result.handleGeometry!.bilateral).toBe(true);
  });

  it('isFlat is true for plates (height/rimDiameter < 0.15)', () => {
    const design = makeDesign({
      vessel: {
        ...makeDesign().vessel,
        profileKey: 'plate',
        heightMm: 20,
        rimDiameterMm: 267,
      },
    });
    const result = composeAssembly(design);
    expect(result.isFlat).toBe(true);
  });

  it('custom profile with too few points falls back to built-in profile', () => {
    const design = makeDesign({
      vessel: {
        ...makeDesign().vessel,
        profileKey: 'custom',
        customPoints: [
          { x: 10, y: 0 },
          { x: 20, y: 10 },
        ], // only 2 points — falls back to the built-in 'custom' profile outer wall
      },
    });
    const result = composeAssembly(design);
    expect(result.profiles.length).toBeGreaterThan(0);
  });

  it('companion produces companionGeometry with combined profile', () => {
    const design = makeDesign({
      companions: [{
        profileKey: 'cereal',
        heightMm: 60,
        rimDiameterMm: 40,
        baseDiameterMm: 30,
        joinHeightNorm: 0.7,
        joinStyle: 'neck',
      }],
    });
    const result = composeAssembly(design);
    expect(result.companionGeometry).toBeDefined();
    expect(result.companionGeometry).toHaveLength(1);
    const cg = result.companionGeometry![0];
    expect(cg.outerPath.length).toBeGreaterThan(0);
    expect(cg.innerPath.length).toBeGreaterThan(0);
    expect(cg.joinHeightMm).toBeGreaterThan(0);
  });

  it('companion join height changes with joinHeightNorm', () => {
    const design1 = makeDesign({
      companions: [{
        profileKey: 'cereal',
        heightMm: 60,
        rimDiameterMm: 40,
        baseDiameterMm: 30,
        joinHeightNorm: 0.5,
        joinStyle: 'neck',
      }],
    });
    const design2 = makeDesign({
      companions: [{
        profileKey: 'cereal',
        heightMm: 60,
        rimDiameterMm: 40,
        baseDiameterMm: 30,
        joinHeightNorm: 0.8,
        joinStyle: 'neck',
      }],
    });
    const r1 = composeAssembly(design1);
    const r2 = composeAssembly(design2);
    expect(r2.companionGeometry![0].joinHeightMm).toBeGreaterThan(
      r1.companionGeometry![0].joinHeightMm,
    );
  });

  it('no companions returns undefined companionGeometry', () => {
    const design = makeDesign();
    const result = composeAssembly(design);
    expect(result.companionGeometry).toBeUndefined();
  });
});

describe('handle style geometry', () => {
  const baseHandle = {
    attachTop: 0.85,
    attachBottom: 0.3,
    loopParams: {
      projectionMm: 30,
      widthMm: 15,
      thicknessMm: 10,
    },
  };

  it('pulled handle has >= 8 outer points and tapers (thicker at mid, thinner at ends)', () => {
    const design = makeDesign({
      handle: { ...baseHandle, style: 'pulled' },
    });
    const result = composeAssembly(design);
    const h = result.handleGeometry!;
    expect(h.outerPath.length).toBeGreaterThanOrEqual(8);

    // Check tapering: thickness at midpoint > thickness at endpoints
    const midIdx = Math.floor(h.outerPath.length / 2);
    const midThickness = h.outerPath[midIdx].x - h.innerPath[midIdx].x;
    const startThickness = h.outerPath[0].x - h.innerPath[0].x;
    const endThickness = h.outerPath[h.outerPath.length - 1].x - h.innerPath[h.outerPath.length - 1].x;
    expect(midThickness).toBeGreaterThan(startThickness);
    expect(midThickness).toBeGreaterThan(endThickness);
  });

  it('slab handle has near-perpendicular corners at top/bottom bends', () => {
    const design = makeDesign({
      handle: { ...baseHandle, style: 'slab' },
    });
    const result = composeAssembly(design);
    const h = result.handleGeometry!;

    // Points 1-2 form a corner at top, points 3-4 form a corner at bottom
    // At the top corner: point goes horizontal then vertical
    const p1 = h.outerPath[1];
    const p2 = h.outerPath[2];
    // p1 is at the horizontal extent, p2 transitions to vertical
    // The x values should be close (corner radius = 2mm)
    expect(Math.abs(p1.x - p2.x)).toBeLessThanOrEqual(3);
    // The y change should be small (corner radius)
    expect(Math.abs(p1.y - p2.y)).toBeLessThanOrEqual(3);
  });

  it('extruded handle has constant thickness across all points (within 0.5mm)', () => {
    const design = makeDesign({
      handle: { ...baseHandle, style: 'extruded' },
    });
    const result = composeAssembly(design);
    const h = result.handleGeometry!;

    // Skip first and last points (at wall, clamped)
    const thicknesses: number[] = [];
    for (let i = 1; i < h.outerPath.length - 1; i++) {
      const outerX = h.outerPath[i].x;
      const innerX = h.innerPath[i].x;
      thicknesses.push(outerX - innerX);
    }

    const avgThickness = thicknesses.reduce((a, b) => a + b, 0) / thicknesses.length;
    for (const t of thicknesses) {
      expect(Math.abs(t - avgThickness)).toBeLessThan(0.5);
    }
  });

  it('lug handle has bilateral flag and shorter projection', () => {
    const design = makeDesign({
      handle: {
        style: 'lug',
        attachTop: 0.55,
        attachBottom: 0.45,
        lugParams: {
          projectionMm: 15,
          widthMm: 25,
          thicknessMm: 6,
        },
      },
    });
    const result = composeAssembly(design);
    const h = result.handleGeometry!;
    expect(h.bilateral).toBe(true);
    expect(h.projectionMm).toBe(15);
  });

  it('all styles produce non-empty paths that project beyond wall radius', () => {
    const loopStyles: import('./types').HandleStyle[] = [
      'pulled', 'slab', 'extruded', 's-curve', 'ear', 'volute',
      'wide-strap', 'narrow-strap', 'd-handle',
    ];
    const lugStyles: import('./types').HandleStyle[] = [
      'lug', 'tab-lug', 'vertical-lug',
    ];

    for (const style of loopStyles) {
      const design = makeDesign({
        handle: { style, ...baseHandle },
      });
      const result = composeAssembly(design);
      const h = result.handleGeometry!;
      expect(h.outerPath.length, `${style}: non-empty outer`).toBeGreaterThan(0);
      expect(h.innerPath.length, `${style}: non-empty inner`).toBeGreaterThan(0);

      const wallX = Math.max(h.outerPath[0].x, h.outerPath[h.outerPath.length - 1].x);
      const maxOuterX = Math.max(...h.outerPath.map((p) => p.x));
      expect(maxOuterX, `${style}: projects beyond wall`).toBeGreaterThan(wallX);
    }

    for (const style of lugStyles) {
      const design = makeDesign({
        handle: {
          style,
          attachTop: 0.55,
          attachBottom: 0.45,
          lugParams: { projectionMm: 15, widthMm: 25, thicknessMm: 6 },
        },
      });
      const result = composeAssembly(design);
      const h = result.handleGeometry!;
      expect(h.outerPath.length, `${style}: non-empty outer`).toBeGreaterThan(0);
      expect(h.innerPath.length, `${style}: non-empty inner`).toBeGreaterThan(0);
      expect(h.bilateral, `${style}: bilateral`).toBe(true);
    }
  });

  it('bail and bridge handles are bilateral', () => {
    for (const style of ['bail', 'bridge'] as const) {
      const design = makeDesign({
        handle: {
          style,
          attachTop: 0.95,
          attachBottom: 0.90,
          lugParams: { projectionMm: 25, widthMm: 15, thicknessMm: 6 },
        },
      });
      const result = composeAssembly(design);
      const h = result.handleGeometry!;
      expect(h.bilateral, `${style}: bilateral`).toBe(true);
      expect(h.outerPath.length, `${style}: non-empty`).toBeGreaterThan(0);
    }
  });
});

describe('spout style geometry', () => {
  const allSpoutStyles: import('./types').SpoutStyle[] = [
    'pulled', 'pinched', 'extruded', 'thrown',
    'deep-v', 'folded-lip',
    'tapered-tubular', 's-curve-spout', 'gooseneck',
    'angular-cut', 'open-trough', 'double-lip',
    'beak-short', 'beak-long', 'duck-bill',
    'strainer', 'cruet',
  ];

  it.each(allSpoutStyles)('%s produces non-empty outer and inner paths', (style) => {
    const design = makeDesign({
      spout: {
        style,
        attachHeightNorm: 0.7,
        lengthMm: 40,
        baseDiameterMm: 15,
        tipDiameterMm: 8,
        angleDeg: 15,
      },
    });
    const result = composeAssembly(design);
    const s = result.spoutGeometry!;
    expect(s.outerPath.length).toBeGreaterThan(0);
    expect(s.innerPath.length).toBeGreaterThan(0);
    expect(s.attachHeightMm).toBeGreaterThan(0);
  });

  it('gooseneck spout rises above attachment height', () => {
    const design = makeDesign({
      spout: {
        style: 'gooseneck',
        attachHeightNorm: 0.5,
        lengthMm: 70,
        baseDiameterMm: 15,
        tipDiameterMm: 5,
        angleDeg: 30,
      },
    });
    const result = composeAssembly(design);
    const s = result.spoutGeometry!;
    const maxY = Math.max(...s.outerPath.map((p) => p.y));
    expect(maxY).toBeGreaterThan(s.attachHeightMm);
  });
});

describe('lid knob styles', () => {
  const knobStyles = ['button', 'mushroom', 'loop', 'sculptural', 'recessed'] as const;

  it.each(knobStyles)('%s knob produces non-empty knob path', (knobStyle) => {
    const design = makeDesign({
      lid: {
        style: 'flat',
        params: {
          heightMm: 15,
          overlapMm: 5,
          knobHeightMm: 15,
          knobDiameterMm: 20,
          knobStyle,
          seatType: 'cap',
        },
      },
    });
    const result = composeAssembly(design);
    expect(result.lidGeometry).toBeDefined();
    expect(result.lidGeometry!.knobPath.length).toBeGreaterThan(0);
  });
});

describe('lid seat types', () => {
  const seatTypes = ['cap', 'gallery', 'flange', 'inset', 'plug'] as const;

  function makeLidDesign(seatType: typeof seatTypes[number]) {
    return makeDesign({
      lid: {
        style: 'flat',
        params: {
          heightMm: 15,
          overlapMm: 5,
          knobHeightMm: 15,
          knobDiameterMm: 20,
          seatType,
          galleryDepthMm: 5,
          flangeDepthMm: 8,
        },
      },
    });
  }

  it.each(seatTypes)('%s seat type produces seatPath with 3+ points', (seatType) => {
    const result = composeAssembly(makeLidDesign(seatType));
    expect(result.lidGeometry).toBeDefined();
    expect(result.lidGeometry!.seatPath.length).toBeGreaterThanOrEqual(3);
    expect(result.lidGeometry!.seatType).toBe(seatType);
  });

  it('gallery produces rimModification', () => {
    const result = composeAssembly(makeLidDesign('gallery'));
    expect(result.lidGeometry!.rimModification).toBeDefined();
    expect(result.lidGeometry!.rimModification!.galleryPath.length).toBeGreaterThanOrEqual(3);
  });

  it.each(['cap', 'flange', 'inset', 'plug'] as const)('%s does not produce rimModification', (seatType) => {
    const result = composeAssembly(makeLidDesign(seatType));
    expect(result.lidGeometry!.rimModification).toBeUndefined();
  });

  it('all seat types have liftOffsetMm = 0', () => {
    for (const seatType of seatTypes) {
      const result = composeAssembly(makeLidDesign(seatType));
      expect(result.lidGeometry!.liftOffsetMm).toBe(0);
    }
  });

  it('domed shape works with all seat types', () => {
    for (const seatType of seatTypes) {
      const design = makeDesign({
        lid: {
          style: 'domed',
          params: {
            heightMm: 20,
            overlapMm: 5,
            knobHeightMm: 15,
            knobDiameterMm: 20,
            seatType,
          },
        },
      });
      const result = composeAssembly(design);
      expect(result.lidGeometry).toBeDefined();
      expect(result.lidGeometry!.style).toBe('domed');
      expect(result.lidGeometry!.seatType).toBe(seatType);
      expect(result.lidGeometry!.outerPath.length).toBeGreaterThan(2);
    }
  });
});

describe('lid geometry refinement', () => {
  function makeLidDesign(overrides: Record<string, unknown> = {}) {
    const design = createDefaultDesign();
    design.lid = {
      style: 'domed',
      params: {
        heightMm: 20,
        overlapMm: 5,
        knobHeightMm: 15,
        knobDiameterMm: 20,
        seatType: 'cap',
        ...overrides,
      },
    };
    return design;
  }

  it('plug seatPath has no point at radius 0', () => {
    const design = makeLidDesign({ seatType: 'plug', flangeDepthMm: 15 });
    const result = composeAssembly(design);
    const seat = result.lidGeometry!.seatPath;
    for (const [r] of seat) {
      expect(r).toBeGreaterThan(0);
    }
  });

  it('cap skirt has at least 4mm vertical extent', () => {
    const design = makeLidDesign({ seatType: 'cap' });
    const result = composeAssembly(design);
    const seat = result.lidGeometry!.seatPath;
    const ys = seat.map(([, y]) => y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThanOrEqual(4);
  });

  it('gallery shelf is at least 3mm wide', () => {
    const design = makeLidDesign({ seatType: 'gallery', galleryDepthMm: 8 });
    const result = composeAssembly(design);
    const gp = result.lidGeometry!.rimModification!.galleryPath;
    const rs = gp.map(([r]) => r);
    expect(Math.max(...rs) - Math.min(...rs)).toBeGreaterThanOrEqual(3);
  });

  it('button knob max radius does not exceed knobDiameterMm/2', () => {
    const design = makeLidDesign({ knobStyle: 'button', knobDiameterMm: 20 });
    const result = composeAssembly(design);
    const knob = result.lidGeometry!.knobPath;
    for (const [r] of knob) {
      expect(r).toBeLessThanOrEqual(10);
    }
  });

  it('loop knob produces knobInnerPath', () => {
    const design = makeLidDesign({ knobStyle: 'loop', knobDiameterMm: 20, knobHeightMm: 15 });
    const result = composeAssembly(design);
    expect(result.lidGeometry!.knobInnerPath).toBeDefined();
    expect(result.lidGeometry!.knobInnerPath!.length).toBeGreaterThanOrEqual(3);
  });

  it('recessed knob has negative-Y extent >= 50% of knobHeight', () => {
    const design = makeLidDesign({ knobStyle: 'recessed', knobHeightMm: 15 });
    const result = composeAssembly(design);
    const knob = result.lidGeometry!.knobPath;
    const baseY = result.lidGeometry!.outerPath[result.lidGeometry!.outerPath.length - 1][1];
    const minY = Math.min(...knob.map(([, y]) => y));
    expect(baseY - minY).toBeGreaterThanOrEqual(15 * 0.5);
  });

  it('lid wall thickness parameter is respected', () => {
    const design = makeLidDesign({ lidWallThicknessMm: 8 });
    const result = composeAssembly(design);
    const outer = result.lidGeometry!.outerPath;
    const inner = result.lidGeometry!.innerPath;
    // Check a point that isn't at the center (r=0)
    const idx = outer.findIndex(([r]) => r > 10);
    if (idx >= 0) {
      const diff = outer[idx][0] - inner[idx][0];
      expect(diff).toBeCloseTo(8, 0);
    }
  });

  it('flat lid outerPath has 4+ points (bevel)', () => {
    const design = makeLidDesign({});
    design.lid!.style = 'flat';
    const result = composeAssembly(design);
    expect(result.lidGeometry!.outerPath.length).toBeGreaterThanOrEqual(4);
  });
});

describe('createDefaultDesign', () => {
  it('returns a valid PotteryDesign with current schemaVersion', () => {
    const design = createDefaultDesign();
    expect(design.schemaVersion).toBe(4);
    expect(design.meta.name).toBe('Untitled');
    expect(design.vessel.profileKey).toBe('fargklar-real');
    expect(design.foot).toBeDefined();
    expect(design.rim).toBeDefined();
    expect(design.clayBody).toBeDefined();
    expect(typeof design.firingNotes).toBe('string');
    expect(design.meta.createdAt).toBeTruthy();
    expect(design.meta.updatedAt).toBeTruthy();
  });
});

describe('variable wall thickness', () => {
  it('wallThicknessProfile produces variable inner wall', () => {
    const design = makeDesign({
      vessel: {
        ...createDefaultDesign().vessel,
        wallThicknessProfile: [[0, 8], [1, 3]],
      },
    });
    const result = composeAssembly(design);
    const outer = result.profiles[0].outerWall;
    const inner = result.profiles[0].innerWall;

    // Inner wall should exist with variable inset
    expect(inner.length).toBeGreaterThan(0);

    // Measure insets at multiple heights — inner wall may start above
    // the outer wall base due to floor clipping, so compare at matching heights
    const insets: number[] = [];
    for (let i = 0; i < inner.length; i++) {
      // Find closest outer wall point by height
      const ih = inner[i][1];
      let closest = 0;
      let minDist = Infinity;
      for (let j = 0; j < outer.length; j++) {
        const d = Math.abs(outer[j][1] - ih);
        if (d < minDist) { minDist = d; closest = j; }
      }
      insets.push(outer[closest][0] - inner[i][0]);
    }
    // Insets should generally decrease from bottom to top
    expect(insets[0]).toBeGreaterThan(insets[insets.length - 1]);
  });

  it('absent wallThicknessProfile uses uniform thickness', () => {
    const design = makeDesign();
    // No wallThicknessProfile set
    const result = composeAssembly(design);
    expect(result.profiles[0].innerWall.length).toBeGreaterThan(0);
  });
});
