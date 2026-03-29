import { describe, it, expect } from 'vitest';
import { buildSilhouettePaths } from './silhouette';
import type { ProfilePoint } from './types';

// Identity transforms — SVG coords = profile coords
const tx = (r: number) => r;
const ty = (h: number) => -h; // SVG y flips

const bowl: ProfilePoint[] = [
  [25, 0],   // foot
  [50, 30],  // belly
  [45, 60],  // rim
];

describe('buildSilhouettePaths', () => {
  it('returns non-empty right and left paths', () => {
    const result = buildSilhouettePaths(bowl, tx, ty);
    expect(result.rightPath.length).toBeGreaterThan(0);
    expect(result.leftPath.length).toBeGreaterThan(0);
  });

  it('baseLine connects mirrored foot points', () => {
    const result = buildSilhouettePaths(bowl, tx, ty);
    expect(result.baseLine.x1).toBe(-25); // tx(-footR)
    expect(result.baseLine.x2).toBe(25);  // tx(footR)
    expect(result.baseLine.y1).toBe(result.baseLine.y2); // same height
    expect(result.baseLine.y1).toBeCloseTo(0);
  });

  it('bounds span the full mirrored width', () => {
    const result = buildSilhouettePaths(bowl, tx, ty);
    expect(result.bounds.minX).toBe(-50); // tx(-maxR)
    expect(result.bounds.maxX).toBe(50);  // tx(maxR)
    expect(result.bounds.minY).toBe(-60); // ty(maxH) = -60
    expect(result.bounds.maxY).toBeCloseTo(0);
  });

  it('works with scaled transforms', () => {
    const scale = 2;
    const sTx = (r: number) => r * scale + 100;
    const sTy = (h: number) => -h * scale + 200;

    const result = buildSilhouettePaths(bowl, sTx, sTy);
    expect(result.baseLine.x1).toBe(sTx(-25));
    expect(result.baseLine.x2).toBe(sTx(25));
    expect(result.bounds.maxX).toBe(sTx(50));
    expect(result.bounds.minX).toBe(sTx(-50));
  });

  it('handles straight cylinder (equal radii)', () => {
    const cylinder: ProfilePoint[] = [
      [30, 0],
      [30, 50],
      [30, 100],
    ];
    const result = buildSilhouettePaths(cylinder, tx, ty);
    expect(result.bounds.minX).toBe(-30);
    expect(result.bounds.maxX).toBe(30);
    expect(result.rightPath.length).toBeGreaterThan(0);
  });
});
