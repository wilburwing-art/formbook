// ---------------------------------------------------------------------------
// Formbook — Robin Hopper center-of-gravity balance calculation
//
// Implements the rule from Robin Hopper's "Functional Pottery":
// Draw a line from the handle grip center through the vessel's center of
// gravity. The spout should exit perpendicular to this line for efficient
// leverage and minimal wrist effort when pouring.
//
// The CG used here is the *filled* CG (clay + liquid at a given fill level),
// since Hopper's rule addresses the pouring use case.
// ---------------------------------------------------------------------------

import type {
  PotteryDesign,
  ProfilePoint,
  Point,
  BalanceSuggestion,
  BalanceVisualization,
  HandleComponent,
  SpoutComponent,
} from './types';
import { resolveOuterWall } from './assembly';

/** Interpolate the outer wall radius at a given height in mm. */
function interpolateRadius(outer: ProfilePoint[], heightMm: number): number {
  if (outer.length === 0) return 0;
  if (heightMm <= outer[0][1]) return outer[0][0];
  if (heightMm >= outer[outer.length - 1][1]) return outer[outer.length - 1][0];
  for (let i = 1; i < outer.length; i++) {
    if (outer[i][1] >= heightMm) {
      const t = (heightMm - outer[i - 1][1]) / (outer[i][1] - outer[i - 1][1]);
      return outer[i - 1][0] + t * (outer[i][0] - outer[i - 1][0]);
    }
  }
  return outer[outer.length - 1][0];
}

/** Find the maximum radius across the outer wall profile. */
function maxRadius(outer: ProfilePoint[]): number {
  let max = 0;
  for (const [r] of outer) {
    if (r > max) max = r;
  }
  return max;
}

/**
 * Estimate the handle's mass contribution and its off-axis CG shift.
 * Approximates the handle as a curved rod of known cross-section.
 *
 * Returns { volume, cgX, cgY } in mm^3 and mm respectively.
 * cgX is the horizontal distance from the centerline (positive = handle side).
 */
function estimateHandleMass(
  handle: HandleComponent,
  outer: ProfilePoint[],
  vesselTopMm: number,
): { volumeMm3: number; cgX: number; cgY: number } {
  const attachTopMm = handle.attachTop * vesselTopMm;
  const attachBotMm = handle.attachBottom * vesselTopMm;
  const midY = (attachTopMm + attachBotMm) / 2;
  const wallR = interpolateRadius(outer, midY);

  const projection = handle.loopParams?.projectionMm
    ?? handle.lugParams?.projectionMm ?? 20;
  const thickness = handle.loopParams?.thicknessMm
    ?? handle.lugParams?.thicknessMm ?? 8;
  const width = handle.loopParams?.widthMm
    ?? handle.lugParams?.widthMm ?? 15;

  // Approximate handle arc length: semi-elliptical arc from top to bottom attach
  const span = attachTopMm - attachBotMm;
  const arcLength = Math.PI / 2 * Math.sqrt((span * span + projection * projection) / 2);

  // Cross-section area
  const crossSectionArea = thickness * width * 0.8; // ~80% fill for typical handle shapes

  const volumeMm3 = arcLength * crossSectionArea;

  // CG of the handle: roughly at the midpoint of the arc, offset from wall by ~60% of projection
  const cgX = wallR + projection * 0.6;
  const cgY = midY;

  return { volumeMm3, cgX, cgY };
}

/**
 * Compute balance visualization and suggested handle/spout placement
 * based on the vessel's center of gravity.
 *
 * @param design     - Current design state
 * @param cgHeightMm - Empty vessel CG height from foot base (from computeVolumes)
 * @param filledCgHeightMm - Filled vessel CG (clay + liquid). If omitted, uses empty CG.
 * @returns Suggestion with visualization data, or null if profile can't be resolved
 */
