'use client';

import { useMemo } from 'react';
import type {
  AssemblyResult,
  PotteryDesign,
  VolumeResult,
  ProfilePoint,
} from '@/lib/geometry/types';
import {
  generateRibPolygon,
  type RibBowlGeometry,
  type RibDesignParams,
} from '@/lib/export/rib-tool';
import type { ActiveView } from '@/lib/views';
import { IsometricView } from './isometric-view';
import { CrossSection } from './cross-section';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ComposedPageProps {
  assembly: AssemblyResult;
  design: PotteryDesign;
  volumes: VolumeResult;
  profile: ProfilePoint[];
  className?: string;
  formatDim?: (mm: number) => string;
  onPlateClick?: (view: ActiveView) => void;
  showShrinkage?: boolean;
}

// ---------------------------------------------------------------------------
// Layout constants (A4 portrait proportions, SVG units)
// ---------------------------------------------------------------------------

const PAGE_W = 595;
const PAGE_H = 842;

const MARGIN_X = 32;
const MARGIN_TOP = 28;

/** Vertical position of the header baseline. */
const HEADER_Y = MARGIN_TOP + 16;

/** Top of the two upper plates. */
const PLATES_TOP = HEADER_Y + 22;

/** Height of each upper plate. */
const PLATE_H = 370;

/** Gap between the two upper plates. */
const PLATE_GAP = 16;

/** Width of the isometric plate (wider — primary view). */
const ISO_W = (PAGE_W - MARGIN_X * 2 - PLATE_GAP) * 0.58;

/** Width of the cross-section plate. */
const XSEC_W = PAGE_W - MARGIN_X * 2 - PLATE_GAP - ISO_W;

/** Top of the lower (rib + dimensions) plate. */
const LOWER_PLATE_TOP = PLATES_TOP + PLATE_H + 16;

/** Height of the lower plate. */
const LOWER_PLATE_H = 170;

/** Full width of the lower plate. */
const LOWER_PLATE_W = PAGE_W - MARGIN_X * 2;

/** Y position of the footer text block. */
const FOOTER_Y = LOWER_PLATE_TOP + LOWER_PLATE_H + 22;

/** Default gap for rib generation, in mm. Matches throwform default (2 inches). */
const RIB_GAP = 50.8;

// ---------------------------------------------------------------------------
// Rib sub-layout — renders inline within the lower plate
// ---------------------------------------------------------------------------

interface RibInlineLayout {
  pathD: string;
  holeCx: number;
  holeCy: number;
  holeR: number;
  regX: number;
  regY: number;
}

function computeRibLayout(
  assembly: AssemblyResult,
  design: PotteryDesign,
): RibInlineLayout | null {
  const primary = assembly.profiles[0];
  if (!primary) return null;

  // Skip rib for walls under 1 inch
  if (primary.innerWall.length >= 2) {
    const ys = primary.innerWall.map(([, y]) => y);
    if (Math.max(...ys) - Math.min(...ys) < 25.4) return null;
  }

  // Rib tool is a physical tool for shaping wet clay — scale to throwing size.
  const gs = design.clayBody.shrinkage > 0 ? 1 / (1 - design.clayBody.shrinkage) : 1;
  const scaleProfile = (pts: typeof primary.innerWall) =>
    pts.map(([r, h]): [number, number] => [r * gs, h * gs]);

  const bowl: RibBowlGeometry = {
    footH: design.foot.heightMm * gs,
    floorT: design.vessel.floorThicknessMm * gs,
    inner: scaleProfile(primary.innerWall),
    outer: scaleProfile(primary.outerWall),
    footOuter: (design.foot.diameterMm / 2) * gs,
    rim: design.vessel.rimDiameterMm * gs,
  };

  const params: RibDesignParams = {
    name: design.meta.name,
    wallThickness: design.vessel.wallThicknessMm,
  };

  const rib = generateRibPolygon(bowl, params, RIB_GAP);
  const { points, hole, minX, maxX, minY, maxY } = rib;

  // Fit the rib into the left half of the lower plate
  const ribAreaW = LOWER_PLATE_W * 0.45;
  const ribAreaH = LOWER_PLATE_H - 20;
  const contentW = maxX - minX;
  const contentH = maxY - minY;
  const scale = Math.min(ribAreaW / contentW, ribAreaH / contentH) * 0.85;

  const scaledW = contentW * scale;
  const scaledH = contentH * scale;

  // Position within the lower plate (left-center)
  const plateX = MARGIN_X;
  const plateY = LOWER_PLATE_TOP;
  const offsetX = plateX + (ribAreaW - scaledW) / 2 + 10;
  const offsetY = plateY + (LOWER_PLATE_H - scaledH) / 2;

  const toSvg = (px: number, py: number): [number, number] => [
    (px - minX) * scale + offsetX,
    (maxY - py) * scale + offsetY,
  ];

  const d =
    points
      .map(([px, py], i) => {
        const [sx, sy] = toSvg(px, py);
        return `${i === 0 ? 'M' : 'L'}${sx.toFixed(2)},${sy.toFixed(2)}`;
      })
      .join(' ') + ' Z';

  const [hcx, hcy] = toSvg(hole.cx, hole.cy);
  const [rx, ry] = toSvg((minX + maxX) / 2, maxY);

  return {
    pathD: d,
    holeCx: hcx,
    holeCy: hcy,
    holeR: hole.r * scale,
    regX: rx,
    regY: ry,
  };
}

