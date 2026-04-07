'use client';

import { useState } from 'react';
import type { AssemblyResult, ProfilePoint, PerforationConfig } from '@/lib/geometry/types';
import { shadeColor } from '@/lib/utils/color';

interface BowlRenderedProps {
  assembly: AssemblyResult;
  profile: ProfilePoint[];
  wallThickness: number;
  glazeHex: string;
  monochrome?: boolean;
  perforations?: PerforationConfig;
  width?: number;
  height?: number;
}

export function BowlRendered({
  assembly,
  profile,
  wallThickness,
  glazeHex,
  monochrome = false,
  perforations,
  width: containerW = 500,
  height: containerH = 400,
}: BowlRenderedProps) {
  const [rot, setRot] = useState({ yaw: 30, pitch: -25 });
  const [dragging, setDragging] = useState<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);

  const w = Math.min(containerW, 500);
  const h = Math.min(containerH, 400);

  const outer = profile;
  if (outer.length < 2) return null;

  const foot = assembly.footGeometry;
  const footH = foot.outerPath.length > 0
    ? Math.max(...foot.outerPath.map((p) => p[1])) - Math.min(...foot.outerPath.map((p) => p[1]))
    : 0;
  const footOR = foot.outerPath.length > 0
    ? Math.max(...foot.outerPath.map((p) => p[0]))
    : outer[0][0] + wallThickness;
  const maxH = outer[outer.length - 1][1] + footH;
  const maxR = Math.max(...outer.map((q) => q[0])) + wallThickness;
  const sc = Math.min((w - 40) / (maxR * 2), (h - 40) / maxH) * 0.8;
  const cx = w / 2;
  const cy = h - 30;

  const cosY = Math.cos((rot.yaw * Math.PI) / 180);
  const sinY = Math.sin((rot.yaw * Math.PI) / 180);
  const cosP = Math.cos((rot.pitch * Math.PI) / 180);
  const sinP = Math.sin((rot.pitch * Math.PI) / 180);

  const project = (r: number, height: number, angle: number): [number, number, number] => {
    const rad = (angle * Math.PI) / 180;
    const x3 = r * Math.cos(rad);
    const z3 = r * Math.sin(rad);
    const y3 = height;
    const rx = x3 * cosY - z3 * sinY;
    const rz = x3 * sinY + z3 * cosY;
    const ry = y3 * cosP - rz * sinP;
    const rz2 = y3 * sinP + rz * cosP;
    return [cx + rx * sc, cy - ry * sc, rz2];
  };

  const onDown = (e: React.MouseEvent | React.TouchEvent) => {
    const ev = 'touches' in e ? e.touches[0] : e;
    setDragging({ x: ev.clientX, y: ev.clientY, yaw: rot.yaw, pitch: rot.pitch });
  };
  const onMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!dragging) return;
    e.preventDefault();
    const ev = 'touches' in e ? e.touches[0] : e;
    setRot({
      yaw: dragging.yaw + (ev.clientX - dragging.x) * 0.5,
      pitch: Math.max(-80, Math.min(-5, dragging.pitch + (ev.clientY - dragging.y) * 0.3)),
    });
  };
  const onUp = () => setDragging(null);

  // Light direction: upper-left-front, normalized
  const lx = -0.5, ly = 0.7, lz = -0.5;
  const lLen = Math.sqrt(lx * lx + ly * ly + lz * lz);
  const lightDir: [number, number, number] = [lx / lLen, ly / lLen, lz / lLen];

  const slices = 32;
  const step = 360 / slices;
  const elements: { z: number; el: React.ReactElement }[] = [];

  const baseColor = monochrome ? '#9e9e9e' : glazeHex;
  const highlight = monochrome ? '#d0d0d0' : shadeColor(baseColor, 25);
  const midLight = monochrome ? '#b8b8b8' : shadeColor(baseColor, 10);
  const midShadow = monochrome ? '#868686' : shadeColor(baseColor, -10);
  const shadow = monochrome ? '#6a6a6a' : shadeColor(baseColor, -25);
  const deepShadow = monochrome ? '#505050' : shadeColor(baseColor, -35);
  const edgeColor = monochrome ? '#3a3a3a' : shadeColor(baseColor, -45);

  // Outer wall strips
  for (let i = 0; i < slices; i++) {
    const a1 = i * step;
    const a2 = (i + 1) * step;
    const aMid = (a1 + a2) / 2;
    const aMidRad = (aMid * Math.PI) / 180;

    const nx = Math.cos(aMidRad), nz = Math.sin(aMidRad), ny = 0.15;
    const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz);
    const rnx = (nx / nLen) * cosY - (nz / nLen) * sinY;
    const rny = ny / nLen;
    const rnz = (nx / nLen) * sinY + (nz / nLen) * cosY;
    const dot = rnx * lightDir[0] + rny * lightDir[1] + rnz * lightDir[2];
    const lit = Math.max(0, Math.min(1, (dot + 1) / 2));

    let fillColor: string;
    if (lit > 0.8) fillColor = highlight;
    else if (lit > 0.6) fillColor = midLight;
    else if (lit > 0.4) fillColor = baseColor;
    else if (lit > 0.25) fillColor = midShadow;
    else if (lit > 0.12) fillColor = shadow;
    else fillColor = deepShadow;

    const leftPts = outer.map(([r, ht]) => project(r + wallThickness, ht + footH, a1));
    const rightPts = outer.map(([r, ht]) => project(r + wallThickness, ht + footH, a2));
    const polyPts = [...leftPts, ...rightPts.slice().reverse()];
    const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
    const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;

    elements.push({
      z: avgZ,
      el: <path key={`s${i}`} d={pathD} fill={fillColor} stroke={edgeColor} strokeWidth={0.3} opacity={0.92} />,
    });

    // Hatching on shadow-side strips
    if (lit < 0.3) {
      const hatchLines: string[] = [];
      const numHatch = lit < 0.15 ? 5 : 3;
      for (let hi = 1; hi <= numHatch; hi++) {
        const t = hi / (numHatch + 1);
        const hIdx = Math.min(outer.length - 1, Math.floor(t * outer.length));
        const hIdx2 = Math.min(outer.length - 1, Math.max(0, hIdx + Math.floor(outer.length * 0.3)));
        const p1 = leftPts[hIdx];
        const p2 = rightPts[hIdx2];
        if (p1 && p2) {
          hatchLines.push(`M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}L${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`);
        }
      }
      if (hatchLines.length > 0) {
        elements.push({
          z: avgZ - 0.01,
          el: <path key={`h${i}`} d={hatchLines.join(' ')} fill="none" stroke={edgeColor} strokeWidth={0.5} opacity={0.35} />,
        });
      }
    }
  }

  // Foot ring strips — revolve both outer and inner paths
  const footOuter = foot.outerPath;
  const footInner = foot.innerPath;
  if (footOuter.length >= 2) {
    for (let i = 0; i < slices; i++) {
      const a1 = i * step, a2 = (i + 1) * step;
      const aMidRad = ((a1 + a2) / 2 * Math.PI) / 180;
      const nx = Math.cos(aMidRad), nz = Math.sin(aMidRad);
      const rnx = nx * cosY - nz * sinY;
      const dotFoot = rnx * lightDir[0] + (nx * sinY + nz * cosY) * lightDir[2];
      const litFoot = Math.max(0, Math.min(1, (dotFoot + 1) / 2));

      let fillColor: string;
      if (litFoot > 0.6) fillColor = shadeColor(baseColor, -5);
      else if (litFoot > 0.3) fillColor = shadeColor(baseColor, -15);
      else fillColor = shadeColor(baseColor, -30);

      // Outer wall of foot ring
      const leftPts = footOuter.map(([r, ht]) => project(r, footH + ht, a1));
      const rightPts = footOuter.map(([r, ht]) => project(r, footH + ht, a2));
      const polyPts = [...leftPts, ...rightPts.slice().reverse()];
      const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
      const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;

      elements.push({
        z: avgZ,
        el: <path key={`fo${i}`} d={pathD} fill={fillColor} stroke={edgeColor} strokeWidth={0.2} opacity={0.85} />,
      });

      // Inner wall of foot ring (faces inward — reversed normal)
      if (footInner.length >= 2) {
        const innerFill = litFoot > 0.5 ? shadeColor(baseColor, -20) : shadeColor(baseColor, -35);
        const iLeftPts = footInner.map(([r, ht]) => project(r, footH + ht, a1));
        const iRightPts = footInner.map(([r, ht]) => project(r, footH + ht, a2));
        const iPoly = [...iLeftPts, ...iRightPts.slice().reverse()];
        const iPathD = iPoly.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
        const iAvgZ = iPoly.reduce((s, pt) => s + pt[2], 0) / iPoly.length;

        elements.push({
          z: iAvgZ,
          el: <path key={`fi${i}`} d={iPathD} fill={innerFill} stroke={edgeColor} strokeWidth={0.15} opacity={0.7} />,
        });
      }
    }

    // Foot ring bottom annulus (between outer and inner at the bottom)
    if (footInner.length >= 2) {
      const footBottomOuter = footOuter[footOuter.length - 1];
      const footBottomInner = footInner[footInner.length - 1];
      for (let i = 0; i < slices; i++) {
        const a1 = i * step, a2 = (i + 1) * step;
        const o1 = project(footBottomOuter[0], footH + footBottomOuter[1], a1);
        const o2 = project(footBottomOuter[0], footH + footBottomOuter[1], a2);
        const i1 = project(footBottomInner[0], footH + footBottomInner[1], a1);
        const i2 = project(footBottomInner[0], footH + footBottomInner[1], a2);
        const quad = [o1, o2, i2, i1];
        const qPath = quad.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
        const qZ = quad.reduce((s, pt) => s + pt[2], 0) / 4;
        elements.push({
          z: qZ + 0.01,
          el: <path key={`fb${i}`} d={qPath} fill={shadeColor(baseColor, -30)} stroke={edgeColor} strokeWidth={0.15} opacity={0.6} />,
        });
      }
    }
  }

  // Interior strips (visible when tilted)
  const interiorColor = shadeColor(baseColor, 15);
  const interiorShadow = shadeColor(baseColor, 5);
  for (let i = 0; i < slices; i++) {
    const a1 = i * step, a2 = (i + 1) * step;
    const aMidRad = ((a1 + a2) / 2 * Math.PI) / 180;
    const nx = -Math.cos(aMidRad), nz = -Math.sin(aMidRad);
    const rnx = nx * cosY - nz * sinY;
    const dotInner = rnx * lightDir[0] + 0.3 * lightDir[1] + (nx * sinY + nz * cosY) * lightDir[2];
    const litInner = Math.max(0, Math.min(1, (dotInner + 1) / 2));

    const leftPts = outer.map(([r, ht]) => project(r, ht + footH, a1));
    const rightPts = outer.map(([r, ht]) => project(r, ht + footH, a2));
    const polyPts = [...leftPts, ...rightPts.slice().reverse()];
    const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
    const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;

    elements.push({
      z: avgZ,
      el: <path key={`in${i}`} d={pathD} fill={litInner > 0.5 ? interiorColor : interiorShadow} stroke={edgeColor} strokeWidth={0.15} opacity={0.7} />,
    });
  }

  // Rim ring highlight
  const rimR = outer[outer.length - 1][0];
  const rimH = outer[outer.length - 1][1] + footH;
  const rimPtsOuter: [number, number, number][] = [];
  const rimPtsInner: [number, number, number][] = [];
  for (let a = 0; a <= 360; a += 5) {
    rimPtsOuter.push(project(rimR + wallThickness, rimH, a));
    rimPtsInner.push(project(rimR, rimH, a));
  }
  const rimOuterD = rimPtsOuter.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
  const rimInnerD = rimPtsInner.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
  elements.push({
    z: -300,
    el: (
      <g key="rim-top">
        <path d={rimOuterD + ' ' + rimInnerD} fill={highlight} fillRule="evenodd" stroke={edgeColor} strokeWidth={0.6} opacity={0.85} />
      </g>
    ),
  });

  // Bottom disc — recessed area inside foot ring at vessel base height
  const footIR = footInner.length > 0 ? footInner[0][0] : footOR;
  const bottomPts: [number, number, number][] = [];
  for (let a = 0; a <= 360; a += 10) bottomPts.push(project(footIR, footH, a));
  elements.push({
    z: 300,
    el: (
      <path
        key="bottom"
        d={bottomPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z'}
        fill={deepShadow}
        stroke={edgeColor}
        strokeWidth={0.3}
        opacity={0.6}
      />
    ),
  });

  // ---- Lid ----
  const lid = assembly.lidGeometry;
  if (lid) {
    const lidBase = rimH;
    const lidColor = monochrome ? '#b0b0b0' : shadeColor(baseColor, 8);
    const lidShadow = monochrome ? '#8a8a8a' : shadeColor(baseColor, -8);
    const lidHighlight = monochrome ? '#c8c8c8' : shadeColor(baseColor, 20);

    // Lid body strips — revolve the outer path
    const lidOuter = lid.outerPath;
    if (lidOuter.length >= 2) {
      for (let i = 0; i < slices; i++) {
        const a1 = i * step, a2 = (i + 1) * step;
        const aMidRad = ((a1 + a2) / 2 * Math.PI) / 180;
        const nx = Math.cos(aMidRad), nz = Math.sin(aMidRad);
        const rnx = nx * cosY - nz * sinY;
        const dot = rnx * lightDir[0] + 0.3 * lightDir[1] + (nx * sinY + nz * cosY) * lightDir[2];
        const lit = Math.max(0, Math.min(1, (dot + 1) / 2));
        const fill = lit > 0.6 ? lidHighlight : lit > 0.3 ? lidColor : lidShadow;

        const leftPts = lidOuter.map(([r, ht]) => project(r, ht - lidOuter[0][1] + lidBase, a1));
        const rightPts = lidOuter.map(([r, ht]) => project(r, ht - lidOuter[0][1] + lidBase, a2));
        const polyPts = [...leftPts, ...rightPts.slice().reverse()];
        const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
        const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;
        elements.push({ z: avgZ, el: <path key={`lid${i}`} d={pathD} fill={fill} stroke={edgeColor} strokeWidth={0.2} opacity={0.88} /> });
      }
    }

    // Lid top disc
    const lidTopPt = lidOuter[lidOuter.length - 1];
    if (lidTopPt && lidTopPt[0] > 1) {
      const discPts: [number, number, number][] = [];
      const discY = lidTopPt[1] - lidOuter[0][1] + lidBase;
      for (let a = 0; a <= 360; a += 10) discPts.push(project(lidTopPt[0], discY, a));
      const dPath = discPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
      elements.push({ z: -301, el: <path key="lid-top" d={dPath} fill={lidHighlight} stroke={edgeColor} strokeWidth={0.4} opacity={0.85} /> });
    }

    // Knob strips
    const knob = lid.knobPath;
    if (knob.length >= 2) {
      const knobColor = monochrome ? '#a0a0a0' : shadeColor(baseColor, -5);
      const knobHL = monochrome ? '#c0c0c0' : shadeColor(baseColor, 12);
      for (let i = 0; i < slices; i++) {
        const a1 = i * step, a2 = (i + 1) * step;
        const aMidRad = ((a1 + a2) / 2 * Math.PI) / 180;
        const nx = Math.cos(aMidRad), nz = Math.sin(aMidRad);
        const rnx = nx * cosY - nz * sinY;
        const dot = rnx * lightDir[0] + 0.5 * lightDir[1] + (nx * sinY + nz * cosY) * lightDir[2];
        const lit = Math.max(0, Math.min(1, (dot + 1) / 2));
        const fill = lit > 0.5 ? knobHL : knobColor;

        const leftPts = knob.map(([r, ht]) => project(r, ht - lidOuter[0][1] + lidBase, a1));
        const rightPts = knob.map(([r, ht]) => project(r, ht - lidOuter[0][1] + lidBase, a2));
        const polyPts = [...leftPts, ...rightPts.slice().reverse()];
        const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
        const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;
        elements.push({ z: avgZ - 0.1, el: <path key={`knob${i}`} d={pathD} fill={fill} stroke={edgeColor} strokeWidth={0.2} opacity={0.9} /> });
      }
    }
  }

  // ---- Handle ----
  const handle = assembly.handleGeometry;
  if (handle) {
    const handleColor = monochrome ? '#9a9a9a' : shadeColor(baseColor, -10);
    const handleHL = monochrome ? '#b8b8b8' : shadeColor(baseColor, 5);
    const outer2d = handle.outerPath;
    const inner2d = handle.innerPath;
    if (outer2d.length >= 2 && inner2d.length >= 2) {
      const handleAngle = 0;
      const hw = handle.widthMm / 2;

      // Compute angular half-span at each outer point based on width and radius
      const outerAngles = outer2d.map(({ x: hx }) => {
        const r = hx + wallThickness;
        return r > 0 ? (hw / r) * (180 / Math.PI) : 8;
      });

      // Cross-section thickness profile: round/oval taper at edges, flat is uniform
      const csShape = handle.crossSection;
      const numStrips = 6;
      for (let si = 0; si < numStrips; si++) {
        const t1 = si / numStrips;
        const t2 = (si + 1) / numStrips;
        // Map t from 0..1 to -1..1 for cross-section
        const u1 = t1 * 2 - 1;
        const u2 = t2 * 2 - 1;

        // Cross-section thickness multiplier (1 at center, 0 at edges for round)
        let thickMult1: number, thickMult2: number;
        switch (csShape) {
          case 'round':
            thickMult1 = Math.sqrt(1 - u1 * u1);
            thickMult2 = Math.sqrt(1 - u2 * u2);
            break;
          case 'oval':
            thickMult1 = Math.sqrt(1 - u1 * u1) * 0.7 + 0.3;
            thickMult2 = Math.sqrt(1 - u2 * u2) * 0.7 + 0.3;
            break;
          case 'D-section':
            thickMult1 = u1 < 0 ? 1 : Math.sqrt(1 - u1 * u1);
            thickMult2 = u2 < 0 ? 1 : Math.sqrt(1 - u2 * u2);
            break;
          case 'flat':
          default:
            thickMult1 = 1;
            thickMult2 = 1;
        }

        // For each strip, build left/right edge from outer path
        const leftPts = outer2d.map(({ x: hx, y: hy }, pi) => {
          const span = outerAngles[pi];
          const a = handleAngle + span * u1;
          const thickness = handle.thicknessMm * thickMult1;
          return project(hx + wallThickness + thickness * 0.3, hy + footH, a);
        });
        const rightPts = outer2d.map(({ x: hx, y: hy }, pi) => {
          const span = outerAngles[pi];
          const a = handleAngle + span * u2;
          const thickness = handle.thicknessMm * thickMult2;
          return project(hx + wallThickness + thickness * 0.3, hy + footH, a);
        });

        const polyPts = [...leftPts, ...rightPts.slice().reverse()];
        const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
        const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;

        // Lighting based on strip position (edge strips darker)
        const aMidRad = (handleAngle * Math.PI) / 180;
        const nx = Math.cos(aMidRad), nz = Math.sin(aMidRad);
        const rnx = nx * cosY - nz * sinY;
        const facingUp = (thickMult1 + thickMult2) / 2;
        const dot = rnx * lightDir[0] + facingUp * 0.3 * lightDir[1] + (nx * sinY + nz * cosY) * lightDir[2];
        const lit = Math.max(0, Math.min(1, (dot + 1) / 2));
        const fill = lit > 0.5 ? handleHL : handleColor;

        elements.push({ z: avgZ - 0.05, el: <path key={`handle-s${si}`} d={pathD} fill={fill} stroke={edgeColor} strokeWidth={0.3} opacity={0.9} /> });
      }
    }
  }

  // ---- Spout ----
  const spout = assembly.spoutGeometry;
  if (spout && spout.outerPath.length >= 2) {
    const spoutColor = monochrome ? '#9a9a9a' : shadeColor(baseColor, -10);
    const spoutHL = monochrome ? '#b8b8b8' : shadeColor(baseColor, 5);
    const spoutAngle = 180; // spout sits opposite the handle
    const spoutSlabAngles = [-10, -4, 4, 10];
    for (let si = 0; si < spoutSlabAngles.length - 1; si++) {
      const a1 = spoutAngle + spoutSlabAngles[si];
      const a2 = spoutAngle + spoutSlabAngles[si + 1];
      const aMidRad = (spoutAngle * Math.PI) / 180;
      const nx = Math.cos(aMidRad), nz = Math.sin(aMidRad);
      const rnx = nx * cosY - nz * sinY;
      const dot = rnx * lightDir[0] + 0.2 * lightDir[1] + (nx * sinY + nz * cosY) * lightDir[2];
      const lit = Math.max(0, Math.min(1, (dot + 1) / 2));
      const fill = lit > 0.5 ? spoutHL : spoutColor;

      const leftPts = spout.outerPath.map(({ x: sx, y: sy }) =>
        project(sx + wallThickness, sy + footH, a1),
      );
      const rightPts = spout.outerPath.map(({ x: sx, y: sy }) =>
        project(sx + wallThickness, sy + footH, a2),
      );
      const polyPts = [...leftPts, ...rightPts.slice().reverse()];
      const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
      const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;
      elements.push({ z: avgZ - 0.05, el: <path key={`spout${si}`} d={pathD} fill={fill} stroke={edgeColor} strokeWidth={0.3} opacity={0.9} /> });
    }
  }

  // ---- Pedestal foot ----
  const pedestal = foot.pedestalPath;
  const pedestalBase = foot.basePath;
  if (pedestal && pedestal.length >= 2) {
    const pedColor = monochrome ? '#8a8a8a' : shadeColor(baseColor, -15);
    const pedHL = monochrome ? '#a8a8a8' : shadeColor(baseColor, -3);
    // Revolve pedestal stem
    for (let i = 0; i < slices; i++) {
      const a1 = i * step, a2 = (i + 1) * step;
      const aMidRad = ((a1 + a2) / 2 * Math.PI) / 180;
      const nx = Math.cos(aMidRad), nz = Math.sin(aMidRad);
      const rnx = nx * cosY - nz * sinY;
      const dot = rnx * lightDir[0] + 0.1 * lightDir[1] + (nx * sinY + nz * cosY) * lightDir[2];
      const lit = Math.max(0, Math.min(1, (dot + 1) / 2));
      const fill = lit > 0.4 ? pedHL : pedColor;

      const leftPts = pedestal.map(([r, ht]) => project(r, ht, a1));
      const rightPts = pedestal.map(([r, ht]) => project(r, ht, a2));
      const polyPts = [...leftPts, ...rightPts.slice().reverse()];
      const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
      const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;
      elements.push({ z: avgZ, el: <path key={`ped${i}`} d={pathD} fill={fill} stroke={edgeColor} strokeWidth={0.2} opacity={0.88} /> });
    }

    // Pedestal base disc
    if (pedestalBase && pedestalBase.length >= 2) {
      const baseR = Math.max(...pedestalBase.map(([r]) => r));
      const baseY2 = Math.min(...pedestalBase.map(([, h]) => h));
      const discPts: [number, number, number][] = [];
      for (let a = 0; a <= 360; a += 10) discPts.push(project(baseR, baseY2, a));
      const dPath = discPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
      elements.push({ z: 301, el: <path key="ped-base" d={dPath} fill={pedColor} stroke={edgeColor} strokeWidth={0.3} opacity={0.7} /> });
    }
  }

  // ---- Drain flange ----
  const drainFlange = foot.drainFlangePath;
  if (drainFlange && drainFlange.length >= 2) {
    const flangeColor = monochrome ? '#8a8a8a' : shadeColor(baseColor, -18);
    const flangeHL = monochrome ? '#a0a0a0' : shadeColor(baseColor, -5);
    for (let i = 0; i < slices; i++) {
      const a1 = i * step, a2 = (i + 1) * step;
      const aMidRad = ((a1 + a2) / 2 * Math.PI) / 180;
      const nx = Math.cos(aMidRad), nz = Math.sin(aMidRad);
      const rnx = nx * cosY - nz * sinY;
      const dot = rnx * lightDir[0] + (nx * sinY + nz * cosY) * lightDir[2];
      const lit = Math.max(0, Math.min(1, (dot + 1) / 2));
      const fill = lit > 0.4 ? flangeHL : flangeColor;

      const leftPts = drainFlange.map(([r, ht]) => project(r, ht, a1));
      const rightPts = drainFlange.map(([r, ht]) => project(r, ht, a2));
      const polyPts = [...leftPts, ...rightPts.slice().reverse()];
      const pathD = polyPts.map((pt, j) => `${j === 0 ? 'M' : 'L'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + 'Z';
      const avgZ = polyPts.reduce((s, pt) => s + pt[2], 0) / polyPts.length;
      elements.push({ z: avgZ, el: <path key={`drain${i}`} d={pathD} fill={fill} stroke={edgeColor} strokeWidth={0.2} opacity={0.85} /> });
    }
  }

  // ---- Perforations ----
  if (perforations && perforations.holeDiameterMm > 0) {
    const holeR = perforations.holeDiameterMm / 2;
    const startH = perforations.startHeightNorm * (outer[outer.length - 1][1]);
    const endH = perforations.endHeightNorm * (outer[outer.length - 1][1]);
    const spacing = perforations.spacingMm;
    const holeColor = 'var(--paper-warm)';

    // Generate hole positions based on pattern
    const holes: { angle: number; height: number; radius: number }[] = [];
    if (perforations.pattern === 'radial') {
      const numRings = Math.max(1, Math.floor((endH - startH) / spacing));
      for (let ring = 0; ring <= numRings; ring++) {
        const normH = startH + (ring / numRings) * (endH - startH);
        // Interpolate radius at this height
        const pIdx = outer.findIndex(([, h]) => h >= normH);
        const wallR = pIdx > 0
          ? outer[pIdx - 1][0] + (outer[pIdx][0] - outer[pIdx - 1][0]) * ((normH - outer[pIdx - 1][1]) / (outer[pIdx][1] - outer[pIdx - 1][1]))
          : outer[0][0];
        const circumference = 2 * Math.PI * (wallR + wallThickness);
        const numHoles = Math.max(4, Math.floor(circumference / spacing));
        for (let j = 0; j < numHoles; j++) {
          holes.push({ angle: (j / numHoles) * 360, height: normH, radius: wallR + wallThickness });
        }
      }
    } else {
      // Grid pattern — rows at fixed heights, columns at fixed angles
      const numRows = Math.max(1, Math.floor((endH - startH) / spacing));
      for (let row = 0; row <= numRows; row++) {
        const normH = startH + (row / numRows) * (endH - startH);
        const pIdx = outer.findIndex(([, h]) => h >= normH);
        const wallR = pIdx > 0
          ? outer[pIdx - 1][0] + (outer[pIdx][0] - outer[pIdx - 1][0]) * ((normH - outer[pIdx - 1][1]) / (outer[pIdx][1] - outer[pIdx - 1][1]))
          : outer[0][0];
        const circumference = 2 * Math.PI * (wallR + wallThickness);
        const numCols = Math.max(4, Math.floor(circumference / spacing));
        const offset = row % 2 === 0 ? 0 : 0.5 / numCols * 360; // stagger alternate rows
        for (let col = 0; col < numCols; col++) {
          holes.push({ angle: (col / numCols) * 360 + offset, height: normH, radius: wallR + wallThickness });
        }
      }
    }

    // Render holes as dark circles on the vessel surface
    for (let hi = 0; hi < holes.length; hi++) {
      const hole = holes[hi];
      const center = project(hole.radius, hole.height + footH, hole.angle);
      // Only render front-facing holes (z < 0 means facing viewer)
      if (center[2] < 0) {
        const screenR = holeR * sc * 0.8;
        elements.push({
          z: center[2] - 0.2,
          el: <circle key={`perf${hi}`} cx={center[0]} cy={center[1]} r={Math.max(1, screenR)} fill={holeColor} stroke={edgeColor} strokeWidth={0.3} opacity={0.9} />,
        });
      }
    }
  }

  // Sort back-to-front
  elements.sort((a, b) => b.z - a.z);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      style={{
        width: '100%',
        maxWidth: w,
        cursor: dragging ? 'grabbing' : 'grab',
        userSelect: 'none',
        touchAction: 'none',
      }}
      className="bg-[var(--paper-warm)] rounded-sm"
      onMouseDown={onDown}
      onMouseMove={onMove}
      onMouseUp={onUp}
      onMouseLeave={onUp}
      onTouchStart={onDown}
      onTouchMove={onMove}
      onTouchEnd={onUp}
    >
      {elements.map((e) => e.el)}
      <text
        x={w - 8}
        y={h - 8}
        textAnchor="end"
        fontSize="7"
        fill="var(--text-muted)"
        fontFamily="var(--font-ibm-plex-mono)"
        opacity={0.5}
      >
        drag to rotate
      </text>
    </svg>
  );
}
