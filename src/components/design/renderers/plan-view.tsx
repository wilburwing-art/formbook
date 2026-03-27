'use client';

import { useMemo } from 'react';
import type { AssemblyResult, PotteryDesign } from '@/lib/geometry/types';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface PlanViewProps {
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
const FONT_FAMILY = "'IBM Plex Mono', monospace";
const FONT_SIZE = 11;
const PADDING = 60;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PlanView({
  assembly,
  design,
  formatDim,
  width = 600,
  height = 600,
  className,
}: PlanViewProps) {
  const fmt = formatDim ?? ((mm: number) => `${mm.toFixed(1)}mm`);

  const rendering = useMemo(() => {
    const primary = assembly.profiles[0];
    if (!primary) return null;

    const outerWall = primary.outerWall;
    const innerWall = primary.innerWall;
    if (outerWall.length < 2) return null;

    // Rim radius = outermost point at the top of the wall
    const rimOuterR = outerWall[outerWall.length - 1][0];
    const rimInnerR = innerWall.length > 0 ? innerWall[innerWall.length - 1][0] : rimOuterR - design.vessel.wallThicknessMm;

    // Floor radius = innermost radius at the bottom of the inner wall
    const floorR = innerWall.length > 0 ? innerWall[0][0] : outerWall[0][0] - design.vessel.wallThicknessMm;

    // Foot radius
    const footR = assembly.footGeometry.outerPath.length > 0
      ? Math.max(...assembly.footGeometry.outerPath.map(([r]) => r))
      : outerWall[0][0];

    // Compute maximum extent for scaling
    let maxExtent = rimOuterR;

    // Handle projection
    const handle = assembly.handleGeometry;
    if (handle) {
      const handleExtent = rimOuterR + handle.projectionMm;
      maxExtent = Math.max(maxExtent, handleExtent);
    }

    // Spout projection
    const spout = assembly.spoutGeometry;
    if (spout && spout.outerPath.length > 0) {
      const spoutExtent = Math.max(...spout.outerPath.map((p) => Math.sqrt(p.x * p.x + p.y * p.y)));
      maxExtent = Math.max(maxExtent, spoutExtent);
    }

    // Lid
    const lid = assembly.lidGeometry;
    let lidR = 0;
    let knobR = 0;
    if (lid) {
      lidR = lid.outerPath.length > 0 ? Math.max(...lid.outerPath.map(([r]) => r)) : 0;
      knobR = lid.knobPath.length > 0 ? Math.max(...lid.knobPath.map(([r]) => r)) : 0;
    }

    // Scale to fit viewport
    const drawSize = Math.min(width - PADDING * 2, height - PADDING * 2);
    const scale = drawSize / (maxExtent * 2.2);
    const cx = width / 2;
    const cy = height / 2;

    const elements: React.ReactElement[] = [];

    // --- Construction: crosshairs ---
    elements.push(
      <line key="ch-h" x1={PADDING} y1={cy} x2={width - PADDING} y2={cy}
        stroke={INK_LIGHT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
      <line key="ch-v" x1={cx} y1={PADDING} x2={cx} y2={height - PADDING}
        stroke={INK_LIGHT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
    );

    // --- Foot ring (construction weight, dashed) ---
    if (footR > 0) {
      elements.push(
        <circle key="foot" cx={cx} cy={cy} r={footR * scale}
          fill="none" stroke={INK_LIGHT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
      );
    }

    // --- Floor circle (structural) ---
    if (floorR > 0) {
      elements.push(
        <circle key="floor" cx={cx} cy={cy} r={floorR * scale}
          fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
    }

    // --- Inner rim circle (structural) ---
    if (rimInnerR > 0) {
      elements.push(
        <circle key="rim-inner" cx={cx} cy={cy} r={rimInnerR * scale}
          fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
    }

    // --- Outer rim circle (outline — primary) ---
    elements.push(
      <circle key="rim-outer" cx={cx} cy={cy} r={rimOuterR * scale}
        fill="none" stroke={INK} strokeWidth={STROKE.outline.width} />,
    );

    // --- Lid (if present) ---
    if (lid && lidR > 0) {
      elements.push(
        <circle key="lid-rim" cx={cx} cy={cy} r={lidR * scale}
          fill="none" stroke={INK} strokeWidth={STROKE.structural.width} strokeDasharray="6 3" />,
      );
    }
    if (lid && knobR > 0) {
      elements.push(
        <circle key="lid-knob" cx={cx} cy={cy} r={knobR * scale}
          fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
    }

    // --- Handle projection (right side by default) ---
    if (handle) {
      const wallR = rimOuterR * scale;
      const proj = handle.projectionMm * scale;
      const handleW = design.vessel.wallThicknessMm * 2 * scale;
      // Draw as a rounded rectangle extending from the rim
      elements.push(
        <rect key="handle-r"
          x={cx + wallR} y={cy - handleW / 2}
          width={proj} height={handleW}
          rx={handleW / 4}
          fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
      if (handle.bilateral) {
        elements.push(
          <rect key="handle-l"
            x={cx - wallR - proj} y={cy - handleW / 2}
            width={proj} height={handleW}
            rx={handleW / 4}
            fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />,
        );
      }
    }

    // --- Spout projection (top, angled) ---
    if (spout && spout.outerPath.length > 0) {
      const angleRad = (spout.angleDeg * Math.PI) / 180;
      // Approximate spout as a tapered line from the rim
      const spoutLen = Math.max(...spout.outerPath.map((p) => p.x)) * scale;
      const tipX = cx + Math.cos(-Math.PI / 2 + angleRad) * (rimOuterR * scale + spoutLen);
      const tipY = cy + Math.sin(-Math.PI / 2 + angleRad) * (rimOuterR * scale + spoutLen);
      const baseX = cx + Math.cos(-Math.PI / 2 + angleRad) * (rimOuterR * scale);
      const baseY = cy + Math.sin(-Math.PI / 2 + angleRad) * (rimOuterR * scale);
      const perpX = Math.cos(-Math.PI / 2 + angleRad + Math.PI / 2);
      const perpY = Math.sin(-Math.PI / 2 + angleRad + Math.PI / 2);
      const baseW = design.vessel.wallThicknessMm * 1.5 * scale;
      const tipW = design.vessel.wallThicknessMm * 0.8 * scale;
      const d = [
        `M${(baseX + perpX * baseW).toFixed(1)} ${(baseY + perpY * baseW).toFixed(1)}`,
        `L${(tipX + perpX * tipW).toFixed(1)} ${(tipY + perpY * tipW).toFixed(1)}`,
        `L${(tipX - perpX * tipW).toFixed(1)} ${(tipY - perpY * tipW).toFixed(1)}`,
        `L${(baseX - perpX * baseW).toFixed(1)} ${(baseY - perpY * baseW).toFixed(1)}`,
        'Z',
      ].join(' ');
      elements.push(
        <path key="spout" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
    }

    // --- Dimension annotations ---
    // Rim diameter
    const dimY = cy + rimOuterR * scale + 24;
    elements.push(
      <line key="dim-line" x1={cx - rimOuterR * scale} y1={dimY} x2={cx + rimOuterR * scale} y2={dimY}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <line key="dim-tick-l" x1={cx - rimOuterR * scale} y1={dimY - 4} x2={cx - rimOuterR * scale} y2={dimY + 4}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <line key="dim-tick-r" x1={cx + rimOuterR * scale} y1={dimY - 4} x2={cx + rimOuterR * scale} y2={dimY + 4}
        stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} />,
      <text key="dim-label" x={cx} y={dimY + 14}
        fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} textAnchor="middle">
        {fmt(rimOuterR * 2)} rim dia
      </text>,
    );

    // View label
    elements.push(
      <text key="label" x={width / 2} y={20} textAnchor="middle"
        fill={INK_LIGHT} fontSize={10} fontFamily={FONT_FAMILY} fontWeight={400} letterSpacing="0.05em">
        PLAN VIEW
      </text>,
    );

    return elements;
  }, [assembly, design.vessel.wallThicknessMm, width, height, fmt]);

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
