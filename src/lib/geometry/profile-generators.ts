// ---------------------------------------------------------------------------
// Formbook — Shape generators that produce ProfilePoint[] from dimensions
// All dimensions in mm. Each returns 7-12 points with smooth interpolation.
// ---------------------------------------------------------------------------

import type { ProfilePoint } from './types';

/**
 * Smooths the bottom-to-wall transition of a profile.
 * Applies a sin² ease to the bottom `fraction` of total height, keeping the
 * wall steeper (closer to baseR) near the floor and blending C1-continuously
 * into the original curve above the threshold.
 *
 * @param points   - Profile [radius, height] pairs
 * @param fraction - Portion of total height to smooth (default 0.2)
 */
export function softBase(
  points: readonly ProfilePoint[],
  fraction: number = 0.2,
): ProfilePoint[] {
  if (points.length < 3) return points.map((p): ProfilePoint => [p[0], p[1]]);

  const totalH = points[points.length - 1][1];
  const thresholdH = totalH * fraction;
  const baseR = points[0][0];

  return points.map(([r, h]): ProfilePoint => {
    if (h <= 0 || h >= thresholdH) return [r, h];
    const t = h / thresholdH;
    const ease = Math.pow(Math.sin(t * Math.PI / 2), 2);
    return [baseR + (r - baseR) * ease, h];
  });
}

/**
 * Cylinder / slight taper: straight or nearly straight walls.
 * Used for mugs, canisters, ramekins, cylinder vases.
 */
export function cylinder(h: number, rimR: number, baseR: number): ProfilePoint[] {
  const steps = 8;
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = baseR + (rimR - baseR) * t;
    pts.push([r, t * h]);
  }
  return pts;
}

/**
 * Tapered: linear taper where rim is wider than base.
 * Used for conical mugs, tapered pots, drippers.
 */
export function tapered(h: number, rimR: number, baseR: number): ProfilePoint[] {
  const steps = 8;
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = baseR + (rimR - baseR) * t;
    pts.push([r, t * h]);
  }
  return pts;
}

/**
 * Barrel: belly wider than rim, rounded profile.
 * Used for barrel mugs, bean pots, cookie jars, stoneware jugs.
 * @param bellyNorm - normalized position of belly (0-1, typically 0.4-0.6)
 */
export function barrel(
  h: number,
  rimR: number,
  baseR: number,
  bellyR: number,
  bellyNorm: number = 0.45,
): ProfilePoint[] {
  const steps = 10;
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    if (t <= bellyNorm) {
      // base to belly — 1-cos ease: gentle at base, accelerating into belly
      const s = t / bellyNorm;
      r = baseR + (bellyR - baseR) * (1 - Math.cos(s * Math.PI / 2));
    } else {
      // belly to rim
      const s = (t - bellyNorm) / (1 - bellyNorm);
      r = bellyR + (rimR - bellyR) * Math.sin(s * Math.PI / 2);
    }
    pts.push([r, t * h]);
  }
  return pts;
}

/**
 * Tulip: inward waist then flare at rim. Concentrates aroma.
 * Used for tulip mugs, tulip teacups.
 * @param waistNorm - normalized position of waist (0-1, typically 0.5-0.7)
 */
export function tulip(
  h: number,
  rimR: number,
  waistR: number,
  waistNorm: number = 0.6,
  baseR: number,
): ProfilePoint[] {
  const steps = 10;
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    if (t <= waistNorm) {
      // base to waist — 1-cos ease: gentle at base, smooth into waist
      const s = t / waistNorm;
      r = baseR + (waistR - baseR) * (1 - Math.cos(s * Math.PI / 2));
    } else {
      // waist to rim — flare outward
      const s = (t - waistNorm) / (1 - waistNorm);
      r = waistR + (rimR - waistR) * Math.sin(s * Math.PI / 2);
    }
    pts.push([r, t * h]);
  }
  return pts;
}

/**
 * Bowl: curved opening, wider at rim than base.
 * Used for all bowls, teacups.
 * @param curvature - 0 = linear, 1 = very curved (typically 0.3-0.7)
 */
export function bowl(
  h: number,
  rimR: number,
  baseR: number,
  curvature: number = 0.5,
): ProfilePoint[] {
  const steps = 9;
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Power curve: higher curvature = more sudden opening near rim
    const curved = Math.pow(t, 1 - curvature * 0.5);
    const r = baseR + (rimR - baseR) * curved;
    pts.push([r, t * h]);
  }
  return softBase(pts);
}

/**
 * Plate: flat base with optional rim. Very low height-to-diameter ratio.
 * Used for dinner plates, salad plates, platters.
 * @param rimWidth - width of the flat rim in mm (0 for coupe)
 */
export function plate(
  h: number,
  rimR: number,
  baseR: number,
  rimWidth: number = 0,
): ProfilePoint[] {
  const wellR = rimR - rimWidth;
  const wellH = h * 0.7;
  const pts: ProfilePoint[] = [
    [baseR, 0],
    [baseR + (wellR - baseR) * 0.3, h * 0.15],
    [baseR + (wellR - baseR) * 0.6, h * 0.35],
    [wellR * 0.95, wellH * 0.7],
    [wellR, wellH],
  ];
  if (rimWidth > 0) {
    pts.push([wellR + rimWidth * 0.3, wellH + (h - wellH) * 0.3]);
    pts.push([rimR, h]);
  } else {
    pts.push([rimR, h]);
  }
  return pts;
}

/**
 * Bottle: narrow neck, wide body. Used for vases, bottles, cruets.
 * @param neckStartNorm - where the neck begins (0-1, typically 0.5-0.7)
 */
export function bottle(
  h: number,
  rimR: number,
  bodyR: number,
  neckStartNorm: number = 0.6,
  baseR: number,
): ProfilePoint[] {
  const steps = 10;
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    if (t <= neckStartNorm) {
      // base to body max — 1-cos ease: gentle at base, accelerating into body
      const s = t / neckStartNorm;
      r = baseR + (bodyR - baseR) * (1 - Math.cos(s * Math.PI / 2));
    } else {
      // neck — curves inward to rim
      const s = (t - neckStartNorm) / (1 - neckStartNorm);
      r = bodyR + (rimR - bodyR) * Math.pow(s, 0.7);
    }
    pts.push([r, t * h]);
  }
  return pts;
}

/**
 * Coupe: continuous curve, no rim lip. Modern restaurant standard.
 */
export function coupe(h: number, rimR: number, baseR: number): ProfilePoint[] {
  const steps = 8;
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // 1-cos ease: gentle at base, opening toward rim
    const r = baseR + (rimR - baseR) * (1 - Math.cos(t * Math.PI / 2));
    pts.push([r, t * h]);
  }
  return pts;
}
