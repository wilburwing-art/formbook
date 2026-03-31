import { describe, it, expect } from 'vitest';
import { PROFILES, validateCustomPoints, hashProfileOuter } from './profiles';

describe('PROFILES', () => {
  const profileKeys = Object.keys(PROFILES);

  it('contains at least the original 22 profiles plus library profiles', () => {
    expect(profileKeys.length).toBeGreaterThanOrEqual(22);
  });

  it.each(profileKeys)('%s has a valid outer array with at least 3 points', (key) => {
    const profile = PROFILES[key];
    expect(profile.outer.length).toBeGreaterThanOrEqual(3);
    for (const [r, h] of profile.outer) {
      expect(typeof r).toBe('number');
      expect(typeof h).toBe('number');
    }
  });
});

describe('validateCustomPoints', () => {
  it('returns too_few_points for arrays with fewer than 3 points', () => {
    const result = validateCustomPoints([[10, 0], [20, 10]]);
    expect(result).toEqual({ valid: false, error: 'too_few_points' });
  });

  it('returns too_few_points for empty arrays', () => {
    const result = validateCustomPoints([]);
    expect(result).toEqual({ valid: false, error: 'too_few_points' });
  });

  it('returns self_intersecting for non-monotonic y values', () => {
    const result = validateCustomPoints([
      [10, 0],
      [20, 20],
      [30, 15], // backtrack
      [35, 30],
    ]);
    expect(result).toEqual({ valid: false, error: 'self_intersecting' });
  });

  it('returns valid for a well-formed profile', () => {
    const result = validateCustomPoints([
      [10, 0],
      [20, 10],
      [30, 20],
      [35, 30],
    ]);
    expect(result).toEqual({ valid: true });
  });

  it('accepts equal consecutive y values (non-decreasing is ok)', () => {
    const result = validateCustomPoints([
      [10, 0],
      [20, 10],
      [25, 10], // same y as previous
      [30, 20],
    ]);
    expect(result).toEqual({ valid: true });
  });
});

describe('hashProfileOuter', () => {
  it('returns a non-empty string', () => {
    const hash = hashProfileOuter([[10, 0], [20, 10], [30, 20]]);
    expect(typeof hash).toBe('string');
    expect(hash.length).toBeGreaterThan(0);
  });

  it('returns the same hash for identical points', () => {
    const points: [number, number][] = [[10, 0], [20, 10], [30, 20]];
    expect(hashProfileOuter(points)).toBe(hashProfileOuter(points));
  });

  it('returns different hashes for different points', () => {
    const a: [number, number][] = [[10, 0], [20, 10], [30, 20]];
    const b: [number, number][] = [[10, 0], [20, 10], [30, 25]];
    expect(hashProfileOuter(a)).not.toBe(hashProfileOuter(b));
  });

  it('is stable for each built-in profile', () => {
    // Hashing the same profile twice should give the same result
    for (const key of Object.keys(PROFILES)) {
      const profile = PROFILES[key];
      const h1 = hashProfileOuter(profile.outer);
      const h2 = hashProfileOuter(profile.outer);
      expect(h1).toBe(h2);
    }
  });
});
