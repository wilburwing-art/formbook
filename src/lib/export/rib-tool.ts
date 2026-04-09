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

/** Options for SVG generation. */
export interface RibSVGOptions {
  /**
   * When true, produces a laser-cutter-ready SVG:
   * - Blue (#0000FF) = cut, Red (#FF0000) = engrave (Ponoko convention)
   * - Guide and specs layers stripped
   * - Text converted to single-stroke paths
   */
  laser?: boolean;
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
  material: 'Delrin (POM/acetal)',
  bodyThicknessMm: 3,
  edgeThicknessMm: 1,
  edgeAngleDeg: 60,
  edgeNote: 'Sand taper after cutting — 80 to 400 grit',
};

// ---- Fabrication presets ----------------------------------------------------

export type FabricationMethod = 'laser' | 'cnc';
export type FabricationMaterial = 'delrin' | 'acrylic';

export interface FabricationPreset {
  id: string;
  label: string;
  method: FabricationMethod;
  material: FabricationMaterial;
  spec: RibManufacturingSpec;
}

export const FABRICATION_PRESETS: FabricationPreset[] = [
  {
    id: 'laser-delrin',
    label: 'Laser Cut — Delrin',
    method: 'laser',
    material: 'delrin',
    spec: {
      material: 'Delrin (POM/acetal)',
      bodyThicknessMm: 3,
      edgeThicknessMm: 1,
      edgeAngleDeg: 60,
      edgeNote: 'Sand taper after cutting — 80 to 400 grit',
    },
  },
  {
    id: 'laser-acrylic',
    label: 'Laser Cut — Cast Acrylic',
    method: 'laser',
    material: 'acrylic',
    spec: {
      material: 'Cast acrylic (PMMA)',
      bodyThicknessMm: 3,
      edgeThicknessMm: 1,
      edgeAngleDeg: 60,
      edgeNote: 'Sand taper after cutting — flame polish sanded edges',
    },
  },
  {
    id: 'cnc-delrin',
    label: 'CNC Router — Delrin',
    method: 'cnc',
    material: 'delrin',
    spec: {
      material: 'Delrin (POM/acetal)',
      bodyThicknessMm: 3,
      edgeThicknessMm: 0.8,
      edgeAngleDeg: 60,
      edgeNote: 'Chamfer pass with V-bit — light deburr only',
    },
  },
  {
    id: 'cnc-acrylic',
    label: 'CNC Router — Cast Acrylic',
    method: 'cnc',
    material: 'acrylic',
    spec: {
      material: 'Cast acrylic (PMMA)',
      bodyThicknessMm: 3,
      edgeThicknessMm: 0.8,
      edgeAngleDeg: 60,
      edgeNote: 'Chamfer pass with V-bit — flame polish after',
    },
  },
];

export function getFabricationPreset(id: string): FabricationPreset {
  return FABRICATION_PRESETS.find((p) => p.id === id) ?? FABRICATION_PRESETS[0];
}

// ---- Fabrication guide text -------------------------------------------------

