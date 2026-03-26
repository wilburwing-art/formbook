import { describe, it, expect } from 'vitest';
import { createDefaultDesign, composeAssembly } from './assembly';
import { designReducer } from './reducer';
import { computeVolumes } from './volumes';
import { projectIsometric } from './isometric';
import { PROFILES } from './profiles';
import { serialize, deserialize } from '../utils/design-serializer';
import type { PotteryDesign, DesignAction, ProfilePoint } from './types';

function applyActions(design: PotteryDesign, actions: DesignAction[]): PotteryDesign {
  return actions.reduce(designReducer, design);
}

describe('integration: full pipeline', () => {
  it('design → reducer → serialize → deserialize → assemble → project → volumes', () => {
    const design = createDefaultDesign();

    // Apply a series of reducer actions
    const modified = applyActions(design, [
      { type: 'SET_PROFILE', profileKey: 'mug' },
      { type: 'SET_BODY', patch: { heightMm: 120, rimDiameterMm: 100, wallThicknessMm: 6 } },
      { type: 'SET_LID', lid: { style: 'flat', params: { heightMm: 8, overlapMm: 5, knobHeightMm: 15, knobDiameterMm: 20, seatType: 'cap' } } },
      { type: 'SET_HANDLE', handle: { style: 'pulled', attachTop: 0.8, attachBottom: 0.3, loopParams: { projectionMm: 30, widthMm: 25, thicknessMm: 8 } } },
      { type: 'SET_NAME', name: 'Integration Test Mug' },
      { type: 'SET_NOTES', notes: 'Cone 6 oxidation' },
    ]);

    expect(modified.meta.name).toBe('Integration Test Mug');
    expect(modified.vessel.profileKey).toBe('mug');
    expect(modified.lid).toBeDefined();
    expect(modified.handle).toBeDefined();

    // Serialize → deserialize round-trip
    const json = serialize(modified);
    const restored = deserialize(json);
    expect(restored.meta.name).toBe('Integration Test Mug');
    expect(restored.vessel.heightMm).toBe(120);
    expect(restored.lid).toBeDefined();
    expect(restored.handle).toBeDefined();

    // Assemble
    const assembly = composeAssembly(restored);
    expect(assembly.profiles.length).toBeGreaterThan(0);
    expect(assembly.lidGeometry).toBeDefined();
    expect(assembly.handleGeometry).toBeDefined();

    // Get profile for isometric projection
    const profileData = PROFILES[restored.vessel.profileKey];
    expect(profileData).toBeDefined();
    const profile: ProfilePoint[] = profileData.outer.map((p): ProfilePoint => [p[0], p[1]]);

    // Project isometric
    const isoGeometry = projectIsometric(
      profile,
      { angleDeg: 30, cx: 200, cy: 300, scale: 1, showLid: true, lidLiftMm: 10 },
      {
        wallThickness: restored.vessel.wallThicknessMm,
        footGeometry: assembly.footGeometry,
        lidGeometry: assembly.lidGeometry,
        handleGeometry: assembly.handleGeometry,
        spoutGeometry: assembly.spoutGeometry,
      },
    );

    // Outline should have paths (silhouettes, ellipses)
    expect(isoGeometry.outline.length).toBeGreaterThan(0);
    // Structural should include handle and lid elements
    expect(isoGeometry.structural.length).toBeGreaterThan(0);
    // Construction should include centerline
    expect(isoGeometry.construction.length).toBeGreaterThan(0);

    // Compute volumes
    const volumes = computeVolumes(
      {
        outer: profileData.outer.map((p): [number, number] => [p[0], p[1]]),
        wallThickness: restored.vessel.wallThicknessMm,
        foot: {
          outerRadius: restored.foot.diameterMm / 2,
          innerRadius: restored.foot.innerDiameterMm / 2,
          height: restored.foot.heightMm,
        },
        floor: { thickness: restored.vessel.floorThicknessMm },
      },
      1,
      restored.clayBody.shrinkage,
      restored.clayBody.density,
    );

    expect(volumes.interiorMl).toBeGreaterThan(0);
    expect(volumes.firedInteriorMl).toBeGreaterThan(0);
    expect(volumes.clayWeightG).toBeGreaterThan(0);
  });

  it('unknown fields survive full round-trip', () => {
    const design = createDefaultDesign();
    const json = serialize(design);

    // Inject unknown fields (simulating a future schema)
    const parsed = JSON.parse(json);
    parsed.futureFeature = { enabled: true, value: 42 };
    parsed.experimentalFlag = 'test';

    // Deserialize with unknown fields
    const restored = deserialize(JSON.stringify(parsed));
    expect(restored._unknown).toBeDefined();
    expect(restored._unknown!['futureFeature']).toEqual({ enabled: true, value: 42 });
    expect(restored._unknown!['experimentalFlag']).toBe('test');

    // Re-serialize and verify unknown fields are re-emitted
    const reJson = serialize(restored);
    const reParsed = JSON.parse(reJson);
    expect(reParsed['futureFeature']).toEqual({ enabled: true, value: 42 });
    expect(reParsed['experimentalFlag']).toBe('test');
    expect(reParsed['_unknown']).toBeUndefined();

    // Assembly should still work with _unknown present
    const assembly = composeAssembly(restored);
    expect(assembly.profiles.length).toBeGreaterThan(0);
  });
});
