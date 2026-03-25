// ---------------------------------------------------------------------------
// Formbook — Rib tool polygon and SVG generation
// Ported from throwform geometry.js:449-605
// ---------------------------------------------------------------------------

import type { ProfilePoint } from '../geometry/types';

// ---- Rib tool input types -------------------------------------------------

/**
 * The resolved bowl geometry required for rib polygon generation.
 * This is a per-bowl snapshot derived from assembly data, not the raw
 * PotteryDesign. The caller (typically the export pipeline or the
 * rib-silhouette renderer) is responsible for assembling this from
 * the design state.
 */
export interface RibBowlGeometry {
  /** Foot ring height in mm. */
  footH: number;
  /** Floor thickness in mm. */
  floorT: number;
  /** Inner wall profile as [radius, height] pairs from base to rim. */
  inner: ProfilePoint[];
  /** Outer wall profile as [radius, height] pairs from base to rim. */
  outer: ProfilePoint[];
  /** Foot ring outer radius in mm. */
  footOuter: number;
  /** Rim diameter in mm (used for labeling). */
  rim: number;
}

/**
 * Design-level parameters that apply across all bowls in a set.
 * Pulled from the active PotteryDesign / VesselComponent.
 */
export interface RibDesignParams {
  /** Design name, used in the SVG header. */
  name: string;
  /** Wall thickness in mm. */
  wallThickness: number;
}

/** Options for rib polygon generation. */
export interface RibPolygonOptions {
  /** Fillet radius at the bottom-right corner of the rib, in mm. Default: 2.5 */
  filletRadius?: number;
  /** Hanging-hole radius in mm. Default: 3.5 */
  holeRadius?: number;
  /** Minimum bottom edge width in mm. Default: 50.8 (2 inches). */
  minBottomMm?: number;
  /** Minimum top edge width in mm. Default: 25.4 (1 inch). */
  minTopMm?: number;
}

// ---- Rib polygon output ---------------------------------------------------

/** The hanging hole cut into the rib body. */
export interface RibHole {
  /** Center X in the rib's local coordinate space. */
  cx: number;
  /** Center Y in the rib's local coordinate space. */
  cy: number;
  /** Radius in mm. */
  r: number;
}

/** Full polygon data for a single rib, in mm coordinates. */
export interface RibPolygon {
  /** Ordered vertices of the rib outline, closed by connecting last → first. */
  points: [number, number][];
  /** Hanging hole position and radius. */
  hole: RibHole;
  /** Gap distance from the vessel wall to the rib edge, in mm. */
  gap: number;
  /** Total height of the source vessel in mm. */
  totalH: number;
  /** Height of the outer step (footH + floorT) in mm. */
  outerStepH: number;
  /** Height of the outer wall in mm. */
  outerWallH: number;
  /** Height of the inner wall in mm. */
  innerWallH: number;
  /** Bounding box minimum X. */
  minX: number;
  /** Bounding box maximum X. */
  maxX: number;
  /** Bounding box minimum Y. */
  minY: number;
  /** Bounding box maximum Y. */
  maxY: number;
  /** Bounding box width (maxX - minX). */
  width: number;
  /** Bounding box height (maxY - minY). */
  height: number;
}

// ---- Internal helpers -----------------------------------------------------

/**
 * Generates arc points along a circular fillet.
 * Returns n+1 points from startDeg to endDeg (inclusive on both ends).
 */
function filletArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
  n = 8,
): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((startDeg + (endDeg - startDeg) * (i / n)) * Math.PI) / 180;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

// ---- generateRibPolygon ---------------------------------------------------

/**
 * Computes the 2D polygon outline for a rib tool that matches the interior
 * profile of a thrown bowl. The rib sits against the inner wall with a
 * configurable gap from the outer wall, and includes a bottom-corner fillet
 * and a hanging hole.
 *
 * All coordinates are in mm. The polygon is oriented with Y increasing
 * upward (height), and the rib's left edge at or near x=0.
 *
 * @param bowl - Resolved bowl geometry (walls, foot, floor).
 * @param params - Design-level parameters (wall thickness).
 * @param ribGap - Gap between the outer wall and the rib edge, in mm.
 * @param opts - Optional fillet and hole sizing.
 * @returns Full polygon data with bounding box and hole position.
 */
