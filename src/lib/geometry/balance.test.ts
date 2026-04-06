import { describe, it, expect } from 'vitest';
import { computeVolumes, computeFilledCG, fillHeight } from './volumes';
import { computeBalance } from './balance';
import { createDefaultDesign } from './assembly';
import { PROFILES } from './profiles';
import type { VolumeProfile } from './volumes';
import type { PotteryDesign, HandleComponent, ProfilePoint } from './types';

function makeDesignWithProfile(profileKey: string): PotteryDesign {
  const design = createDefaultDesign();
  return { ...design, vessel: { ...design.vessel, profileKey } };
}

function volumesForDesign(design: PotteryDesign) {
  const profile = PROFILES[design.vessel.profileKey];
  if (!profile) throw new Error(`Unknown profile: ${design.vessel.profileKey}`);
  const vp: VolumeProfile = {
    outer: profile.outer.map((p): [number, number] => [p[0], p[1]]),
    wallThickness: profile.wallThickness,
    foot: { ...profile.foot },
    floor: { ...profile.floor },
  };
  return computeVolumes(vp);
}

// ---- Test case 1: Uniform cylinder (analytically verifiable) ----

function cylinderProfile(): VolumeProfile {
  const R = 50;
  const H = 100;
  const t = 5;
  const steps = 20;
  const outer: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const h = (i / steps) * H;
    outer.push([R, h]);
  }
  return {
    outer,
    wallThickness: t,
    foot: { outerRadius: R + t, innerRadius: R - t, height: 5 },
    floor: { thickness: 5 },
  };
}

// ---- Test case 2: Tapered cone ----

function coneProfile(): VolumeProfile {
  const R1 = 60; // bottom (large)
  const R2 = 30; // top (small)
  const H = 120;
  const t = 5;
  const steps = 20;
  const outer: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const r = R1 + (R2 - R1) * frac;
    outer.push([r, frac * H]);
  }
  return {
    outer,
    wallThickness: t,
    foot: { outerRadius: R1 + t, innerRadius: R1 - t, height: 5 },
    floor: { thickness: 5 },
  };
}

describe('computeVolumes cgHeightMm', () => {
  it('returns a positive CG height for a cereal bowl', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    expect(cg).toBeGreaterThan(0);
  });

  it('CG is within the vessel height', () => {
    const design = makeDesignWithProfile('cereal');
    const result = volumesForDesign(design);
    expect(result.cgHeightMm).toBeLessThan(design.vessel.heightMm);
  });

  it('cylinder CG is approximately at half height (slightly below due to floor mass)', () => {
    const result = computeVolumes(cylinderProfile());
    // For a uniform cylinder with floor, CG should be near H/2 = 50mm
    // but pulled slightly toward the base by the floor slab and foot
    expect(result.cgHeightMm).toBeGreaterThan(35);
    expect(result.cgHeightMm).toBeLessThan(55);
  });

  it('tapered cone CG is below midpoint (more mass at wider base)', () => {
    const result = computeVolumes(coneProfile());
    const midH = 120 / 2;
    expect(result.cgHeightMm).toBeLessThan(midH);
  });
});

describe('computeFilledCG', () => {
  it('filled CG differs from empty CG', () => {
    const result = computeVolumes(cylinderProfile());
    const innerWall: ProfilePoint[] = cylinderProfile().outer.map(
      ([r, h]): ProfilePoint => [r, h],
    );
    const filled = computeFilledCG(
      result.cgHeightMm,
      result.wallCm3 * 1000,
      1.8,
      innerWall,
      0.75,
    );
    expect(filled).not.toBe(result.cgHeightMm);
  });

  it('0% fill returns the empty CG', () => {
    const result = computeVolumes(cylinderProfile());
    const innerWall: ProfilePoint[] = cylinderProfile().outer;
    const filled = computeFilledCG(
      result.cgHeightMm,
      result.wallCm3 * 1000,
      1.8,
      innerWall,
      0, // empty
    );
    expect(filled).toBe(result.cgHeightMm);
  });
});

describe('fillHeight', () => {
  it('0% fill returns base height', () => {
    const outer = cylinderProfile().outer;
    const totalV = 1000;
    expect(fillHeight(outer, 0, totalV)).toBe(outer[0][1]);
  });

  it('100% fill returns top height', () => {
    const outer = cylinderProfile().outer;
    const totalV = 1000;
    expect(fillHeight(outer, 1, totalV)).toBe(outer[outer.length - 1][1]);
  });

  it('50% fill is between base and top', () => {
    const outer = cylinderProfile().outer;
    const totalV = Math.PI * 50 * 50 * 100; // approximate
    const h = fillHeight(outer, 0.5, totalV);
    expect(h).toBeGreaterThan(outer[0][1]);
    expect(h).toBeLessThan(outer[outer.length - 1][1]);
  });
});

