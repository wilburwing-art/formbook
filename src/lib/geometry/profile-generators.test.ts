import { describe, it, expect } from 'vitest';
import {
  cylinder,
  tapered,
  barrel,
  tulip,
  bowl,
  plate,
  bottle,
  coupe,
} from './profile-generators';
import type { ProfilePoint } from './types';

function validateProfile(pts: ProfilePoint[], label: string) {
  // At least 3 points
  expect(pts.length, `${label}: min 3 points`).toBeGreaterThanOrEqual(3);

  // All radii positive
  for (const [r] of pts) {
    expect(r, `${label}: positive radius`).toBeGreaterThan(0);
  }

  // Heights monotonically non-decreasing
  for (let i = 1; i < pts.length; i++) {
    expect(pts[i][1], `${label}: monotonic height at ${i}`)
      .toBeGreaterThanOrEqual(pts[i - 1][1]);
  }

  // First point starts at y=0
  expect(pts[0][1], `${label}: starts at y=0`).toBe(0);
}

describe('profile generators', () => {
  describe('cylinder', () => {
    it('produces valid profile', () => {
      const pts = cylinder(100, 40, 40);
      validateProfile(pts, 'cylinder');
    });

    it('straight walls have equal radius at base and rim', () => {
      const pts = cylinder(100, 40, 40);
      expect(pts[0][0]).toBeCloseTo(40, 0);
      expect(pts[pts.length - 1][0]).toBeCloseTo(40, 0);
    });
  });

  describe('tapered', () => {
    it('produces valid profile', () => {
      const pts = tapered(100, 50, 30);
      validateProfile(pts, 'tapered');
    });

    it('rim is wider than base', () => {
      const pts = tapered(100, 50, 30);
      expect(pts[pts.length - 1][0]).toBeGreaterThan(pts[0][0]);
    });
  });

  describe('barrel', () => {
    it('produces valid profile', () => {
      const pts = barrel(120, 40, 35, 55, 0.45);
      validateProfile(pts, 'barrel');
    });

    it('belly radius exceeds rim radius', () => {
      const pts = barrel(120, 40, 35, 55, 0.45);
      const maxR = Math.max(...pts.map(([r]) => r));
      expect(maxR).toBeGreaterThan(40);
    });
  });

  describe('tulip', () => {
    it('produces valid profile', () => {
      const pts = tulip(90, 42, 32, 0.6, 35);
      validateProfile(pts, 'tulip');
    });

    it('has a waist narrower than the rim', () => {
      const pts = tulip(90, 42, 32, 0.6, 35);
      const minR = Math.min(...pts.slice(1).map(([r]) => r));
      expect(minR).toBeLessThan(42);
    });
  });

  describe('bowl', () => {
    it('produces valid profile', () => {
      const pts = bowl(70, 80, 30, 0.5);
      validateProfile(pts, 'bowl');
    });

    it('rim radius matches input', () => {
      const pts = bowl(70, 80, 30, 0.5);
      expect(pts[pts.length - 1][0]).toBeCloseTo(80, 0);
    });
  });

  describe('plate', () => {
    it('produces valid profile for flat plate', () => {
      const pts = plate(10, 130, 55, 0);
      validateProfile(pts, 'flat plate');
    });

    it('produces valid profile with rim', () => {
      const pts = plate(25, 130, 55, 25);
      validateProfile(pts, 'rimmed plate');
    });

    it('very flat plate still valid', () => {
      const pts = plate(5, 150, 70, 0);
      validateProfile(pts, 'very flat plate');
    });
  });

  describe('bottle', () => {
    it('produces valid profile', () => {
      const pts = bottle(300, 20, 80, 0.6, 50);
      validateProfile(pts, 'bottle');
    });

    it('body is wider than neck', () => {
      const pts = bottle(300, 20, 80, 0.6, 50);
      const maxR = Math.max(...pts.map(([r]) => r));
      expect(maxR).toBeGreaterThan(20);
    });

    it('very tall bottle still valid', () => {
      const pts = bottle(500, 15, 100, 0.5, 40);
      validateProfile(pts, 'tall bottle');
    });
  });

  describe('coupe', () => {
    it('produces valid profile', () => {
      const pts = coupe(25, 120, 50);
      validateProfile(pts, 'coupe');
    });

    it('continuous curve from base to rim', () => {
      const pts = coupe(25, 120, 50);
      // Each point should have increasing radius
      for (let i = 1; i < pts.length; i++) {
        expect(pts[i][0]).toBeGreaterThanOrEqual(pts[i - 1][0]);
      }
    });
  });
});
