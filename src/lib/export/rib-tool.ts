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

// ---- Manufacturing spec defaults ------------------------------------------

export interface RibManufacturingSpec {
  material: string;
  bodyThicknessMm: number;
  edgeThicknessMm: number;
  edgeAngleDeg: number;
  edgeNote: string;
}

export const DEFAULT_RIB_SPEC: RibManufacturingSpec = {
  material: 'Solid beech wood',
  bodyThicknessMm: 8,
  edgeThicknessMm: 5.5,
  edgeAngleDeg: 60,
  edgeNote: 'Taper to blunt edge (not sharp)',
};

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

  const wallBaseOuter = outerBaseR + params.wallThickness;
  const footDelta = wallBaseOuter - bowl.footOuter;

  const outerRimSweep = outerWall[outerWall.length - 1][0] - outerBaseR;
  const innerRimSweep = innerWall[innerWall.length - 1][0] - innerBaseR;

  const gap = Math.max(
    ribGap,
    minBottomMm - footDelta,
    minTopMm + outerRimSweep - innerRimSweep,
  );

  const footX = gap + footDelta;

  const fr = Math.max(
    0.5,
    Math.min(filletRadius, bowl.footH * 0.4, gap * 0.1),
  );

  const points: [number, number][] = [];

  points.push([0, 0]);
  points.push([footX - fr, 0]);

  const brArc = filletArc(footX - fr, fr, fr, 270, 360);
  for (let i = 1; i < brArc.length; i++) {
    points.push(brArc[i]);
  }

  points.push([footX, bowl.footH]);
  points.push([gap, outerStepH]);

  for (let i = 0; i < outerWall.length; i++) {
    const sweep = outerWall[i][0] - outerBaseR;
    points.push([gap - sweep, outerStepH + outerWall[i][1]]);
  }

  for (let i = innerWall.length - 1; i >= 0; i--) {
    const sweep = innerWall[i][0] - innerBaseR;
    points.push([-sweep, innerWall[i][1]]);
  }

  const allX = points.map(([x]) => x);
  const allY = points.map(([, y]) => y);
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY);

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
 * The SVG uses standard laser-cutter conventions:
 * - Cut layer: red (#FF0000) hairline (0.01mm) paths
 * - Engrave layer: blue (#0000FF) text for labels engraved into the wood
 * - Guide layer: black (#000000) strokes for on-screen readability (not cut)
 *
 * Manufacturing specs are included as text annotations so the laser
 * cutting service knows exactly what to produce.
 */
export function generateRibSVG(
  bowls: RibBowlGeometry[],
  params: RibDesignParams,
  ribGap: number,
  spec: RibManufacturingSpec = DEFAULT_RIB_SPEC,
): string {
  const CUT = '#FF0000';
  const ENGRAVE = '#0000FF';
  const GUIDE = '#1c1917';
  const HAIRLINE = '0.01';
  const GUIDE_WEIGHT = '0.5';

  const ribs: LabeledRib[] = bowls.map((b, i) => ({
    poly: generateRibPolygon(b, params, ribGap),
    label: `B${i + 1} \u00B7 ${b.rim.toFixed(0)}mm \u00F8`,
  }));

  // Lay out ribs left-to-right with spacing between them.
  const spacing = 25;
  let totalW = spacing;
  const positions: number[] = [];

  for (const r of ribs) {
    positions.push(totalW - r.poly.minX);
    totalW += r.poly.width + spacing;
  }

  // Ensure minimum width for the spec block
  totalW = Math.max(totalW, 200);

  const maxH = Math.max(...ribs.map((r) => r.poly.height));

  // Layout: header (18) + gap (6) + ribs (maxH) + gap (8) + labels (12) + gap (10) + spec block (50) + margin (10)
  const headerH = 20;
  const ribTop = headerH + 8;
  const labelY = ribTop + maxH + 14;
  const specTop = labelY + 14;
  const specH = 52;
  const svgH = specTop + specH + 10;

  // Build SVG document
  let svg = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  svg += `<svg xmlns="http://www.w3.org/2000/svg" version="1.1"`;
  svg += ` viewBox="0 0 ${totalW.toFixed(1)} ${svgH.toFixed(1)}"`;
  svg += ` width="${totalW.toFixed(1)}mm" height="${svgH.toFixed(1)}mm">\n`;
  svg += `<desc>Rib tool template — send this file directly to a laser cutting service. Cut on red lines. Engrave on blue lines.</desc>\n`;

  // --- Guide layer: visible outlines for on-screen viewing ---
  svg += `<g id="guide" fill="none" stroke="${GUIDE}" stroke-width="${GUIDE_WEIGHT}" stroke-linejoin="round">\n`;
  for (let i = 0; i < ribs.length; i++) {
    const r = ribs[i];
    const xOff = positions[i];
    const yOff = ribTop;

    const d =
      r.poly.points
        .map(([px, py], j) => {
          const x = (px + xOff).toFixed(2);
          const y = (maxH - py + yOff).toFixed(2);
          return `${j === 0 ? 'M' : 'L'}${x},${y}`;
        })
        .join(' ') + ' Z';

    svg += `<path d="${d}"/>\n`;

    const hx = (r.poly.hole.cx + xOff).toFixed(2);
    const hy = (maxH - r.poly.hole.cy + yOff).toFixed(2);
    svg += `<circle cx="${hx}" cy="${hy}" r="${r.poly.hole.r.toFixed(2)}"/>\n`;
  }
  svg += `</g>\n`;

  // --- Cut layer: hairline red paths for laser cutter ---
  svg += `<g id="cut" fill="none" stroke="${CUT}" stroke-width="${HAIRLINE}" stroke-linejoin="round">\n`;
  for (let i = 0; i < ribs.length; i++) {
    const r = ribs[i];
    const xOff = positions[i];
    const yOff = ribTop;

    const d =
      r.poly.points
        .map(([px, py], j) => {
          const x = (px + xOff).toFixed(2);
          const y = (maxH - py + yOff).toFixed(2);
          return `${j === 0 ? 'M' : 'L'}${x},${y}`;
        })
        .join(' ') + ' Z';

    svg += `<path d="${d}"/>\n`;

    const hx = (r.poly.hole.cx + xOff).toFixed(2);
    const hy = (maxH - r.poly.hole.cy + yOff).toFixed(2);
    svg += `<circle cx="${hx}" cy="${hy}" r="${r.poly.hole.r.toFixed(2)}"/>\n`;
  }
  svg += `</g>\n`;

  // --- Engrave layer: text to be laser-engraved into the wood ---
  svg += `<g id="engrave" stroke="none" fill="${ENGRAVE}" font-family="'IBM Plex Mono', 'Courier New', monospace">\n`;

  // Header: design name
  svg += `<text x="${spacing}" y="${headerH - 4}" font-size="11" font-weight="600">`;
  svg += escapeXml(params.name);
  svg += `</text>\n`;

  // Per-rib labels (bowl number + rim diameter)
  for (let i = 0; i < ribs.length; i++) {
    const r = ribs[i];
    const cx = positions[i] + (r.poly.minX + r.poly.maxX) / 2;
    svg += `<text x="${cx.toFixed(1)}" y="${labelY.toFixed(1)}"`;
    svg += ` text-anchor="middle" font-size="8">`;
    svg += escapeXml(r.label);
    svg += `</text>\n`;
  }

  svg += `</g>\n`;

  // --- Spec block: manufacturing specifications (black text, not engraved) ---
  svg += `<g id="specs" stroke="none" fill="${GUIDE}" font-family="'IBM Plex Mono', 'Courier New', monospace" font-size="7">\n`;

  // Divider line
  svg += `<line x1="${spacing}" y1="${specTop}" x2="${totalW - spacing}" y2="${specTop}" stroke="${GUIDE}" stroke-width="0.3"/>\n`;

  const specLines = [
    `MANUFACTURING SPECIFICATIONS`,
    `Material: ${spec.material}`,
    `Body thickness: ${spec.bodyThicknessMm}mm`,
    `Working edge: ${spec.edgeThicknessMm}mm tapering at ${spec.edgeAngleDeg}\u00B0 \u2014 ${spec.edgeNote}`,
    `Scale: 1:1 (mm)  \u00B7  Gap: ${ribGap.toFixed(1)}mm  \u00B7  Hole: hanging hole, drill through`,
    `Wall thickness (reference): ${params.wallThickness.toFixed(1)}mm`,
  ];

  for (let i = 0; i < specLines.length; i++) {
    const y = specTop + 8 + i * 7.5;
    const weight = i === 0 ? ' font-weight="600"' : '';
    svg += `<text x="${spacing}" y="${y.toFixed(1)}"${weight}>`;
    svg += escapeXml(specLines[i]);
    svg += `</text>\n`;
  }

  svg += `</g>\n`;
  svg += `</svg>`;

  return svg;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
