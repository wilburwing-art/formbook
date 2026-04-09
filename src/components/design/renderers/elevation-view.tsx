'use client';

import { useMemo } from 'react';
import type { AssemblyResult, ProfilePoint, Point, PotteryDesign, VolumeResult } from '@/lib/geometry/types';
import { catmullRomPath } from '@/lib/geometry/curves';
import { useInsights } from '@/lib/insights/insights-context';
import { dimHorizontal, dimVertical } from '@/lib/dimensions';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ElevationViewProps {
  assembly: AssemblyResult;
  profile: ProfilePoint[];
  wallThickness: number;
  showShrinkage?: boolean;
  shrinkage?: number;
  showDims?: boolean;
  design?: PotteryDesign;
  volumes?: VolumeResult;
  formatDim?: (mm: number) => string;
  /** Ghost profile for comparison overlay (rendered behind main form). */
  ghostProfile?: ProfilePoint[];
  /** Label for the ghost profile (e.g., profile name). */
  ghostLabel?: string;
  width?: number;
  height?: number;
  className?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STROKE = {
  outline: { width: 2.0, dash: undefined as string | undefined },
  structural: { width: 1.0, dash: undefined as string | undefined },
  construction: { width: 0.4, dash: '4 4' },
  annotation: { width: 0.3, dash: undefined as string | undefined },
} as const;

const INK = 'var(--ink)';
const INK_LIGHT = 'var(--ink-light)';
const FONT_FAMILY = "'IBM Plex Mono', monospace";
const FONT_SIZE = 11;
const PADDING = 50;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ElevationView({
  assembly,
  profile,
  wallThickness,
  showShrinkage = false,
  shrinkage = 0,
  showDims = false,
  design,
  volumes,
  formatDim,
  ghostProfile,
  ghostLabel,
  width = 600,
  height = 600,
  className,
}: ElevationViewProps) {
  const fmt = formatDim ?? ((mm: number) => `${mm.toFixed(1)}mm`);

  const rendering = useMemo(() => {
    const primary = assembly.profiles[0];
    if (!primary || profile.length < 2) return null;

    // Compute bounds from the outer wall profile
    const outerWall = primary.outerWall;
    let maxR = 0;
    let minH = Infinity;
    let maxH = -Infinity;

    for (const [r, h] of outerWall) {
      if (r > maxR) maxR = r;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }

    // Include inner wall
    for (const [r, h] of primary.innerWall) {
      if (r > maxR) maxR = r;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }

    // Include foot
    const foot = assembly.footGeometry;
    for (const [r, h] of foot.outerPath) {
      if (r > maxR) maxR = r;
      if (h < minH) minH = h;
    }
    for (const [r, h] of foot.innerPath) {
      if (r > maxR) maxR = r;
      if (h < minH) minH = h;
    }

    // Include handle projection
    const handle = assembly.handleGeometry;
    if (handle) {
      for (const p of handle.outerPath) {
        if (p.x > maxR) maxR = p.x;
      }
    }

    // Include lid
    const lid = assembly.lidGeometry;
    if (lid) {
      for (const [r, h] of lid.outerPath) {
        if (r > maxR) maxR = r;
        if (h > maxH) maxH = h;
      }
      for (const [, h] of lid.knobPath) {
        if (h > maxH) maxH = h;
      }
    }

    // Include spout
    const spout = assembly.spoutGeometry;
    if (spout) {
      for (const p of spout.outerPath) {
        if (p.x > maxR) maxR = p.x;
        if (p.y > maxH) maxH = p.y;
        if (p.y < minH) minH = p.y;
      }
    }

    const profileW = maxR;
    const profileH = maxH - minH;
    if (profileW <= 0 || profileH <= 0) return null;

    // Scale to fit, accounting for mirrored left side
    const drawW = width - PADDING * 2;
    const drawH = height - PADDING * 2;
    const scale = Math.min(drawW / (profileW * 2.2), drawH / (profileH * 1.1));

    const centerX = width / 2;
    const bottomY = height - PADDING;

    const tx = (r: number) => centerX + r * scale;
    const txMirror = (r: number) => centerX - r * scale;
    const ty = (h: number) => bottomY - (h - minH) * scale;

    // Build SVG elements
    const outlineEls: React.ReactElement[] = [];
    const structuralEls: React.ReactElement[] = [];
    const constructionEls: React.ReactElement[] = [];
    const annotationEls: React.ReactElement[] = [];

    // Centerline (construction)
    constructionEls.push(
      <line
        key="centerline"
        x1={centerX} y1={ty(minH)} x2={centerX} y2={ty(maxH)}
        stroke={INK_LIGHT}
        strokeWidth={STROKE.construction.width}
        strokeDasharray={STROKE.construction.dash}
      />,
    );

    // Ghost profile overlay (behind main form)
    if (ghostProfile && ghostProfile.length >= 2) {
      const ghostMaxH = ghostProfile[ghostProfile.length - 1][1];
      const ghostMinH = ghostProfile[0][1];
      const ghostH = ghostMaxH - ghostMinH;
      const ghostMaxR = Math.max(...ghostProfile.map(([r]) => r));

      // Scale ghost to match current form's height, preserving aspect ratio
      const ghostScaleY = profileH / ghostH;
      const ghostScaleR = ghostScaleY; // preserve aspect ratio

      const scaledGhost: ProfilePoint[] = ghostProfile.map(([r, h]): ProfilePoint => [
        r * ghostScaleR,
        ghostMinH + (h - ghostMinH) * ghostScaleY,
      ]);

      // Adjust vertical position to align bases
      const ghostBaseH = scaledGhost[0][1];
      const offsetH = minH - ghostBaseH;
      const alignedGhost: ProfilePoint[] = scaledGhost.map(([r, h]): ProfilePoint => [r, h + offsetH]);

      const ghostRightD = catmullRomPath(alignedGhost, tx, ty);
      const ghostLeftD = catmullRomPath(alignedGhost, txMirror, ty);
      const ghostBaseR = alignedGhost[0][0];
      const ghostBaseHAligned = alignedGhost[0][1];

      constructionEls.push(
        <path key="ghost-r" d={ghostRightD} fill="none" stroke="var(--ink-faint)" strokeWidth={STROKE.construction.width} strokeDasharray="6 3" />,
        <path key="ghost-l" d={ghostLeftD} fill="none" stroke="var(--ink-faint)" strokeWidth={STROKE.construction.width} strokeDasharray="6 3" />,
        <line key="ghost-base" x1={txMirror(ghostBaseR)} y1={ty(ghostBaseHAligned)} x2={tx(ghostBaseR)} y2={ty(ghostBaseHAligned)}
          stroke="var(--ink-faint)" strokeWidth={STROKE.construction.width} strokeDasharray="6 3" />,
      );

      // Ghost label
      if (ghostLabel) {
        const ghostTopH = alignedGhost[alignedGhost.length - 1][1];
        const ghostTopR = alignedGhost[alignedGhost.length - 1][0] * ghostScaleR;
        annotationEls.push(
          <text key="ghost-label"
            x={tx(ghostMaxR * ghostScaleR) + 8} y={ty(ghostTopH) + 4}
            fill="var(--ink-faint)" fontSize={9} fontFamily={FONT_FAMILY}>
            {ghostLabel}
          </text>,
        );
      }
    }

    // Outer wall silhouette — right side
    const rightD = catmullRomPath(outerWall, tx, ty);
    outlineEls.push(
      <path key="outline-r" d={rightD} fill="none" stroke={INK} strokeWidth={STROKE.outline.width} />,
    );

    // Outer wall silhouette — left side (mirrored)
    const leftD = catmullRomPath(outerWall, txMirror, ty);
    outlineEls.push(
      <path key="outline-l" d={leftD} fill="none" stroke={INK} strokeWidth={STROKE.outline.width} />,
    );

    // Bottom connection: outer wall base → foot ring (or flat bottom)
    const baseR = outerWall[0][0];
    const baseH = outerWall[0][1];
    const footTopR = foot.outerPath.length >= 2 ? foot.outerPath[0][0] : baseR;
    const footTopH = foot.outerPath.length >= 2 ? foot.outerPath[0][1] : baseH;

    if (footTopR < baseR) {
      // Foot is narrower than the outer wall base — draw angled lines
      // connecting the outer wall base to the foot ring top on each side,
      // then a horizontal bottom line across the foot width.
      outlineEls.push(
        <line key="base-to-foot-r" x1={tx(baseR)} y1={ty(baseH)} x2={tx(footTopR)} y2={ty(footTopH)}
          stroke={INK} strokeWidth={STROKE.outline.width} />,
        <line key="base-to-foot-l" x1={txMirror(baseR)} y1={ty(baseH)} x2={txMirror(footTopR)} y2={ty(footTopH)}
          stroke={INK} strokeWidth={STROKE.outline.width} />,
        <line key="bottom-line" x1={txMirror(footTopR)} y1={ty(footTopH)} x2={tx(footTopR)} y2={ty(footTopH)}
          stroke={INK} strokeWidth={STROKE.outline.width} />,
      );
    } else {
      // Foot matches or exceeds outer wall base — simple horizontal line
      outlineEls.push(
        <line key="bottom-line" x1={txMirror(baseR)} y1={ty(baseH)} x2={tx(baseR)} y2={ty(baseH)}
          stroke={INK} strokeWidth={STROKE.outline.width} />,
      );
    }

    // Inner wall — right side (structural weight)
    const innerWall = primary.innerWall;
    if (innerWall.length >= 2) {
      const innerR = catmullRomPath(innerWall, tx, ty);
      structuralEls.push(
        <path key="inner-r" d={innerR} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
      const innerL = catmullRomPath(innerWall, txMirror, ty);
      structuralEls.push(
        <path key="inner-l" d={innerL} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
    }

    // Floor rendering — in the elevation view the floor is visible as:
    // 1. Interior floor surface: horizontal line across the vessel interior at floorY
    // 2. Floor edge on each side: short segment connecting inner wall bottom to outer wall base
    const floorLine = primary.floorLine;
    if (floorLine.length >= 4) {
      const innerR = floorLine[0][0];
      const floorY = floorLine[0][1];
      const outerBase = floorLine[floorLine.length - 1][1];

      // Interior floor surface — horizontal line from -innerR to +innerR at floorY
      structuralEls.push(
        <line key="floor-interior"
          x1={txMirror(innerR)} y1={ty(floorY)} x2={tx(innerR)} y2={ty(floorY)}
          stroke={INK} strokeWidth={STROKE.structural.width} />,
      );

      // Floor edge — right side: vertical from inner wall bottom down to outer wall base level
      structuralEls.push(
        <line key="floor-edge-r"
          x1={tx(innerR)} y1={ty(floorY)} x2={tx(innerR)} y2={ty(outerBase)}
          stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
      // Floor edge — left side (mirrored)
      structuralEls.push(
        <line key="floor-edge-l"
          x1={txMirror(innerR)} y1={ty(floorY)} x2={txMirror(innerR)} y2={ty(outerBase)}
          stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
    }

    // Foot ring — right
    if (foot.outerPath.length >= 2) {
      const d = catmullRomPath(foot.outerPath, tx, ty);
      structuralEls.push(<path key="foot-r" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      const dL = catmullRomPath(foot.outerPath, txMirror, ty);
      structuralEls.push(<path key="foot-l" d={dL} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
    }

    // Foot inner path
    if (foot.innerPath.length >= 2) {
      const d = catmullRomPath(foot.innerPath, tx, ty);
      structuralEls.push(<path key="foot-inner-r" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      const dL = catmullRomPath(foot.innerPath, txMirror, ty);
      structuralEls.push(<path key="foot-inner-l" d={dL} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
    }

    // Foot base line (bottom of foot ring) and foot top line (top of foot ring)
    if (foot.outerPath.length >= 2 && foot.innerPath.length >= 2) {
      const outerBottom = foot.outerPath[foot.outerPath.length - 1];
      const innerBottom = foot.innerPath[foot.innerPath.length - 1];
      // Bottom of foot ring — right side
      structuralEls.push(
        <line key="foot-base-r" x1={tx(outerBottom[0])} y1={ty(outerBottom[1])} x2={tx(innerBottom[0])} y2={ty(innerBottom[1])}
          stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
      // Bottom of foot ring — left side
      structuralEls.push(
        <line key="foot-base-l" x1={txMirror(outerBottom[0])} y1={ty(outerBottom[1])} x2={txMirror(innerBottom[0])} y2={ty(innerBottom[1])}
          stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
      // Top of foot ring (connecting outer to inner at y=0)
      const outerTop = foot.outerPath[0];
      const innerTop = foot.innerPath[0];
      structuralEls.push(
        <line key="foot-top-r" x1={tx(outerTop[0])} y1={ty(outerTop[1])} x2={tx(innerTop[0])} y2={ty(innerTop[1])}
          stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
      structuralEls.push(
        <line key="foot-top-l" x1={txMirror(outerTop[0])} y1={ty(outerTop[1])} x2={txMirror(innerTop[0])} y2={ty(innerTop[1])}
          stroke={INK} strokeWidth={STROKE.structural.width} />,
      );
    }

    // Rim cap — connects outer wall top to inner wall top on each side
    if (outerWall.length > 0 && innerWall.length > 0) {
      const outerTop = outerWall[outerWall.length - 1];
      const innerTop = innerWall[innerWall.length - 1];

      // Right side rim cap
      structuralEls.push(
        <line key="rim-cap-r"
          x1={tx(innerTop[0])} y1={ty(innerTop[1])}
          x2={tx(outerTop[0])} y2={ty(outerTop[1])}
          stroke={INK} strokeWidth={STROKE.structural.width}
        />,
      );
      // Left side rim cap
      structuralEls.push(
        <line key="rim-cap-l"
          x1={txMirror(innerTop[0])} y1={ty(innerTop[1])}
          x2={txMirror(outerTop[0])} y2={ty(outerTop[1])}
          stroke={INK} strokeWidth={STROKE.structural.width}
        />,
      );

      // Rim top line connecting left outer to right outer (outline weight)
      outlineEls.push(
        <line key="rim-top"
          x1={txMirror(outerTop[0])} y1={ty(outerTop[1])}
          x2={tx(outerTop[0])} y2={ty(outerTop[1])}
          stroke={INK} strokeWidth={STROKE.outline.width}
        />,
      );

      // Inner rim line connecting left inner to right inner (structural weight)
      structuralEls.push(
        <line key="rim-inner-top"
          x1={txMirror(innerTop[0])} y1={ty(innerTop[1])}
          x2={tx(innerTop[0])} y2={ty(innerTop[1])}
          stroke={INK} strokeWidth={STROKE.structural.width}
        />,
      );
    }

    // Lid
    if (lid) {
      if (lid.outerPath.length >= 2) {
        const d = catmullRomPath(lid.outerPath, tx, ty);
        structuralEls.push(<path key="lid-r" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        const dL = catmullRomPath(lid.outerPath, txMirror, ty);
        structuralEls.push(<path key="lid-l" d={dL} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      }
      // Lid inner surface — shows lid wall thickness
      if (lid.innerPath.length >= 2) {
        const d = catmullRomPath(lid.innerPath, tx, ty);
        structuralEls.push(<path key="lid-inner-r" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        const dL = catmullRomPath(lid.innerPath, txMirror, ty);
        structuralEls.push(<path key="lid-inner-l" d={dL} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      }
      // Lid rim cap — connects outer to inner at the lid edge on each side
      if (lid.outerPath.length >= 2 && lid.innerPath.length >= 2) {
        const outerBase = lid.outerPath[0];
        const innerBase = lid.innerPath[0];
        structuralEls.push(
          <line key="lid-cap-r" x1={tx(outerBase[0])} y1={ty(outerBase[1])} x2={tx(innerBase[0])} y2={ty(innerBase[1])}
            stroke={INK} strokeWidth={STROKE.structural.width} />,
        );
        structuralEls.push(
          <line key="lid-cap-l" x1={txMirror(outerBase[0])} y1={ty(outerBase[1])} x2={txMirror(innerBase[0])} y2={ty(innerBase[1])}
            stroke={INK} strokeWidth={STROKE.structural.width} />,
        );
        // Lid top connecting line (outer to inner at the top)
        const outerTop = lid.outerPath[lid.outerPath.length - 1];
        const innerTop = lid.innerPath[lid.innerPath.length - 1];
        structuralEls.push(
          <line key="lid-top-r" x1={tx(outerTop[0])} y1={ty(outerTop[1])} x2={tx(innerTop[0])} y2={ty(innerTop[1])}
            stroke={INK} strokeWidth={STROKE.structural.width} />,
        );
        structuralEls.push(
          <line key="lid-top-l" x1={txMirror(outerTop[0])} y1={ty(outerTop[1])} x2={txMirror(innerTop[0])} y2={ty(innerTop[1])}
            stroke={INK} strokeWidth={STROKE.structural.width} />,
        );
      }
      if (lid.knobPath.length >= 2) {
        const d = catmullRomPath(lid.knobPath, tx, ty);
        structuralEls.push(<path key="knob-r" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        const dL = catmullRomPath(lid.knobPath, txMirror, ty);
        structuralEls.push(<path key="knob-l" d={dL} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      }
      // Knob inner path
      if (lid.knobInnerPath && lid.knobInnerPath.length >= 2) {
        const d = catmullRomPath(lid.knobInnerPath, tx, ty);
        structuralEls.push(<path key="knob-inner-r" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        const dL = catmullRomPath(lid.knobInnerPath, txMirror, ty);
        structuralEls.push(<path key="knob-inner-l" d={dL} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      }
    }

    // Handle (right side only — it's a side view)
    if (handle && handle.outerPath.length >= 2) {
      const hpts: ProfilePoint[] = handle.outerPath.map((p) => [p.x, p.y]);
      const d = catmullRomPath(hpts, tx, ty);
      structuralEls.push(<path key="handle-outer" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      if (handle.innerPath.length >= 2) {
        const ipts: ProfilePoint[] = handle.innerPath.map((p) => [p.x, p.y]);
        const di = catmullRomPath(ipts, tx, ty);
        structuralEls.push(<path key="handle-inner" d={di} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      }
    }

    // Spout (right side only)
    if (spout && spout.outerPath.length >= 2) {
      const opts: ProfilePoint[] = spout.outerPath.map((p) => [p.x, p.y]);
      const d = catmullRomPath(opts, tx, ty);
      structuralEls.push(<path key="spout-outer" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      if (spout.innerPath.length >= 2) {
        const ipts: ProfilePoint[] = spout.innerPath.map((p) => [p.x, p.y]);
        const di = catmullRomPath(ipts, tx, ty);
        structuralEls.push(<path key="spout-inner" d={di} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
      }
    }

    // Shrinkage overlay — full green-size silhouette with before/after dimensions
    if (showShrinkage && shrinkage > 0) {
      const greenScale = 1 / (1 - shrinkage);
      const txGreen = (r: number) => centerX + r * greenScale * scale;
      const txGreenMirror = (r: number) => centerX - r * greenScale * scale;
      const tyGreen = (h: number) => bottomY - (h - minH) * greenScale * scale;
      const shrinkStroke = { stroke: INK_LIGHT, strokeWidth: STROKE.construction.width, strokeDasharray: STROKE.construction.dash, fill: 'none' } as const;

      // Green-size outer walls (bilateral)
      constructionEls.push(
        <path key="shrink-r" d={catmullRomPath(outerWall, txGreen, tyGreen)} {...shrinkStroke} />,
        <path key="shrink-l" d={catmullRomPath(outerWall, txGreenMirror, tyGreen)} {...shrinkStroke} />,
      );

      // Green-size inner walls (bilateral)
      if (innerWall.length >= 2) {
        constructionEls.push(
          <path key="shrink-inner-r" d={catmullRomPath(innerWall, txGreen, tyGreen)} {...shrinkStroke} />,
          <path key="shrink-inner-l" d={catmullRomPath(innerWall, txGreenMirror, tyGreen)} {...shrinkStroke} />,
        );
      }

      // Before/after dimension annotations
      const rimR = outerWall[outerWall.length - 1][0];
      const rimH = outerWall[outerWall.length - 1][1];
      const baseR = outerWall[0][0];
      const baseH = outerWall[0][1];
      const firedRimDia = rimR * 2;
      const greenRimDia = firedRimDia * greenScale;
      const firedHeight = rimH - baseH;
      const greenHeight = firedHeight * greenScale;

      // Rim: fired → green
      annotationEls.push(
        <text key="shrink-rim" x={txGreen(rimR * greenScale) + 6} y={tyGreen(rimH) - 6}
          fill={INK_LIGHT} fontSize={FONT_SIZE - 1} fontFamily={FONT_FAMILY}>
          Rim: {fmt(firedRimDia)} {'→'} {fmt(greenRimDia)}
        </text>,
      );

      // Height: fired → green
      const midY = (tyGreen(rimH) + tyGreen(baseH)) / 2;
      annotationEls.push(
        <text key="shrink-height" x={txGreen(rimR * greenScale) + 6} y={midY}
          fill={INK_LIGHT} fontSize={FONT_SIZE - 1} fontFamily={FONT_FAMILY}>
          H: {fmt(firedHeight)} {'→'} {fmt(greenHeight)}
        </text>,
      );
    }

    // Key dimension annotations (gated by showDims)
    if (showDims) {
      const rimR = outerWall[outerWall.length - 1][0];
      const rimH = outerWall[outerWall.length - 1][1];
      const baseR = outerWall[0][0];
      const foot = assembly.footGeometry;
      const footR = foot.outerPath.length >= 2 ? foot.outerPath[0][0] : baseR;

      // Rim diameter (full diameter, above vessel)
      annotationEls.push(
        ...dimHorizontal({
          x1: txMirror(rimR), x2: tx(rimR),
          y: ty(rimH) - 8,
          featureY1: ty(rimH), featureY2: ty(rimH),
          label: `${fmt(rimR * 2)} rim`,
          key: 'dim-rim',
        }),
      );

      // Overall height (right side)
      annotationEls.push(
        ...dimVertical({
          y1: ty(maxH), y2: ty(minH),
          x: tx(maxR) + 15,
          featureX1: tx(maxR), featureX2: tx(maxR),
          label: fmt(profileH),
          key: 'dim-h',
        }),
      );

      // Belly diameter (if widest point differs from rim)
      let bellyR = 0;
      let bellyH = 0;
      for (const [r, h] of outerWall) {
        if (r > bellyR) { bellyR = r; bellyH = h; }
      }
      if (bellyR - rimR > 3) {
        annotationEls.push(
          ...dimHorizontal({
            x1: txMirror(bellyR), x2: tx(bellyR),
            y: ty(bellyH),
            featureY1: ty(bellyH), featureY2: ty(bellyH),
            label: `${fmt(bellyR * 2)} belly`,
            key: 'dim-belly',
          }),
        );
      }

      // Base/foot diameter (below vessel)
      annotationEls.push(
        ...dimHorizontal({
          x1: txMirror(footR), x2: tx(footR),
          y: ty(minH) + 18,
          featureY1: ty(minH), featureY2: ty(minH),
          label: `${fmt(footR * 2)} base`,
          key: 'dim-base',
        }),
      );
    }

    // Enhanced dims: metadata note block (right margin)
    if (showDims && design) {
      const noteX = tx(maxR) + 36;
      let noteY = ty(maxH) + 4;
      const lineH = 14;
      const noteLines: string[] = [];

      // Clay body
      if (design.clayBody.name) noteLines.push(design.clayBody.name);
      if (design.clayBody.cone) noteLines.push(`\u2206${design.clayBody.cone}`);
      if (design.clayBody.shrinkage > 0) noteLines.push(`${(design.clayBody.shrinkage * 100).toFixed(1)}% shrink`);

      // Glazes
      for (const g of design.glazes) {
        if (g.name) noteLines.push(g.name);
      }

      // Firing notes
      if (design.firingNotes) noteLines.push(design.firingNotes.slice(0, 40));

      // Volumes
      if (volumes) {
        if (volumes.interiorMl > 0) {
          const isImp = fmt(25.4).includes('in') || fmt(25.4).includes('"');
          noteLines.push(isImp
            ? `${(volumes.interiorMl / 29.5735).toFixed(1)} oz int`
            : `${Math.round(volumes.interiorMl)}ml int`);
        }
      }

      // Wall / floor thickness
      noteLines.push(`${fmt(design.vessel.wallThicknessMm)} wall`);
      noteLines.push(`${fmt(design.vessel.floorThicknessMm)} floor`);

      // Base diameter
      noteLines.push(`${fmt(design.vessel.baseDiameterMm)} base`);

      for (const line of noteLines) {
        annotationEls.push(
          <text key={`note-${noteY}`} x={noteX} y={noteY}
            fill={INK_LIGHT} fontSize={9} fontFamily={FONT_FAMILY}>
            {line}
          </text>,
        );
        noteY += lineH;
      }
    }

    return { constructionEls, structuralEls, outlineEls, annotationEls, tx, ty };
  }, [assembly, profile, wallThickness, showShrinkage, shrinkage, showDims, design, volumes, width, height, fmt, ghostProfile, ghostLabel]);

  // Insight overlays (balance, etc.) — same pattern as CrossSection
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { insights: insightData } = useInsights();
  const insightEls = useMemo(() => {
    if (!rendering) return null;
    const els: { construction: React.ReactElement[]; structural: React.ReactElement[]; annotation: React.ReactElement[] } = {
      construction: [], structural: [], annotation: [],
    };
    for (const overlay of insightData.allOverlays) {
      const el = overlay.render(rendering.tx, rendering.ty);
      if (!el) continue;
      switch (overlay.strokeLevel) {
        case 'structural': els.structural.push(el as React.ReactElement); break;
        case 'construction': els.construction.push(el as React.ReactElement); break;
        case 'annotation': els.annotation.push(el as React.ReactElement); break;
      }
    }
    return els;
  }, [rendering, insightData]);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      style={{ fontFamily: FONT_FAMILY }}
    >
      {rendering && (
        <>
          {rendering.constructionEls}
          {insightEls?.construction}
          {rendering.structuralEls}
          {insightEls?.structural}
          {rendering.outlineEls}
          {rendering.annotationEls}
          {insightEls?.annotation}
        </>
      )}
    </svg>
  );
}
