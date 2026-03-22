import { describe, it, expect } from 'vitest';
import { computeVolumes } from './volumes';
import { PROFILES } from './profiles';
import type { VolumeProfile } from './volumes';

function cerealProfile(): VolumeProfile {
  const cereal = PROFILES['cereal'];
  return {
    outer: cereal.outer.map((p): [number, number] => [p[0], p[1]]),
    wallThickness: cereal.wallThickness,
    foot: { ...cereal.foot },
    floor: { ...cereal.floor },
  };
}

describe('computeVolumes', () => {
  it('produces positive interiorMl and clayWeightG for the cereal bowl', () => {
    const result = computeVolumes(cerealProfile());
    expect(result.interiorMl).toBeGreaterThan(0);
    expect(result.clayWeightG).toBeGreaterThan(0);
  });

  it('firedInteriorMl is less than interiorMl when shrinkage > 0', () => {
    const result = computeVolumes(cerealProfile(), 1, 0.12);
    expect(result.firedInteriorMl).toBeLessThan(result.interiorMl);
  });

  it('scale factor 2 produces approximately 8x interior volume', () => {
    const base = computeVolumes(cerealProfile(), 1);
    const scaled = computeVolumes(cerealProfile(), 2);
    const ratio = scaled.interiorMl / base.interiorMl;
    expect(ratio).toBeCloseTo(8, 0);
  });

  it('zero shrinkage means firedInteriorMl equals interiorMl', () => {
    const result = computeVolumes(cerealProfile(), 1, 0);
    expect(result.firedInteriorMl).toBe(result.interiorMl);
  });

  it('returns all expected output fields', () => {
    const result = computeVolumes(cerealProfile());
    expect(result).toHaveProperty('interiorMl');
    expect(result).toHaveProperty('firedInteriorMl');
    expect(result).toHaveProperty('interiorOz');
    expect(result).toHaveProperty('clayWeightG');
    expect(result).toHaveProperty('clayLbs');
    expect(result).toHaveProperty('glazeAreaCm2');
    expect(result).toHaveProperty('glazeAreaIn2');
    expect(result).toHaveProperty('wallCm3');
  });
});
