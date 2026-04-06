// ---------------------------------------------------------------------------
// Formbook — Isometric projection of a rotationally symmetric vessel
// ---------------------------------------------------------------------------
//
// Projects a vessel profile (r, y pairs in mm) into an isometric SVG drawing
// with three stroke-weight layers: outline, structural, construction.
//
// Standard isometric projection at angleDeg (typically 30 degrees):
//   Right silhouette: x_svg = cx + r * cos(angle), y_svg = cy - y + r * sin(angle)
//   Left silhouette:  x_svg = cx - r * cos(angle), y_svg = cy - y + r * sin(angle)
//
// The vessel is rotationally symmetric and viewed from front-right-above.
// ---------------------------------------------------------------------------

import type {
  ProfilePoint,
  IsoParams,
  IsoGeometry,
  IsoPath,
  IsoEllipse,
  HandleGeometry,
  LidGeometry,
  FootGeometry,
  SpoutGeometry,
  CompanionGeometry,
  PerforationConfig,
} from './types';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEG_TO_RAD = Math.PI / 180;

// ---------------------------------------------------------------------------
// Projection helpers
// ---------------------------------------------------------------------------

/**
 * Precomputed trig values for the isometric angle so every projection call
 * doesn't recompute them.
 */
interface IsoTrig {
  cosA: number;
  sinA: number;
}

function isoTrig(angleDeg: number): IsoTrig {
  const rad = angleDeg * DEG_TO_RAD;
  return { cosA: Math.cos(rad), sinA: Math.sin(rad) };
}

/**
 * Project a point on the right silhouette of the vessel (positive-r side).
 * `r` is the radius in px, `y` is the height in px (bottom = 0, up = positive).
 */
function projectRight(
  r: number,
  y: number,
  cx: number,
  cy: number,
  trig: IsoTrig,
): { x: number; y: number } {
  return {
    x: cx + r * trig.cosA,
    y: cy - y + r * trig.sinA,
  };
}

/**
 * Project a point on the left silhouette (negative-r side).
 */
function projectLeft(
  r: number,
  y: number,
  cx: number,
  cy: number,
  trig: IsoTrig,
): { x: number; y: number } {
  return {
    x: cx - r * trig.cosA,
    y: cy - y + r * trig.sinA,
  };
}

// ---------------------------------------------------------------------------
// SVG path builders
// ---------------------------------------------------------------------------

/**
 * Build an SVG path `d` string from an array of projected {x, y} points.
 * Uses straight line segments (M...L...L...).
 */
function linearPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  const [first, ...rest] = pts;
  const segments = rest.map((p) => `L${fmt(p.x)} ${fmt(p.y)}`);
  return `M${fmt(first.x)} ${fmt(first.y)} ${segments.join(' ')}`;
}

/**
 * Build a smooth SVG path using Catmull-Rom cubic Bezier curves.
 * For paths with fewer than 3 points, falls back to linear segments.
 * Operates on already-projected SVG coordinates.
 */
