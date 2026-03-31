// ---------------------------------------------------------------------------
// Formbook — Volume, clay weight, and glaze area computation
// Ported from throwform geometry.js:214-256
// ---------------------------------------------------------------------------

import type { ProfilePoint } from './types';

// ---- Input shape ----------------------------------------------------------

export interface VolumeProfile {
  /** Outer wall as [radius, height] pairs, floor-to-rim order. All in mm. */
  outer: ProfilePoint[];
  /** Wall thickness in mm, or function (normH: 0–1) => mm for variable. */
  wallThickness: number | ((normH: number) => number);
  foot: {
    outerRadius: number;
    innerRadius: number;
    height: number;
  };
  floor: {
    thickness: number;
  };
}

// ---- Output shape ---------------------------------------------------------

export interface VolumeOutput {
  /** Interior volume in ml (before shrinkage). */
  interiorMl: number;
  /** Interior volume in ml after firing shrinkage. */
  firedInteriorMl: number;
  /** Interior volume in US fluid ounces (before shrinkage). */
  interiorOz: number;
  /** Wet clay weight in grams. */
  clayWeightG: number;
  /** Wet clay weight in pounds. */
  clayLbs: number;
  /** Total glaze surface area in cm^2 (inner + outer walls). */
  glazeAreaCm2: number;
  /** Total glaze surface area in in^2. */
  glazeAreaIn2: number;
  /** Total clay wall volume in cm^3. */
  wallCm3: number;
}

// ---- Computation ----------------------------------------------------------

/**
 * Computes interior volume, clay weight, and glaze area for a vessel profile
 * using frustum-sum solid-of-revolution integration.
 *
 * @param p         - Profile with outer wall points, wall thickness, foot, and floor
 * @param scale     - Uniform scale factor (default 1). Multiplied into all dimensions.
 * @param shrinkage - Firing shrinkage as a decimal, e.g. 0.12 for 12% (default 0)
 * @param density   - Wet clay density in g/cm^3 (default 1.8)
 */
export function computeVolumes(
  p: VolumeProfile,
  scale: number = 1,
  shrinkage: number = 0,
  density: number = 1.8,
): VolumeOutput {
  const outer = p.outer;
  const wtInput = p.wallThickness;
  const footH = p.foot.height * scale;
  const floorT = p.floor.thickness * scale;
  const footOR = p.foot.outerRadius * scale;
  const footIR = p.foot.innerRadius * scale;
  const scaledOuter: ProfilePoint[] = outer.map(
    ([r, h]) => [r * scale, h * scale],
  );
  const n = scaledOuter.length - 1;
  // Resolve wall thickness at each point index
  const wtAt = (i: number): number => {
    const normH = n > 0 ? i / n : 0;
    return (typeof wtInput === 'function' ? wtInput(normH) : wtInput) * scale;
  };

  // Frustum volume for a conical section of a solid of revolution.
  // V = (pi/3) * |dh| * (r1^2 + r1*r2 + r2^2)
  const frustumV = (r1: number, r2: number, dh: number): number =>
    (Math.PI / 3) * Math.abs(dh) * (r1 * r1 + r1 * r2 + r2 * r2);

  // Interior volume: sum of frustum slices along the inner wall.
  let interiorV = 0;
  const wallBaseR = scaledOuter[0][0];
  interiorV += frustumV(0, wallBaseR, 0.01);
  for (let i = 1; i < scaledOuter.length; i++) {
    interiorV += frustumV(
      scaledOuter[i - 1][0],
      scaledOuter[i][0],
      scaledOuter[i][1] - scaledOuter[i - 1][1],
    );
  }

  // Outer volume: foot ring + floor slab + outer wall.
  let outerV = 0;
  outerV += Math.PI * (footOR * footOR - footIR * footIR) * footH;
  outerV += frustumV(footIR, wallBaseR + wtAt(0), floorT);
  for (let i = 1; i < scaledOuter.length; i++) {
    outerV += frustumV(
      scaledOuter[i - 1][0] + wtAt(i - 1),
      scaledOuter[i][0] + wtAt(i),
      scaledOuter[i][1] - scaledOuter[i - 1][1],
    );
  }

  // Clay volume = outer envelope minus interior cavity.
  const clayV = outerV - interiorV;

  // Unit conversions (all source dimensions are mm, so volumes are mm^3).
  const interiorMl = interiorV / 1000;
  const interiorOz = interiorMl / 29.5735;
  const clayWeightG = (clayV / 1000) * density;
  const clayLbs = clayWeightG / 453.592;

  // Fired interior volume: linear shrinkage applied in all 3 dimensions.
  // Volume scales as (1 - shrinkage)^3.
  const firedInteriorMl = interiorMl * Math.pow(1 - shrinkage, 3);

  // Glaze area: sum of conical surface areas along inner and outer walls.
  const surfSlice = (r1: number, h1: number, r2: number, h2: number): number => {
    const arc = Math.sqrt((r2 - r1) ** 2 + (h2 - h1) ** 2);
    return 2 * Math.PI * ((r1 + r2) / 2) * arc;
  };

  // Floor disc area (inner surface of the bottom).
  let glazeArea = Math.PI * wallBaseR * wallBaseR;

  // Inner and outer wall surface areas.
  for (let i = 1; i < scaledOuter.length; i++) {
    // Inner wall surface
    glazeArea += surfSlice(
      scaledOuter[i - 1][0],
      scaledOuter[i - 1][1],
      scaledOuter[i][0],
      scaledOuter[i][1],
    );
    // Outer wall surface
    glazeArea += surfSlice(
      scaledOuter[i - 1][0] + wtAt(i - 1),
      scaledOuter[i - 1][1],
      scaledOuter[i][0] + wtAt(i),
      scaledOuter[i][1],
    );
  }

  // mm^2 -> cm^2 (divide by 100)
  const glazeAreaCm2 = glazeArea / 100;
  const glazeAreaIn2 = glazeArea / 645.16;

  // mm^3 -> cm^3 (divide by 1000)
  const wallCm3 = clayV / 1000;

  return {
    interiorMl,
    firedInteriorMl,
    interiorOz,
    clayWeightG,
    clayLbs,
    glazeAreaCm2,
    glazeAreaIn2,
    wallCm3,
  };
}