export function generateRibPolygon(
  bowl: RibBowlGeometry,
  params: RibDesignParams,
  ribGap: number,
  opts: RibPolygonOptions = {},
): RibPolygon {
  const {
    filletRadius = 2.5,
    holeRadius = 3.5,
    minBottomMm = 50.8,
    minTopMm = 25.4,
  } = opts;

  const outerStepH = bowl.footH + bowl.floorT;
  const innerWall = bowl.inner;
  const outerWall = bowl.outer;

  const innerBaseR = innerWall[0][0];
  const outerBaseR = outerWall[0][0];

  const innerWallH = Math.max(...innerWall.map(([, h]) => h));
  const outerWallH = Math.max(...outerWall.map(([, h]) => h));
  const totalH = Math.max(outerStepH + outerWallH, innerWallH);

  // The outer wall base radius plus wall thickness gives the full
  // exterior radius at the base. The foot delta positions the rib
  // foot section relative to the actual foot ring.
  const wallBaseOuter = outerBaseR + params.wallThickness;
  const footDelta = wallBaseOuter - bowl.footOuter;

  // Sweep at the rim determines how much the wall curves inward/outward
  const outerRimSweep = outerWall[outerWall.length - 1][0] - outerBaseR;
  const innerRimSweep = innerWall[innerWall.length - 1][0] - innerBaseR;

  // Enforce minimum widths by raising the gap if necessary.
  // Bottom width = gap + footDelta, so gap >= minBottom - footDelta.
  // Top width = gap - outerRimSweep + innerRimSweep, so
  //   gap >= minTop + outerRimSweep - innerRimSweep.
  const gap = Math.max(
    ribGap,
    minBottomMm - footDelta,
    minTopMm + outerRimSweep - innerRimSweep,
  );

  const footX = gap + footDelta;

  // Clamp fillet radius to avoid overshooting the foot height or gap width.
  const fr = Math.max(
    0.5,
    Math.min(filletRadius, bowl.footH * 0.4, gap * 0.1),
  );

  const points: [number, number][] = [];

  // Bottom-left origin
  points.push([0, 0]);

  // Bottom edge up to the fillet start
  points.push([footX - fr, 0]);

  // Bottom-right fillet arc (270° → 360°, quarter circle)
  const brArc = filletArc(footX - fr, fr, fr, 270, 360);
  for (let i = 1; i < brArc.length; i++) {
    points.push(brArc[i]);
  }

  // Right edge: foot top, then step to outer wall base
  points.push([footX, bowl.footH]);
  points.push([gap, outerStepH]);

  // Trace the outer wall inward (sweep from outer base radius)
  for (let i = 0; i < outerWall.length; i++) {
    const sweep = outerWall[i][0] - outerBaseR;
    points.push([gap - sweep, outerStepH + outerWall[i][1]]);
  }

  // Trace the inner wall in reverse (top → bottom)
  for (let i = innerWall.length - 1; i >= 0; i--) {
    const sweep = innerWall[i][0] - innerBaseR;
    points.push([-sweep, innerWall[i][1]]);
  }

  // Compute bounding box
  const allX = points.map(([x]) => x);
  const allY = points.map(([, y]) => y);
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY);

  // Hole centered horizontally, placed at 55% of total vessel height
  const holeCx = (minX + maxX) / 2;
  const holeCy = totalH * 0.55;

  return {
    points,
    hole: { cx: holeCx, cy: holeCy, r: holeRadius },
    gap,
    totalH,
    outerStepH,
    outerWallH,
    innerWallH,
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

// ---- generateRibSVG -------------------------------------------------------

/** A labeled rib polygon with its computed layout position. */
interface LabeledRib {
  poly: RibPolygon;
  label: string;
}

/**
 * Generates a complete, self-contained SVG document containing rib tool
 * outlines for one or more bowls. The output is at 1:1 mm scale, ready
 * for laser cutting or printing.
 *
 * Cut lines are red (#FF0000) at hairline weight (0.01mm) — the standard
 * convention for laser-cutter vector files. Engraved text is black.
 *
 * @param bowls - Array of resolved bowl geometries (one rib per bowl).
 * @param params - Design-level parameters (name, wall thickness).
 * @param ribGap - Gap from the outer wall to the rib edge, in mm.
 * @returns A complete SVG document string.
 */
export function generateRibSVG(
  bowls: RibBowlGeometry[],
  params: RibDesignParams,
  ribGap: number,
): string {
  const CUT = '#FF0000';
  const ENGRAVE = '#000000';
  const HAIRLINE = '0.01';

  const ribs: LabeledRib[] = bowls.map((b, i) => ({
    poly: generateRibPolygon(b, params, ribGap),
    label: `B${i + 1} \u00B7 ${b.rim.toFixed(0)}mm`,
  }));

  // Lay out ribs left-to-right with spacing between them.
  const spacing = 20;
  let totalW = spacing;
  const positions: number[] = [];

  for (const r of ribs) {
    positions.push(totalW - r.poly.minX);
    totalW += r.poly.width + spacing;
  }

  const maxH = Math.max(...ribs.map((r) => r.poly.height));
  const labelMargin = 25;
  const svgH = maxH + labelMargin + 10;

  // Build SVG document
  let svg = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  svg += `<svg xmlns="http://www.w3.org/2000/svg" version="1.1"`;
  svg += ` viewBox="0 0 ${totalW.toFixed(1)} ${svgH.toFixed(1)}"`;
  svg += ` width="${totalW.toFixed(1)}mm" height="${svgH.toFixed(1)}mm">\n`;

  // Engrave layer: header text and per-rib labels
  svg += `<g id="engrave" stroke="none" fill="${ENGRAVE}">\n`;
  svg += `<text x="10" y="12" font-family="monospace" font-size="7">`;
  svg += `${params.name} Rib Set \u2014 1:1mm \u2014 ${ribGap.toFixed(1)}mm gap`;
  svg += `</text>\n`;

  for (let i = 0; i < ribs.length; i++) {
    const r = ribs[i];
    const cx = positions[i] + (r.poly.minX + r.poly.maxX) / 2;
    svg += `<text x="${cx.toFixed(1)}" y="${(svgH - 3).toFixed(1)}"`;
    svg += ` text-anchor="middle" font-family="monospace" font-size="5">`;
    svg += `${r.label}</text>\n`;
  }

  svg += `</g>\n`;

  // Cut layer: rib outlines and hanging holes
  svg += `<g id="cut" fill="none" stroke="${CUT}" stroke-width="${HAIRLINE}">\n`;

  for (let i = 0; i < ribs.length; i++) {
    const r = ribs[i];
    const xOff = positions[i];
    const yOff = labelMargin - 5;

    // Build path data: flip Y (SVG Y-down) relative to maxH
    const d =
      r.poly.points
        .map(([px, py], j) => {
          const x = (px + xOff).toFixed(2);
          const y = (maxH - py + yOff).toFixed(2);
          return `${j === 0 ? 'M' : 'L'}${x},${y}`;
        })
        .join(' ') + ' Z';

    svg += `<path d="${d}"/>\n`;

    // Hanging hole
    const hx = (r.poly.hole.cx + xOff).toFixed(2);
    const hy = (maxH - r.poly.hole.cy + yOff).toFixed(2);
    svg += `<circle cx="${hx}" cy="${hy}" r="${r.poly.hole.r.toFixed(2)}"/>\n`;
  }

  svg += `</g>\n`;
  svg += `</svg>`;

  return svg;
}