export function computeBalance(
  design: PotteryDesign,
  cgHeightMm: number,
  filledCgHeightMm?: number,
): BalanceSuggestion | null {
  let outer: ProfilePoint[];
  try {
    outer = resolveOuterWall(design);
  } catch {
    return null;
  }
  if (outer.length < 2) return null;

  const vesselTopMm = outer[outer.length - 1][1];
  if (vesselTopMm <= 0) return null;

  // Use filled CG when available (Hopper's rule is about pouring)
  const effectiveCgY = filledCgHeightMm ?? cgHeightMm;

  // Start with the clay (or filled) CG on the centerline
  let cgX = 0;
  let cgY = effectiveCgY;

  // If a handle is present, its mass shifts the CG off-axis
  const handle = design.handle;
  if (handle) {
    const handleMass = estimateHandleMass(handle, outer, vesselTopMm);

    // We need the clay volume to compute the composite CG.
    // Approximate from the vessel dimensions (exact value comes from volumes.ts
    // but we don't want to recompute it here). This is for the off-axis shift only,
    // which is a small correction, so an approximation is fine.
    const avgR = (outer[0][0] + outer[outer.length - 1][0]) / 2;
    const wallT = design.vessel.wallThicknessMm;
    const approxClayVol = 2 * Math.PI * avgR * wallT * vesselTopMm; // rough shell volume

    const totalVol = approxClayVol + handleMass.volumeMm3;
    if (totalVol > 0) {
      cgX = (handleMass.volumeMm3 * handleMass.cgX) / totalVol;
      cgY = (approxClayVol * effectiveCgY + handleMass.volumeMm3 * handleMass.cgY) / totalVol;
    }
  }

  const cgNorm = vesselTopMm > 0 ? cgY / vesselTopMm : 0.5;

  // Handle grip center: use current handle if present, otherwise suggest one
  const handleMidNorm = handle
    ? (handle.attachTop + handle.attachBottom) / 2
    : Math.min(Math.max(cgNorm, 0.3), 0.85);
  const handleMidMm = handleMidNorm * vesselTopMm;

  // Handle projection: use current or estimate from vessel width
  const wallRAtGrip = interpolateRadius(outer, handleMidMm);
  const currentProjection = handle?.loopParams?.projectionMm
    ?? handle?.lugParams?.projectionMm
    ?? maxRadius(outer) * 0.4;

  // Handle grip center in vessel coordinates (right side, positive x)
  const gripX = wallRAtGrip + currentProjection;
  const gripY = handleMidMm;

  // CG point (may be slightly off-axis due to handle mass)
  const cgPoint: Point = { x: cgX, y: cgY };

  // Lever line: from grip through CG, extended to the opposite vessel wall
  const dx = cgPoint.x - gripX;
  const dy = cgPoint.y - gripY;
  const leverLen = Math.sqrt(dx * dx + dy * dy);

  if (leverLen < 0.1) {
    // CG is at the grip — degenerate case
    return null;
  }

  // Normalize lever direction
  const ldx = dx / leverLen;
  const ldy = dy / leverLen;

  // Extend lever line through CG to the opposite wall
  const extendDist = maxRadius(outer) * 2;
  const leverFrom: Point = { x: gripX, y: gripY };
  const leverTo: Point = {
    x: cgPoint.x + ldx * extendDist,
    y: cgPoint.y + ldy * extendDist,
  };

  // Perpendicular direction (rotate lever 90° CCW)
  const pdx = -ldy;
  const pdy = ldx;

  // Perpendicular line through CG — represents optimal spout axis
  const perpExtend = maxRadius(outer) * 1.5;
  const perpFrom: Point = {
    x: cgPoint.x - pdx * perpExtend,
    y: cgPoint.y - pdy * perpExtend,
  };
  const perpTo: Point = {
    x: cgPoint.x + pdx * perpExtend,
    y: cgPoint.y + pdy * perpExtend,
  };

  const visualization: BalanceVisualization = {
    cgPoint,
    leverLine: { from: leverFrom, to: leverTo },
    perpendicularLine: { from: perpFrom, to: perpTo },
  };

  // --- Suggested handle placement ---
  // Center the grip span around CG height, clamped to the middle 60% of vessel height
  const suggestedHandleMidNorm = Math.min(Math.max(cgNorm + 0.05, 0.3), 0.85);
  const handleSpan = 0.45;
  const suggestedHandle = {
    attachTop: Math.min(suggestedHandleMidNorm + handleSpan / 2, 0.95),
    attachBottom: Math.max(suggestedHandleMidNorm - handleSpan / 2, 0.05),
  };

  // --- Suggested spout placement ---
  // Pick the perpendicular direction pointing away from the vessel (positive x)
  let spoutDirX = pdx;
  let spoutDirY = pdy;
  if (spoutDirX < 0) {
    spoutDirX = -spoutDirX;
    spoutDirY = -spoutDirY;
  }

  // Spout angle: degrees from horizontal
  const rawAngleDeg = Math.round(Math.atan2(spoutDirY, spoutDirX) * 180 / Math.PI);
  // Clamp: slight upward angle preferred for drip prevention (teapot effect),
  // and extreme angles are physically nonsensical
  const spoutAngleDeg = Math.min(Math.max(rawAngleDeg, -10), 30);

  // Spout attachment height from the perpendicular-wall intersection.
  // Trace from CG along the perpendicular to find where it meets the outer wall.
  // The intersection height gives the attachment point.
  let spoutAttachNorm: number;
  if (Math.abs(spoutDirX) > 0.01) {
    // Line from CG in direction (spoutDirX, spoutDirY): parametric x = cgX + t*spoutDirX
    // We want the intersection with the outer wall (where x = R(y)).
    // Approximate by evaluating the line height at the vessel wall radius.
    const wallR = interpolateRadius(outer, cgY);
    const t = (wallR - cgX) / spoutDirX;
    const intersectY = cgY + t * spoutDirY;
    spoutAttachNorm = Math.min(Math.max(intersectY / vesselTopMm, 0.15), 0.95);
  } else {
    // Perpendicular is nearly vertical — place at CG height
    spoutAttachNorm = Math.min(Math.max(cgY / vesselTopMm, 0.15), 0.95);
  }

  // Ergonomic constraint: spout must be above ~70% of vessel height
  // to stay above typical fill level (prevents leaking when tilted slightly)
  spoutAttachNorm = Math.max(spoutAttachNorm, 0.65);

  const suggestedSpout = {
    attachHeightNorm: spoutAttachNorm,
    angleDeg: spoutAngleDeg,
  };

  return {
    handle: suggestedHandle,
    spout: suggestedSpout,
    visualization,
  };
}

/**
 * Apply balance-suggested placement to a handle component,
 * preserving style-specific parameters.
 */
export function applySuggestedHandle(
  current: HandleComponent,
  suggestion: { attachTop: number; attachBottom: number },
): HandleComponent {
  return {
    ...current,
    attachTop: suggestion.attachTop,
    attachBottom: suggestion.attachBottom,
  };
}

/**
 * Apply balance-suggested placement to a spout component,
 * preserving style-specific parameters.
 */
export function applySuggestedSpout(
  current: SpoutComponent,
  suggestion: { attachHeightNorm: number; angleDeg: number },
): SpoutComponent {
  return {
    ...current,
    attachHeightNorm: suggestion.attachHeightNorm,
    angleDeg: suggestion.angleDeg,
  };
}
