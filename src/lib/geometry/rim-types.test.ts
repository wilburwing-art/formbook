import { describe, it, expect } from 'vitest';
import { RIM_TYPES, rimGeometry, type RimTypeKey } from './rim-types';

const identity = (v: number) => v;
const allTypes = Object.keys(RIM_TYPES) as RimTypeKey[];

describe('RIM_TYPES', () => {
  it('contains at least 13 rim types', () => {
    expect(allTypes.length).toBeGreaterThanOrEqual(13);
  });

  it('includes squared and beaded types', () => {
    expect(RIM_TYPES.squared).toBeDefined();
    expect(RIM_TYPES.beaded).toBeDefined();
  });

  it.each(allTypes)('%s has name, desc, icon, and vessels', (key) => {
    const def = RIM_TYPES[key];
    expect(def.name).toBeTruthy();
    expect(def.desc).toBeTruthy();
    expect(def.icon).toBeTruthy();
    expect(def.vessels.length).toBeGreaterThan(0);
  });
});

describe('rimGeometry', () => {
  it.each(allTypes)('%s produces a non-empty SVG path and topH >= baseline', (key) => {
    const result = rimGeometry(key, 35, 40, 80, 3, 1.5, 5, 0, identity, identity, 'R');
    expect(result.path.length).toBeGreaterThan(0);
    expect(result.path).toMatch(/^M/);
    expect(result.topH).toBeGreaterThanOrEqual(80);
  });

  it.each(allTypes)('%s works on both L and R sides', (key) => {
    const right = rimGeometry(key, 35, 40, 80, 3, 1.5, 5, 0, identity, identity, 'R');
    const left = rimGeometry(key, 35, 40, 80, 3, 1.5, 5, 0, identity, identity, 'L');
    expect(right.path).not.toBe(left.path);
    expect(right.topH).toBeCloseTo(left.topH, 1);
  });
});
