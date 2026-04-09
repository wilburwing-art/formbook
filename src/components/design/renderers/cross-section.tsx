'use client';

import { useMemo } from 'react';
import type {
  AssemblyResult,
  FootGeometry,
  LidGeometry,
  HandleGeometry,
  SpoutGeometry,
  CompanionGeometry,
  ProfilePoint,
  Point,
} from '@/lib/geometry/types';
import { catmullRomPath } from '@/lib/geometry/curves';
import { rimGeometry, type RimTypeKey } from '@/lib/geometry/rim-types';
import { dimHorizontal, dimVerticalChain, dimLeader, type ChainStop } from '@/lib/dimensions';
import { generatePerforations } from '@/lib/geometry/perforations';
import { useInsights } from '@/lib/insights/insights-context';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface CrossSectionProps {
  assembly: AssemblyResult;
  rimTypeKey: string;
  wallThickness: number;
  rimLipHeight: number;
  rimOverhang: number;
  rimFlare: number;
  rimCustomPath?: import('@/lib/geometry/types').Point[];
  showDims?: boolean;
  showRib?: boolean;
  showShrinkage?: boolean;
  shrinkage?: number;
  inlineStyles?: boolean;
  formatDim?: (mm: number) => string;
  perforations?: import('@/lib/geometry/types').PerforationConfig;
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  className?: string;
}

// Set fill palette — CSS vars cycled per profile in multi-bowl sets
const SET_FILL_VARS = [
  'var(--set-fill-1)',
  'var(--set-fill-2)',
  'var(--set-fill-3)',
  'var(--set-fill-4)',
  'var(--set-fill-5)',
  'var(--set-fill-6)',
];

// ---------------------------------------------------------------------------
// Stroke hierarchy constants
// ---------------------------------------------------------------------------

const STROKE = {
  outline: { width: 2.0, dash: undefined },
  structural: { width: 1.0, dash: undefined },
  construction: { width: 0.4, dash: '4 4' },
  annotation: { width: 0.3, dash: undefined },
} as const;

const INK = 'var(--ink)';
const FONT_FAMILY = "'IBM Plex Mono', monospace";
const FONT_SIZE = 11;

// ---------------------------------------------------------------------------
// Bounding box computation
// ---------------------------------------------------------------------------

interface BBox {
  minR: number;
  maxR: number;
  minH: number;
  maxH: number;
}

function profilePointsBBox(points: ProfilePoint[], box: BBox): void {
  for (const [r, h] of points) {
    if (r < box.minR) box.minR = r;
    if (r > box.maxR) box.maxR = r;
    if (h < box.minH) box.minH = h;
    if (h > box.maxH) box.maxH = h;
  }
}

function pointsBBox(points: Point[], box: BBox): void {
  for (const { x, y } of points) {
    if (x < box.minR) box.minR = x;
    if (x > box.maxR) box.maxR = x;
    if (y < box.minH) box.minH = y;
    if (y > box.maxH) box.maxH = y;
  }
}

function computeBounds(assembly: AssemblyResult): BBox {
  const box: BBox = {
    minR: 0,
    maxR: 0,
    minH: 0,
    maxH: 0,
  };

  for (const profile of assembly.profiles) {
    profilePointsBBox(profile.outerWall, box);
    profilePointsBBox(profile.innerWall, box);
    profilePointsBBox(profile.floorLine, box);
  }

  profilePointsBBox(assembly.footGeometry.outerPath, box);
  profilePointsBBox(assembly.footGeometry.innerPath, box);
  if (assembly.footGeometry.pedestalPath) {
    profilePointsBBox(assembly.footGeometry.pedestalPath, box);
  }
  if (assembly.footGeometry.basePath) {
    profilePointsBBox(assembly.footGeometry.basePath, box);
  }

  if (assembly.lidGeometry) {
    profilePointsBBox(assembly.lidGeometry.outerPath, box);
    profilePointsBBox(assembly.lidGeometry.innerPath, box);
    profilePointsBBox(assembly.lidGeometry.knobPath, box);
    profilePointsBBox(assembly.lidGeometry.seatPath, box);
    if (assembly.lidGeometry.ventHolePath) {
      profilePointsBBox(assembly.lidGeometry.ventHolePath, box);
    }
  }

  if (assembly.handleGeometry) {
    pointsBBox(assembly.handleGeometry.outerPath, box);
    pointsBBox(assembly.handleGeometry.innerPath, box);
  }

  if (assembly.spoutGeometry) {
    pointsBBox(assembly.spoutGeometry.outerPath, box);
    pointsBBox(assembly.spoutGeometry.innerPath, box);
  }

  if (assembly.companionGeometry) {
    for (const cg of assembly.companionGeometry) {
      profilePointsBBox(cg.outerPath, box);
      profilePointsBBox(cg.innerPath, box);
    }
  }

  return box;
}

// ---------------------------------------------------------------------------
// Polyline SVG path from ProfilePoint[]
// ---------------------------------------------------------------------------

