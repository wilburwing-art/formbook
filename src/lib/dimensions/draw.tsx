import type { ReactElement } from 'react';

// ---------------------------------------------------------------------------
// AutoCAD-style dimension drawing primitives
// ---------------------------------------------------------------------------
// All coordinates are in SVG space (pixels). Callers handle the transform
// from model space (mm) to SVG space before calling these.

const INK = 'var(--ink)';
const INK_LIGHT = 'var(--ink-light)';
const FONT_FAMILY = "'IBM Plex Mono', monospace";
const FONT_SIZE = 11;

const DIM_STROKE = 0.3;   // dimension line weight
const EXT_STROKE = 0.3;   // extension line weight
const TICK_LEN = 4;        // oblique tick half-length
const EXT_GAP = 2;         // gap between feature and extension line start
const EXT_OVERSHOOT = 2;   // extension line past the dimension line
const TEXT_OFFSET = 4;     // text offset from dimension line

// Oblique tick: a short 45° slash crossing the dimension line endpoint.
// For horizontal dims the tick runs bottom-left to top-right.
// For vertical dims it's rotated 90°.

function hTick(x: number, y: number, key: string): ReactElement {
  return (
    <line
      key={key}
      x1={x - TICK_LEN * 0.5}
      y1={y + TICK_LEN * 0.5}
      x2={x + TICK_LEN * 0.5}
      y2={y - TICK_LEN * 0.5}
      stroke={INK}
      strokeWidth={DIM_STROKE}
    />
  );
}

function vTick(x: number, y: number, key: string): ReactElement {
  return (
    <line
      key={key}
      x1={x - TICK_LEN * 0.5}
      y1={y - TICK_LEN * 0.5}
      x2={x + TICK_LEN * 0.5}
      y2={y + TICK_LEN * 0.5}
      stroke={INK}
      strokeWidth={DIM_STROKE}
    />
  );
}

// ---------------------------------------------------------------------------
// Horizontal linear dimension
// ---------------------------------------------------------------------------
//
//   featureY1 ·         featureY2 ·
//             |  ext              |  ext
//             |                   |
//        x1   /── label ──/   x2
//             |                   |
//             (overshoot)
//
// Extension lines run vertically from feature points to the dimension line.

export interface DimHorizontalOpts {
  x1: number;          // SVG X of left feature
  x2: number;          // SVG X of right feature
  y: number;           // SVG Y of dimension line
  featureY1: number;   // SVG Y of left feature point
  featureY2: number;   // SVG Y of right feature point
  label: string;
  key: string;
}

export function dimHorizontal(p: DimHorizontalOpts): ReactElement[] {
  const els: ReactElement[] = [];
  const left = Math.min(p.x1, p.x2);
  const right = Math.max(p.x1, p.x2);

  // Extension lines (from feature toward dimension line)
  const extDir1 = p.y < p.featureY1 ? -1 : 1;
  const extDir2 = p.y < p.featureY2 ? -1 : 1;
  els.push(
    <line key={`${p.key}-ext1`}
      x1={p.x1} y1={p.featureY1 + EXT_GAP * extDir1}
      x2={p.x1} y2={p.y - EXT_OVERSHOOT * extDir1}
      stroke={INK_LIGHT} strokeWidth={EXT_STROKE} />,
    <line key={`${p.key}-ext2`}
      x1={p.x2} y1={p.featureY2 + EXT_GAP * extDir2}
      x2={p.x2} y2={p.y - EXT_OVERSHOOT * extDir2}
      stroke={INK_LIGHT} strokeWidth={EXT_STROKE} />,
  );

  // Dimension line
  els.push(
    <line key={`${p.key}-dim`}
      x1={left} y1={p.y} x2={right} y2={p.y}
      stroke={INK} strokeWidth={DIM_STROKE} />,
  );

  // Oblique ticks at endpoints
  els.push(hTick(left, p.y, `${p.key}-tk1`));
  els.push(hTick(right, p.y, `${p.key}-tk2`));

  // Label centered on dimension line
  els.push(
    <text key={`${p.key}-lbl`}
      x={(left + right) / 2} y={p.y - TEXT_OFFSET}
      textAnchor="middle"
      fontFamily={FONT_FAMILY} fontSize={FONT_SIZE} fill={INK}>
      {p.label}
    </text>,
  );

  return els;
}

// ---------------------------------------------------------------------------
// Vertical linear dimension
// ---------------------------------------------------------------------------

export interface DimVerticalOpts {
  y1: number;          // SVG Y of top feature
  y2: number;          // SVG Y of bottom feature
  x: number;           // SVG X of dimension line
  featureX1: number;   // SVG X of top feature point
  featureX2: number;   // SVG X of bottom feature point
  label: string;
  key: string;
}