// ---------------------------------------------------------------------------
// Dimension annotations for the lower plate
// ---------------------------------------------------------------------------

interface DimLine {
  label: string;
  value: string;
  y: number;
}

function defaultFmt(mm: number): string {
  return `${mm.toFixed(1)} mm`;
}

function buildDimLines(design: PotteryDesign, volumes: VolumeResult, fmt: (mm: number) => string): DimLine[] {
  const v = design.vessel;
  const f = design.foot;
  const s = design.clayBody.shrinkage;
  const hasShrinkage = s > 0;
  // Dimensions are fired targets; back-calculate throwing size when shrinkage applies
  const gs = hasShrinkage ? 1 / (1 - s) : 1;
  const lines: DimLine[] = [];
  let y = 0;
  const step = 16;

  const dimVal = (mm: number) =>
    hasShrinkage ? `${fmt(mm)} / ${fmt(mm * gs)} thr.` : fmt(mm);

  lines.push({ label: 'Rim dia', value: dimVal(v.rimDiameterMm), y });
  y += step;
  lines.push({ label: 'Height', value: dimVal(v.heightMm), y });
  y += step;
  lines.push({ label: 'Base dia', value: dimVal(v.baseDiameterMm), y });
  y += step;
  lines.push({ label: 'Wall', value: fmt(v.wallThicknessMm), y });
  y += step;
  lines.push({ label: 'Floor', value: fmt(v.floorThicknessMm), y });
  y += step;
  lines.push({ label: 'Foot', value: `${fmt(f.heightMm)} (${f.style})`, y });
  y += step;
  const isImperial = fmt(25.4).includes('in') || fmt(25.4).includes('"');
  lines.push({ label: 'Interior', value: isImperial
    ? `${(volumes.interiorMl / 29.5735).toFixed(1)} fl oz`
    : `${volumes.interiorMl.toFixed(0)} ml`, y });
  y += step;
  lines.push({ label: 'Clay wt', value: isImperial
    ? `${(volumes.clayWeightG / 28.3495).toFixed(1)} oz`
    : `${volumes.clayWeightG.toFixed(0)} g`, y });

  return lines;
}

// ---------------------------------------------------------------------------
// ComposedPage component
// ---------------------------------------------------------------------------

