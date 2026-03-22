'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import type { DesignAction, Point, PotteryDesign, ProfilePoint } from '@/lib/geometry/types';
import { validateCustomPoints } from '@/lib/geometry/profiles';
import { catmullRomPath } from '@/lib/geometry/curves';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CustomProfileEditorProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
  width?: number;
  height?: number;
  className?: string;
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
const MIN_POINTS = 3;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convert Point[] to ProfilePoint[] (tuple format for validation/path). */
function toProfilePoints(points: Point[]): ProfilePoint[] {
  return points.map((p) => [p.x, p.y]);
}

/** Insert a point into the array in ascending y order. */
function insertSorted(points: Point[], pt: Point): Point[] {
  const next = [...points];
  let idx = next.findIndex((p) => p.y > pt.y);
  if (idx === -1) idx = next.length;
  next.splice(idx, 0, pt);
  return next;
}

/** Build the coordinate mapping from mm space to SVG pixel space. */
function buildTransform(
  points: Point[],
  svgW: number,
  svgH: number,
): {
  mapX: (r: number) => number;
  mapY: (h: number) => number;
  invX: (px: number) => number;
  invY: (px: number) => number;
  minR: number;
  maxR: number;
  minH: number;
  maxH: number;
} {
  if (points.length === 0) {
    return {
      mapX: (r) => r,
      mapY: (h) => h,
      invX: (px) => px,
      invY: (px) => px,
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

  // Always include radius = 0 (centerline) in the domain
  if (minR > 0) minR = 0;

  // Add margin so points aren't on the very edge
  const rangeR = maxR - minR || 1;
  const rangeH = maxH - minH || 1;
  const drawW = svgW - PADDING * 2;
  const drawH = svgH - PADDING * 2;

  const scaleX = drawW / rangeR;
  const scaleY = drawH / rangeH;

  // x: radius maps left (0) to right (max)
  const mapX = (r: number) => PADDING + (r - minR) * scaleX;
  // y: height maps bottom (0) to top (max) — flip for SVG coords
  const mapY = (h: number) => svgH - PADDING - (h - minH) * scaleY;

  const invX = (px: number) => (px - PADDING) / scaleX + minR;
  const invY = (px: number) => (svgH - PADDING - px) / scaleY + minH;

  return { mapX, mapY, invX, invY, minR, maxR, minH, maxH };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CustomProfileEditor({
  design,
  dispatch,
  width = 400,
  height = 400,
  className,
}: CustomProfileEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [caliper, setCaliper] = useState<CaliperState | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Current custom points — fall back to a simple default if none exist
  const points: Point[] = useMemo(() => {
    return (
      design.vessel.customPoints ?? [
        { x: 38, y: 0 },
        { x: 56, y: 20 },
        { x: 74, y: 40 },
        { x: 80, y: 60 },
      ]
    );
  }, [design.vessel.customPoints]);

  const transform = useMemo(
    () => buildTransform(points, width, height),
    [points, width, height],
  );

  // Profile path as ProfilePoint[] for catmullRomPath
  const profileTuples = useMemo(() => toProfilePoints(points), [points]);

  const pathD = useMemo(
    () => catmullRomPath(profileTuples, transform.mapX, transform.mapY),
    [profileTuples, transform],
  );

  // ---- Dispatch helper ----

  const dispatchPoints = useCallback(
    (nextPoints: Point[]) => {
      const tuples: [number, number][] = nextPoints.map((p) => [p.x, p.y]);
      const validation = validateCustomPoints(tuples);

      if (validation.valid) {
        setValidationError(null);
        dispatch({
          type: 'SET_BODY',
          patch: { customPoints: nextPoints },
        });
      } else {
        const messages: Record<string, string> = {
          too_few_points: 'Profile requires at least 3 points.',
          self_intersecting: 'Profile height values must increase — no vertical backtracking.',
          negative_wall_thickness: 'Wall thickness would go negative at this radius.',
        };
        setValidationError(messages[validation.error ?? ''] ?? 'Invalid profile.');
      }
    },
    [dispatch],
  );

  // ---- SVG mouse position ----

  const getSvgPoint = useCallback(
    (e: React.MouseEvent): { x: number; y: number } | null => {
      const svg = svgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    },
    [],
  );

  // ---- Drag handlers ----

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

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!drag) return;
      const svg = svgRef.current;
      if (!svg) return;

      const rect = svg.getBoundingClientRect();
      const pxX = e.clientX - rect.left;
      const pxY = e.clientY - rect.top;

      const mmR = Math.max(0, transform.invX(pxX));
      const mmH = Math.max(0, transform.invY(pxY));

      const next = [...points];
      next[drag.index] = { x: mmR, y: mmH };
      dispatchPoints(next);
    },
    [drag, points, transform, dispatchPoints],
  );

  const handlePointerUp = useCallback(() => {
    setDrag(null);
  }, []);

  // ---- Add point (click on background) ----

  const handleSvgClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      // Ignore if we just finished dragging or clicked a point
      if (drag) return;
      const target = e.target as Element;
      if (target.closest('[data-profile-point]')) return;

      const svgPt = getSvgPoint(e);
      if (!svgPt) return;

      const mmR = Math.max(0, transform.invX(svgPt.x));
      const mmH = Math.max(0, transform.invY(svgPt.y));
      const newPt: Point = { x: mmR, y: mmH };
      const next = insertSorted(points, newPt);
      dispatchPoints(next);
    },
    [drag, getSvgPoint, transform, points, dispatchPoints],
  );

  // ---- Remove point (right-click) ----

  const handlePointContextMenu = useCallback(
    (index: number, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (points.length <= MIN_POINTS) return;
      const next = points.filter((_, i) => i !== index);
      dispatchPoints(next);
    },
    [points, dispatchPoints],
  );

  // ---- Caliper input mode (double-click) ----

  const handlePointDoubleClick = useCallback(
    (index: number, e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      setCaliper({ index, value: String(Math.round(points[index].x * 2)) });
    },
    [points],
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

  // ---- Grid lines ----

  const gridLines = useMemo(() => {
    const { mapX, mapY, minR, maxR, minH, maxH } = transform;
    const lines: { x1: number; y1: number; x2: number; y2: number; vertical: boolean }[] = [];

    // Vertical grid lines (radius increments)
    const rStart = Math.ceil(minR / GRID_STEP_MM) * GRID_STEP_MM;
    for (let r = rStart; r <= maxR; r += GRID_STEP_MM) {
      lines.push({
        x1: mapX(r),
        y1: mapY(minH),
        x2: mapX(r),
        y2: mapY(maxH),
        vertical: true,
      });
    }

    // Horizontal grid lines (height increments)
    const hStart = Math.ceil(minH / GRID_STEP_MM) * GRID_STEP_MM;
    for (let h = hStart; h <= maxH; h += GRID_STEP_MM) {
      lines.push({
        x1: mapX(minR),
        y1: mapY(h),
        x2: mapX(maxR),
        y2: mapY(h),
        vertical: false,
      });
    }

    return lines;
  }, [transform]);

  // ---- Centerline ----

  const centerlineX = transform.mapX(0);

  return (
    <div className={className}>
      <svg
        ref={svgRef}
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          cursor: drag ? 'grabbing' : 'crosshair',
          userSelect: 'none',
          background: 'var(--paper)',
          border: '1px solid var(--border)',
          borderRadius: '4px',
        }}
        onClick={handleSvgClick}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Grid */}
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

        {/* Centerline (dashed construction) at radius = 0 */}
        <line
          x1={centerlineX}
          y1={PADDING}
          x2={centerlineX}
          y2={height - PADDING}
          stroke="var(--ink-light)"
          strokeWidth="var(--stroke-construction)"
          strokeDasharray="var(--dash-construction)"
        />

        {/* Profile curve */}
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

        {/* Draggable profile points */}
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

        {/* Coordinate label for dragged point */}
        {drag && points[drag.index] && (
          <text
            x={transform.mapX(points[drag.index].x) + 12}
            y={transform.mapY(points[drag.index].y) - 12}
            fill="var(--text-secondary)"
            fontSize="9"
            fontFamily="var(--font-mono)"
          >
            r={points[drag.index].x.toFixed(1)} h={points[drag.index].y.toFixed(1)}
          </text>
        )}
      </svg>

      {/* Caliper input overlay */}
      {caliper && points[caliper.index] && (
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

      {/* Validation warning */}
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

      {/* Usage hints */}
      <p
        style={{
          marginTop: '4px',
          fontSize: '9px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
          lineHeight: 1.4,
        }}
      >
        Click to add point. Drag to move. Right-click to remove. Double-click for caliper input.
      </p>
    </div>
  );
}