export function generateFabricationGuide(
  preset: FabricationPreset,
  params: RibDesignParams,
  ribGap: number,
): string {
  const methodLabel = preset.method === 'laser' ? 'Laser Cut' : 'CNC Router';
  const materialLabel =
    preset.material === 'delrin' ? 'Delrin (POM/acetal)' : 'Cast Acrylic (PMMA)';

  const materialSection =
    preset.material === 'delrin'
      ? [
          `- Material: Delrin (POM/acetal) sheet, 3mm (1/8"), white or black`,
          `- Source: McMaster-Carr #8579K142, TAP Plastics (SLC), Amazon`,
          `- Water absorption: 0.25% (excellent for wet studio use)`,
          `- Elongation at break: 25-75% (flexes and returns, does not snap)`,
          `- Flexural modulus: 2.8 GPa (stiff, holds profile under pressure)`,
          `- Surface: naturally slippery, glides on wet clay without drag`,
          `- Durability: resistant to repeated flex cycles and abrasive clay`,
        ]
      : [
          `- Material: Cast acrylic (PMMA) sheet, 3mm (1/8"), clear or colored`,
          `- Source: TAP Plastics (SLC), McMaster-Carr, Amazon`,
          `- Prefer cast over extruded — better scratch resistance, cleaner cut edges`,
          `- Water absorption: 0.2-0.3% (minimal, suitable for studio use)`,
          `- Elongation at break: 2-5% (rigid, snaps rather than flexes at thin edges)`,
          `- Flexural modulus: 2.4-3.4 GPa (stiffer than Delrin)`,
          `- Surface: low friction on wet clay, excellent glide`,
          `- Caveat: brittle at edges below 1mm — best for rigid profile ribs`,
        ];

  const cuttingSection =
    preset.method === 'laser'
      ? preset.material === 'delrin'
        ? [
            `- Equipment: CO2 laser cutter (40W+ recommended)`,
            `- Delrin cuts cleanly on CO2 laser with minimal melt`,
            `- Produces a smooth, slightly rounded edge from the cut`,
            `- Ventilation required — Delrin emits formaldehyde when laser cut`,
            `- Cut speed: start at 10-15mm/s at 40W, adjust for your machine`,
            `- Single pass preferred — multiple passes cause heat buildup`,
            `- Masking tape on both faces to prevent surface marking from smoke`,
          ]
        : [
            `- Equipment: CO2 laser cutter (40W+ recommended)`,
            `- Cast acrylic produces a flame-polished edge directly from the cut`,
            `- Cut speed: start at 8-12mm/s at 40W, adjust for your machine`,
            `- Single pass preferred — multiple passes risk melting and bubbling`,
            `- Leave protective film on during cutting to prevent smoke marks`,
            `- The cut edge will be glossy and smooth — no edge finishing needed`,
          ]
      : preset.material === 'delrin'
        ? [
            `- Equipment: CNC router (Shapeoko, Nomad, or similar)`,
            `- Tooling: single-flute O-flute carbide end mill for plastics`,
            `- Profile cut: 1/8" (3.175mm) end mill, full depth`,
            `- Feed rate: 1500-2000mm/min, spindle 16000-20000 RPM`,
            `- Chamfer pass: 60-degree V-bit for edge taper`,
            `- Chamfer feed: 800-1200mm/min`,
            `- Fixturing: double-sided tape or vacuum table — clamps risk cracking`,
            `- Delrin machines cleanly with minimal burring`,
          ]
        : [
            `- Equipment: CNC router (Shapeoko, Nomad, or similar)`,
            `- Tooling: single-flute O-flute polished carbide for plastics`,
            `- Profile cut: 1/8" (3.175mm) end mill, full depth`,
            `- Feed rate: 1200-1800mm/min, spindle 16000-20000 RPM`,
            `- Chamfer pass: 60-degree V-bit for edge taper`,
            `- Chamfer feed: 600-1000mm/min`,
            `- Fixturing: double-sided tape — clamps risk cracking acrylic`,
            `- Use coolant mist or air blast to prevent melting in cuts`,
            `- Acrylic chips easily if feeds are too aggressive — test on scrap first`,
          ];

  const postProcessingSection =
    preset.method === 'laser'
      ? [
          `- The laser produces a uniform-thickness cut (no taper)`,
          `- For throwing/shaping ribs, sand a taper on the working edge:`,
          `  1. Mark the taper zone: 10-15mm from the working edge`,
          `  2. 80 grit on a flat surface or belt sander — establish the bevel angle (45-60 deg)`,
          `  3. 120 grit — refine the bevel, check thickness with calipers`,
          `  4. 220 grit — smooth the transition from body to edge`,
          `  5. 400 grit — final polish on the taper surface`,
          `  6. Target edge thickness: 0.8-1.2mm`,
          ...(preset.material === 'acrylic'
            ? [
                `  7. Flame polish sanded surfaces with a hydrogen/oxygen torch`,
                `     or heat gun to restore clarity (acrylic only)`,
              ]
            : []),
          `- For profile/template ribs (uniform thickness), no taper needed`,
          `  — the profile curve does the work, not the edge`,
        ]
      : [
          `- The CNC chamfer pass produces the taper in one operation`,
          `- After cutting, light deburring with 400 grit sandpaper`,
          ...(preset.material === 'acrylic'
            ? [
                `- Flame polish any sanded edges to restore clarity`,
              ]
            : []),
          `- Check edge thickness with calipers — target 0.8-1.0mm`,
          `- If edge is too thick, adjust V-bit depth in CAM and recut`,
        ];

  const lines = [
    `FORMBOOK RIB TOOL — FABRICATION GUIDE`,
    `======================================`,
    `Form: ${params.name || 'Untitled'}`,
    `Method: ${methodLabel}`,
    `Material: ${materialLabel}`,
    ``,
    `MATERIAL`,
    `--------`,
    ...materialSection,
    ``,
    `CUTTING`,
    `-------`,
    ...cuttingSection,
    ``,
    `POST-PROCESSING (EDGE TAPER)`,
    `----------------------------`,
    ...postProcessingSection,
    ``,
    `NOTES`,
    `-----`,
    `- Scale: 1:1 (mm). Do not resize the SVG.`,
    `- Hanging hole: drill through at the marked position.`,
    `- Wall thickness (reference): ${params.wallThickness.toFixed(1)}mm`,
    `- Gap from vessel wall: ${ribGap.toFixed(1)}mm`,
    `- Sheet thickness: 3mm (1/8")`,
    ``,
  ];

  return lines.join('\n');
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

  // Polygon is built with outer wall on the left (negative X) and
  // inner wall on the right (positive X), matching the section tile
  // where inner wall faces left toward the centerline.

  const points: [number, number][] = [];

  // 1. Inner wall going down (rim to base) — right side (positive X)
  for (let i = innerWall.length - 1; i >= 0; i--) {
    const sweep = innerWall[i][0] - innerBaseR;
    points.push([sweep, innerWall[i][1]]);
  }

  // 2. Bottom-right rounded corner (inner wall to bottom edge)
  //    Radius matches inner wall base height so there's no vertical segment
  const innerBaseH = innerWall[0][1];
  const innerFr = Math.max(0.5, innerBaseH);
  const brArc = filletArc(-innerFr, innerFr, innerFr, 0, -90);
  for (const pt of brArc) {
    points.push(pt);
  }

  // 3. Bottom edge to foot position
  points.push([-(footX - fr), 0]);

  // 4. Bottom-left fillet at foot corner
  const blArc = filletArc(-(footX - fr), fr, fr, 270, 180);
  for (let i = 1; i < blArc.length; i++) {
    points.push(blArc[i]);
  }

  // 5. Foot ring and floor transition
  points.push([-footX, bowl.footH]);
  points.push([-gap, outerStepH]);

  // 6. Outer wall going up — left side (negative X)
  for (let i = 0; i < outerWall.length; i++) {
    const sweep = outerWall[i][0] - outerBaseR;
    points.push([-(gap - sweep), outerStepH + outerWall[i][1]]);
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
 * The SVG uses standard laser-cutter conventions. In default mode:
 * - Cut layer: red (#FF0000) hairline (0.01mm) paths
 * - Engrave layer: blue (#0000FF) text for labels engraved into the wood
 * - Guide layer: black (#000000) strokes for on-screen readability (not cut)
 *
 * In laser mode (Ponoko convention):
 * - Cut layer: blue (#0000FF) hairline paths
 * - Engrave layer: red (#FF0000) single-stroke path outlines (no live text)
 * - Guide and specs layers stripped entirely
 */
export function generateRibSVG(
  bowls: RibBowlGeometry[],
  params: RibDesignParams,
  ribGap: number,
  spec: RibManufacturingSpec = DEFAULT_RIB_SPEC,
  svgOpts: RibSVGOptions = {},
): string {
  const laser = svgOpts.laser ?? false;

  // Ponoko convention: blue=cut, red=engrave (swapped from screen convention)
  const CUT = laser ? '#0000FF' : '#FF0000';
  const ENGRAVE = laser ? '#FF0000' : '#0000FF';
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
  svg += `<desc>Rib tool template — send this file directly to a laser cutting service. Cut on blue lines. Engrave on red lines.</desc>\n`;

  // --- Guide layer: visible outlines for on-screen viewing (omitted in laser mode) ---
  if (!laser) {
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
  }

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
  if (laser) {
    // Laser mode: single-stroke paths instead of live <text> elements
    svg += `<g id="engrave">\n`;
    svg += strokeText(params.name, spacing, headerH - 4 - 11 * (5/7), 11, ENGRAVE, 'start', HAIRLINE);

    for (let i = 0; i < ribs.length; i++) {
      const r = ribs[i];
      const cx = positions[i] + (r.poly.minX + r.poly.maxX) / 2;
      svg += strokeText(r.label, cx, labelY - 8 * (5/7), 8, ENGRAVE, 'middle', HAIRLINE);
    }
    svg += `</g>\n`;
  } else {
    // Screen mode: live text elements
    svg += `<g id="engrave" stroke="none" fill="${ENGRAVE}" font-family="'IBM Plex Mono', 'Courier New', monospace">\n`;

    svg += `<text x="${spacing}" y="${headerH - 4}" font-size="11" font-weight="600">`;
    svg += escapeXml(params.name);
    svg += `</text>\n`;

    for (let i = 0; i < ribs.length; i++) {
      const r = ribs[i];
      const cx = positions[i] + (r.poly.minX + r.poly.maxX) / 2;
      svg += `<text x="${cx.toFixed(1)}" y="${labelY.toFixed(1)}"`;
      svg += ` text-anchor="middle" font-size="8">`;
      svg += escapeXml(r.label);
      svg += `</text>\n`;
    }

    svg += `</g>\n`;
  }

  // --- Spec block: manufacturing specifications (omitted in laser mode) ---
  if (!laser) {
    svg += `<g id="specs" stroke="none" fill="${GUIDE}" font-family="'IBM Plex Mono', 'Courier New', monospace" font-size="7">\n`;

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
  }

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

// ---- Single-stroke font for laser engrave paths ---------------------------

/**
 * Minimal Hershey-style single-stroke glyphs. Each glyph is defined on a
 * 5×7 unit grid as an array of strokes, where each stroke is an array of
 * [x,y] pairs. Coordinates run 0-5 wide, 0-7 tall (top=0).
 */
const STROKE_GLYPHS: Record<string, [number, number][][]> = {
  A: [[[0,7],[2.5,0],[5,7]],[[1,4.5],[4,4.5]]],
  B: [[[0,7],[0,0],[3.5,0],[5,1],[5,2.5],[3.5,3.5],[0,3.5]],[[3.5,3.5],[5,4.5],[5,6],[3.5,7],[0,7]]],
  C: [[[5,1],[3.5,0],[1.5,0],[0,1],[0,6],[1.5,7],[3.5,7],[5,6]]],
  D: [[[0,0],[0,7],[3,7],[5,5.5],[5,1.5],[3,0],[0,0]]],
  E: [[[5,0],[0,0],[0,7],[5,7]],[[0,3.5],[3.5,3.5]]],
  F: [[[5,0],[0,0],[0,7]],[[0,3.5],[3.5,3.5]]],
  G: [[[5,1],[3.5,0],[1.5,0],[0,1],[0,6],[1.5,7],[3.5,7],[5,6],[5,3.5],[3,3.5]]],
  H: [[[0,0],[0,7]],[[5,0],[5,7]],[[0,3.5],[5,3.5]]],
  I: [[[1,0],[4,0]],[[2.5,0],[2.5,7]],[[1,7],[4,7]]],
  J: [[[1,0],[4,0]],[[3,0],[3,6],[1.5,7],[0,6]]],
  K: [[[0,0],[0,7]],[[5,0],[0,4],[5,7]]],
  L: [[[0,0],[0,7],[5,7]]],
  M: [[[0,7],[0,0],[2.5,4],[5,0],[5,7]]],
  N: [[[0,7],[0,0],[5,7],[5,0]]],
  O: [[[1.5,0],[0,1],[0,6],[1.5,7],[3.5,7],[5,6],[5,1],[3.5,0],[1.5,0]]],
  P: [[[0,7],[0,0],[3.5,0],[5,1],[5,2.5],[3.5,3.5],[0,3.5]]],
  Q: [[[1.5,0],[0,1],[0,6],[1.5,7],[3.5,7],[5,6],[5,1],[3.5,0],[1.5,0]],[[3.5,5.5],[5.5,7.5]]],
  R: [[[0,7],[0,0],[3.5,0],[5,1],[5,2.5],[3.5,3.5],[0,3.5]],[[3,3.5],[5,7]]],
  S: [[[5,1],[3.5,0],[1.5,0],[0,1],[0,2.5],[1.5,3.5],[3.5,3.5],[5,4.5],[5,6],[3.5,7],[1.5,7],[0,6]]],
  T: [[[0,0],[5,0]],[[2.5,0],[2.5,7]]],
  U: [[[0,0],[0,6],[1.5,7],[3.5,7],[5,6],[5,0]]],
  V: [[[0,0],[2.5,7],[5,0]]],
  W: [[[0,0],[1,7],[2.5,3],[4,7],[5,0]]],
  X: [[[0,0],[5,7]],[[5,0],[0,7]]],
  Y: [[[0,0],[2.5,3.5],[5,0]],[[2.5,3.5],[2.5,7]]],
  Z: [[[0,0],[5,0],[0,7],[5,7]]],
  '0': [[[1.5,0],[0,1],[0,6],[1.5,7],[3.5,7],[5,6],[5,1],[3.5,0],[1.5,0]],[[0.5,6],[4.5,1]]],
  '1': [[[1,1.5],[2.5,0],[2.5,7]],[[1,7],[4,7]]],
  '2': [[[0,1],[1.5,0],[3.5,0],[5,1],[5,2.5],[0,7],[5,7]]],
  '3': [[[0,1],[1.5,0],[3.5,0],[5,1],[5,2.5],[3.5,3.5],[1.5,3.5]],[[3.5,3.5],[5,4.5],[5,6],[3.5,7],[1.5,7],[0,6]]],
  '4': [[[0,0],[0,3.5],[5,3.5]],[[4,0],[4,7]]],
  '5': [[[5,0],[0,0],[0,3.5],[3.5,3.5],[5,4.5],[5,6],[3.5,7],[1.5,7],[0,6]]],
  '6': [[[3.5,0],[1.5,0],[0,1],[0,6],[1.5,7],[3.5,7],[5,5.5],[5,4.5],[3.5,3.5],[0,3.5]]],
  '7': [[[0,0],[5,0],[2,7]]],
  '8': [[[1.5,0],[0,1],[0,2.5],[1.5,3.5],[3.5,3.5],[5,2.5],[5,1],[3.5,0],[1.5,0]],[[1.5,3.5],[0,4.5],[0,6],[1.5,7],[3.5,7],[5,6],[5,4.5],[3.5,3.5]]],
  '9': [[[5,3.5],[3.5,3.5],[1.5,3.5],[0,2.5],[0,1],[1.5,0],[3.5,0],[5,1],[5,6],[3.5,7],[1.5,7]]],
  '.': [[[2.5,6.5],[2.5,7]]],
  ',': [[[2.5,6],[2,7.5]]],
  '-': [[[1,3.5],[4,3.5]]],
  ':': [[[2.5,2],[2.5,2.5]],[[2.5,5.5],[2.5,6]]],
  '(': [[[3,0],[1.5,1.5],[1.5,5.5],[3,7]]],
  ')': [[[2,0],[3.5,1.5],[3.5,5.5],[2,7]]],
  '/': [[[5,0],[0,7]]],
  ' ': [],
  "'": [[[2.5,0],[2.5,2]]],
  '\u00B7': [[[2.5,3.5],[2.5,3.5]]],  // middle dot (renders as a dot)
  '\u00F8': [[[1.5,1],[0,2],[0,5.5],[1.5,6.5],[3.5,6.5],[5,5.5],[5,2],[3.5,1],[1.5,1]],[[0.5,6],[4.5,1.5]]],  // ∅
  '\u2014': [[[0,3.5],[5,3.5]]],  // em dash
};

/**
 * Renders a string as single-stroke SVG path elements.
 * Returns SVG markup for the text at the given position.
 */
function strokeText(
  text: string,
  x: number,
  y: number,
  fontSize: number,
  color: string,
  anchor: 'start' | 'middle' = 'start',
  weight = '0.01',
): string {
  const scale = fontSize / 7;
  const charW = 5 * scale;
  const spacing = 1.2 * scale;
  const totalW = text.length * (charW + spacing) - spacing;

  let startX = x;
  if (anchor === 'middle') startX = x - totalW / 2;

  let result = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i].toUpperCase();
    const glyphStrokes = STROKE_GLYPHS[ch];
    if (!glyphStrokes || glyphStrokes.length === 0) {
      // skip unknown chars, still advance cursor
      continue;
    }
    const cx = startX + i * (charW + spacing);
    for (const stroke of glyphStrokes) {
      if (stroke.length < 2) {
        // single point — render as a tiny circle (dot)
        const px = (cx + stroke[0][0] * scale).toFixed(2);
        const py = (y + stroke[0][1] * scale).toFixed(2);
        result += `<circle cx="${px}" cy="${py}" r="${(scale * 0.4).toFixed(2)}" fill="${color}" stroke="none"/>\n`;
        continue;
      }
      const d = stroke
        .map(([gx, gy], j) => {
          const px = (cx + gx * scale).toFixed(2);
          const py = (y + gy * scale).toFixed(2);
          return `${j === 0 ? 'M' : 'L'}${px},${py}`;
        })
        .join(' ');
      result += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
    }
  }
  return result;
}