export function ComposedPage({
  assembly,
  design,
  volumes,
  profile,
  className,
  formatDim,
  onPlateClick,
  showShrinkage = false,
}: ComposedPageProps) {
  const fmt = formatDim ?? defaultFmt;

  const ribLayout = useMemo(
    () => computeRibLayout(assembly, design),
    [assembly, design],
  );

  const dims = useMemo(() => buildDimLines(design, volumes, fmt), [design, volumes, fmt]);

  const shrinkagePct = (design.clayBody.shrinkage * 100).toFixed(1);

  const createdDate = useMemo(() => {
    try {
      return new Date(design.meta.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return design.meta.createdAt;
    }
  }, [design.meta.createdAt]);

  // Positions for the upper plates
  const isoX = MARGIN_X;
  const xsecX = MARGIN_X + ISO_W + PLATE_GAP;

  // Dimension annotations positioned in the right half of the lower plate
  const dimBaseX = MARGIN_X + LOWER_PLATE_W * 0.52;
  const dimBaseY = LOWER_PLATE_TOP + 20;

  // Registration mark arm length
  const regSize = 3;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${PAGE_W} ${PAGE_H}`}
      width={PAGE_W}
      height={PAGE_H}
      className={className}
      style={{ fontFamily: "'IBM Plex Mono', monospace" }}
      data-composed-page=""
    >
      {/* Page background */}
      <rect
        x={0}
        y={0}
        width={PAGE_W}
        height={PAGE_H}
        fill="var(--paper-warm)"
      />

      {/* ---- Header ---- */}
      <text
        x={MARGIN_X}
        y={HEADER_Y}
        fontFamily="'Fraunces', Georgia, serif"
        fontSize={16}
        fontWeight={400}
        fill="var(--ink)"
      >
        {design.meta.name}
      </text>
      <text
        x={PAGE_W - MARGIN_X}
        y={HEADER_Y}
        textAnchor="end"
        fontFamily="'IBM Plex Mono', monospace"
        fontSize={9}
        fontWeight={400}
        fill="var(--ink)"
      >
        {design.clayBody.name}{design.glazes.length > 0 ? ` / ${design.glazes.map(g => g.name).join(' + ')}` : ''}{design.firingSchedule ? ` / ${design.firingSchedule.name}` : ''}
      </text>

      {/* ---- Upper plates ---- */}

      {/* Isometric plate background */}
      <rect
        x={isoX}
        y={PLATES_TOP}
        width={ISO_W}
        height={PLATE_H}
        fill="var(--paper)"
        stroke="var(--ink-faint)"
        strokeWidth={0.3}
      />
      {/* Isometric view (nested SVG) */}
      <IsometricView
        assembly={assembly}
        profile={profile}
        wallThickness={design.vessel.wallThicknessMm}
        showLid={!!design.lid}
        showShrinkage={showShrinkage}
        shrinkage={design.clayBody.shrinkage}
        perforations={design.vessel.perforations}
        width={ISO_W}
        height={PLATE_H}
        x={isoX}
        y={PLATES_TOP}
      />

      {/* Cross-section plate background */}
      <rect
        x={xsecX}
        y={PLATES_TOP}
        width={XSEC_W}
        height={PLATE_H}
        fill="var(--paper)"
        stroke="var(--ink-faint)"
        strokeWidth={0.3}
      />
      {/* Cross-section view (nested SVG) */}
      <CrossSection
        assembly={assembly}
        rimTypeKey={design.rim.typeKey}
        wallThickness={design.vessel.wallThicknessMm}
        rimLipHeight={design.rim.lipHeightMm}
        rimOverhang={design.rim.overHangMm}
        rimFlare={design.rim.flareMm}
        rimCustomPath={design.rim.customPath}
        perforations={design.vessel.perforations}
        showDims={false}
        showShrinkage={showShrinkage}
        shrinkage={design.clayBody.shrinkage}
        formatDim={formatDim}
        width={XSEC_W}
        height={PLATE_H}
        x={xsecX}
        y={PLATES_TOP}
      />

      {/* Clickable overlays for plate navigation */}
      {onPlateClick && (
        <>
          <rect
            x={isoX} y={PLATES_TOP} width={ISO_W} height={PLATE_H}
            fill="transparent" cursor="pointer"
            onClick={() => onPlateClick('three-quarter')}
          />
          <rect
            x={xsecX} y={PLATES_TOP} width={XSEC_W} height={PLATE_H}
            fill="transparent" cursor="pointer"
            onClick={() => onPlateClick('section')}
          />
        </>
      )}

      {/* ---- Lower plate: rib silhouette + key dimensions ---- */}

      <rect
        x={MARGIN_X}
        y={LOWER_PLATE_TOP}
        width={LOWER_PLATE_W}
        height={LOWER_PLATE_H}
        fill="var(--paper)"
        stroke="var(--ink-faint)"
        strokeWidth={0.3}
      />

      {/* Rib silhouette (inline) */}
      {ribLayout && (
        <g>
          <path
            d={ribLayout.pathD}
            fill="none"
            stroke="var(--ink)"
            strokeWidth={2.0}
            strokeLinejoin="round"
          />
          <circle
            cx={ribLayout.holeCx}
            cy={ribLayout.holeCy}
            r={ribLayout.holeR}
            fill="none"
            stroke="var(--ink)"
            strokeWidth={1.0}
          />
          {/* Registration mark (+) */}
          <line
            x1={ribLayout.regX - regSize}
            y1={ribLayout.regY}
            x2={ribLayout.regX + regSize}
            y2={ribLayout.regY}
            stroke="var(--ink)"
            strokeWidth={0.4}
          />
          <line
            x1={ribLayout.regX}
            y1={ribLayout.regY - regSize}
            x2={ribLayout.regX}
            y2={ribLayout.regY + regSize}
            stroke="var(--ink)"
            strokeWidth={0.4}
          />
        </g>
      )}

      {/* Key dimensions */}
      {dims.map((dim) => (
        <g key={dim.label}>
          <text
            x={dimBaseX}
            y={dimBaseY + dim.y}
            fontFamily="'IBM Plex Mono', monospace"
            fontSize={10}
            fontWeight={400}
            fill="var(--ink-light)"
          >
            {dim.label}
          </text>
          <text
            x={dimBaseX + 75}
            y={dimBaseY + dim.y}
            fontFamily="'IBM Plex Mono', monospace"
            fontSize={10}
            fontWeight={400}
            fill="var(--ink)"
          >
            {dim.value}
          </text>
        </g>
      ))}

      {/* ---- Footer ---- */}

      {/* Firing notes */}
      {design.firingNotes && (
        <text
          x={MARGIN_X}
          y={FOOTER_Y}
          fontFamily="'IBM Plex Mono', monospace"
          fontSize={9}
          fontWeight={400}
          fill="var(--ink)"
        >
          {design.firingNotes.length > 90
            ? design.firingNotes.slice(0, 87) + '...'
            : design.firingNotes}
        </text>
      )}

      {/* Inspiration URL */}
      {design.inspirationUrl && (
        <text
          x={MARGIN_X}
          y={FOOTER_Y + (design.firingNotes ? 14 : 0)}
          fontFamily="'IBM Plex Mono', monospace"
          fontSize={8}
          fontWeight={400}
          fill="var(--ink-light)"
        >
          ref: {design.inspirationUrl.length > 70
            ? design.inspirationUrl.slice(0, 67) + '...'
            : design.inspirationUrl}
        </text>
      )}

      {/* Metadata row */}
      <text
        x={MARGIN_X}
        y={FOOTER_Y + 18}
        fontFamily="'IBM Plex Mono', monospace"
        fontSize={9}
        fontWeight={400}
        fill="var(--ink-light)"
      >
        {createdDate}
      </text>
      <text
        x={MARGIN_X + 150}
        y={FOOTER_Y + 18}
        fontFamily="'IBM Plex Mono', monospace"
        fontSize={9}
        fontWeight={400}
        fill="var(--ink-light)"
      >
        Shrinkage {shrinkagePct}%
      </text>
      <text
        x={MARGIN_X + 310}
        y={FOOTER_Y + 18}
        fontFamily="'IBM Plex Mono', monospace"
        fontSize={9}
        fontWeight={400}
        fill="var(--ink-light)"
      >
        Fired vol {fmt(1).includes('in')
          ? `${(volumes.firedInteriorMl / 29.5735).toFixed(1)} fl oz`
          : `${volumes.firedInteriorMl.toFixed(0)} ml`}
      </text>
    </svg>
  );
}
