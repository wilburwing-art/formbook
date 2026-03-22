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

  it('nesting with count 3 returns 3 profiles each scaled differently', () => {
    const design = makeDesign();
    const config: SetConfig = {
      mode: 'nesting',
      count: 3,
      nestingGapMm: 5,
      stackingLedgeMm: 3,
    };
    const result = composeAssembly(design, config);
    expect(result.profiles).toHaveLength(3);

    const scales = result.profiles.map((p) => p.scale);
    // Each subsequent profile should have an equal or greater scale
    for (let i = 1; i < scales.length; i++) {
      expect(scales[i]).toBeGreaterThanOrEqual(scales[i - 1]);
    }
    // Not all the same (gap > 0 and count > 1)
    expect(scales[2]).toBeGreaterThan(scales[0]);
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

  it('custom profile with invalid points throws', () => {
    const design = makeDesign({
      vessel: {
        ...makeDesign().vessel,
        profileKey: 'custom',
        customPoints: [
          { x: 10, y: 0 },
          { x: 20, y: 10 },
        ], // only 2 points
      },
    });
    expect(() => composeAssembly(design)).toThrow();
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

describe('createDefaultDesign', () => {
  it('returns a valid PotteryDesign with current schemaVersion', () => {
    const design = createDefaultDesign();
    expect(design.schemaVersion).toBe(2);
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
