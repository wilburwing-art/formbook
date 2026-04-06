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
  /** Center of gravity height in mm from the base of the foot. */
  cgHeightMm: number;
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

  // Centroid height of a frustum: weighted average biased toward the larger-radius end.
  // For a conical frustum from h1 to h2 with radii r1, r2:
  // yCentroid = h1 + (h2 - h1) * (r1^2 + 2*r1*r2 + 3*r2^2) / (4*(r1^2 + r1*r2 + r2^2))
  const frustumCentroidY = (r1: number, r2: number, h1: number, h2: number): number => {
    const denom = r1 * r1 + r1 * r2 + r2 * r2;
    if (denom < 1e-10) return (h1 + h2) / 2;
    return h1 + (h2 - h1) * (r1 * r1 + 2 * r1 * r2 + 3 * r2 * r2) / (4 * denom);
  };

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

  // Outer volume + centroid: foot ring + floor slab + outer wall.
  // Track volume-weighted centroid for the CG calculation.
  let outerV = 0;
  let outerMoment = 0; // Σ(sliceVolume × sliceCentroidY)
  let interiorMoment = 0;

  // Foot ring: annular cylinder
  const footRingV = Math.PI * (footOR * footOR - footIR * footIR) * footH;
  outerV += footRingV;
  outerMoment += footRingV * (footH / 2);

  // Floor slab
  const floorV = frustumV(footIR, wallBaseR + wtAt(0), floorT);
  outerV += floorV;
  outerMoment += floorV * (footH + floorT / 2);

  // Interior base cap (tiny disc at wall base)
  const baseCapV = frustumV(0, wallBaseR, 0.01);
  const baseCapY = scaledOuter[0][1];
  interiorMoment += baseCapV * baseCapY;

  for (let i = 1; i < scaledOuter.length; i++) {
    const h1 = scaledOuter[i - 1][1];
    const h2 = scaledOuter[i][1];

    // Outer wall slice
    const oR1 = scaledOuter[i - 1][0] + wtAt(i - 1);
    const oR2 = scaledOuter[i][0] + wtAt(i);
    const oV = frustumV(oR1, oR2, h2 - h1);
    outerV += oV;
    outerMoment += oV * frustumCentroidY(oR1, oR2, h1, h2);

    // Interior slice
    const iR1 = scaledOuter[i - 1][0];
    const iR2 = scaledOuter[i][0];
    const iV = frustumV(iR1, iR2, h2 - h1);
    interiorMoment += iV * frustumCentroidY(iR1, iR2, h1, h2);
  }

  // Clay volume = outer envelope minus interior cavity.
  const clayV = outerV - interiorV;

  // Center of gravity: (outer moment - interior moment) / clay volume
  const cgHeightMm = clayV > 0 ? (outerMoment - interiorMoment) / clayV : 0;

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
    cgHeightMm,
  };
}

// ---- Filled CG computation ------------------------------------------------

/**
 * Finds the interior height at which a given fill fraction of the total
 * interior volume is reached. Uses binary search over the inner wall profile.
 *
 * @param innerWall  - Inner wall profile [radius, height] pairs, floor-to-rim
 * @param fillFraction - 0–1 (0 = empty, 1 = full)
 * @param totalInteriorMm3 - Total interior volume in mm^3
 * @returns Height in mm from the bottom of the inner wall
 */
