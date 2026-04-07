'use client';

import { useMemo } from 'react';
import type { AssemblyResult, ProfilePoint, Point } from '@/lib/geometry/types';
import { catmullRomPath } from '@/lib/geometry/curves';
import { rimGeometry, type RimTypeKey } from '@/lib/geometry/rim-types';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type DetailRegion = 'rim' | 'foot' | 'lid' | 'handle' | 'spout';

interface DetailViewProps {
  assembly: AssemblyResult;
  region: DetailRegion;
  rimTypeKey: string;
  wallThickness: number;
  rimLipHeight: number;
  rimOverhang: number;
  rimFlare: number;
  rimCustomPath?: import('@/lib/geometry/types').Point[];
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
const PADDING = 40;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pointCatmullRomPath(
  points: Point[],
  tx: (r: number) => number,
  ty: (h: number) => number,
  tension = 0.5,
): string {
  if (points.length < 2) return '';
  if (points.length === 2) {
    return `M${tx(points[0].x).toFixed(1)} ${ty(points[0].y).toFixed(1)} L${tx(points[1].x).toFixed(1)} ${ty(points[1].y).toFixed(1)}`;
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

export function DetailView({
  assembly,
  region,
  rimTypeKey,
  wallThickness,
  rimLipHeight,
  rimOverhang,
  rimFlare,
  rimCustomPath,
  formatDim,
  width = 600,
  height = 600,
  className,
}: DetailViewProps) {
  const fmt = formatDim ?? ((mm: number) => `${mm.toFixed(1)}mm`);

  const rendering = useMemo(() => {
    const primary = assembly.profiles[0];
    if (!primary) return null;

    const outerWall = primary.outerWall;
    const innerWall = primary.innerWall;
    if (outerWall.length < 2) return null;

    const wallMinH = outerWall[0][1];
    const wallMaxH = outerWall[outerWall.length - 1][1];
    const wallH = wallMaxH - wallMinH;

    // Determine the clip region in mm coordinates
    let clipMinH: number;
    let clipMaxH: number;
    let clipMinR: number;
    let clipMaxR: number;

    switch (region) {
      case 'rim': {
        clipMinH = wallMaxH - wallH * 0.25;
        clipMaxH = wallMaxH + rimLipHeight + 5;
        clipMinR = -2;
        clipMaxR = Math.max(...outerWall.map(([r]) => r)) + rimOverhang + 5;
        break;
      }
      case 'foot': {
        const foot = assembly.footGeometry;
        const footMinH = Math.min(...foot.outerPath.map(([, h]) => h), 0);
        clipMinH = footMinH - 2;
        clipMaxH = wallMinH + wallH * 0.3;
        clipMinR = -2;
        clipMaxR = Math.max(...foot.outerPath.map(([r]) => r), ...outerWall.slice(0, 3).map(([r]) => r)) + 5;
        break;
      }
      case 'lid': {
        const lid = assembly.lidGeometry;
        if (!lid) return null;
        const lidHs = lid.outerPath.map(([, h]) => h);
        const knobHs = lid.knobPath.map(([, h]) => h);
        const allH = [...lidHs, ...knobHs];
        const allR = [...lid.outerPath.map(([r]) => r), ...lid.knobPath.map(([r]) => r)];
        clipMinH = Math.min(...allH) - 5;
        clipMaxH = Math.max(...allH) + 5;
        clipMinR = -2;
        clipMaxR = Math.max(...allR) + 5;
        // Include some vessel rim context
        clipMinH = Math.min(clipMinH, wallMaxH - wallH * 0.15);
        break;
      }
      case 'handle': {
        const handle = assembly.handleGeometry;
        if (!handle) return null;
        clipMinH = handle.attachBottomMm - 5;
        clipMaxH = handle.attachTopMm + 5;
        clipMinR = -2;
        clipMaxR = Math.max(...handle.outerPath.map((p) => p.x)) + 5;
        break;
      }
      case 'spout': {
        const spout = assembly.spoutGeometry;
        if (!spout) return null;
        const spoutHs = spout.outerPath.map((p) => p.y);
        const spoutRs = spout.outerPath.map((p) => p.x);
        clipMinH = Math.min(...spoutHs) - 5;
        clipMaxH = Math.max(...spoutHs) + 5;
        clipMinR = -2;
        clipMaxR = Math.max(...spoutRs) + 5;
        // Include some vessel wall context around attachment height
        clipMinH = Math.min(clipMinH, spout.attachHeightMm - wallH * 0.1);
        break;
      }
    }

    const clipW = clipMaxR - clipMinR;
    const clipH = clipMaxH - clipMinH;
    if (clipW <= 0 || clipH <= 0) return null;

    const drawW = width - PADDING * 2;
    const drawH = height - PADDING * 2;
    const scale = Math.min(drawW / clipW, drawH / clipH) * 0.9;

    const offsetX = PADDING + (drawW - clipW * scale) / 2;
    const offsetY = PADDING + (drawH - clipH * scale) / 2;

    const tx = (r: number) => offsetX + (r - clipMinR) * scale;
    const ty = (h: number) => offsetY + (clipMaxH - h) * scale;

    const elements: React.ReactElement[] = [];

    // Centerline at r=0
    if (clipMinR <= 0 && clipMaxR > 0) {
      elements.push(
        <line key="cl" x1={tx(0)} y1={ty(clipMinH)} x2={tx(0)} y2={ty(clipMaxH)}
          stroke={INK_LIGHT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
      );
    }

    // Outer wall (clipped section)
    const outerClipped = outerWall.filter(([, h]) => h >= clipMinH - 10 && h <= clipMaxH + 10);
    if (outerClipped.length >= 2) {
      const d = catmullRomPath(outerClipped, tx, ty);
      elements.push(<path key="outer" d={d} fill="none" stroke={INK} strokeWidth={STROKE.outline.width} />);
    }

    // Inner wall (clipped section)
    const innerClipped = innerWall.filter(([, h]) => h >= clipMinH - 10 && h <= clipMaxH + 10);
    if (innerClipped.length >= 2) {
      const d = catmullRomPath(innerClipped, tx, ty);
      elements.push(<path key="inner" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
    }

    // Region-specific rendering
    switch (region) {
      case 'rim': {
        // Rim geometry — custom path overrides when present
        const topOuter = outerWall[outerWall.length - 1];
        const topInner = innerWall[innerWall.length - 1];
        if (rimCustomPath && rimCustomPath.length >= 3) {
          const offsetPts = rimCustomPath.map((p) => ({ x: p.x, y: p.y + topOuter[1] }));
          let d = '';
          for (let i = 0; i < offsetPts.length; i++) {
            const cmd = i === 0 ? 'M' : 'L';
            d += `${cmd}${tx(offsetPts[i].x).toFixed(1)},${ty(offsetPts[i].y).toFixed(1)}`;
          }
          if (d) {
            elements.push(<path key="rim" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
          }
        } else {
          const rimResult = rimGeometry(
            rimTypeKey as RimTypeKey, topInner[0], topOuter[0], topOuter[1],
            rimLipHeight, rimOverhang, wallThickness, rimFlare, tx, ty, 'R',
          );
          if (rimResult) {
            elements.push(<path key="rim" d={rimResult.path} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
          }
        }
        // Annotations
        elements.push(
          <text key="dim-lip" x={tx(topOuter[0]) + 8} y={ty(topOuter[1] + rimLipHeight / 2)}
            fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} dominantBaseline="middle">
            {fmt(rimLipHeight)} lip
          </text>,
        );
        elements.push(
          <text key="dim-wt" x={tx((topInner[0] + topOuter[0]) / 2)} y={ty(topOuter[1]) + 16}
            fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} textAnchor="middle">
            {fmt(wallThickness)} wall
          </text>,
        );
        break;
      }
      case 'foot': {
        const foot = assembly.footGeometry;
        if (foot.outerPath.length >= 2) {
          const d = catmullRomPath(foot.outerPath, tx, ty);
          elements.push(<path key="foot-outer" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }
        if (foot.innerPath.length >= 2) {
          const d = catmullRomPath(foot.innerPath, tx, ty);
          elements.push(<path key="foot-inner" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }
        // Foot connecting lines (base and top horizontals)
        if (foot.outerPath.length >= 2 && foot.innerPath.length >= 2) {
          const outerBottom = foot.outerPath[foot.outerPath.length - 1];
          const innerBottom = foot.innerPath[foot.innerPath.length - 1];
          elements.push(
            <line key="foot-base" x1={tx(outerBottom[0])} y1={ty(outerBottom[1])} x2={tx(innerBottom[0])} y2={ty(innerBottom[1])}
              stroke={INK} strokeWidth={STROKE.structural.width} />,
          );
          const outerTop = foot.outerPath[0];
          const innerTop = foot.innerPath[0];
          elements.push(
            <line key="foot-top" x1={tx(outerTop[0])} y1={ty(outerTop[1])} x2={tx(innerTop[0])} y2={ty(innerTop[1])}
              stroke={INK} strokeWidth={STROKE.structural.width} />,
          );
        }
        // Floor line — straight segments (L-shaped step, not spline)
        const floor = primary.floorLine;
        if (floor.length >= 2) {
          let d = `M${tx(floor[0][0]).toFixed(1)} ${ty(floor[0][1]).toFixed(1)}`;
          for (let i = 1; i < floor.length; i++) {
            d += ` L${tx(floor[i][0]).toFixed(1)} ${ty(floor[i][1]).toFixed(1)}`;
          }
          elements.push(<path key="floor" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }
        // Annotations
        const footR = Math.max(...foot.outerPath.map(([r]) => r));
        const footH = Math.max(...foot.outerPath.map(([, h]) => h)) - Math.min(...foot.outerPath.map(([, h]) => h));
        elements.push(
          <text key="dim-foot-d" x={tx(footR / 2)} y={ty(-1) + 16}
            fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} textAnchor="middle">
            {fmt(footR * 2)} foot dia
          </text>,
        );
        if (footH > 0) {
          elements.push(
            <text key="dim-foot-h" x={tx(footR) + 8} y={ty(footH / 2)}
              fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} dominantBaseline="middle">
              {fmt(footH)} h
            </text>,
          );
        }
        break;
      }
      case 'lid': {
        const lid = assembly.lidGeometry;
        if (!lid) break;
        if (lid.outerPath.length >= 2) {
          const d = catmullRomPath(lid.outerPath, tx, ty);
          elements.push(<path key="lid-outer" d={d} fill="none" stroke={INK} strokeWidth={STROKE.outline.width} />);
        }
        if (lid.knobPath.length >= 2) {
          const d = catmullRomPath(lid.knobPath, tx, ty);
          elements.push(<path key="lid-knob" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }
        if (lid.seatPath.length >= 2) {
          const d = catmullRomPath(lid.seatPath, tx, ty);
          elements.push(<path key="lid-seat" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }
        // Annotations
        const lidHs = lid.outerPath.map(([, h]) => h);
        const lidH = Math.max(...lidHs) - Math.min(...lidHs);
        const lidR = Math.max(...lid.outerPath.map(([r]) => r));
        if (lidH > 0) {
          elements.push(
            <text key="dim-lid-h" x={tx(lidR) + 8} y={ty(Math.min(...lidHs) + lidH / 2)}
              fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} dominantBaseline="middle">
              {fmt(lidH)} h
            </text>,
          );
        }
        elements.push(
          <text key="dim-lid-d" x={tx(lidR / 2)} y={ty(Math.min(...lidHs)) + 16}
            fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} textAnchor="middle">
            {fmt(lidR * 2)} dia
          </text>,
        );
        break;
      }
      case 'handle': {
        const handle = assembly.handleGeometry;
        if (!handle) break;
        if (handle.outerPath.length >= 2) {
          const d = pointCatmullRomPath(handle.outerPath, tx, ty);
          elements.push(<path key="h-outer" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }
        if (handle.innerPath.length >= 2) {
          const d = pointCatmullRomPath(handle.innerPath, tx, ty);
          elements.push(<path key="h-inner" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }

        // Cross-section inset: draw the handle cross-section at mid-span
        const midIdx = Math.floor(handle.outerPath.length / 2);
        const midPt = handle.outerPath[midIdx];
        if (midPt) {
          const w = handle.widthMm;
          const t = handle.thicknessMm;
          const cs = handle.crossSection;
          // Position the cross-section inset in the top-right of the detail view
          const insetCx = width - PADDING - 30;
          const insetCy = PADDING + 40;
          const insetScale = Math.min(40 / w, 40 / t);
          const sw = w * insetScale;
          const sh = t * insetScale;

          // Draw cross-section shape
          let csPath: string;
          switch (cs) {
            case 'round':
              csPath = `M${insetCx} ${insetCy - sh / 2} A${sw / 2} ${sh / 2} 0 1 1 ${insetCx} ${insetCy + sh / 2} A${sw / 2} ${sh / 2} 0 1 1 ${insetCx} ${insetCy - sh / 2}Z`;
              break;
            case 'oval':
              csPath = `M${insetCx} ${insetCy - sh / 2} A${sw / 2} ${sh / 2} 0 1 1 ${insetCx} ${insetCy + sh / 2} A${sw / 2} ${sh / 2} 0 1 1 ${insetCx} ${insetCy - sh / 2}Z`;
              break;
            case 'D-section': {
              // Flat on one side, rounded on the other
              const r = sw / 2;
              csPath = `M${insetCx - r} ${insetCy - sh / 2} L${insetCx - r} ${insetCy + sh / 2} A${r} ${sh / 2} 0 0 0 ${insetCx - r} ${insetCy - sh / 2}Z`;
              break;
            }
            case 'flat':
            default: {
              const hw = sw / 2, hh = sh / 2;
              // Rounded rectangle
              const cr = Math.min(hw, hh) * 0.2;
              csPath = `M${insetCx - hw + cr} ${insetCy - hh} L${insetCx + hw - cr} ${insetCy - hh} Q${insetCx + hw} ${insetCy - hh} ${insetCx + hw} ${insetCy - hh + cr} L${insetCx + hw} ${insetCy + hh - cr} Q${insetCx + hw} ${insetCy + hh} ${insetCx + hw - cr} ${insetCy + hh} L${insetCx - hw + cr} ${insetCy + hh} Q${insetCx - hw} ${insetCy + hh} ${insetCx - hw} ${insetCy + hh - cr} L${insetCx - hw} ${insetCy - hh + cr} Q${insetCx - hw} ${insetCy - hh} ${insetCx - hw + cr} ${insetCy - hh}Z`;
              break;
            }
          }
          elements.push(<path key="cs-shape" d={csPath} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
          // Cross-section label
          elements.push(
            <text key="cs-label" x={insetCx} y={insetCy + sh / 2 + 14}
              fill={INK_LIGHT} fontSize={9} fontFamily={FONT_FAMILY} textAnchor="middle">
              {fmt(w)} x {fmt(t)} {cs}
            </text>,
          );

          // Leader line from mid-handle to inset
          elements.push(
            <line key="cs-leader"
              x1={tx(midPt.x)} y1={ty(midPt.y)} x2={insetCx - sw / 2 - 8} y2={insetCy}
              stroke={INK_LIGHT} strokeWidth={STROKE.annotation.width} strokeDasharray="3 3" />,
          );
        }

        // Annotations
        elements.push(
          <text key="dim-proj" x={tx(Math.max(...handle.outerPath.map((p) => p.x))) + 8}
            y={ty((handle.attachTopMm + handle.attachBottomMm) / 2)}
            fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} dominantBaseline="middle">
            {fmt(handle.projectionMm)} proj
          </text>,
        );
        break;
      }
      case 'spout': {
        const spout = assembly.spoutGeometry;
        if (!spout) break;
        if (spout.outerPath.length >= 2) {
          const d = pointCatmullRomPath(spout.outerPath, tx, ty);
          elements.push(<path key="s-outer" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }
        if (spout.innerPath.length >= 2) {
          const d = pointCatmullRomPath(spout.innerPath, tx, ty);
          elements.push(<path key="s-inner" d={d} fill="none" stroke={INK} strokeWidth={STROKE.structural.width} />);
        }
        // Annotations
        elements.push(
          <text key="dim-angle" x={tx(Math.max(...spout.outerPath.map((p) => p.x))) + 8}
            y={ty(spout.attachHeightMm)}
            fill={INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY} dominantBaseline="middle">
            {spout.angleDeg.toFixed(0)}{'\u00b0'}
          </text>,
        );
        break;
      }
    }

    // Region label
    const labels: Record<DetailRegion, string> = { rim: 'RIM DETAIL', foot: 'FOOT DETAIL', lid: 'LID DETAIL', handle: 'HANDLE DETAIL', spout: 'SPOUT DETAIL' };
    elements.push(
      <text key="label" x={width / 2} y={20} textAnchor="middle"
        fill={INK_LIGHT} fontSize={10} fontFamily={FONT_FAMILY} fontWeight={400} letterSpacing="0.05em">
        {labels[region]}
      </text>,
    );

    return elements;
  }, [assembly, region, rimTypeKey, wallThickness, rimLipHeight, rimOverhang, rimFlare, rimCustomPath, width, height, fmt]);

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
