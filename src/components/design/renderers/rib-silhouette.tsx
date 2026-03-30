'use client';

import { useMemo } from 'react';
import type { ProfilePoint } from '@/lib/geometry/types';
import {
  generateRibPolygon,
  type RibBowlGeometry,
  type RibDesignParams,
} from '@/lib/export/rib-tool';

interface RibSilhouetteProps {
  outerWall: ProfilePoint[];
  innerWall: ProfilePoint[];
  footHeight: number;
  floorThickness: number;
  footOuterRadius: number;
  rimDiameter: number;
  wallThickness: number;
  formName: string;
  showDims?: boolean;
  formatDim?: (mm: number) => string;
  width?: number;
  height?: number;
  className?: string;
}

/** Default gap between the outer wall and the rib edge, in mm. Matches throwform default (2 inches). */
const RIB_GAP = 50.8;

/** Padding inside the SVG viewport, in SVG units. */
const PADDING = 16;

/** Registration mark arm length, in SVG units. */
const REG_MARK_SIZE = 4;

/** Space reserved below the rib for the form name label, in SVG units. */
const LABEL_RESERVE = 20;

interface RibLayout {
  pathD: string;
  holeCx: number;
  holeCy: number;
  holeR: number;
  regX: number;
  regY: number;
  textX: number;
  textY: number;
  /** Raw rib width in mm. */
  ribWidthMm: number;
  /** Raw rib height in mm. */
  ribHeightMm: number;
  /** SVG coordinates of the bounding box corners (after transform). */
  bbox: { left: number; right: number; top: number; bottom: number };
}

const INK_LIGHT = 'var(--ink-light)';
const FONT_FAMILY = "'IBM Plex Mono', monospace";
const FONT_SIZE = 11;

export function RibSilhouette({
  outerWall,
  innerWall,
  footHeight,
  floorThickness,
  footOuterRadius,
  rimDiameter,
  wallThickness,
  formName,
  showDims = false,
  formatDim,
  width = 200,
  height = 200,
  className,
}: RibSilhouetteProps) {
  const fmt = formatDim ?? ((mm: number) => `${mm.toFixed(1)}mm`);
  const layout = useMemo<RibLayout>(() => {
    const bowl: RibBowlGeometry = {
      footH: footHeight,
      floorT: floorThickness,
      inner: innerWall,
      outer: outerWall,
      footOuter: footOuterRadius,
      rim: rimDiameter,
    };

    const params: RibDesignParams = {
      name: formName,
      wallThickness,
    };

    const rib = generateRibPolygon(bowl, params, RIB_GAP);
    const { points, hole, minX, maxX, minY, maxY } = rib;

    // Content dimensions in mm
    const contentW = maxX - minX;
    const contentH = maxY - minY;

    // Uniform scale to fit content + label into viewport with padding
    const availW = width - PADDING * 2;
    const availH = height - PADDING * 2 - LABEL_RESERVE;
    const scale = Math.min(availW / contentW, availH / contentH);

    // Scaled content size
    const scaledW = contentW * scale;
    const scaledH = contentH * scale;

    // Center horizontally, top-align vertically within the padded area
    const offsetX = (width - scaledW) / 2;
    const offsetY = PADDING;

    // Transform a polygon coordinate (mm, Y-up) to SVG (px, Y-down)
    const toSvg = (px: number, py: number): [number, number] => [
      (px - minX) * scale + offsetX,
      (maxY - py) * scale + offsetY,
    ];

    // Build closed path
    const d =
      points
        .map(([px, py], i) => {
          const [sx, sy] = toSvg(px, py);
          return `${i === 0 ? 'M' : 'L'}${sx.toFixed(2)},${sy.toFixed(2)}`;
        })
        .join(' ') + ' Z';

    // Hole in SVG coords
    const [hcx, hcy] = toSvg(hole.cx, hole.cy);

    // Registration mark at center-top of the rib
    const [rx, ry] = toSvg((minX + maxX) / 2, maxY);

    // Label centered below the rib
    const labelX = width / 2;
    const labelY = offsetY + scaledH + LABEL_RESERVE * 0.7;

    // Bounding box in SVG coordinates for dimension lines
    const [bboxLeft, bboxTop] = toSvg(minX, maxY);
    const [bboxRight, bboxBottom] = toSvg(maxX, minY);

    return {
      pathD: d,
      holeCx: hcx,
      holeCy: hcy,
      holeR: hole.r * scale,
      regX: rx,
      regY: ry,
      textX: labelX,
      textY: labelY,
      ribWidthMm: contentW,
      ribHeightMm: contentH,
      bbox: { left: bboxLeft, right: bboxRight, top: bboxTop, bottom: bboxBottom },
    };
  }, [
    outerWall,
    innerWall,
    footHeight,
    floorThickness,
    footOuterRadius,
    rimDiameter,
    wallThickness,
    formName,
    width,
    height,
  ]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
    >
      {/* Rib outline — outline weight, no fill */}
      <path
        d={layout.pathD}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={2.0}
        strokeLinejoin="round"
      />

      {/* Hanging hole — structural weight */}
      <circle
        cx={layout.holeCx}
        cy={layout.holeCy}
        r={layout.holeR}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.0}
      />

      {/* Registration mark (+) at center-top */}
      <line
        x1={layout.regX - REG_MARK_SIZE}
        y1={layout.regY}
        x2={layout.regX + REG_MARK_SIZE}
        y2={layout.regY}
        stroke="var(--ink)"
        strokeWidth={0.4}
      />
      <line
        x1={layout.regX}
        y1={layout.regY - REG_MARK_SIZE}
        x2={layout.regX}
        y2={layout.regY + REG_MARK_SIZE}
        stroke="var(--ink)"
        strokeWidth={0.4}
      />

      {/* Form name — annotation weight */}
      <text
        x={layout.textX}
        y={layout.textY}
        textAnchor="middle"
        fontFamily="'IBM Plex Mono', monospace"
        fontSize={8}
        fontWeight={400}
        fill="var(--ink)"
        stroke="none"
      >
        {formName}
      </text>

      {/* Dimension annotations */}
      {showDims && (
        <>
          {/* Width — horizontal line below the rib */}
          <line
            x1={layout.bbox.left} y1={layout.bbox.bottom + 10}
            x2={layout.bbox.right} y2={layout.bbox.bottom + 10}
            stroke={INK_LIGHT} strokeWidth={0.3}
          />
          <text
            x={(layout.bbox.left + layout.bbox.right) / 2}
            y={layout.bbox.bottom + 22}
            textAnchor="middle"
            fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY}
          >
            {fmt(layout.ribWidthMm)}
          </text>

          {/* Height — vertical line to the right of the rib */}
          <line
            x1={layout.bbox.right + 10} y1={layout.bbox.top}
            x2={layout.bbox.right + 10} y2={layout.bbox.bottom}
            stroke={INK_LIGHT} strokeWidth={0.3}
          />
          <text
            x={layout.bbox.right + 14}
            y={(layout.bbox.top + layout.bbox.bottom) / 2}
            dominantBaseline="middle"
            fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY}
          >
            {fmt(layout.ribHeightMm)}
          </text>
        </>
      )}
    </svg>
  );
}