export function fillHeight(
  innerWall: ProfilePoint[],
  fillFraction: number,
  totalInteriorMm3: number,
): number {
  if (innerWall.length < 2 || fillFraction <= 0) return innerWall[0]?.[1] ?? 0;
  if (fillFraction >= 1) return innerWall[innerWall.length - 1][1];

  const targetV = fillFraction * totalInteriorMm3;
  const baseH = innerWall[0][1];
  const topH = innerWall[innerWall.length - 1][1];

  // Interpolate radius at arbitrary height
  const radiusAt = (h: number): number => {
    if (h <= innerWall[0][1]) return innerWall[0][0];
    if (h >= innerWall[innerWall.length - 1][1]) return innerWall[innerWall.length - 1][0];
    for (let i = 1; i < innerWall.length; i++) {
      if (innerWall[i][1] >= h) {
        const t = (h - innerWall[i - 1][1]) / (innerWall[i][1] - innerWall[i - 1][1]);
        return innerWall[i - 1][0] + t * (innerWall[i][0] - innerWall[i - 1][0]);
      }
    }
    return innerWall[innerWall.length - 1][0];
  };

  // Volume from base to height h using trapezoidal integration of pi*r^2
  const volumeToHeight = (h: number): number => {
    if (h <= baseH) return 0;
    let vol = 0;
    const steps = 40;
    const dh = (h - baseH) / steps;
    let prevR = radiusAt(baseH);
    for (let s = 1; s <= steps; s++) {
      const curH = baseH + s * dh;
      const curR = radiusAt(curH);
      vol += (Math.PI / 3) * dh * (prevR * prevR + prevR * curR + curR * curR);
      prevR = curR;
    }
    return vol;
  };

  // Binary search for the height that gives targetV
  let lo = baseH;
  let hi = topH;
  for (let iter = 0; iter < 40; iter++) {
    const mid = (lo + hi) / 2;
    if (volumeToHeight(mid) < targetV) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

/**
 * Computes the combined CG of clay + liquid for a partially filled vessel.
 *
 * @param clayCgMm   - Empty vessel CG height in mm (from computeVolumes)
 * @param clayVolMm3 - Clay volume in mm^3 (wallCm3 * 1000)
 * @param clayDensity - Clay density in g/cm^3
 * @param innerWall  - Inner wall profile [radius, height] pairs
 * @param fillFrac   - Fill fraction 0–1 (default 0.75)
 * @param liquidDensity - Liquid density in g/cm^3 (default 1.0 for water)
 * @returns Combined CG height in mm
 */
export function computeFilledCG(
  clayCgMm: number,
  clayVolMm3: number,
  clayDensity: number,
  innerWall: ProfilePoint[],
  fillFrac: number = 0.75,
  liquidDensity: number = 1.0,
): number {
  if (fillFrac <= 0 || innerWall.length < 2) return clayCgMm;

  const baseH = innerWall[0][1];

  // Compute total interior volume
  let totalInteriorV = 0;
  for (let i = 1; i < innerWall.length; i++) {
    const r1 = innerWall[i - 1][0];
    const r2 = innerWall[i][0];
    const dh = innerWall[i][1] - innerWall[i - 1][1];
    totalInteriorV += (Math.PI / 3) * Math.abs(dh) * (r1 * r1 + r1 * r2 + r2 * r2);
  }

  const fillH = fillHeight(innerWall, fillFrac, totalInteriorV);

  // Compute liquid volume and its centroid via frustum integration up to fillH
  let liquidV = 0;
  let liquidMoment = 0;

  // Interpolate radius at arbitrary height
  const radiusAt = (h: number): number => {
    if (h <= innerWall[0][1]) return innerWall[0][0];
    for (let i = 1; i < innerWall.length; i++) {
      if (innerWall[i][1] >= h) {
        const t = (h - innerWall[i - 1][1]) / (innerWall[i][1] - innerWall[i - 1][1]);
        return innerWall[i - 1][0] + t * (innerWall[i][0] - innerWall[i - 1][0]);
      }
    }
    return innerWall[innerWall.length - 1][0];
  };

  // Integrate from base to fillH using the inner wall profile points
  let prevH = baseH;
  let prevR = innerWall[0][0];

  for (let i = 1; i < innerWall.length; i++) {
    const segTopH = Math.min(innerWall[i][1], fillH);
    if (segTopH <= prevH) break;

    const segTopR = segTopH >= innerWall[i][1] ? innerWall[i][0] : radiusAt(segTopH);
    const dh = segTopH - prevH;
    const sliceV = (Math.PI / 3) * dh * (prevR * prevR + prevR * segTopR + segTopR * segTopR);
    const denom = prevR * prevR + prevR * segTopR + segTopR * segTopR;
    const sliceCgY = denom > 1e-10
      ? prevH + dh * (prevR * prevR + 2 * prevR * segTopR + 3 * segTopR * segTopR) / (4 * denom)
      : prevH + dh / 2;

    liquidV += sliceV;
    liquidMoment += sliceV * sliceCgY;

    prevH = segTopH;
    prevR = segTopR;

    if (segTopH >= fillH) break;
  }

  if (liquidV <= 0) return clayCgMm;

  // Composite CG: clay mass + liquid mass (density-weighted)
  const clayMass = clayVolMm3 * clayDensity;     // relative units (mm^3 * g/cm^3)
  const liquidMass = liquidV * liquidDensity;
  const clayMomentTotal = clayMass * clayCgMm;
  const liquidMomentTotal = liquidMass * (liquidV > 0 ? liquidMoment / liquidV : 0);

  return (clayMomentTotal + liquidMomentTotal) / (clayMass + liquidMass);
}
