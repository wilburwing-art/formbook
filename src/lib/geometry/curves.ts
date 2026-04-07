// ---------------------------------------------------------------------------
// Formbook — Curve utilities: fillet, Catmull-Rom spline, inner wall generation
// Ported from throwform geometry.js:767-851 + App.jsx:884-901
// ---------------------------------------------------------------------------

import type { ProfilePoint } from './types';

// ---- Inner fillet ---------------------------------------------------------

/**
 * Applies a rounded fillet where the inner wall curve meets the floor.
 * Works in profile coordinate space: [radius, height], floor-to-rim order.
 * Returns a new curve with fillet arc points replacing the sharp base corner.
 *
 * @param curve        - Profile points as [radius, height] pairs
 * @param filletRadius - Desired fillet radius in mm
 * @param bottomY      - Y coordinate of the floor (default 0)
 */
export function applyInnerFillet(
  curve: ProfilePoint[],
  filletRadius: number,
  bottomY: number = 0,
): ProfilePoint[] {
  if (filletRadius <= 0 || curve.length < 2) return curve;

  const [r0, h0] = curve[0];
  const [r1, h1] = curve[1];
  const dx = r1 - r0;
  const dy = h1 - h0;
  const segLen = Math.sqrt(dx * dx + dy * dy);

  if (segLen < 0.01 || dy < 0.01) return curve;

  const tx = dx / segLen;
  const ty = dy / segLen;

  // Clamp: wall tangent point must stay within the first segment,
  // and floor tangent radius must stay positive.
  const maxFromSeg = (segLen * ty) / (1 - tx) * 0.9;
  const maxFromRadius = Math.max(0, (r0 - 2) * ty / (1 - tx));
  const R = Math.min(filletRadius, maxFromSeg, maxFromRadius);
  if (R < 0.1) return curve;

  // Fillet center: at distance R from both floor (y=bottomY) and tangent line
  const cx = r0 - R * (1 - tx) / ty;
  const cy = bottomY + R;

  // Wall tangent point (foot of perpendicular from center to tangent line)
  const d = R * (1 - tx) / ty;
  const ptx = r0 + d * tx;
  const pty = h0 + d * ty;

  // Arc from floor tangent (cx, bottomY) to wall tangent (ptx, pty)
  const sa = -Math.PI / 2; // floor tangent angle from center
  let ea = Math.atan2(pty - cy, ptx - cx);
  while (ea < sa) ea += 2 * Math.PI;

  const nArc = 10;
  const arcPts: ProfilePoint[] = [];
  for (let j = 0; j <= nArc; j++) {
    const a = sa + ((ea - sa) * j) / nArc;
    arcPts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
  }

  // New curve: fillet arc followed by the rest of the original curve (skip base point)
  return [...arcPts, ...curve.slice(1)];
}

// ---- Catmull-Rom resampling -----------------------------------------------

/**
 * Resamples a set of profile points along a Catmull-Rom spline,
 * producing `count` evenly-spaced output points.
 *
 * @param points  - Input [radius, height] pairs
 * @param count   - Number of output samples (default 30)
 * @param tension - Spline tension (default 0.5; lower = tighter)
 */
export function catmullRomResample(
  points: ProfilePoint[],
  count: number = 30,
  tension: number = 0.5,
): ProfilePoint[] {
  if (points.length < 2) return points.map((p): ProfilePoint => [p[0], p[1]]);

  if (points.length === 2) {
    const out: ProfilePoint[] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      out.push([
        points[0][0] + t * (points[1][0] - points[0][0]),
        points[0][1] + t * (points[1][1] - points[0][1]),
      ]);
    }
    return out;
  }

  // Duplicate first/last for endpoint tangents
  const pts = [points[0], ...points, points[points.length - 1]];
  const nSegs = pts.length - 3; // number of spline segments
  const out: ProfilePoint[] = [];

  for (let i = 0; i < count; i++) {
    const g = (i / (count - 1)) * nSegs; // global parameter [0, nSegs]
    const seg = Math.min(Math.floor(g), nSegs - 1);
    const t = g - seg;
    const p0 = pts[seg];
    const p1 = pts[seg + 1];
    const p2 = pts[seg + 2];
    const p3 = pts[seg + 3];

    // Catmull-Rom via cubic Bezier control points, then de Casteljau
    const cp1r = p1[0] + (p2[0] - p0[0]) / (6 * tension);
    const cp1h = p1[1] + (p2[1] - p0[1]) / (6 * tension);
    const cp2r = p2[0] - (p3[0] - p1[0]) / (6 * tension);
    const cp2h = p2[1] - (p3[1] - p1[1]) / (6 * tension);
    const u = 1 - t;
    const r =
      u * u * u * p1[0] +
      3 * u * u * t * cp1r +
      3 * u * t * t * cp2r +
      t * t * t * p2[0];
    const h =
      u * u * u * p1[1] +
      3 * u * u * t * cp1h +
      3 * u * t * t * cp2h +
      t * t * t * p2[1];
    out.push([r, h]);
  }

  return out;
}

// ---- Inner wall generation ------------------------------------------------

