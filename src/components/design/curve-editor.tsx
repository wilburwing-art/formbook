'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import type { Point, ProfilePoint } from '@/lib/geometry/types';
import { catmullRomPath } from '@/lib/geometry/curves';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CurveEditorProps {
  points: Point[];
  onChange: (points: Point[]) => void;
  width?: number;
  height?: number;
  className?: string;
  xLabel?: string;
  yLabel?: string;
  enforceMonotonicY?: boolean;
  minPoints?: number;
  validate?: (points: Point[]) => { valid: boolean; error?: string };
  showCaliper?: boolean;
  /** Include radius=0 (centerline) in the X domain. Default true. */
  includeCenterline?: boolean;
  /** Draw straight segments between points instead of smooth curves. Default true (smooth). */
  smooth?: boolean;
}

interface DragState {
  index: number;
  startX: number;
  startY: number;
  startPtX: number;
  startPtY: number;
}

interface CaliperState {
  index: number;
  value: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PADDING = 30;
const POINT_RADIUS = 5;
const POINT_RADIUS_ACTIVE = 7;
const GRID_STEP_MM = 10;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toProfilePoints(points: Point[]): ProfilePoint[] {
  return points.map((p) => [p.x, p.y]);
}

function insertSorted(points: Point[], pt: Point): Point[] {
  const next = [...points];
  let idx = next.findIndex((p) => p.y > pt.y);
  if (idx === -1) idx = next.length;
  next.splice(idx, 0, pt);
  return next;
}

function buildTransform(
  points: Point[],
  svgW: number,
  svgH: number,
  includeCenterline: boolean,
) {
  if (points.length === 0) {
    return {
      mapX: (r: number) => r,
      mapY: (h: number) => h,
      invX: (px: number) => px,
      invY: (px: number) => px,
      minR: 0,
      maxR: 100,
      minH: 0,
      maxH: 100,
    };
  }

  let minR = Infinity;
  let maxR = -Infinity;
  let minH = Infinity;
  let maxH = -Infinity;

  for (const p of points) {
    if (p.x < minR) minR = p.x;
    if (p.x > maxR) maxR = p.x;
    if (p.y < minH) minH = p.y;
    if (p.y > maxH) maxH = p.y;
  }

  if (includeCenterline && minR > 0) minR = 0;

  const rangeR = maxR - minR || 1;
  const rangeH = maxH - minH || 1;
  const drawW = svgW - PADDING * 2;
  const drawH = svgH - PADDING * 2;

  const scaleX = drawW / rangeR;
  const scaleY = drawH / rangeH;

  const mapX = (r: number) => PADDING + (r - minR) * scaleX;
  const mapY = (h: number) => svgH - PADDING - (h - minH) * scaleY;
  const invX = (px: number) => (px - PADDING) / scaleX + minR;
  const invY = (px: number) => (svgH - PADDING - px) / scaleY + minH;

  return { mapX, mapY, invX, invY, minR, maxR, minH, maxH };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CurveEditor({
  points,
  onChange,
  width = 260,
  height = 180,
  className,
  xLabel,
  yLabel,
  enforceMonotonicY = false,
  minPoints = 3,
  validate,
  showCaliper = false,
  includeCenterline = true,
  smooth = true,
}: CurveEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [caliper, setCaliper] = useState<CaliperState | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const transform = useMemo(
    () => buildTransform(points, width, height, includeCenterline),
    [points, width, height, includeCenterline],
  );

  const profileTuples = useMemo(() => toProfilePoints(points), [points]);

  const pathD = useMemo(() => {
    if (smooth) {
      return catmullRomPath(profileTuples, transform.mapX, transform.mapY);
    }
    // Straight-line polyline for angular profiles (e.g., foot)
    if (profileTuples.length === 0) return '';
    let d = `M${transform.mapX(profileTuples[0][0]).toFixed(1)} ${transform.mapY(profileTuples[0][1]).toFixed(1)}`;
    for (let i = 1; i < profileTuples.length; i++) {
      d += ` L${transform.mapX(profileTuples[i][0]).toFixed(1)} ${transform.mapY(profileTuples[i][1]).toFixed(1)}`;
    }
    return d;
  }, [profileTuples, transform, smooth]);

  const dispatchPoints = useCallback(
    (nextPoints: Point[]) => {
      if (validate) {
        const result = validate(nextPoints);
        if (!result.valid) {
          setValidationError(result.error ?? 'Invalid profile.');
          return;
        }
      }
      setValidationError(null);
      onChange(nextPoints);
    },
    [onChange, validate],
  );

  const handlePointPointerDown = useCallback(
    (index: number, e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      (e.target as Element).setPointerCapture(e.pointerId);
      const pt = points[index];
      setDrag({
        index,
        startX: e.clientX,
        startY: e.clientY,
        startPtX: pt.x,
        startPtY: pt.y,
      });
    },
    [points],
  );

  // Convert rendered pixel coords to viewBox coords (they differ when SVG
  // scales to fill its container via width="100%" + viewBox).
  const toViewBox = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return { vbX: 0, vbY: 0 };
      const rect = svg.getBoundingClientRect();
      const scaleX = rect.width > 0 ? width / rect.width : 1;
      const scaleY = rect.height > 0 ? height / rect.height : 1;
      return {
        vbX: (clientX - rect.left) * scaleX,
        vbY: (clientY - rect.top) * scaleY,
      };
    },
    [width, height],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!drag) return;
      const { vbX, vbY } = toViewBox(e.clientX, e.clientY);

