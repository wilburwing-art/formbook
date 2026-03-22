import { describe, it, expect } from 'vitest';
import { projectIsometric, smoothPath } from './isometric';
import type { ProfilePoint, IsoParams } from './types';
import type { IsoVesselData } from './isometric';

const defaultParams: IsoParams = {
  angleDeg: 30,
  cx: 200,
  cy: 300,
  scale: 1,
  showLid: false,
  lidLiftMm: 0,
};

const defaultVessel: IsoVesselData = {
  wallThickness: 5,
};

describe('projectIsometric', () => {
  it('cylinder profile gives symmetric left/right paths (equal number of commands)', () => {
    const cylinder: ProfilePoint[] = [
      [40, 0],
      [40, 20],
      [40, 40],
      [40, 60],
      [40, 80],
    ];
    const result = projectIsometric(cylinder, defaultParams, defaultVessel);

    const rightPath = result.outline.find((p) => p.label === 'right-silhouette');
    const leftPath = result.outline.find((p) => p.label === 'left-silhouette');
    expect(rightPath).toBeDefined();
    expect(leftPath).toBeDefined();

    // Both paths should have the same number of commands
    const rightCommands = rightPath!.d.match(/[MLC]/g) ?? [];
    const leftCommands = leftPath!.d.match(/[MLC]/g) ?? [];
    expect(rightCommands.length).toBe(leftCommands.length);
  });

  it('silhouette paths use bezier curves for 3+ point profiles', () => {
    const profile: ProfilePoint[] = [
      [30, 0],
      [40, 20],
      [50, 40],
      [45, 60],
    ];
    const result = projectIsometric(profile, defaultParams, defaultVessel);
    const rightPath = result.outline.find((p) => p.label === 'right-silhouette');
    expect(rightPath).toBeDefined();
    // Should contain C commands (cubic bezier) from smoothPath
    expect(rightPath!.d).toContain('C');
  });

  it('top ellipse ry approximately equals rx * sin(30deg)', () => {
    const profile: ProfilePoint[] = [
      [30, 0],
      [40, 20],
      [50, 40],
    ];
    const result = projectIsometric(profile, defaultParams, defaultVessel);
    const { topEllipse } = result;

    // ry = r * sin(30), rx = r * cos(30), so ry/rx = tan(30)
    const actualRatio = topEllipse.ry / topEllipse.rx;
    const expectedTan30 = Math.tan((30 * Math.PI) / 180);
    expect(actualRatio).toBeCloseTo(expectedTan30, 5);
  });

  it('near centerline path exists in construction array', () => {
    const profile: ProfilePoint[] = [
      [30, 0],
      [40, 20],
      [50, 40],
    ];
    const result = projectIsometric(profile, defaultParams, defaultVessel);
    const centerline = result.construction.find((p) => p.label === 'near-centerline');
    expect(centerline).toBeDefined();
    expect(centerline!.d).toContain('M');
    expect(centerline!.d).toContain('L');
  });

  it('returns valid IsoGeometry with all required fields', () => {
    const profile: ProfilePoint[] = [
      [30, 0],
      [40, 20],
      [50, 40],
    ];
    const result = projectIsometric(profile, defaultParams, defaultVessel);

    expect(Array.isArray(result.outline)).toBe(true);
    expect(Array.isArray(result.structural)).toBe(true);
    expect(Array.isArray(result.construction)).toBe(true);
    expect(result.topEllipse).toBeDefined();
    expect(typeof result.topEllipse.cx).toBe('number');
    expect(typeof result.topEllipse.cy).toBe('number');
    expect(typeof result.topEllipse.rx).toBe('number');
    expect(typeof result.topEllipse.ry).toBe('number');
  });

  it('returns empty geometry for empty profile', () => {
    const result = projectIsometric([], defaultParams, defaultVessel);
    expect(result.outline).toHaveLength(0);
    expect(result.structural).toHaveLength(0);
    expect(result.construction).toHaveLength(0);
  });

  it('projects spout geometry when provided', () => {
    const profile: ProfilePoint[] = [
      [30, 0],
      [40, 20],
      [50, 40],
    ];
    const vessel: IsoVesselData = {
      wallThickness: 5,
      spoutGeometry: {
        style: 'pulled',
        outerPath: [
          { x: 50, y: 30 },
          { x: 65, y: 35 },
          { x: 70, y: 32 },
        ],
        innerPath: [
          { x: 48, y: 30 },
          { x: 60, y: 34 },
          { x: 65, y: 31 },
        ],
        attachHeightMm: 30,
        angleDeg: 15,
      },
    };
    const result = projectIsometric(profile, defaultParams, vessel);
    const spoutOuter = result.structural.find((p) => p.label === 'spout-outer');
    const spoutInner = result.construction.find((p) => p.label === 'spout-inner');
    expect(spoutOuter).toBeDefined();
    expect(spoutOuter!.d).toContain('C');
    expect(spoutInner).toBeDefined();
  });
});

describe('smoothPath', () => {
  it('returns empty string for empty points', () => {
    expect(smoothPath([])).toBe('');
  });

  it('falls back to linear for 2 points', () => {
    const result = smoothPath([{ x: 0, y: 0 }, { x: 10, y: 10 }]);
    expect(result).toContain('M');
    expect(result).toContain('L');
    expect(result).not.toContain('C');
  });

  it('produces bezier commands for 3+ points', () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 10, y: 5 },
      { x: 20, y: 0 },
      { x: 30, y: 5 },
    ];
    const result = smoothPath(pts);
    expect(result).toContain('M');
    expect(result).toContain('C');
    // Should start at first point
    expect(result.startsWith('M0 0')).toBe(true);
  });
});
