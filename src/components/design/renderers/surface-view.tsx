'use client';

import { useMemo } from 'react';
import type { AssemblyResult, PotteryDesign } from '@/lib/geometry/types';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface SurfaceViewProps {
  assembly: AssemblyResult;
  design: PotteryDesign;
  formatDim?: (mm: number) => string;
  width?: number;
  height?: number;
  className?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STROKE = {
  outline: { width: 2.0 },
  structural: { width: 1.0 },
  construction: { width: 0.4, dash: '4 4' },
  annotation: { width: 0.3 },
} as const;

const INK = 'var(--ink)';
const INK_LIGHT = 'var(--ink-light)';
const INK_FAINT = 'var(--ink-faint)';
const FONT_FAMILY = "'IBM Plex Mono', monospace";
const FONT_SIZE = 11;
const PADDING = 60;

/** Number of horizontal grid divisions (angular intervals around the vessel) */
const ANGULAR_DIVS = 12;
/** Number of vertical grid divisions */
const HEIGHT_DIVS = 8;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SurfaceView({
  assembly,
  design,
  formatDim,
  width = 600,
  height = 600,
  className,
}: SurfaceViewProps) {
  const fmt = formatDim ?? ((mm: number) => `${mm.toFixed(1)}mm`);

  const rendering = useMemo(() => {
    const primary = assembly.profiles[0];
    if (!primary) return null;

    const outerWall = primary.outerWall;
    if (outerWall.length < 2) return null;

    // Sample the outer wall: at each height, compute circumference = 2π × radius
    const minH = outerWall[0][1];
    const maxH = outerWall[outerWall.length - 1][1];
    const vesselH = maxH - minH;
    if (vesselH <= 0) return null;

    // Build developed surface edge points: [halfCircumference, heightFromBase]
    // We store half-circumference because the shape is rendered centered
    const rightEdge: [number, number][] = [];
    const leftEdge: [number, number][] = [];

    let maxHalfCirc = 0;
    for (const [r, h] of outerWall) {
      const halfCirc = Math.PI * r;
      maxHalfCirc = Math.max(maxHalfCirc, halfCirc);
      const relH = h - minH;
      rightEdge.push([halfCirc, relH]);
      leftEdge.push([-halfCirc, relH]);
    }

    // Scale to fit viewport
    const drawW = width - PADDING * 2;
    const drawH = height - PADDING * 2;
    const scaleX = drawW / (maxHalfCirc * 2);
    const scaleY = drawH / vesselH;
    const scale = Math.min(scaleX, scaleY) * 0.9;

    const cx = width / 2;
    const topY = PADDING + (drawH - vesselH * scale) / 2;

    // Transform: mm coords → SVG coords
    const tx = (x: number) => cx + x * scale;
    const ty = (h: number) => topY + (vesselH - h) * scale; // flip: base at bottom

    const elements: React.ReactElement[] = [];

    // --- Developed surface outline ---
    // Right edge (bottom to top)
    const rightPath = rightEdge.map(([x, h], i) =>
      `${i === 0 ? 'M' : 'L'}${tx(x).toFixed(1)} ${ty(h).toFixed(1)}`
    ).join(' ');

    // Left edge (top to bottom, reversed)
    const leftPath = [...leftEdge].reverse().map(([x, h], i) =>
      `${i === 0 ? 'L' : 'L'}${tx(x).toFixed(1)} ${ty(h).toFixed(1)}`
    ).join(' ');

    const outlinePath = `${rightPath} ${leftPath} Z`;
    elements.push(
      <path key="outline" d={outlinePath} fill="none" stroke={INK} strokeWidth={STROKE.outline.width} />,
    );

    // --- Centerline (vertical) ---
    elements.push(
      <line key="center" x1={cx} y1={ty(0)} x2={cx} y2={ty(vesselH)}
        stroke={INK_LIGHT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
    );

    // --- Grid overlay ---
    // Interpolate radius at a given relative height
    const radiusAtHeight = (relH: number): number => {
      const absH = relH + minH;
      for (let i = 1; i < outerWall.length; i++) {
        const [r0, h0] = outerWall[i - 1];
        const [r1, h1] = outerWall[i];
        if (absH >= h0 && absH <= h1) {
          const t = h1 === h0 ? 0.5 : (absH - h0) / (h1 - h0);
          return r0 + (r1 - r0) * t;
        }
      }
      return outerWall[outerWall.length - 1][0];
    };

    // Horizontal grid lines (at fixed height intervals)
    for (let i = 1; i < HEIGHT_DIVS; i++) {
      const relH = (vesselH * i) / HEIGHT_DIVS;
      const r = radiusAtHeight(relH);
      const halfCirc = Math.PI * r;
      elements.push(
        <line key={`hg-${i}`}
          x1={tx(-halfCirc)} y1={ty(relH)}
          x2={tx(halfCirc)} y2={ty(relH)}
          stroke={INK_FAINT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
      );
    }

    // Vertical grid lines (at angular intervals)
    for (let i = 1; i < ANGULAR_DIVS; i++) {
      const frac = i / ANGULAR_DIVS;
      // Each vertical grid line traces from base to rim at a fixed angular fraction
      const pts: string[] = [];
      for (const [r, h] of outerWall) {
        const halfCirc = Math.PI * r;
        const x = -halfCirc + frac * (2 * halfCirc);
        const relH = h - minH;
        pts.push(`${pts.length === 0 ? 'M' : 'L'}${tx(x).toFixed(1)} ${ty(relH).toFixed(1)}`);
      }
      elements.push(
        <path key={`vg-${i}`} d={pts.join(' ')}
          fill="none" stroke={INK_FAINT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
      );
    }

    // --- Annotations ---
    // Rim circumference
    const rimR = outerWall[outerWall.length - 1][0];
    const rimCirc = 2 * Math.PI * rimR;
    const rimHalfCirc = Math.PI * rimR;
    elements.push(
      <line key="dim-top"
        x1={tx(-rimHalfCirc)} y1={ty(vesselH) - 14}
        x2={tx(rimHalfCirc)} y2={ty(vesselH) - 14}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <line key="dim-top-tl" x1={tx(-rimHalfCirc)} y1={ty(vesselH) - 18} x2={tx(-rimHalfCirc)} y2={ty(vesselH) - 10}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <line key="dim-top-tr" x1={tx(rimHalfCirc)} y1={ty(vesselH) - 18} x2={tx(rimHalfCirc)} y2={ty(vesselH) - 10}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <text key="dim-top-label" x={cx} y={ty(vesselH) - 20}
        fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} textAnchor="middle">
        {fmt(rimCirc)} circ
      </text>,
    );

    // Base circumference
    const baseR = outerWall[0][0];
    const baseCirc = 2 * Math.PI * baseR;
    const baseHalfCirc = Math.PI * baseR;
    elements.push(
      <line key="dim-bot"
        x1={tx(-baseHalfCirc)} y1={ty(0) + 14}
        x2={tx(baseHalfCirc)} y2={ty(0) + 14}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <line key="dim-bot-tl" x1={tx(-baseHalfCirc)} y1={ty(0) + 10} x2={tx(-baseHalfCirc)} y2={ty(0) + 18}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <line key="dim-bot-tr" x1={tx(baseHalfCirc)} y1={ty(0) + 10} x2={tx(baseHalfCirc)} y2={ty(0) + 18}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <text key="dim-bot-label" x={cx} y={ty(0) + 28}
        fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} textAnchor="middle">
        {fmt(baseCirc)} circ
      </text>,
    );

    // Height annotation (right side)
    const rightX = tx(maxHalfCirc) + 14;
    elements.push(
      <line key="dim-h" x1={rightX} y1={ty(0)} x2={rightX} y2={ty(vesselH)}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <line key="dim-h-tb" x1={rightX - 4} y1={ty(0)} x2={rightX + 4} y2={ty(0)}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <line key="dim-h-tt" x1={rightX - 4} y1={ty(vesselH)} x2={rightX + 4} y2={ty(vesselH)}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <text key="dim-h-label" x={rightX + 4} y={ty(vesselH / 2)}
        fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} dominantBaseline="middle"
        transform={`rotate(-90 ${rightX + 4} ${ty(vesselH / 2)})`} textAnchor="middle">
        {fmt(vesselH)} h
      </text>,
    );

    // View label
    elements.push(
      <text key="label" x={width / 2} y={20} textAnchor="middle"
        fill={INK_LIGHT} fontSize={10} fontFamily={FONT_FAMILY} fontWeight={400} letterSpacing="0.05em">
        SURFACE DEVELOPMENT
      </text>,
    );

    return elements;
  }, [assembly, width, height, fmt]);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      style={{ fontFamily: FONT_FAMILY }}
    >
      {rendering}
    </svg>
  );
}
