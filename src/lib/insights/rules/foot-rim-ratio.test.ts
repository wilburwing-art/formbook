import { describe, it, expect } from 'vitest';
import { footRimRatio } from './foot-rim-ratio';
import { createDefaultDesign, composeAssembly, resolveOuterWall } from '@/lib/geometry/assembly';
import { computeVolumes } from '@/lib/geometry/volumes';
import type { InsightInput } from '../types';

function makeInput(overrides?: { footDia?: number; rimDia?: number }): InsightInput {
  const design = createDefaultDesign();
  if (overrides?.footDia) design.foot.diameterMm = overrides.footDia;
  if (overrides?.rimDia) design.vessel.rimDiameterMm = overrides.rimDia;

  const assembly = composeAssembly(design);
  const outer = resolveOuterWall(design);
  const result = computeVolumes({
    outer,
    wallThickness: design.vessel.wallThicknessMm,
    foot: { outerRadius: design.foot.diameterMm / 2, innerRadius: design.foot.innerDiameterMm / 2, height: design.foot.heightMm },
    floor: { thickness: design.vessel.floorThicknessMm },
  });

  return {
    design,
    assembly,
    volumes: {
      interiorMl: result.interiorMl,
      firedInteriorMl: result.firedInteriorMl,
      wallCm3: result.wallCm3,
      clayWeightG: result.clayWeightG,
      glazeAreaCm2: result.glazeAreaCm2,
      cgHeightMm: result.cgHeightMm,
    },
    outerWall: outer,
    innerWall: assembly.profiles[0]?.innerWall ?? [],
    fillLevel: 0.75,
  };
}

describe('foot-rim-ratio rule', () => {
  it('produces a metric for any valid design', () => {
    const input = makeInput();
    const result = footRimRatio.compute(input);
    expect(result.metrics).toHaveLength(1);
    expect(result.metrics[0].label).toBe('Foot/rim');
    expect(result.metrics[0].value).toBeGreaterThan(0);
  });

  it('warns when ratio is below 40%', () => {
    const input = makeInput({ footDia: 30, rimDia: 120 }); // 25%
    const result = footRimRatio.compute(input);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0].severity).toBe('caution');
  });

  it('no warning when ratio is in the 40-60% range', () => {
    const input = makeInput({ footDia: 60, rimDia: 120 }); // 50%
    const result = footRimRatio.compute(input);
    expect(result.warnings).toHaveLength(0);
  });

  it('info when ratio is above 60%', () => {
    const input = makeInput({ footDia: 90, rimDia: 120 }); // 75%
    const result = footRimRatio.compute(input);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0].severity).toBe('info');
  });
});