export function smoothPath(
  pts: { x: number; y: number }[],
  tension: number = 0.5,
): string {
  if (pts.length === 0) return '';
  if (pts.length < 3) return linearPath(pts);

  // Duplicate first/last for endpoint tangents
  const padded = [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${fmt(pts[0].x)} ${fmt(pts[0].y)}`;

  for (let i = 1; i < padded.length - 2; i++) {
    const p0 = padded[i - 1];
    const p1 = padded[i];
    const p2 = padded[i + 1];
    const p3 = padded[i + 2];

    const cp1x = p1.x + (p2.x - p0.x) / (6 * tension);
    const cp1y = p1.y + (p2.y - p0.y) / (6 * tension);
    const cp2x = p2.x - (p3.x - p1.x) / (6 * tension);
    const cp2y = p2.y - (p3.y - p1.y) / (6 * tension);

    d += ` C${fmt(cp1x)} ${fmt(cp1y)},${fmt(cp2x)} ${fmt(cp2y)},${fmt(p2.x)} ${fmt(p2.y)}`;
  }

  return d;
}

/**
 * Build an SVG ellipse as a path `d` string so it can be returned alongside
 * other paths in the same array. Uses two arc commands to draw a full ellipse.
 */
function ellipseToPath(cx: number, cy: number, rx: number, ry: number): string {
  // Two half-arcs (top half then bottom half)
  return [
    `M${fmt(cx - rx)} ${fmt(cy)}`,
    `A${fmt(rx)} ${fmt(ry)} 0 1 1 ${fmt(cx + rx)} ${fmt(cy)}`,
    `A${fmt(rx)} ${fmt(ry)} 0 1 1 ${fmt(cx - rx)} ${fmt(cy)}`,
    'Z',
  ].join(' ');
}

/** Round to 2 decimal places for compact SVG output. */
function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

// ---------------------------------------------------------------------------
// Profile scaling
// ---------------------------------------------------------------------------

/**
 * Convert profile points from mm to px and flip so that y=0 is the bottom
 * of the form. Returns [radius_px, height_px] tuples ordered bottom-to-top.
 */
function scaleProfile(
  profile: ProfilePoint[],
  scale: number,
): { r: number; y: number }[] {
  if (profile.length === 0) return [];

  // Profile points are [radius_mm, height_mm].
  // height_mm may be ordered top-to-bottom or bottom-to-top depending on
  // the profile source. Normalize so y increases upward.
  const scaled = profile.map(([rMm, yMm]) => ({
    r: rMm * scale,
    y: yMm * scale,
  }));

  // Ensure ascending y order (bottom to top).
  const minY = Math.min(...scaled.map((p) => p.y));
  const shifted = scaled.map((p) => ({ r: p.r, y: p.y - minY }));

  // Sort by y ascending so path goes from bottom to top.
  shifted.sort((a, b) => a.y - b.y);
  return shifted;
}

// ---------------------------------------------------------------------------
// Bounds tracker
// ---------------------------------------------------------------------------

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function emptyBounds(): Bounds {
  return {
    minX: Infinity,
    minY: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
  };
}

function expandBounds(b: Bounds, x: number, y: number): void {
  if (x < b.minX) b.minX = x;
  if (y < b.minY) b.minY = y;
  if (x > b.maxX) b.maxX = x;
  if (y > b.maxY) b.maxY = y;
}

function expandBoundsEllipse(
  b: Bounds,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): void {
  expandBounds(b, cx - rx, cy - ry);
  expandBounds(b, cx + rx, cy + ry);
}

// ---------------------------------------------------------------------------
// Ellipse helpers
// ---------------------------------------------------------------------------

function makeEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  strokeLevel: IsoEllipse['strokeLevel'],
): IsoEllipse {
  return { cx, cy, rx, ry, strokeLevel };
}

// ---------------------------------------------------------------------------
// Main projection function
// ---------------------------------------------------------------------------

/**
 * Additional vessel data needed beyond what IsoParams provides.
 * Passed alongside the profile to give the projection enough information
 * to draw foot, inner wall, lid, and handle geometry.
 */
export interface IsoVesselData {
  wallThickness: number;     // mm
  footGeometry?: FootGeometry;
  lidGeometry?: LidGeometry;
  handleGeometry?: HandleGeometry;
  spoutGeometry?: SpoutGeometry;
  companionGeometry?: CompanionGeometry[];
  perforations?: PerforationConfig;
}

/**
 * Project a rotationally symmetric vessel profile into isometric SVG geometry.
 *
 * @param profile - Outer wall profile as [radius_mm, height_mm] tuples
 * @param params  - Isometric projection parameters (viewport center, scale, angle)
 * @param vessel  - Additional vessel dimensions for inner wall, foot, lid, handle
 * @returns IsoGeometry with SVG path data grouped by stroke weight
 */
export function projectIsometric(
  profile: ProfilePoint[],
  params: IsoParams,
  vessel: IsoVesselData,
): IsoGeometry {
  const { cx, cy, scale, angleDeg, showLid, lidLiftMm, footDropMm = 0, handleShiftMm = 0, spoutShiftMm = 0 } = params;
  const trig = isoTrig(angleDeg);
  const bounds = emptyBounds();

  const fill: IsoPath[] = [];
  const outline: IsoPath[] = [];
  const structural: IsoPath[] = [];
  const construction: IsoPath[] = [];

  // Scale profile to px
  const pts = scaleProfile(profile, scale);
  if (pts.length === 0) {
    return {
      fill: [],
      outline: [],
      structural: [],
      construction: [],
      topEllipse: makeEllipse(cx, cy, 0, 0, 'outline'),
    };
  }

  // Key dimensions
  const topPt = pts[pts.length - 1]; // highest point (rim)
  const botPt = pts[0];              // lowest point (base)
  const rimR = topPt.r;
  const rimY = topPt.y;

  // -----------------------------------------------------------------------
  // 1. Outer silhouette (outline weight)
  // -----------------------------------------------------------------------

  // Right silhouette: project profile points with positive r
  const rightPts = pts.map((p) => projectRight(p.r, p.y, cx, cy, trig));
  // Left silhouette: project profile points with negative r (mirror)
  const leftPts = pts.map((p) => projectLeft(p.r, p.y, cx, cy, trig));

  // Track bounds
  for (const p of rightPts) expandBounds(bounds, p.x, p.y);
  for (const p of leftPts) expandBounds(bounds, p.x, p.y);

  // Right path goes bottom to top
  outline.push({
    d: smoothPath(rightPts),
    label: 'right-silhouette',
  });

  // Left path goes bottom to top
  outline.push({
    d: smoothPath(leftPts),
    label: 'left-silhouette',
  });

  // Bottom connecting arc: connect left base to right base via an ellipse arc
  // at the bottom of the form.
  const baseR = botPt.r;
  const baseY = botPt.y;
  if (baseR > 0) {
    const leftBase = projectLeft(baseR, baseY, cx, cy, trig);
    const rightBase = projectRight(baseR, baseY, cx, cy, trig);
    const baseRx = baseR * trig.cosA;
    const baseRy = baseR * trig.sinA;
    // Front arc (visible, below the form) connecting left to right
    const bottomArc = [
      `M${fmt(leftBase.x)} ${fmt(leftBase.y)}`,
      `A${fmt(baseRx)} ${fmt(baseRy)} 0 0 0 ${fmt(rightBase.x)} ${fmt(rightBase.y)}`,
    ].join(' ');
    outline.push({ d: bottomArc, label: 'bottom-arc' });
    expandBoundsEllipse(bounds, cx, cy - baseY + baseR * trig.sinA, baseRx, baseRy);
  }

  // -----------------------------------------------------------------------
  // 2. Top ellipse (outline weight) — the rim opening
  // -----------------------------------------------------------------------

  const topEllipseCy = cy - rimY + rimR * trig.sinA;
  const topEllipseRx = rimR * trig.cosA;
  const topEllipseRy = rimR * trig.sinA;

  const topEllipse = makeEllipse(cx, topEllipseCy, topEllipseRx, topEllipseRy, 'outline');

  outline.push({
    d: ellipseToPath(cx, topEllipseCy, topEllipseRx, topEllipseRy),
    label: 'top-ellipse',
  });
  expandBoundsEllipse(bounds, cx, topEllipseCy, topEllipseRx, topEllipseRy);

  // -----------------------------------------------------------------------
  // 3. Inner rim ellipse (structural weight) — interior visible from above
  // -----------------------------------------------------------------------
  // The inner wall at the rim has radius = rimR - wallThickness.
  // It's visible from the slightly-above eye level.

  let innerEllipse: IsoEllipse | undefined;
  const innerRimR = (rimR / scale - vessel.wallThickness) * scale;

  if (innerRimR > 0) {
    const innerRx = innerRimR * trig.cosA;
    const innerRy = innerRimR * trig.sinA;
    // The inner ellipse sits at the same height as the top ellipse
    // (the rim lip is thin; the inner edge is at the same y level).
    const innerCy = topEllipseCy;

    innerEllipse = makeEllipse(cx, innerCy, innerRx, innerRy, 'structural');

    structural.push({
      d: ellipseToPath(cx, innerCy, innerRx, innerRy),
      label: 'inner-rim-ellipse',
    });
    expandBoundsEllipse(bounds, cx, innerCy, innerRx, innerRy);
  }

  // -----------------------------------------------------------------------
  // 4. Near centerline (construction weight, dashed)
  // -----------------------------------------------------------------------
  // The front meridian (0 degrees) projects to x = cx. Vertical construction
  // line running the full height of the form.

  const centerlineTop = cy - rimY;
  const centerlineBot = cy - baseY;
  construction.push({
    d: `M${fmt(cx)} ${fmt(centerlineTop)} L${fmt(cx)} ${fmt(centerlineBot)}`,
    label: 'near-centerline',
  });
  expandBounds(bounds, cx, centerlineTop);
  expandBounds(bounds, cx, centerlineBot);

  // -----------------------------------------------------------------------
  // 5. Foot ring ellipse (structural weight)
  // -----------------------------------------------------------------------

  let footEllipse: IsoEllipse | undefined;

  const footDropPx = footDropMm * scale;

  if (vessel.footGeometry) {
    const foot = vessel.footGeometry;

    // Use the outer path of the foot to determine the foot ring radius and height.
    // The foot's outerPath gives [radius_mm, height_mm] tuples.
    // The foot ring is drawn as an ellipse at the bottom of the foot.
    if (foot.outerPath.length > 0) {
      const footBottomPt = foot.outerPath[0]; // bottom of foot
      const footR = footBottomPt[0] * scale;
      const footY = footBottomPt[1] * scale - footDropPx;

      if (footR > 0) {
        const footRx = footR * trig.cosA;
        const footRy = footR * trig.sinA;
        const footCy = cy - footY + footR * trig.sinA;

        footEllipse = makeEllipse(cx, footCy, footRx, footRy, 'structural');

        structural.push({
          d: ellipseToPath(cx, footCy, footRx, footRy),
          label: 'foot-ellipse',
        });
        expandBoundsEllipse(bounds, cx, footCy, footRx, footRy);
      }
    }

    // Underside fill — the shadow region between the vessel base and the foot.
    // Closed path: front arc of base ellipse → right edge down → front arc of
    // foot ellipse (reversed) → left edge up → close.
    if (baseR > 0 && footEllipse && footEllipse.rx > 0) {
      const leftBase = projectLeft(baseR, baseY, cx, cy, trig);
      const rightBase = projectRight(baseR, baseY, cx, cy, trig);
      const baseRx = baseR * trig.cosA;
      const baseRy = baseR * trig.sinA;
      const fRx = footEllipse.rx;
      const fRy = footEllipse.ry;
      const fCy = footEllipse.cy;
      const fLeft = { x: cx - fRx, y: fCy };
      const fRight = { x: cx + fRx, y: fCy };

      const undersidePath = [
        // Front arc of base ellipse (left → right)
        `M${fmt(leftBase.x)} ${fmt(leftBase.y)}`,
        `A${fmt(baseRx)} ${fmt(baseRy)} 0 0 0 ${fmt(rightBase.x)} ${fmt(rightBase.y)}`,
        // Line down to foot ellipse right
        `L${fmt(fRight.x)} ${fmt(fRight.y)}`,
        // Front arc of foot ellipse (right → left, reversed)
        `A${fmt(fRx)} ${fmt(fRy)} 0 0 1 ${fmt(fLeft.x)} ${fmt(fLeft.y)}`,
        // Close back to start
        'Z',
      ].join(' ');

      fill.push({ d: undersidePath, label: 'underside-fill' });
    }

    // Foot silhouette paths (right and left) when exploded
    if (foot.outerPath.length > 1 && footDropPx > 0) {
      const footSilPts = foot.outerPath.map(([rMm, yMm]) => ({
        r: rMm * scale,
        y: yMm * scale - footDropPx,
      }));
      const footRight = footSilPts.map((p) => projectRight(p.r, p.y, cx, cy, trig));
      const footLeft = footSilPts.map((p) => projectLeft(p.r, p.y, cx, cy, trig));
      structural.push({ d: smoothPath(footRight), label: 'foot-outline-right' });
      structural.push({ d: smoothPath(footLeft), label: 'foot-outline-left' });
      for (const p of footRight) expandBounds(bounds, p.x, p.y);
      for (const p of footLeft) expandBounds(bounds, p.x, p.y);
    }

    // Inner foot ring ellipse (structural) — at the table level (bottom of foot)
    // Don't use scaleProfile: foot y-coordinates are negative (below vessel
    // base) and normalizing them to 0 would place them inside the vessel.
    if (foot.innerPath.length > 1) {
      const ifBottomPt = foot.innerPath[foot.innerPath.length - 1]; // lowest y
      const ifR = ifBottomPt[0] * scale;
      const ifY = ifBottomPt[1] * scale - footDropPx;
      if (ifR > 0) {
        const ifRx = ifR * trig.cosA;
        const ifRy = ifR * trig.sinA;
        const ifCy = cy - ifY + ifR * trig.sinA;
        structural.push({
          d: ellipseToPath(cx, ifCy, ifRx, ifRy),
          label: 'foot-inner-ellipse',
        });
        expandBoundsEllipse(bounds, cx, ifCy, ifRx, ifRy);

        // Foot ring annular fill — front half between outer and inner foot
        // ellipses, showing the foot ring cross-section mass.
        if (footEllipse && footEllipse.rx > 0) {
          const oRx = footEllipse.rx;
          const oRy = footEllipse.ry;
          const oCy = footEllipse.cy;
          const footRingFill = [
            // Front arc of outer foot ellipse (left → right)
            `M${fmt(cx - oRx)} ${fmt(oCy)}`,
            `A${fmt(oRx)} ${fmt(oRy)} 0 0 0 ${fmt(cx + oRx)} ${fmt(oCy)}`,
            // Line inward to inner ellipse right
            `L${fmt(cx + ifRx)} ${fmt(ifCy)}`,
            // Front arc of inner foot ellipse (right → left, reversed)
            `A${fmt(ifRx)} ${fmt(ifRy)} 0 0 1 ${fmt(cx - ifRx)} ${fmt(ifCy)}`,
            // Close
            'Z',
          ].join(' ');
          fill.push({ d: footRingFill, label: 'foot-ring-fill' });
        }
      }
    }

    // Pedestal stem (structural weight)
    // Direct scaling — preserves negative y positions below the vessel.
    if (foot.style === 'pedestal' && foot.pedestalPath && foot.pedestalPath.length > 0) {
      const stemPts = foot.pedestalPath.map(([rMm, yMm]) => ({
        r: rMm * scale,
        y: yMm * scale - footDropPx,
      }));
      const stemRight = stemPts.map((p) => projectRight(p.r, p.y, cx, cy, trig));
      const stemLeft = stemPts.map((p) => projectLeft(p.r, p.y, cx, cy, trig));

      structural.push({
        d: smoothPath(stemRight),
        label: 'pedestal-stem-right',
      });
      structural.push({
        d: smoothPath(stemLeft),
        label: 'pedestal-stem-left',
      });

      for (const p of stemRight) expandBounds(bounds, p.x, p.y);
      for (const p of stemLeft) expandBounds(bounds, p.x, p.y);

      // Base disc ellipse
      if (foot.basePath && foot.basePath.length > 0) {
        const baseDiscPt = foot.basePath[0]; // first point has the base radius
        const bdR = baseDiscPt[0] * scale;
        const bdY = baseDiscPt[1] * scale - footDropPx;
        if (bdR > 0) {
          const bdRx = bdR * trig.cosA;
          const bdRy = bdR * trig.sinA;
          const bdCy = cy - bdY + bdR * trig.sinA;
          structural.push({
            d: ellipseToPath(cx, bdCy, bdRx, bdRy),
            label: 'pedestal-base-ellipse',
          });
          expandBoundsEllipse(bounds, cx, bdCy, bdRx, bdRy);
        }
      }
    }
  }

  // -----------------------------------------------------------------------
  // 6. Handle geometry (structural weight)
  // -----------------------------------------------------------------------

  if (vessel.handleGeometry) {
    const handle = vessel.handleGeometry;
    const handlePaths = projectHandle(handle, pts, cx, cy, scale, trig, bounds, handleShiftMm);
    structural.push(...handlePaths.structural);
    construction.push(...handlePaths.construction);
  }

  // -----------------------------------------------------------------------
  // 6b. Spout geometry (structural + construction)
  // -----------------------------------------------------------------------

  if (vessel.spoutGeometry) {
    const spoutPaths = projectSpout(vessel.spoutGeometry, cx, cy, scale, trig, bounds, spoutShiftMm);
    structural.push(...spoutPaths.structural);
    construction.push(...spoutPaths.construction);
  }

  // -----------------------------------------------------------------------
  // 6c. Companion geometry (combined profile + join ellipse)
  // -----------------------------------------------------------------------

  if (vessel.companionGeometry) {
    for (const cg of vessel.companionGeometry) {
      const compPts = scaleProfile(cg.outerPath, scale);
      if (compPts.length > 0) {
        const compRight = compPts.map((p) => projectRight(p.r, p.y, cx, cy, trig));
        const compLeft = compPts.map((p) => projectLeft(p.r, p.y, cx, cy, trig));

        outline.push({ d: smoothPath(compRight), label: 'companion-right' });
        outline.push({ d: smoothPath(compLeft), label: 'companion-left' });

        for (const p of compRight) expandBounds(bounds, p.x, p.y);
        for (const p of compLeft) expandBounds(bounds, p.x, p.y);
      }

      // Join height ellipse at structural weight
      const joinYPx = cg.joinHeightMm * scale;
      // Interpolate the companion outer radius at the join height
      const joinR = compPts.length > 0
        ? interpolateRadius(compPts, joinYPx)
        : 0;

      if (joinR > 0) {
        const joinRx = joinR * trig.cosA;
        const joinRy = joinR * trig.sinA;
        const joinCy = cy - joinYPx + joinR * trig.sinA;
        structural.push({
          d: ellipseToPath(cx, joinCy, joinRx, joinRy),
          label: 'companion-join-ellipse',
        });
        expandBoundsEllipse(bounds, cx, joinCy, joinRx, joinRy);
      }
    }
  }

  // -----------------------------------------------------------------------
  // 6d. Perforations — small ellipses on the front surface
  // -----------------------------------------------------------------------

  if (vessel.perforations) {
    const config = vessel.perforations;
    const totalH = rimY - botPt.y;
    if (totalH > 0 && config.holeDiameterMm > 0 && config.spacingMm > 0) {
      const startY = botPt.y + config.startHeightNorm * totalH;
      const endY = botPt.y + config.endHeightNorm * totalH;
      const holeR = (config.holeDiameterMm / 2) * scale;
      const spacing = (config.spacingMm + config.holeDiameterMm) * scale;

      let py = startY * scale + spacing / 2;
      const endYPx = endY * scale;

      while (py + holeR <= endYPx) {
        // Get radius at this height
        const wallR = interpolateRadius(pts, py);
        if (wallR > 0) {
          // Draw holes as small ellipses on the front face
          // Front face is at angle 0 (projects to x = cx + r * cos, y = cy - h + r * sin)
          const projPt = projectRight(wallR * 0.98, py, cx, cy, trig);
          const holeRx = holeR * trig.cosA;
          const holeRy = holeR * trig.sinA;

          if (holeRx > 0.3 && holeRy > 0.3) {
            construction.push({
              d: ellipseToPath(projPt.x, projPt.y, Math.max(holeRx, 0.5), Math.max(holeRy, 0.5)),
              label: `perf-${Math.round(py)}`,
            });
          }
        }
        py += spacing;
      }
    }
  }

  // -----------------------------------------------------------------------
  // 7. Lid geometry (structural + outline)
  // -----------------------------------------------------------------------

  let lidEllipse: IsoEllipse | undefined;

  if (vessel.lidGeometry && showLid) {
    const lid = vessel.lidGeometry;
    // lid.liftOffsetMm is already baked into the lid geometry's y coordinates
    // (baseY = topY + liftOffset in assembly.ts). Only add the extra visual
    // float (lidLiftMm) here to avoid double-counting.
    const liftPx = lidLiftMm * scale;
    const lidResult = projectLid(lid, cx, cy, scale, trig, liftPx, bounds);
    structural.push(...lidResult.structural);
    outline.push(...lidResult.outline);
    lidEllipse = lidResult.lidEllipse;
  }

  // -----------------------------------------------------------------------
  // Finalize bounds (add padding)
  // -----------------------------------------------------------------------

  if (!isFinite(bounds.minX)) {
    // Degenerate case: no geometry generated meaningful bounds
    bounds.minX = cx - 50;
    bounds.minY = cy - 100;
    bounds.maxX = cx + 50;
    bounds.maxY = cy + 10;
  }

  return {
    fill,
    outline,
    structural,
    construction,
    topEllipse,
    innerEllipse,
    footEllipse,
    lidEllipse,
  };
}

// ---------------------------------------------------------------------------
// Handle projection
// ---------------------------------------------------------------------------

interface HandleProjectionResult {
  structural: IsoPath[];
  construction: IsoPath[];
}

/**
 * Project handle geometry into isometric space.
 *
 * The handle is drawn on the right side of the vessel. For lug handles
 * (bilateral), both left and right sides are drawn.
 *
 * The handle's outerPath and innerPath are in vessel-local coordinates
 * (x = distance from vessel wall, y = height from base in mm). We project
 * them by adding the vessel wall radius at the attachment height.
 */
function projectHandle(
  handle: HandleGeometry,
  vesselPts: { r: number; y: number }[],
  cx: number,
  cy: number,
  scale: number,
  trig: IsoTrig,
  bounds: Bounds,
  shiftMm = 0,
): HandleProjectionResult {
  const structural: IsoPath[] = [];
  const constructionPaths: IsoPath[] = [];
  const shiftPx = shiftMm * scale;

  // Find the vessel radius at the attachment heights by interpolating the profile.
  const topY = handle.attachTopMm * scale;
  const botY = handle.attachBottomMm * scale;
  const topR = interpolateRadius(vesselPts, topY);
  const botR = interpolateRadius(vesselPts, botY);

  // Project handle outer path. The handle path x values represent distance
  // from the centerline (already including vessel radius offset in the
  // HandleGeometry). The y values are absolute heights in mm.
  const outerProjected = handle.outerPath.map((p) => {
    const rPx = p.x * scale + shiftPx;
    const yPx = p.y * scale;
    return projectRight(rPx, yPx, cx, cy, trig);
  });

  const innerProjected = handle.innerPath.map((p) => {
    const rPx = p.x * scale + shiftPx;
    const yPx = p.y * scale;
    return projectRight(rPx, yPx, cx, cy, trig);
  });

  if (outerProjected.length > 0) {
    structural.push({ d: smoothPath(outerProjected), label: 'handle-outer-right' });
    for (const p of outerProjected) expandBounds(bounds, p.x, p.y);
  }
  if (innerProjected.length > 0) {
    structural.push({ d: smoothPath(innerProjected), label: 'handle-inner-right' });
    for (const p of innerProjected) expandBounds(bounds, p.x, p.y);
  }

  // Attachment points — short horizontal lines showing where handle meets vessel
  if (topR > 0 && botR > 0) {
    const attachTopPt = projectRight(topR, topY, cx, cy, trig);
    const attachBotPt = projectRight(botR, botY, cx, cy, trig);
    constructionPaths.push({
      d: `M${fmt(attachTopPt.x)} ${fmt(attachTopPt.y)} L${fmt(outerProjected[0]?.x ?? attachTopPt.x)} ${fmt(outerProjected[0]?.y ?? attachTopPt.y)}`,
      label: 'handle-attach-top',
    });
    constructionPaths.push({
      d: `M${fmt(attachBotPt.x)} ${fmt(attachBotPt.y)} L${fmt(outerProjected[outerProjected.length - 1]?.x ?? attachBotPt.x)} ${fmt(outerProjected[outerProjected.length - 1]?.y ?? attachBotPt.y)}`,
      label: 'handle-attach-bottom',
    });
  }

  // Bilateral lug handles: mirror to the left side
  if (handle.bilateral) {
    const outerLeft = handle.outerPath.map((p) => {
      const rPx = p.x * scale + shiftPx;
      const yPx = p.y * scale;
      return projectLeft(rPx, yPx, cx, cy, trig);
    });
    const innerLeft = handle.innerPath.map((p) => {
      const rPx = p.x * scale + shiftPx;
      const yPx = p.y * scale;
      return projectLeft(rPx, yPx, cx, cy, trig);
    });

    if (outerLeft.length > 0) {
      structural.push({ d: smoothPath(outerLeft), label: 'handle-outer-left' });
      for (const p of outerLeft) expandBounds(bounds, p.x, p.y);
    }
    if (innerLeft.length > 0) {
      structural.push({ d: smoothPath(innerLeft), label: 'handle-inner-left' });
      for (const p of innerLeft) expandBounds(bounds, p.x, p.y);
    }
  }

  return { structural, construction: constructionPaths };
}

/**
 * Interpolate the vessel radius at a given height by linear interpolation
 * between adjacent profile points. Returns radius in px.
 */
function interpolateRadius(
  pts: { r: number; y: number }[],
  targetY: number,
): number {
  if (pts.length === 0) return 0;
  if (pts.length === 1) return pts[0].r;

  // Clamp to range
  if (targetY <= pts[0].y) return pts[0].r;
  if (targetY >= pts[pts.length - 1].y) return pts[pts.length - 1].r;

  // Find bracketing points
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (targetY >= a.y && targetY <= b.y) {
      const t = b.y === a.y ? 0 : (targetY - a.y) / (b.y - a.y);
      return a.r + t * (b.r - a.r);
    }
  }

  return pts[pts.length - 1].r;
}

// ---------------------------------------------------------------------------
// Lid projection
// ---------------------------------------------------------------------------

interface LidProjectionResult {
  outline: IsoPath[];
  structural: IsoPath[];
  lidEllipse: IsoEllipse;
}

/**
 * Project lid geometry into isometric space.
 *
 * The lid is drawn lifted above the vessel body by `liftPx` pixels.
 * The lid's outerPath is projected as a bilateral silhouette (outline weight).
 * The knob is projected at structural weight.
 * A lid ellipse is drawn at the lid's rim level.
 */
function projectLid(
  lid: LidGeometry,
  cx: number,
  cy: number,
  scale: number,
  trig: IsoTrig,
  liftPx: number,
  bounds: Bounds,
): LidProjectionResult {
  const outlinePaths: IsoPath[] = [];
  const structuralPaths: IsoPath[] = [];

  // Lid outer profile — bilateral silhouette at outline weight.
  // Don't use scaleProfile() here: it normalizes y to start at 0, which
  // strips the lid's absolute position above the vessel. The lid's y
  // coordinates are already in the same coordinate system as the vessel.
  const lidPts = lid.outerPath.map(([rMm, yMm]) => ({
    r: rMm * scale,
    y: yMm * scale,
  }));

  // Shift all lid points up by the lift offset
  const liftedPts = lidPts.map((p) => ({ r: p.r, y: p.y + liftPx }));

  if (liftedPts.length > 0) {
    const rightLid = liftedPts.map((p) => projectRight(p.r, p.y, cx, cy, trig));
    const leftLid = liftedPts.map((p) => projectLeft(p.r, p.y, cx, cy, trig));

    outlinePaths.push({ d: smoothPath(rightLid), label: 'lid-right' });
    outlinePaths.push({ d: smoothPath(leftLid), label: 'lid-left' });

    for (const p of rightLid) expandBounds(bounds, p.x, p.y);
    for (const p of leftLid) expandBounds(bounds, p.x, p.y);

    // Lid ellipse at the bottom edge of the lid (the opening)
    const lidBottom = liftedPts[0];
    if (lidBottom.r > 0) {
      const lidRx = lidBottom.r * trig.cosA;
      const lidRy = lidBottom.r * trig.sinA;
      const lidECy = cy - lidBottom.y + lidBottom.r * trig.sinA;

      outlinePaths.push({
        d: ellipseToPath(cx, lidECy, lidRx, lidRy),
        label: 'lid-bottom-ellipse',
      });
      expandBoundsEllipse(bounds, cx, lidECy, lidRx, lidRy);
    }

    // Top connecting arc for the lid
    const lidTop = liftedPts[liftedPts.length - 1];
    if (lidTop.r > 0) {
      const ltLeft = projectLeft(lidTop.r, lidTop.y, cx, cy, trig);
      const ltRight = projectRight(lidTop.r, lidTop.y, cx, cy, trig);
      const ltRx = lidTop.r * trig.cosA;
      const ltRy = lidTop.r * trig.sinA;
      // Rear arc connecting left to right at the top of the lid
      const topArc = [
        `M${fmt(ltLeft.x)} ${fmt(ltLeft.y)}`,
        `A${fmt(ltRx)} ${fmt(ltRy)} 0 0 1 ${fmt(ltRight.x)} ${fmt(ltRight.y)}`,
      ].join(' ');
      outlinePaths.push({ d: topArc, label: 'lid-top-arc' });
    }
  }

  // Knob — structural weight
  if (lid.knobPath.length > 0) {
    const knobPts = lid.knobPath.map(([rMm, yMm]) => ({
      r: rMm * scale,
      y: yMm * scale,
    }));
    const liftedKnob = knobPts.map((p) => ({ r: p.r, y: p.y + liftPx }));

    if (liftedKnob.length > 0) {
      const knobRight = liftedKnob.map((p) => projectRight(p.r, p.y, cx, cy, trig));
      const knobLeft = liftedKnob.map((p) => projectLeft(p.r, p.y, cx, cy, trig));

      structuralPaths.push({ d: smoothPath(knobRight), label: 'knob-right' });
      structuralPaths.push({ d: smoothPath(knobLeft), label: 'knob-left' });

      for (const p of knobRight) expandBounds(bounds, p.x, p.y);
      for (const p of knobLeft) expandBounds(bounds, p.x, p.y);
    }
  }

  // Seat / flange geometry — structural weight
  if (lid.seatPath.length > 0) {
    const seatPts = lid.seatPath.map(([rMm, yMm]) => ({
      r: rMm * scale,
      y: yMm * scale,
    }));
    const liftedSeat = seatPts.map((p) => ({ r: p.r, y: p.y + liftPx }));

    if (liftedSeat.length > 0) {
      const seatRight = liftedSeat.map((p) => projectRight(p.r, p.y, cx, cy, trig));
      const seatLeft = liftedSeat.map((p) => projectLeft(p.r, p.y, cx, cy, trig));

      structuralPaths.push({ d: smoothPath(seatRight), label: 'lid-seat-right' });
      structuralPaths.push({ d: smoothPath(seatLeft), label: 'lid-seat-left' });
    }
  }

  // Lid ellipse descriptor for the return value
  const lidBase = liftedPts.length > 0 ? liftedPts[0] : { r: 0, y: 0 };
  const lidEllipse = makeEllipse(
    cx,
    cy - lidBase.y + lidBase.r * trig.sinA,
    lidBase.r * trig.cosA,
    lidBase.r * trig.sinA,
    'outline',
  );

  return { outline: outlinePaths, structural: structuralPaths, lidEllipse };
}

// ---------------------------------------------------------------------------
// Spout projection
// ---------------------------------------------------------------------------

interface SpoutProjectionResult {
  structural: IsoPath[];
  construction: IsoPath[];
}

/**
 * Project spout geometry into isometric space.
 *
 * The spout extends to the right side of the vessel only (not mirrored).
 * Outer path is drawn at structural weight, inner at construction weight.
 */
function projectSpout(
  spout: SpoutGeometry,
  cx: number,
  cy: number,
  scale: number,
  trig: IsoTrig,
  bounds: Bounds,
  shiftMm = 0,
): SpoutProjectionResult {
  const structural: IsoPath[] = [];
  const constructionPaths: IsoPath[] = [];
  const shiftPx = shiftMm * scale;

  const outerProjected = spout.outerPath.map((p) => {
    const rPx = p.x * scale + shiftPx;
    const yPx = p.y * scale;
    return projectRight(rPx, yPx, cx, cy, trig);
  });

  const innerProjected = spout.innerPath.map((p) => {
    const rPx = p.x * scale + shiftPx;
    const yPx = p.y * scale;
    return projectRight(rPx, yPx, cx, cy, trig);
  });

  if (outerProjected.length > 0) {
    structural.push({ d: smoothPath(outerProjected), label: 'spout-outer' });
    for (const p of outerProjected) expandBounds(bounds, p.x, p.y);
  }
  if (innerProjected.length > 0) {
    constructionPaths.push({ d: smoothPath(innerProjected), label: 'spout-inner' });
    for (const p of innerProjected) expandBounds(bounds, p.x, p.y);
  }

  return { structural, construction: constructionPaths };
}
