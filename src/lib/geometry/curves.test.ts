import { describe, it, expect } from 'vitest';
import { applyInnerFillet, catmullRomResample, genInner, catmullRomPath } from './curves';
import type { ProfilePoint } from './types';

describe('applyInnerFillet', () => {
  it('produces continuous output covering the input y range', () => {
    const curve: ProfilePoint[] = [
      [30, 0],
      [40, 20],
      [50, 40],
      [55, 60],
    ];
    const result = applyInnerFillet(curve, 5);
    const firstY = result[0][1];
    const lastY = result[result.length - 1][1];
    // The fillet arc starts at or below the original base y
    expect(firstY).toBeLessThanOrEqual(curve[0][1] + 1);
    // The last point should reach the top of the input curve
    expect(lastY).toBeCloseTo(curve[curve.length - 1][1], 0);
  });

  it('returns the original curve when filletRadius is 0', () => {
    const curve: ProfilePoint[] = [
      [30, 0],
      [40, 20],
      [50, 40],
    ];
    const result = applyInnerFillet(curve, 0);
    expect(result).toEqual(curve);
  });
});

describe('catmullRomResample', () => {
  it('produces approximately linear output for linear input', () => {
    const linear: ProfilePoint[] = [
      [0, 0],
      [10, 10],
      [20, 20],
      [30, 30],
    ];
    const result = catmullRomResample(linear, 10);
    expect(result).toHaveLength(10);

    for (const [r, h] of result) {
      // For a perfectly linear input, r should approximately equal h
      expect(r).toBeCloseTo(h, 0);
    }
  });

  it('returns single point unchanged for single-point input', () => {
    const single: ProfilePoint[] = [[15, 25]];
    const result = catmullRomResample(single);
    expect(result).toHaveLength(1);
    expect(result[0][0]).toBe(15);
    expect(result[0][1]).toBe(25);
  });
});

describe('genInner', () => {
  it('produces inner radii less than corresponding outer radii', () => {
    const outer: ProfilePoint[] = [
      [30, 0],
      [40, 20],
      [50, 40],
      [55, 60],
    ];
    const inner = genInner(outer, 5, 0); // no fillet for a clean comparison
    // genInner may produce more points due to fillet, but without fillet
    // it should have the same count as outer
    expect(inner).toHaveLength(outer.length);
    for (let i = 0; i < inner.length; i++) {
      expect(inner[i][0]).toBeLessThan(outer[i][0]);
    }
  });

  it('starts inner wall at floorY when floorY > 0', () => {
    const outer: ProfilePoint[] = [
      [30, 0],
      [35, 10],
      [40, 20],
      [50, 40],
      [55, 60],
    ];
    const floorY = 15;
    const inner = genInner(outer, 5, 0, floorY); // no fillet for clean comparison
    // Every inner point should have y >= floorY
    for (const [, y] of inner) {
      expect(y).toBeGreaterThanOrEqual(floorY);
    }
    // The bottom-most inner point should be at floorY
    expect(inner[0][1]).toBeCloseTo(floorY, 5);
  });
});

describe('catmullRomPath', () => {
  it('returns a string starting with M and containing C commands', () => {
    const points: ProfilePoint[] = [
      [10, 0],
      [20, 10],
      [30, 20],
      [35, 30],
    ];
    const identity = (v: number) => v;
    const path = catmullRomPath(points, identity, identity);
    expect(path.startsWith('M')).toBe(true);
    expect(path).toContain('C');
  });

  it('returns empty string for fewer than 2 points', () => {
    const identity = (v: number) => v;
    const path = catmullRomPath([[10, 0]], identity, identity);
    expect(path).toBe('');
  });

  it('returns M...L for exactly 2 points', () => {
    const identity = (v: number) => v;
    const path = catmullRomPath([[10, 0], [20, 10]], identity, identity);
    expect(path.startsWith('M')).toBe(true);
    expect(path).toContain('L');
    expect(path).not.toContain('C');
  });
});