export function dimVertical(p: DimVerticalOpts): ReactElement[] {
  const els: ReactElement[] = [];
  const top = Math.min(p.y1, p.y2);
  const bottom = Math.max(p.y1, p.y2);

  // Extension lines (from feature toward dimension line)
  const extDir1 = p.x > p.featureX1 ? 1 : -1;
  const extDir2 = p.x > p.featureX2 ? 1 : -1;
  els.push(
    <line key={`${p.key}-ext1`}
      x1={p.featureX1 + EXT_GAP * extDir1} y1={p.y1}
      x2={p.x + EXT_OVERSHOOT * extDir1} y2={p.y1}
      stroke={INK_LIGHT} strokeWidth={EXT_STROKE} />,
    <line key={`${p.key}-ext2`}
      x1={p.featureX2 + EXT_GAP * extDir2} y1={p.y2}
      x2={p.x + EXT_OVERSHOOT * extDir2} y2={p.y2}
      stroke={INK_LIGHT} strokeWidth={EXT_STROKE} />,
  );

  // Dimension line
  els.push(
    <line key={`${p.key}-dim`}
      x1={p.x} y1={top} x2={p.x} y2={bottom}
      stroke={INK} strokeWidth={DIM_STROKE} />,
  );

  // Oblique ticks
  els.push(vTick(p.x, top, `${p.key}-tk1`));
  els.push(vTick(p.x, bottom, `${p.key}-tk2`));

  // Label right of dimension line, centered vertically
  els.push(
    <text key={`${p.key}-lbl`}
      x={p.x + 6} y={(top + bottom) / 2 + 4}
      textAnchor="start"
      fontFamily={FONT_FAMILY} fontSize={FONT_SIZE} fill={INK}>
      {p.label}
    </text>,
  );

  return els;
}

// ---------------------------------------------------------------------------
// Vertical chain dimension
// ---------------------------------------------------------------------------
// Multiple chained vertical dims sharing one vertical reference line.
// `stops` is ordered top-to-bottom in SVG space (increasing Y = lower on screen).
// Each pair of adjacent stops defines a segment with a label.

export interface ChainStop {
  y: number;           // SVG Y coordinate
  featureX: number;    // SVG X of the feature point (for extension line)
}

export interface DimVerticalChainOpts {
  stops: ChainStop[];
  labels: string[];    // one per segment (length = stops.length - 1)
  x: number;           // SVG X of the dimension line
  key: string;
}

export function dimVerticalChain(p: DimVerticalChainOpts): ReactElement[] {
  if (p.stops.length < 2) return [];
  const els: ReactElement[] = [];

  // Extension lines from each feature point to the dimension line
  for (let i = 0; i < p.stops.length; i++) {
    const stop = p.stops[i];
    const dir = p.x > stop.featureX ? 1 : -1;
    els.push(
      <line key={`${p.key}-ext${i}`}
        x1={stop.featureX + EXT_GAP * dir} y1={stop.y}
        x2={p.x + EXT_OVERSHOOT * dir} y2={stop.y}
        stroke={INK_LIGHT} strokeWidth={EXT_STROKE} />,
    );
  }

  // Continuous vertical dimension line
  els.push(
    <line key={`${p.key}-dim`}
      x1={p.x} y1={p.stops[0].y}
      x2={p.x} y2={p.stops[p.stops.length - 1].y}
      stroke={INK} strokeWidth={DIM_STROKE} />,
  );

  // Tick at each stop
  for (let i = 0; i < p.stops.length; i++) {
    els.push(vTick(p.x, p.stops[i].y, `${p.key}-tk${i}`));
  }

  // Label for each segment
  for (let i = 0; i < p.labels.length; i++) {
    const midY = (p.stops[i].y + p.stops[i + 1].y) / 2;
    // Only show label if segment is tall enough (>12px in SVG space)
    if (Math.abs(p.stops[i + 1].y - p.stops[i].y) > 12) {
      els.push(
        <text key={`${p.key}-lbl${i}`}
          x={p.x + 6} y={midY + 4}
          textAnchor="start"
          fontFamily={FONT_FAMILY} fontSize={FONT_SIZE} fill={INK}>
          {p.labels[i]}
        </text>,
      );
    }
  }

  return els;
}

// ---------------------------------------------------------------------------
// Leader callout
// ---------------------------------------------------------------------------
// A line from a feature point to a label position, with an oblique tick
// at the feature end and text at the label end.

export interface DimLeaderOpts {
  fromX: number;       // feature point
  fromY: number;
  toX: number;         // label anchor
  toY: number;
  label: string;
  key: string;
}

export function dimLeader(p: DimLeaderOpts): ReactElement[] {
  const els: ReactElement[] = [];

  // Leader line
  els.push(
    <line key={`${p.key}-line`}
      x1={p.fromX} y1={p.fromY} x2={p.toX} y2={p.toY}
      stroke={INK_LIGHT} strokeWidth={DIM_STROKE} />,
  );

  // Small dot at feature point
  els.push(
    <circle key={`${p.key}-dot`}
      cx={p.fromX} cy={p.fromY} r={1.5}
      fill={INK} />,
  );

  // Label
  const anchor = p.toX >= p.fromX ? 'start' : 'end';
  els.push(
    <text key={`${p.key}-lbl`}
      x={p.toX + (anchor === 'start' ? 4 : -4)} y={p.toY + 4}
      textAnchor={anchor}
      fontFamily={FONT_FAMILY} fontSize={FONT_SIZE} fill={INK}>
      {p.label}
    </text>,
  );

  return els;
}
