'use client';

import { useMemo } from 'react';
import type {
  AssemblyResult,
  ProfilePoint,
  IsoParams,
  IsoGeometry,
  IsoEllipse,
} from '@/lib/geometry/types';
import { projectIsometric, type IsoVesselData } from '@/lib/geometry/isometric';
import { resolveCssVars } from '@/lib/export/svg';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface IsometricViewProps {
  assembly: AssemblyResult;
  profile: ProfilePoint[];
  wallThickness: number;
  showLid?: boolean;
  exploded?: boolean;
  showShrinkage?: boolean;
  shrinkage?: number;
  inlineStyles?: boolean;
  perforations?: import('@/lib/geometry/types').PerforationConfig;
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  className?: string;
}

// ---------------------------------------------------------------------------
// Scale calculation
// ---------------------------------------------------------------------------

/**
 * Compute a scale factor (mm -> SVG px) that fits the profile within the
 * viewport with padding on all sides. Uses the profile's bounding box in mm
 * and the isometric angle to estimate the projected footprint.
 */
function computeScale(
  profile: ProfilePoint[],
  width: number,
  height: number,
  angleDeg: number,
  extraPoints?: ProfilePoint[],
): number {
  if (profile.length === 0) return 1;

  const radians = (angleDeg * Math.PI) / 180;
  const cosA = Math.cos(radians);
  const sinA = Math.sin(radians);

  // Find bounding radius and total height in mm
  let maxR = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [r, y] of profile) {
    if (r > maxR) maxR = r;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (extraPoints) {
    for (const [r, y] of extraPoints) {
      if (r > maxR) maxR = r;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const totalHeightMm = maxY - minY;
  if (totalHeightMm <= 0 && maxR <= 0) return 1;

  // In isometric projection the horizontal extent is 2 * maxR * cos(angle)
  // and the vertical extent is totalHeight + maxR * sin(angle) (top ellipse
  // extends below the rim by r * sin(angle)).
  const projectedWidth = 2 * maxR * cosA;
  const projectedHeight = totalHeightMm + 2 * maxR * sinA;

  // Padding: 15% on each side
  const padFraction = 0.15;
  const availW = width * (1 - 2 * padFraction);
  const availH = height * (1 - 2 * padFraction);

  const scaleByW = projectedWidth > 0 ? availW / projectedWidth : Infinity;
  const scaleByH = projectedHeight > 0 ? availH / projectedHeight : Infinity;

  return Math.min(scaleByW, scaleByH);
}

// ---------------------------------------------------------------------------
// Stroke config per level
// ---------------------------------------------------------------------------

interface StrokeStyle {
  strokeWidth: string;
  strokeDasharray?: string;
}

const STROKE_OUTLINE: StrokeStyle = { strokeWidth: '2.0' };
const STROKE_STRUCTURAL: StrokeStyle = { strokeWidth: '1.0' };
const STROKE_CONSTRUCTION: StrokeStyle = {
  strokeWidth: '0.4',
  strokeDasharray: '4 4',
};

function strokeStyleForLevel(level: IsoEllipse['strokeLevel']): StrokeStyle {
  switch (level) {
    case 'outline':
      return STROKE_OUTLINE;
    case 'structural':
      return STROKE_STRUCTURAL;
    case 'construction':
      return STROKE_CONSTRUCTION;
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function IsometricView({
  assembly,
  profile,
  wallThickness,
  showLid,
  exploded = false,
  showShrinkage = false,
  shrinkage = 0,
  inlineStyles = false,
  perforations,
  width = 400,
  height = 400,
  x,
  y,
  className,
}: IsometricViewProps) {
  const resolvedShowLid = showLid ?? assembly.lidGeometry !== undefined;

  const geometry = useMemo<IsoGeometry>(() => {
    const angleDeg = 30;
    const lidLift = exploded ? 25 : 10;
    const footDrop = exploded ? 15 : 0;
    const handleShift = exploded ? 15 : 0;
    const spoutShift = exploded ? 15 : 0;

    // Include lid and foot/pedestal geometry in the scale calculation
    // so nothing gets clipped outside the viewport.
    const allExtra: ProfilePoint[] = [];
    if (resolvedShowLid && assembly.lidGeometry) {
      const lid = assembly.lidGeometry;
      allExtra.push(
        ...lid.outerPath.map(([r, y]): ProfilePoint => [r, y + lidLift]),
        ...lid.knobPath.map(([r, y]): ProfilePoint => [r, y + lidLift]),
      );
    }
    const foot = assembly.footGeometry;
    allExtra.push(
      ...foot.outerPath.map(([r, h]): ProfilePoint => [r, h - footDrop]),
      ...foot.innerPath.map(([r, h]): ProfilePoint => [r, h - footDrop]),
    );
    if (foot.pedestalPath) allExtra.push(...foot.pedestalPath.map(([r, h]): ProfilePoint => [r, h - footDrop]));
    if (foot.basePath) allExtra.push(...foot.basePath.map(([r, h]): ProfilePoint => [r, h - footDrop]));
    if (assembly.handleGeometry) {
      allExtra.push(...assembly.handleGeometry.outerPath.map((p): ProfilePoint => [p.x + handleShift, p.y]));
    }
    if (assembly.spoutGeometry) {
      allExtra.push(...assembly.spoutGeometry.outerPath.map((p): ProfilePoint => [p.x + spoutShift, p.y]));
    }
    const extraPoints = allExtra.length > 0 ? allExtra : undefined;
    const scale = computeScale(profile, width, height, angleDeg, extraPoints);
    const cx = width / 2;
    const cy = height * 0.65;

    const isoParams: IsoParams = {
      angleDeg,
      cx,
      cy,
      scale,
      showLid: resolvedShowLid && assembly.lidGeometry !== undefined,
      lidLiftMm: lidLift,
      footDropMm: footDrop,
      handleShiftMm: handleShift,
      spoutShiftMm: spoutShift,
    };

    const vesselData: IsoVesselData = {
      wallThickness,
      footGeometry: assembly.footGeometry,
      lidGeometry: assembly.lidGeometry,
      handleGeometry: assembly.handleGeometry,
      spoutGeometry: assembly.spoutGeometry,
      companionGeometry: assembly.companionGeometry,
      perforations,
    };

    return projectIsometric(profile, isoParams, vesselData);
  }, [profile, wallThickness, assembly, resolvedShowLid, exploded, width, height]);

  // Collect all ellipses that exist
  const ellipses: IsoEllipse[] = useMemo(() => {
    const result: IsoEllipse[] = [];
    result.push(geometry.topEllipse);
    if (geometry.innerEllipse) result.push(geometry.innerEllipse);
    if (geometry.footEllipse) result.push(geometry.footEllipse);
    if (geometry.lidEllipse) result.push(geometry.lidEllipse);
    return result;
  }, [geometry]);

  // Build the SVG content. When inlineStyles is true we serialize to string
  // and resolve CSS vars; otherwise we render JSX directly.
  const svgContent = (
    <>
      {/* Fill regions — lowest layer (underside shadow, foot ring mass) */}
      {geometry.fill.map((path) => (
        <path
          key={path.label}
          d={path.d}
          fill="var(--ink)"
          stroke="none"
          opacity="0.12"
        />
      ))}

      {/* Construction paths — lowest visual priority, rendered first (behind) */}
      {geometry.construction.map((path) => (
        <path
          key={path.label}
          d={path.d}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="0.4"
          strokeDasharray="4 4"
        />
      ))}

      {/* Structural paths */}
      {geometry.structural.map((path) => (
        <path
          key={path.label}
          d={path.d}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1.0"
        />
      ))}

      {/* Outline paths — highest visual priority, rendered last (on top) */}
      {geometry.outline.map((path) => (
        <path
          key={path.label}
          d={path.d}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2.0"
        />
      ))}

      {/* Ellipses — rendered with stroke weight matching their strokeLevel */}
      {ellipses.map((ellipse, i) => {
        const style = strokeStyleForLevel(ellipse.strokeLevel);
        return (
          <ellipse
            key={`ellipse-${i}`}
            cx={ellipse.cx}
            cy={ellipse.cy}
            rx={ellipse.rx}
            ry={ellipse.ry}
            fill="none"
            stroke="var(--ink)"
            strokeWidth={style.strokeWidth}
            strokeDasharray={style.strokeDasharray}
          />
        );
      })}

      {/* Shrinkage ghost ellipses — green-size rim and base */}
      {showShrinkage && shrinkage > 0 && (() => {
        const gs = 1 / (1 - shrinkage);
        const greenEllipses: IsoEllipse[] = [geometry.topEllipse];
        if (geometry.footEllipse) greenEllipses.push(geometry.footEllipse);
        return greenEllipses.map((e, i) => (
          <ellipse
            key={`shrink-ellipse-${i}`}
            cx={e.cx}
            cy={e.cy}
            rx={e.rx * gs}
            ry={e.ry * gs}
            fill="none"
            stroke="var(--ink-light)"
            strokeWidth="0.4"
            strokeDasharray="4 4"
          />
        ));
      })()}
    </>
  );

  if (inlineStyles) {
    return (
      <InlinedSvg
        width={width}
        height={height}
        className={className}
        geometry={geometry}
        ellipses={ellipses}
      />
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      x={x}
      y={y}
      className={className}
      style={{ background: 'transparent' }}
    >
      {svgContent}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Inlined SVG variant — resolves CSS vars for export
// ---------------------------------------------------------------------------

interface InlinedSvgProps {
  width: number;
  height: number;
  className?: string;
  geometry: IsoGeometry;
  ellipses: IsoEllipse[];
}

/**
 * Renders the isometric SVG as a string, resolves CSS vars via resolveCssVars,
 * then injects the result via dangerouslySetInnerHTML. Used for export paths
 * where the SVG must be fully self-contained.
 */
function InlinedSvg({ width, height, className, geometry, ellipses }: InlinedSvgProps) {
  const resolvedSvg = useMemo(() => {
    const parts: string[] = [];

    // Fill regions
    for (const path of geometry.fill) {
      parts.push(
        `<path d="${path.d}" fill="var(--ink)" stroke="none" opacity="0.12"/>`
      );
    }

    // Construction paths
    for (const path of geometry.construction) {
      parts.push(
        `<path d="${path.d}" fill="none" stroke="var(--ink)" stroke-width="0.4" stroke-dasharray="4 4"/>`
      );
    }

    // Structural paths
    for (const path of geometry.structural) {
      parts.push(
        `<path d="${path.d}" fill="none" stroke="var(--ink)" stroke-width="1.0"/>`
      );
    }

    // Outline paths
    for (const path of geometry.outline) {
      parts.push(
        `<path d="${path.d}" fill="none" stroke="var(--ink)" stroke-width="2.0"/>`
      );
    }

    // Ellipses
    for (const ellipse of ellipses) {
      const style = strokeStyleForLevel(ellipse.strokeLevel);
      const dashAttr = style.strokeDasharray
        ? ` stroke-dasharray="${style.strokeDasharray}"`
        : '';
      parts.push(
        `<ellipse cx="${ellipse.cx}" cy="${ellipse.cy}" rx="${ellipse.rx}" ry="${ellipse.ry}" fill="none" stroke="var(--ink)" stroke-width="${style.strokeWidth}"${dashAttr}/>`
      );
    }

    const raw = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="background:transparent">${parts.join('')}</svg>`;

    // Detect theme from document if available, default to light
    const theme =
      typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-theme') === 'dark'
        ? 'dark'
        : 'light';

    return resolveCssVars(raw, theme);
  }, [geometry, ellipses, width, height]);

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: resolvedSvg }}
    />
  );
}