      const mmX = Math.max(0, transform.invX(vbX));
      const mmY = Math.max(0, transform.invY(vbY));

      const next = [...points];
      next[drag.index] = { x: mmX, y: mmY };
      dispatchPoints(next);
    },
    [drag, points, transform, dispatchPoints, toViewBox],
  );

  const handlePointerUp = useCallback(() => {
    setDrag(null);
  }, []);

  const handleSvgClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (drag) return;
      const target = e.target as Element;
      if (target.closest('[data-profile-point]')) return;

      const { vbX, vbY } = toViewBox(e.clientX, e.clientY);
      const mmX = Math.max(0, transform.invX(vbX));
      const mmY = Math.max(0, transform.invY(vbY));
      const newPt: Point = { x: mmX, y: mmY };
      const next = enforceMonotonicY ? insertSorted(points, newPt) : [...points, newPt];
      dispatchPoints(next);
    },
    [drag, transform, points, enforceMonotonicY, dispatchPoints, toViewBox],
  );

  const handlePointContextMenu = useCallback(
    (index: number, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (points.length <= minPoints) return;
      const next = points.filter((_, i) => i !== index);
      dispatchPoints(next);
    },
    [points, minPoints, dispatchPoints],
  );

  const handlePointDoubleClick = useCallback(
    (index: number, e: React.MouseEvent) => {
      if (!showCaliper) return;
      e.stopPropagation();
      e.preventDefault();
      setCaliper({ index, value: String(Math.round(points[index].x * 2)) });
    },
    [points, showCaliper],
  );

  const handleCaliperChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!caliper) return;
      setCaliper({ ...caliper, value: e.target.value });
    },
    [caliper],
  );

  const commitCaliper = useCallback(() => {
    if (!caliper) return;
    const diameter = parseFloat(caliper.value);
    if (isNaN(diameter) || diameter < 0) {
      setCaliper(null);
      return;
    }
    const radius = diameter / 2;
    const next = [...points];
    next[caliper.index] = { ...next[caliper.index], x: radius };
    setCaliper(null);
    dispatchPoints(next);
  }, [caliper, points, dispatchPoints]);

  const handleCaliperKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitCaliper();
      } else if (e.key === 'Escape') {
        setCaliper(null);
      }
    },
    [commitCaliper],
  );

  const gridLines = useMemo(() => {
    const { mapX, mapY, minR, maxR, minH, maxH } = transform;
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];

    const rStart = Math.ceil(minR / GRID_STEP_MM) * GRID_STEP_MM;
    for (let r = rStart; r <= maxR; r += GRID_STEP_MM) {
      lines.push({ x1: mapX(r), y1: mapY(minH), x2: mapX(r), y2: mapY(maxH) });
    }

    const hStart = Math.ceil(minH / GRID_STEP_MM) * GRID_STEP_MM;
    for (let h = hStart; h <= maxH; h += GRID_STEP_MM) {
      lines.push({ x1: mapX(minR), y1: mapY(h), x2: mapX(maxR), y2: mapY(h) });
    }

    return lines;
  }, [transform]);

  const centerlineX = includeCenterline ? transform.mapX(0) : null;

  return (
    <div className={className}>
      <svg
        ref={svgRef}
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{
          cursor: drag ? 'grabbing' : 'crosshair',
          userSelect: 'none',
          background: 'var(--paper)',
          border: '1px solid var(--border)',
          borderRadius: '4px',
          maxHeight: height,
        }}
        onClick={handleSvgClick}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        {gridLines.map((line, i) => (
          <line
            key={i}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="var(--ink-faint)"
            strokeWidth="0.5"
          />
        ))}

        {centerlineX != null && (
          <line
            x1={centerlineX}
            y1={PADDING}
            x2={centerlineX}
            y2={height - PADDING}
            stroke="var(--ink-light)"
            strokeWidth="var(--stroke-construction)"
            strokeDasharray="var(--dash-construction)"
          />
        )}

        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke="var(--ink)"
            strokeWidth="var(--stroke-outline)"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((pt, i) => {
          const cx = transform.mapX(pt.x);
          const cy = transform.mapY(pt.y);
          const isActive = drag?.index === i;
          const r = isActive ? POINT_RADIUS_ACTIVE : POINT_RADIUS;

          return (
            <circle
              key={i}
              data-profile-point
              cx={cx}
              cy={cy}
              r={r}
              fill="var(--accent)"
              stroke="var(--ink)"
              strokeWidth="1.5"
              style={{ cursor: isActive ? 'grabbing' : 'grab' }}
              onPointerDown={(e) => handlePointPointerDown(i, e)}
              onContextMenu={(e) => handlePointContextMenu(i, e)}
              onDoubleClick={(e) => handlePointDoubleClick(i, e)}
            />
          );
        })}

        {drag && points[drag.index] && (
          <text
            x={transform.mapX(points[drag.index].x) + 12}
            y={transform.mapY(points[drag.index].y) - 12}
            fill="var(--text-secondary)"
            fontSize="9"
            fontFamily="var(--font-mono)"
          >
            {xLabel ?? 'x'}={points[drag.index].x.toFixed(1)} {yLabel ?? 'y'}={points[drag.index].y.toFixed(1)}
          </text>
        )}

        {/* Axis labels */}
        {xLabel && (
          <text x={width / 2} y={height - 4} textAnchor="middle" fill="var(--text-muted)" fontSize="8" fontFamily="var(--font-mono)">
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text x={6} y={height / 2} textAnchor="middle" fill="var(--text-muted)" fontSize="8" fontFamily="var(--font-mono)" transform={`rotate(-90,6,${height / 2})`}>
            {yLabel}
          </text>
        )}
      </svg>

      {showCaliper && caliper && points[caliper.index] && (
        <div
          style={{
            position: 'relative',
            marginTop: -height + transform.mapY(points[caliper.index].y) - 20,
            marginLeft: transform.mapX(points[caliper.index].x) + 14,
            width: 'fit-content',
          }}
        >
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              background: 'var(--surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: '3px',
              padding: '2px 6px',
              fontSize: '10px',
              fontFamily: 'var(--font-mono)',
              color: 'var(--text)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
              position: 'absolute',
              zIndex: 10,
            }}
          >
            <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
              dia mm
            </span>
            <input
              type="number"
              autoFocus
              value={caliper.value}
              onChange={handleCaliperChange}
              onKeyDown={handleCaliperKeyDown}
              onBlur={commitCaliper}
              style={{
                width: '56px',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                color: 'var(--text)',
                textAlign: 'right',
              }}
            />
          </label>
        </div>
      )}

      {validationError && (
        <p
          style={{
            marginTop: '6px',
            fontSize: '10px',
            fontFamily: 'var(--font-mono)',
            color: 'var(--accent)',
            lineHeight: 1.4,
          }}
        >
          {validationError}
        </p>
      )}

      <p
        style={{
          marginTop: '4px',
          fontSize: '9px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
          lineHeight: 1.4,
        }}
      >
        Click to add. Drag to move. Right-click to remove.{showCaliper ? ' Double-click for caliper.' : ''}
      </p>
    </div>
  );
}