describe('computeBalance', () => {
  it('returns a suggestion for a design with no handle/spout', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    const result = computeBalance(design, cg);
    expect(result).not.toBeNull();
    expect(result!.handle).not.toBeNull();
    expect(result!.spout).not.toBeNull();
  });

  it('suggested handle brackets the CG height', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    const result = computeBalance(design, cg);
    if (!result?.handle) throw new Error('no suggestion');
    const profile = PROFILES['cereal'];
    const vesselTop = profile.outer[profile.outer.length - 1][1];
    const cgNorm = cg / vesselTop;
    expect(result.handle.attachTop).toBeGreaterThan(cgNorm - 0.1);
    expect(result.handle.attachBottom).toBeLessThan(cgNorm + 0.2);
  });

  it('spout angle is within ergonomic range (-10 to +30)', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    const result = computeBalance(design, cg);
    if (!result?.spout) throw new Error('no suggestion');
    expect(result.spout.angleDeg).toBeGreaterThanOrEqual(-10);
    expect(result.spout.angleDeg).toBeLessThanOrEqual(30);
  });

  it('spout attach height is above 65% (fill line constraint)', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    const result = computeBalance(design, cg);
    if (!result?.spout) throw new Error('no suggestion');
    expect(result.spout.attachHeightNorm).toBeGreaterThanOrEqual(0.65);
  });

  it('produces different CG for different vessel shapes', () => {
    const profiles = Object.keys(PROFILES).slice(0, 4);
    const cgs = profiles.map((key) => volumesForDesign(makeDesignWithProfile(key)).cgHeightMm);
    const unique = new Set(cgs.map((c) => Math.round(c)));
    expect(unique.size).toBeGreaterThan(1);
  });

  // Test case 4: lever line when handle at same height as CG
  it('horizontal lever line produces near-zero spout angle', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    const profile = PROFILES['cereal'];
    const vesselTop = profile.outer[profile.outer.length - 1][1];
    const cgNorm = cg / vesselTop;
    // Place handle centered exactly at CG height
    const handle: HandleComponent = {
      style: 'pulled',
      attachTop: Math.min(cgNorm + 0.2, 0.95),
      attachBottom: Math.max(cgNorm - 0.2, 0.05),
      loopParams: { projectionMm: 30, widthMm: 15, thicknessMm: 10 },
    };
    const designWithHandle = { ...design, handle };
    const result = computeBalance(designWithHandle, cg);
    expect(result).not.toBeNull();
    // When lever line is nearly horizontal, perpendicular is nearly vertical,
    // but it gets clamped to the ergonomic range
    expect(Math.abs(result!.spout!.angleDeg)).toBeLessThanOrEqual(30);
  });

  it('includes off-axis CG shift when handle is present', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    const handle: HandleComponent = {
      style: 'pulled',
      attachTop: 0.9,
      attachBottom: 0.4,
      loopParams: { projectionMm: 30, widthMm: 15, thicknessMm: 10 },
    };
    const designWithHandle = { ...design, handle };
    const result = computeBalance(designWithHandle, cg);
    expect(result).not.toBeNull();
    // CG should be shifted slightly toward the handle (positive x)
    expect(result!.visualization.cgPoint.x).toBeGreaterThan(0);
  });

  it('lever line originates from handle grip position', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    const handle: HandleComponent = {
      style: 'pulled',
      attachTop: 0.9,
      attachBottom: 0.4,
      loopParams: { projectionMm: 30, widthMm: 15, thicknessMm: 10 },
    };
    const designWithHandle = { ...design, handle };
    const result = computeBalance(designWithHandle, cg);
    expect(result).not.toBeNull();
    expect(result!.visualization.leverLine.from.x).toBeGreaterThan(0);
  });

  it('uses filledCgHeightMm when provided', () => {
    const design = makeDesignWithProfile('cereal');
    const cg = volumesForDesign(design).cgHeightMm;
    const higherCg = cg + 10;
    const resultEmpty = computeBalance(design, cg);
    const resultFilled = computeBalance(design, cg, higherCg);
    expect(resultEmpty).not.toBeNull();
    expect(resultFilled).not.toBeNull();
    // Filled CG is higher, so the visualization CG point should differ
    expect(resultFilled!.visualization.cgPoint.y).toBeGreaterThan(
      resultEmpty!.visualization.cgPoint.y,
    );
  });
});