function polylinePath(
  points: ProfilePoint[],
  tx: (r: number) => number,
  ty: (h: number) => number,
): string {
  if (points.length === 0) return '';
  let d = `M${tx(points[0][0]).toFixed(1)} ${ty(points[0][1]).toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L${tx(points[i][0]).toFixed(1)} ${ty(points[i][1]).toFixed(1)}`;
  }
  return d;
}

function pointPolylinePath(
  points: Point[],
  tx: (r: number) => number,
  ty: (h: number) => number,
): string {
  if (points.length === 0) return '';
  let d = `M${tx(points[0].x).toFixed(1)} ${ty(points[0].y).toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L${tx(points[i].x).toFixed(1)} ${ty(points[i].y).toFixed(1)}`;
  }
  return d;
}

/** Catmull-Rom spline path for Point[] data (smooth curves through all points). */
function pointCatmullRomPath(
  points: Point[],
  tx: (r: number) => number,
  ty: (h: number) => number,
  tension: number = 0.5,
): string {
  if (points.length < 2) return '';
  if (points.length === 2) {
    return (
      `M${tx(points[0].x).toFixed(1)} ${ty(points[0].y).toFixed(1)}` +
      ` L${tx(points[1].x).toFixed(1)} ${ty(points[1].y).toFixed(1)}`
    );
  }
  const pts = [points[0], ...points, points[points.length - 1]];
  let d = `M${tx(points[0].x).toFixed(1)} ${ty(points[0].y).toFixed(1)}`;
  for (let i = 1; i < pts.length - 2; i++) {
    const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2];
    const cp1x = tx(p1.x) + (tx(p2.x) - tx(p0.x)) / (6 * tension);
    const cp1y = ty(p1.y) + (ty(p2.y) - ty(p0.y)) / (6 * tension);
    const cp2x = tx(p2.x) - (tx(p3.x) - tx(p1.x)) / (6 * tension);
    const cp2y = ty(p2.y) - (ty(p3.y) - ty(p1.y)) / (6 * tension);
    d += ` C${cp1x.toFixed(1)} ${cp1y.toFixed(1)},${cp2x.toFixed(1)} ${cp2y.toFixed(1)},${tx(p2.x).toFixed(1)} ${ty(p2.y).toFixed(1)}`;
  }
  return d;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CrossSection({
  assembly,
  rimTypeKey,
  wallThickness,
  rimLipHeight,
  rimOverhang,
  rimFlare,
  rimCustomPath,
  showDims = true,
  showRib: _showRib = false,
  showShrinkage = false,
  shrinkage = 0,
  inlineStyles: _inlineStyles = false,
  formatDim,
  perforations,
  width = 400,
  height = 500,
  x,
  y,
  className,
}: CrossSectionProps) {
  const fmtDim = formatDim ?? ((mm: number) => `${Math.round(mm)}mm`);
  const isSet = assembly.profiles.length > 1;
  const drawing = useMemo(() => {
    const bounds = computeBounds(assembly);
    const padding = 40;
    const dimMarginR = showDims ? 130 : 0; // right margin for chain dimension labels
    const dimMarginB = showDims ? 45 : 0; // bottom margin for diameter labels

    // The cross-section shows the right half (positive radius) from centerline out.
    // We need horizontal space for [0, maxR] plus padding on each side.
    // If flat form (Gap 6), use horizontal emphasis layout.
    const isFlat = assembly.isFlat;

    // Drawing region within SVG
    const drawW = width - padding * 2 - dimMarginR;
    const drawH = height - padding * 2 - dimMarginB;

    // Profile coordinate ranges
    const profileW = bounds.maxR; // 0 to maxR
    const profileH = bounds.maxH - bounds.minH;

    // Scale to fit
    let scale: number;
    if (isFlat) {
      // Horizontal emphasis: use more horizontal space
      scale = Math.min(drawW / (profileW * 1.1), drawH / (profileH * 1.5));
    } else {
      scale = Math.min(drawW / (profileW * 1.1), drawH / (profileH * 1.1));
    }

    // Transform functions: profile coords -> SVG coords
    // For tall narrow forms, shift centerline left so the profile isn't lost in whitespace.
    // For normal/flat forms, center the profile horizontally.
    const renderedProfileW = profileW * scale;
    const aspect = profileH / Math.max(profileW, 1);
    let centerlineX: number;
    if (aspect > 2 && !isFlat) {
      // Tall narrow form: place centerline ~30% from left edge
      centerlineX = padding + drawW * 0.3 - renderedProfileW / 2;
      // Clamp so it doesn't go before padding
      centerlineX = Math.max(padding + 10, centerlineX);
    } else {
      centerlineX = padding + (drawW - renderedProfileW) / 2;
    }
    const bottomY = height - padding - dimMarginB;

    const tx = (r: number): number => centerlineX + r * scale;
    const ty = (h: number): number => bottomY - (h - bounds.minH) * scale;

    return { bounds, tx, ty, centerlineX };
  }, [assembly, width, height, showDims]);

  const { bounds, tx, ty, centerlineX } = drawing;

  // ---- Build all SVG elements grouped by stroke level ----

  const fillElements: React.ReactElement[] = [];
  const outlineElements: React.ReactElement[] = [];
  const structuralElements: React.ReactElement[] = [];
  const constructionElements: React.ReactElement[] = [];
  const annotationElements: React.ReactElement[] = [];

  // 1. Centerline — construction weight, always visible
  constructionElements.push(
    <line
      key="centerline"
      x1={centerlineX}
      y1={ty(bounds.maxH) - 15}
      x2={centerlineX}
      y2={ty(bounds.minH) + 15}
      stroke={INK}
      strokeWidth={STROKE.construction.width}
      strokeDasharray={STROKE.construction.dash}
      fill="none"
    />,
  );

  // Centerline label
  constructionElements.push(
    <text
      key="cl-label"
      x={centerlineX}
      y={ty(bounds.minH) + 25}
      textAnchor="middle"
      fontFamily={FONT_FAMILY}
      fontSize={8}
      fill={INK}
      opacity={0.5}
    >
      CL
    </text>,
  );

  // 2–5. Render each profile
  assembly.profiles.forEach((profile, pi) => {
    const key = `p${pi}`;

    // Wall fill — closed shape from outer+floor+inner walls.
    // Sets use semi-transparent colored fills; single vessels use solid ink
    // to show the clay body mass (typology plate convention).
    if (profile.outerWall.length >= 2 && profile.innerWall.length >= 2) {
      const fillColor = isSet ? SET_FILL_VARS[pi % SET_FILL_VARS.length] : INK;
      // Build a closed path: outer wall top→bottom, floor, inner wall bottom→top
      const outerD = catmullRomPath(profile.outerWall, tx, ty);
      const innerReversed = [...profile.innerWall].reverse();
      const innerD = catmullRomPath(innerReversed, tx, ty);
      // Connect outer end to inner start via floor, then close
      const outerEnd = profile.outerWall[0];
      const innerStart = innerReversed[0];
      const connectDown = ` L${tx(outerEnd[0]).toFixed(1)} ${ty(outerEnd[1]).toFixed(1)}`;
      // Floor connects outer bottom to inner bottom
      const floorD = profile.floorLine.length >= 2
        ? profile.floorLine.map((p, i) => `${i === 0 ? ' L' : ' L'}${tx(p[0]).toFixed(1)} ${ty(p[1]).toFixed(1)}`).join('')
        : ` L${tx(innerStart[0]).toFixed(1)} ${ty(innerStart[1]).toFixed(1)}`;
      const fillPath = outerD + connectDown + floorD + innerD.replace(/^M/, ' L') + ' Z';
      fillElements.push(
        <path
          key={`${key}-fill`}
          d={fillPath}
          fill={fillColor}
          stroke="none"
        />,
      );
    }

    // Outer wall — outline weight
    if (profile.outerWall.length >= 2) {
      const d = catmullRomPath(profile.outerWall, tx, ty);
      outlineElements.push(
        <path
          key={`${key}-outer`}
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.outline.width}
        />,
      );
    }

    // Inner wall — structural weight
    if (profile.innerWall.length >= 2) {
      const d = catmullRomPath(profile.innerWall, tx, ty);
      structuralElements.push(
        <path
          key={`${key}-inner`}
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.structural.width}
        />,
      );
    }

    // Floor line — structural weight
    if (profile.floorLine.length >= 2) {
      const d = polylinePath(profile.floorLine, tx, ty);
      structuralElements.push(
        <path
          key={`${key}-floor`}
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.structural.width}
        />,
      );
    }

    // Rim — custom path overrides rimGeometry when present
    if (profile.outerWall.length > 0 && profile.innerWall.length > 0) {
      if (rimCustomPath && rimCustomPath.length >= 3) {
        // Custom rim path: points are in profile coordinates (radius, height).
        // Offset Y so the rim base aligns with the wall top.
        const outerTop = profile.outerWall[profile.outerWall.length - 1];
        const h = outerTop[1];
        const offsetPts = rimCustomPath.map((p) => ({ x: p.x, y: p.y + h }));
        // Polyline — matches the CurveEditor's smooth=false rendering
        let d = '';
        for (let i = 0; i < offsetPts.length; i++) {
          const cmd = i === 0 ? 'M' : 'L';
          d += `${cmd}${tx(offsetPts[i].x).toFixed(1)},${ty(offsetPts[i].y).toFixed(1)}`;
        }
        if (d) {
          structuralElements.push(
            <path
              key={`${key}-rim`}
              d={d}
              fill="none"
              stroke={INK}
              strokeWidth={STROKE.structural.width}
            />,
          );
        }
      } else {
        const outerTop = profile.outerWall[profile.outerWall.length - 1];
        const innerTop = profile.innerWall[profile.innerWall.length - 1];
        const iR = innerTop[0];
        const oR = outerTop[0];
        const h = Math.max(outerTop[1], innerTop[1]);

        const rimResult = rimGeometry(
          rimTypeKey as RimTypeKey,
          iR,
          oR,
          h,
          rimLipHeight,
          rimOverhang,
          wallThickness,
          rimFlare,
          tx,
          ty,
          'R',
        );

        if (rimResult.path) {
          structuralElements.push(
            <path
              key={`${key}-rim`}
              d={rimResult.path}
              fill="none"
              stroke={INK}
              strokeWidth={STROKE.structural.width}
            />,
          );
        }
      }
    }
  });

  // Nesting/stacking labels — label each profile at its rim
  if (isSet) {
    assembly.profiles.forEach((profile, pi) => {
      const outerTop = profile.outerWall[profile.outerWall.length - 1];
      if (!outerTop) return;
      const labelX = tx(outerTop[0]) + 6;
      const labelY = ty(outerTop[1] + profile.offsetY) - 4;
      annotationElements.push(
        <text
          key={`set-label-${pi}`}
          x={labelX}
          y={labelY}
          fontFamily={FONT_FAMILY}
          fontSize={FONT_SIZE - 2}
          fill="var(--ink-light)"
        >
          {profile.label}
        </text>,
      );
    });

    // Gap dimension between first two nested profiles (at mid-height)
    if (assembly.profiles.length >= 2) {
      const p0 = assembly.profiles[0];
      const p1 = assembly.profiles[1];
      const midIdx = Math.floor(p0.outerWall.length / 2);
      const midH = p0.outerWall[midIdx]?.[1] ?? 0;
      const r0 = p0.outerWall[midIdx]?.[0] ?? 0;
      const r1 = p1.outerWall[midIdx]?.[0] ?? 0;
      if (r1 > r0) {
        const x0 = tx(r0);
        const x1 = tx(r1);
        const yMid = ty(midH);
        // Gap dimension line
        annotationElements.push(
          <line
            key="nest-gap-line"
            x1={x0}
            y1={yMid}
            x2={x1}
            y2={yMid}
            stroke="var(--ink-light)"
            strokeWidth={STROKE.annotation.width}
            markerStart="url(#arrowL)"
            markerEnd="url(#arrowR)"
          />,
        );
        const gapMm = (r1 - r0);
        annotationElements.push(
          <text
            key="nest-gap-label"
            x={(x0 + x1) / 2}
            y={yMid - 4}
            textAnchor="middle"
            fontFamily={FONT_FAMILY}
            fontSize={FONT_SIZE - 2}
            fill="var(--ink-light)"
          >
            {fmtDim(gapMm)} gap
          </text>,
        );
      }
    }
  }

  // 6. Foot geometry — structural weight
  renderFoot(assembly.footGeometry, tx, ty, structuralElements, constructionElements, fillElements);

  // 8. Lid — structural weight
  if (assembly.lidGeometry) {
    renderLid(assembly.lidGeometry, tx, ty, structuralElements);
  }

  // 9. Handle — structural weight
  if (assembly.handleGeometry) {
    renderHandle(assembly.handleGeometry, tx, ty, structuralElements);
  }

  // Spout — structural weight
  if (assembly.spoutGeometry) {
    renderSpout(assembly.spoutGeometry, tx, ty, structuralElements);
  }

  // Insight overlays — generic loop driven by the insights context.
  // Each enabled rule that produces overlays gets rendered here automatically.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { insights: insightData } = useInsights();
  for (const overlay of insightData.allOverlays) {
    const el = overlay.render(tx, ty);
    if (!el) continue;
    switch (overlay.strokeLevel) {
      case 'structural': structuralElements.push(el as React.ReactElement); break;
      case 'construction': constructionElements.push(el as React.ReactElement); break;
      case 'annotation': annotationElements.push(el as React.ReactElement); break;
    }
  }

  // Companion geometry — combined profiles
  if (assembly.companionGeometry) {
    renderCompanions(assembly.companionGeometry, tx, ty, outlineElements, structuralElements, constructionElements);
  }

  // Perforations — circles at wall centerline at structural weight
  if (perforations && assembly.profiles[0]) {
    const primary = assembly.profiles[0];
    const perfHoles = generatePerforations(primary.outerWall, perforations, wallThickness);
    // Show a representative cross-section view: circles along the right side wall
    const maxHolesInView = Math.min(perfHoles.length, 30);
    // Get unique y positions
    const uniqueYs = [...new Set(perfHoles.map((h) => h.y))].slice(0, maxHolesInView);
    for (let i = 0; i < uniqueYs.length; i++) {
      const hole = perfHoles.find((h) => h.y === uniqueYs[i]);
      if (!hole) continue;
      const cx = tx(hole.r);
      const cy = ty(hole.y);
      const r = (hole.diameterMm / 2) * (tx(1) - tx(0)); // scale to SVG units
      structuralElements.push(
        <circle
          key={`perf-${i}`}
          cx={cx}
          cy={cy}
          r={Math.max(r, 1.5)}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.structural.width}
        />,
      );
    }
  }

  // Shrinkage overlay — full green-size silhouette with before/after dimensions
  if (showShrinkage && shrinkage > 0 && assembly.profiles[0]) {
    const greenScale = 1 / (1 - shrinkage);
    const primary = assembly.profiles[0];
    const txGreen = (r: number) => tx(r * greenScale);
    const tyGreen = (h: number) => ty(h * greenScale);
    const shrinkStroke = { stroke: 'var(--ink-light)', strokeWidth: STROKE.construction.width, strokeDasharray: STROKE.construction.dash, fill: 'none' } as const;

    // Green-size outer wall
    if (primary.outerWall.length >= 2) {
      constructionElements.push(
        <path key="shrink-outer" d={catmullRomPath(primary.outerWall, txGreen, tyGreen)} {...shrinkStroke} />,
      );
    }

    // Green-size inner wall
    if (primary.innerWall.length >= 2) {
      constructionElements.push(
        <path key="shrink-inner" d={catmullRomPath(primary.innerWall, txGreen, tyGreen)} {...shrinkStroke} />,
      );
    }

    // Green-size floor line
    if (primary.floorLine.length >= 2) {
      constructionElements.push(
        <path key="shrink-floor" d={polylinePath(primary.floorLine, txGreen, tyGreen)} {...shrinkStroke} />,
      );
    }

    // Green-size foot
    const foot = assembly.footGeometry;
    if (foot.outerPath.length >= 2) {
      constructionElements.push(
        <path key="shrink-foot-o" d={polylinePath(foot.outerPath, txGreen, tyGreen)} {...shrinkStroke} />,
      );
    }
    if (foot.innerPath.length >= 2) {
      constructionElements.push(
        <path key="shrink-foot-i" d={polylinePath(foot.innerPath, txGreen, tyGreen)} {...shrinkStroke} />,
      );
    }

    // Before/after dimension annotations
    const rimPt = primary.outerWall[primary.outerWall.length - 1];
    const basePt = primary.outerWall[0];
    const firedRimDia = rimPt[0] * 2;
    const greenRimDia = firedRimDia * greenScale;
    const firedHeight = rimPt[1] - basePt[1];
    const greenHeight = firedHeight * greenScale;
    const firedBaseDia = basePt[0] * 2;
    const greenBaseDia = firedBaseDia * greenScale;

    const shrinkLabel = (key: string, x: number, y: number, fired: number, green: number, label: string) => (
      <text key={key} x={x} y={y} fontFamily={FONT_FAMILY} fontSize={FONT_SIZE - 1} fill="var(--ink-light)">
        {label}: {fmtDim(fired)} fired {'→'} {fmtDim(green)} throwing
      </text>
    );

    // Rim diameter — above the green rim
    annotationElements.push(
      shrinkLabel('shrink-rim', txGreen(rimPt[0]) + 6, tyGreen(rimPt[1]) - 8, firedRimDia, greenRimDia, 'Rim'),
    );

    // Height — to the right of the green silhouette
    const rightX = txGreen(rimPt[0]) + 6;
    const midY = (tyGreen(rimPt[1]) + tyGreen(basePt[1])) / 2;
    annotationElements.push(
      shrinkLabel('shrink-height', rightX, midY, firedHeight, greenHeight, 'H'),
    );

    // Base diameter — below the green base
    annotationElements.push(
      shrinkLabel('shrink-base', txGreen(basePt[0]) + 6, tyGreen(basePt[1]) + 12, firedBaseDia, greenBaseDia, 'Base'),
    );
  }

  // Dimensions — annotation weight (when showDims is true)
  if (showDims) {
    renderDimensions(
      assembly,
      wallThickness,
      rimLipHeight,
      tx,
      ty,
      annotationElements,
      fmtDim,
    );
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      xmlns="http://www.w3.org/2000/svg"
      x={x}
      y={y}
      className={className}
      role="img"
      aria-label="Pottery cross-section"
    >
      {/* Arrow markers for dimension lines */}
      <defs>
        <marker id="arrowL" markerWidth="6" markerHeight="4" refX="0" refY="2" orient="auto">
          <path d="M6,0 L0,2 L6,4" fill="none" stroke="var(--ink-light)" strokeWidth="0.5" />
        </marker>
        <marker id="arrowR" markerWidth="6" markerHeight="4" refX="6" refY="2" orient="auto">
          <path d="M0,0 L6,2 L0,4" fill="none" stroke="var(--ink-light)" strokeWidth="0.5" />
        </marker>
      </defs>

      {/* Fill layer (lowest — behind everything) */}
      {isSet && <g data-layer="fill">{fillElements}</g>}

      {/* Construction layer */}
      <g data-layer="construction">{constructionElements}</g>

      {/* Annotation layer */}
      {showDims && <g data-layer="annotation">{annotationElements}</g>}

      {/* Structural layer */}
      <g data-layer="structural">{structuralElements}</g>

      {/* Outline layer (highest) */}
      <g data-layer="outline">{outlineElements}</g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Foot rendering
// ---------------------------------------------------------------------------

function renderFoot(
  foot: FootGeometry,
  tx: (r: number) => number,
  ty: (h: number) => number,
  structural: React.ReactElement[],
  construction: React.ReactElement[],
  fill: React.ReactElement[],
): void {
  // Solid fill for the foot ring cross-section (clay body mass)
  if (foot.outerPath.length >= 2 && foot.innerPath.length >= 2) {
    const outerTop = foot.outerPath[0];
    const outerBottom = foot.outerPath[foot.outerPath.length - 1];
    const innerBottom = foot.innerPath[foot.innerPath.length - 1];
    const innerTop = foot.innerPath[0];
    // Closed path: outer top → outer bottom → inner bottom → inner top → close
    const outerD = polylinePath(foot.outerPath, tx, ty);
    const baseConnect = ` L${tx(innerBottom[0]).toFixed(1)} ${ty(innerBottom[1]).toFixed(1)}`;
    const innerReversed = [...foot.innerPath].reverse();
    const innerD = polylinePath(innerReversed, tx, ty).replace(/^M/, ' L');
    const topConnect = ` L${tx(outerTop[0]).toFixed(1)} ${ty(outerTop[1]).toFixed(1)}`;
    const fillPath = outerD + baseConnect + innerD + topConnect + ' Z';
    fill.push(
      <path
        key="foot-fill"
        d={fillPath}
        fill={INK}
        stroke="none"
      />,
    );
  }

  // Outer foot path — structural weight
  if (foot.outerPath.length >= 2) {
    const d = polylinePath(foot.outerPath, tx, ty);
    structural.push(
      <path
        key="foot-outer"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Inner foot path — structural weight
  if (foot.innerPath.length >= 2) {
    const d = polylinePath(foot.innerPath, tx, ty);
    structural.push(
      <path
        key="foot-inner"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Foot base line connecting outer to inner at the bottom
  if (foot.outerPath.length > 0 && foot.innerPath.length > 0) {
    const outerBottom = foot.outerPath[foot.outerPath.length - 1];
    const innerBottom = foot.innerPath[foot.innerPath.length - 1];
    structural.push(
      <line
        key="foot-base"
        x1={tx(outerBottom[0])}
        y1={ty(outerBottom[1])}
        x2={tx(innerBottom[0])}
        y2={ty(innerBottom[1])}
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );

    // Foot top connecting line (between foot ring walls at top)
    const outerTop = foot.outerPath[0];
    const innerTop = foot.innerPath[0];
    structural.push(
      <line
        key="foot-top"
        x1={tx(outerTop[0])}
        y1={ty(outerTop[1])}
        x2={tx(innerTop[0])}
        y2={ty(innerTop[1])}
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Hidden geometry — inner foot edges behind the foot ring body.
  // In the reference SVG, the inner wall of the foot ring (the
  // wall facing the center recess) continues behind the foot ring
  // body down to the table surface. Draw these as dashed construction lines.
  if (foot.innerPath.length >= 2 && foot.outerPath.length >= 2) {
    const innerTop = foot.innerPath[0];
    const outerBottom = foot.outerPath[foot.outerPath.length - 1];
    // Dashed vertical from foot ring floor level to table level
    construction.push(
      <line
        key="foot-hidden-inner"
        x1={tx(innerTop[0])}
        y1={ty(innerTop[1])}
        x2={tx(innerTop[0])}
        y2={ty(outerBottom[1])}
        stroke={INK}
        strokeWidth={STROKE.construction.width}
        strokeDasharray={STROKE.construction.dash}
      />,
    );
  }

  // Drain flange collar (pourover/dripper)
  if (foot.drainFlangePath && foot.drainFlangePath.length >= 2) {
    const d = polylinePath(foot.drainFlangePath, tx, ty);
    structural.push(
      <path
        key="foot-drain-flange"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Pedestal stem (Gap 1)
  if (foot.style === 'pedestal' && foot.pedestalPath) {
    const d = catmullRomPath(foot.pedestalPath, tx, ty);
    if (d) {
      structural.push(
        <path
          key="foot-pedestal"
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.structural.width}
        />,
      );
    }
  }

  // Pedestal base disc (Gap 1)
  if (foot.style === 'pedestal' && foot.basePath && foot.basePath.length >= 2) {
    const d = polylinePath(foot.basePath, tx, ty);
    structural.push(
      <path
        key="foot-pedestal-base"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }
}

// ---------------------------------------------------------------------------
// Lid rendering
// ---------------------------------------------------------------------------

function renderLid(
  lid: LidGeometry,
  tx: (r: number) => number,
  ty: (h: number) => number,
  structural: React.ReactElement[],
): void {
  // Outer lid surface — structural weight
  if (lid.outerPath.length >= 2) {
    const d = catmullRomPath(lid.outerPath, tx, ty);
    structural.push(
      <path
        key="lid-outer"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Inner lid surface — structural weight
  if (lid.innerPath.length >= 2) {
    const d = catmullRomPath(lid.innerPath, tx, ty);
    structural.push(
      <path
        key="lid-inner"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Knob — structural weight
  if (lid.knobPath.length >= 2) {
    const d = catmullRomPath(lid.knobPath, tx, ty);
    structural.push(
      <path
        key="lid-knob"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Knob inner path (loop hole) — structural weight
  if (lid.knobInnerPath && lid.knobInnerPath.length >= 2) {
    const d = catmullRomPath(lid.knobInnerPath, tx, ty);
    structural.push(
      <path
        key="lid-knob-inner"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Seat — structural weight
  if (lid.seatPath.length >= 2) {
    const d = polylinePath(lid.seatPath, tx, ty);
    structural.push(
      <path
        key="lid-seat"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Vent hole notch (Gap 5)
  if (lid.ventHolePath && lid.ventHolePath.length >= 2) {
    const d = polylinePath(lid.ventHolePath, tx, ty);
    structural.push(
      <path
        key="lid-vent"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Gallery rim modification — structural weight
  if (lid.rimModification?.galleryPath && lid.rimModification.galleryPath.length >= 2) {
    const d = polylinePath(lid.rimModification.galleryPath, tx, ty);
    structural.push(
      <path
        key="lid-gallery"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }
}

// ---------------------------------------------------------------------------
// Handle rendering
// ---------------------------------------------------------------------------

function renderHandle(
  handle: HandleGeometry,
  tx: (r: number) => number,
  ty: (h: number) => number,
  structural: React.ReactElement[],
): void {
  // Outer handle path — structural weight, smooth curves
  if (handle.outerPath.length >= 2) {
    const d = pointCatmullRomPath(handle.outerPath, tx, ty);
    structural.push(
      <path
        key="handle-outer"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Inner handle path — structural weight, smooth curves
  if (handle.innerPath.length >= 2) {
    const d = pointCatmullRomPath(handle.innerPath, tx, ty);
    structural.push(
      <path
        key="handle-inner"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  // Bilateral lug handles (Gap 3): mirror on left side
  if (handle.bilateral) {
    const mirrorTx = (r: number): number => tx(-r);

    if (handle.outerPath.length >= 2) {
      const d = pointCatmullRomPath(handle.outerPath, mirrorTx, ty);
      structural.push(
        <path
          key="handle-outer-mirror"
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.structural.width}
        />,
      );
    }

    if (handle.innerPath.length >= 2) {
      const d = pointCatmullRomPath(handle.innerPath, mirrorTx, ty);
      structural.push(
        <path
          key="handle-inner-mirror"
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.structural.width}
        />,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Spout rendering
// ---------------------------------------------------------------------------

function renderSpout(
  spout: SpoutGeometry,
  tx: (r: number) => number,
  ty: (h: number) => number,
  structural: React.ReactElement[],
): void {
  if (spout.outerPath.length >= 2) {
    const d = pointCatmullRomPath(spout.outerPath, tx, ty);
    structural.push(
      <path
        key="spout-outer"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }

  if (spout.innerPath.length >= 2) {
    const d = pointCatmullRomPath(spout.innerPath, tx, ty);
    structural.push(
      <path
        key="spout-inner"
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={STROKE.structural.width}
      />,
    );
  }
}

// ---------------------------------------------------------------------------
// Companion rendering
// ---------------------------------------------------------------------------

function renderCompanions(
  companions: CompanionGeometry[],
  tx: (r: number) => number,
  ty: (h: number) => number,
  outlineEl: React.ReactElement[],
  structuralEl: React.ReactElement[],
  constructionEl: React.ReactElement[],
): void {
  companions.forEach((cg, ci) => {
    const key = `companion-${ci}`;

    // Combined outer wall at outline weight
    if (cg.outerPath.length >= 2) {
      const d = catmullRomPath(cg.outerPath, tx, ty);
      outlineEl.push(
        <path
          key={`${key}-outer`}
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.outline.width}
        />,
      );
    }

    // Combined inner wall at structural weight
    if (cg.innerPath.length >= 2) {
      const d = catmullRomPath(cg.innerPath, tx, ty);
      structuralEl.push(
        <path
          key={`${key}-inner`}
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={STROKE.structural.width}
        />,
      );
    }

    // Join height indicator — construction weight dashed line
    const joinY = ty(cg.joinHeightMm);
    const maxR = cg.outerPath.length > 0 ? Math.max(...cg.outerPath.map((p) => p[0])) : 0;
    if (maxR > 0) {
      constructionEl.push(
        <line
          key={`${key}-join`}
          x1={tx(0)}
          y1={joinY}
          x2={tx(maxR)}
          y2={joinY}
          stroke={INK}
          strokeWidth={STROKE.construction.width}
          strokeDasharray={STROKE.construction.dash}
        />,
      );
    }
  });
}

// ---------------------------------------------------------------------------
// Dimension annotations (AutoCAD-style with oblique ticks + chain dims)
// ---------------------------------------------------------------------------

function renderDimensions(
  assembly: AssemblyResult,
  wallThickness: number,
  rimLipHeight: number,
  tx: (r: number) => number,
  ty: (h: number) => number,
  annotations: React.ReactElement[],
  fmtDim: (mm: number) => string,
): void {
  const primary = assembly.profiles[0];
  if (!primary) return;

  const outerTop = primary.outerWall[primary.outerWall.length - 1];
  const outerBottom = primary.outerWall[0];
  const foot = assembly.footGeometry;
  const hasFoot = foot.outerPath.length >= 2;

  const rimR = outerTop[0];
  const rimH = outerTop[1];
  const baseR = outerBottom[0];
  const baseH = outerBottom[1];

  // ---- Horizontal: Rim diameter (above vessel) ----
  {
    const dimY = ty(rimH + rimLipHeight + 5) - 8;
    annotations.push(
      ...dimHorizontal({
        x1: tx(0), x2: tx(rimR),
        y: dimY,
        featureY1: ty(rimH), featureY2: ty(rimH),
        label: `${fmtDim(rimR * 2)} rim`,
        key: 'dim-rim',
      }),
    );
  }

  // ---- Horizontal: Foot / base diameters (below vessel) ----
  if (hasFoot) {
    const footR = foot.outerPath[0][0];
    const footBottom = foot.outerPath[foot.outerPath.length - 1];
    const footBottomY = ty(footBottom[1]);

    // Foot outer diameter
    annotations.push(
      ...dimHorizontal({
        x1: tx(0), x2: tx(footR),
        y: footBottomY + 18,
        featureY1: footBottomY, featureY2: footBottomY,
        label: `${fmtDim(footR * 2)} foot`,
        key: 'dim-foot-d',
      }),
    );

    // Base diameter (only if different from foot)
    if (Math.abs(baseR - footR) > 2) {
      annotations.push(
        ...dimHorizontal({
          x1: tx(0), x2: tx(baseR),
          y: footBottomY + 34,
          featureY1: ty(baseH), featureY2: ty(baseH),
          label: `${fmtDim(baseR * 2)} base`,
          key: 'dim-base-d',
        }),
      );
    }
  } else {
    // Flat foot: just show base diameter
    annotations.push(
      ...dimHorizontal({
        x1: tx(0), x2: tx(baseR),
        y: ty(baseH) + 18,
        featureY1: ty(baseH), featureY2: ty(baseH),
        label: `${fmtDim(baseR * 2)} base`,
        key: 'dim-base-d',
      }),
    );
  }

  // ---- Vertical chain (right side): foot → floor → depth ----
  {
    const chainX = tx(rimR) + 25;
    const stops: ChainStop[] = [];
    const labels: string[] = [];

    // Rim (top of chain)
    stops.push({ y: ty(rimH), featureX: tx(rimR) });

    // Interior floor surface
    if (primary.floorLine.length >= 1) {
      const floorTopH = primary.floorLine[0][1];
      const innerDepth = rimH - floorTopH;
      stops.push({ y: ty(floorTopH), featureX: tx(primary.floorLine[0][0]) });
      labels.push(`${fmtDim(innerDepth)} depth`);
    }

    // Exterior floor (bottom of vessel wall)
    if (primary.floorLine.length >= 3) {
      const floorBottomH = primary.floorLine[2][1];
      const floorTopH = primary.floorLine[0][1];
      const floorT = floorTopH - floorBottomH;
      if (floorT > 0.5) {
        stops.push({ y: ty(floorBottomH), featureX: tx(outerBottom[0]) });
        labels.push(`${fmtDim(floorT)} floor`);
      }
    }

    // Foot height
    if (hasFoot) {
      const footTop = foot.outerPath[0];
      const footBottom = foot.outerPath[foot.outerPath.length - 1];
      const footH = footTop[1] - footBottom[1];
      if (footH > 0.5) {
        stops.push({ y: ty(footBottom[1]), featureX: tx(footTop[0]) });
        labels.push(`${fmtDim(footH)} foot`);
      }
    }

    if (stops.length >= 2) {
      annotations.push(
        ...dimVerticalChain({ stops, labels, x: chainX, key: 'dim-chain' }),
      );
    }
  }

  // ---- Wall thickness (leader at mid-height) ----
  {
    const midIdx = Math.floor(primary.outerWall.length / 2);
    const outerMid = primary.outerWall[midIdx];
    const innerMidPt = primary.innerWall[Math.min(midIdx, primary.innerWall.length - 1)];
    if (innerMidPt) {
      let minWt = Infinity;
      let maxWt = 0;
      const len = Math.min(primary.outerWall.length, primary.innerWall.length);
      for (let j = 0; j < len; j++) {
        const wt = primary.outerWall[j][0] - primary.innerWall[j][0];
        if (wt > 0) { minWt = Math.min(minWt, wt); maxWt = Math.max(maxWt, wt); }
      }
      const actualMidWt = outerMid[0] - innerMidPt[0];
      const isVariable = maxWt - minWt > 0.5;
      const wtLabel = isVariable
        ? `${fmtDim(minWt)}\u2013${fmtDim(maxWt)} wall`
        : `${fmtDim(actualMidWt)} wall`;

      const midX = (tx(innerMidPt[0]) + tx(outerMid[0])) / 2;
      const midY = ty(outerMid[1]);
      annotations.push(
        ...dimLeader({
          fromX: midX, fromY: midY,
          toX: tx(outerMid[0]) + 12, toY: midY,
          label: wtLabel,
          key: 'dim-wt',
        }),
      );
    }
  }

  // ---- Belly (widest point, if different from rim) ----
  {
    let bellyR = 0;
    let bellyH = 0;
    for (const [r, h] of primary.outerWall) {
      if (r > bellyR) { bellyR = r; bellyH = h; }
    }
    if (bellyR - rimR > 3) {
      annotations.push(
        ...dimLeader({
          fromX: tx(bellyR), fromY: ty(bellyH),
          toX: tx(bellyR) + 15, toY: ty(bellyH) - 10,
          label: `${fmtDim(bellyR * 2)} belly`,
          key: 'dim-belly',
        }),
      );
    }
  }
}

export default CrossSection;
