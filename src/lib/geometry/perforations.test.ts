import { describe, it, expect } from 'vitest';
import { generatePerforations } from './perforations';
import type { PerforationConfig, ProfilePoint } from './types';

const CYLINDER: ProfilePoint[] = [
  [50, 0],
  [50, 50],
  [50, 100],
];

function makeConfig(overrides?: Partial<PerforationConfig>): PerforationConfig {
  return {
    pattern: 'grid',
    holeDiameterMm: 5,
    spacingMm: 10,
    startHeightNorm: 0.2,
    endHeightNorm: 0.8,
    ...overrides,
  };
}

describe('generatePerforations', () => {
  it('grid pattern produces holes within the height band', () => {
    const config = makeConfig();
    const holes = generatePerforations(CYLINDER, config, 5);
    expect(holes.length).toBeGreaterThan(0);
    for (const h of holes) {
      expect(h.y).toBeGreaterThanOrEqual(20); // 0.2 * 100
      expect(h.y).toBeLessThanOrEqual(80);    // 0.8 * 100
      expect(h.diameterMm).toBe(5);
    }
  });

  it('radial pattern produces holes', () => {
    const config = makeConfig({ pattern: 'radial' });
    const holes = generatePerforations(CYLINDER, config, 5);
    expect(holes.length).toBeGreaterThan(0);
  });

  it('random pattern produces holes', () => {
    const config = makeConfig({ pattern: 'random' });
    const holes = generatePerforations(CYLINDER, config, 5);
    expect(holes.length).toBeGreaterThan(0);
  });

  it('zero hole diameter returns empty', () => {
    const config = makeConfig({ holeDiameterMm: 0 });
    const holes = generatePerforations(CYLINDER, config, 5);
    expect(holes).toHaveLength(0);
  });

  it('zero spacing returns empty', () => {
    const config = makeConfig({ spacingMm: 0 });
    const holes = generatePerforations(CYLINDER, config, 5);
    expect(holes).toHaveLength(0);
  });

  it('empty profile returns empty', () => {
    const config = makeConfig();
    const holes = generatePerforations([], config, 5);
    expect(holes).toHaveLength(0);
  });

  it('startHeightNorm >= endHeightNorm returns empty', () => {
    const config = makeConfig({ startHeightNorm: 0.8, endHeightNorm: 0.2 });
    const holes = generatePerforations(CYLINDER, config, 5);
    expect(holes).toHaveLength(0);
  });

  it('holes are positioned at wall centerline radius', () => {
    const config = makeConfig();
    const wallThickness = 5;
    const holes = generatePerforations(CYLINDER, config, wallThickness);
    for (const h of holes) {
      // Hole radius should be outer radius minus half wall thickness
      expect(h.r).toBeCloseTo(50 - wallThickness / 2, 0);
    }
  });
});