/**
 * Generates the inner wall profile from the outer wall.
 * Insets each point by wall thickness (with slight taper toward the base)
 * and applies a fillet at the floor junction.
 *
 * @param outer        - Outer wall [radius, height] pairs
 * @param wt           - Wall thickness in mm, or a function (normH: 0–1) => mm
 *                        for variable thickness. When a number, a 30% taper is
 *                        applied (thicker at base, thinner at rim).
 * @param filletRadius - Fillet radius at the floor junction (default 5)
 * @param floorY       - Y coordinate of the floor surface (default 0).
 *                        When > 0, inner wall points below floorY are removed
 *                        and a bottom point is interpolated at floorY.
 */
export function genInner(
  outer: ProfilePoint[],
  wt: number | ((normH: number) => number),
  filletRadius: number = 5,
  floorY: number = 0,
): ProfilePoint[] {
  const bottomY = outer[0][1];
  const topY = outer[outer.length - 1][1];
  const heightRange = topY - bottomY;
  const raw: ProfilePoint[] = outer.map(([x, y]) => {
    const normH = heightRange > 0 ? (y - bottomY) / heightRange : 0;
    const thickness = typeof wt === 'function'
      ? wt(normH)
      : wt * (1 + 0.3 * (1 - normH)); // legacy 30% taper
    return [Math.max(x - thickness, 2), y] as ProfilePoint;
  });

  let adjusted = raw;
  if (floorY > 0) {
    const kept: ProfilePoint[] = [];
    for (let i = 0; i < raw.length; i++) {
      if (raw[i][1] >= floorY) {
        if (kept.length === 0 && i > 0 && raw[i - 1][1] < floorY) {
          const t = (floorY - raw[i - 1][1]) / (raw[i][1] - raw[i - 1][1]);
          const interpR = raw[i - 1][0] + t * (raw[i][0] - raw[i - 1][0]);
          kept.push([interpR, floorY]);
        }
        kept.push(raw[i]);
      }
    }
    adjusted = kept.length > 0 ? kept : raw;
  }

  return filletRadius > 0 ? applyInnerFillet(adjusted, filletRadius, floorY) : adjusted;
}

/**
 * Builds a thickness lookup function from a wall thickness profile.
 * Linearly interpolates between control points.
 * @param profile - Sorted [[normHeight 0–1, thicknessMm], ...] pairs
 */
export function wallThicknessFn(profile: [number, number][]): (normH: number) => number {
  if (profile.length === 0) return () => 5;
  if (profile.length === 1) return () => profile[0][1];

  const sorted = [...profile].sort((a, b) => a[0] - b[0]);
  return (normH: number): number => {
    if (normH <= sorted[0][0]) return sorted[0][1];
    if (normH >= sorted[sorted.length - 1][0]) return sorted[sorted.length - 1][1];

    for (let i = 1; i < sorted.length; i++) {
      if (normH <= sorted[i][0]) {
        const t = (normH - sorted[i - 1][0]) / (sorted[i][0] - sorted[i - 1][0]);
        return sorted[i - 1][1] + t * (sorted[i][1] - sorted[i - 1][1]);
      }
    }
    return sorted[sorted.length - 1][1];
  };
}

// ---- SVG path from Catmull-Rom spline -------------------------------------

/**
 * Builds an SVG path `d` string from profile points using Catmull-Rom
 * interpolation. Each segment becomes a cubic Bezier (C command).
 *
 * @param points  - Input [radius, height] pairs
 * @param mapX    - Transform from profile radius to SVG X coordinate
 * @param mapY    - Transform from profile height to SVG Y coordinate
 * @param tension - Spline tension (default 0.5)
 */
/** Clamp non-finite values to 0 so they never reach SVG path attributes. */
function fin(v: number): number {
  return Number.isFinite(v) ? v : 0;
}

export function catmullRomPath(
  points: ProfilePoint[],
  mapX: (r: number) => number,
  mapY: (h: number) => number,
  tension: number = 0.5,
): string {
  if (points.length < 2) return '';

  if (points.length === 2) {
    return (
      `M${fin(mapX(points[0][0])).toFixed(1)} ${fin(mapY(points[0][1])).toFixed(1)}` +
      ` L${fin(mapX(points[1][0])).toFixed(1)} ${fin(mapY(points[1][1])).toFixed(1)}`
    );
  }

  // Duplicate first/last for endpoint tangents
  const pts = [points[0], ...points, points[points.length - 1]];
  let d = `M${fin(mapX(points[0][0])).toFixed(1)} ${fin(mapY(points[0][1])).toFixed(1)}`;

  for (let i = 1; i < pts.length - 2; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2];

    const cp1x = fin(mapX(p1[0]) + (mapX(p2[0]) - mapX(p0[0])) / (6 * tension));
    const cp1y = fin(mapY(p1[1]) + (mapY(p2[1]) - mapY(p0[1])) / (6 * tension));
    const cp2x = fin(mapX(p2[0]) - (mapX(p3[0]) - mapX(p1[0])) / (6 * tension));
    const cp2y = fin(mapY(p2[1]) - (mapY(p3[1]) - mapY(p1[1])) / (6 * tension));

    d += ` C${cp1x.toFixed(1)} ${cp1y.toFixed(1)},${cp2x.toFixed(1)} ${cp2y.toFixed(1)},${fin(mapX(p2[0])).toFixed(1)} ${fin(mapY(p2[1])).toFixed(1)}`;
  }

  return d;
}
