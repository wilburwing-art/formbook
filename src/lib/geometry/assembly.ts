import type {
  PotteryDesign,
  SetConfig,
  AssemblyResult,
  RenderedProfile,
  FootGeometry,
  LidGeometry,
  RimModification,
  HandleGeometry,
  SpoutGeometry,
  CompanionGeometry,
  ProfilePoint,
  Point,
  LidSeatType,
  HandleCrossSection,
  HandleStyle,
  FootStyle,
  SpoutStyle,
} from './types';
import { PROFILES, validateCustomPoints } from './profiles';
import { genInner, wallThicknessFn } from './curves';
import { CLAY_BODIES } from './clay-bodies';

function pointsToProfile(pts: Point[]): ProfilePoint[] {
  return pts.map((p) => [p.x, p.y]);
}

/**
 * Scale raw profile points so that the top of the profile matches
 * vessel.heightMm (overall height including foot + floor) and the
 * max radius matches vessel.rimDiameterMm / 2.
 *
 * When vessel.baseDiameterMm differs from the natural base ratio,
 * each point's radius is adjusted by a height-dependent blend:
 * points at the bottom get shifted to match baseDiameterMm, points
 * at the top stay at rimDiameterMm, with smooth interpolation between.
 */
function scaleProfileToDesign(
  raw: ProfilePoint[],
  profileData: { rimDiameter: number; foot: { height: number }; floor: { thickness: number } },
  design: PotteryDesign,
): ProfilePoint[] {
  if (raw.length === 0) return raw;

  const rawTopY = raw[raw.length - 1][1];
  const rawRimR = profileData.rimDiameter / 2;
  const rawOverallH = rawTopY + profileData.foot.height + profileData.floor.thickness;

  const targetOverallH = design.vessel.heightMm;
  const targetRimR = design.vessel.rimDiameterMm / 2;

  const scaleY = rawOverallH > 0 ? targetOverallH / rawOverallH : 1;
  const scaleR = rawRimR > 0 ? targetRimR / rawRimR : 1;

  // Base diameter adjustment: shift bottom radius independently
  const targetBaseR = design.vessel.baseDiameterMm / 2;
  const naturalBaseR = raw[0][0] * scaleR; // what the base would be without adjustment

  if (rawTopY <= 0 || Math.abs(targetBaseR - naturalBaseR) < 0.5) {
    // No meaningful adjustment needed
    return raw.map(([r, h]): ProfilePoint => [r * scaleR, h * scaleY]);
  }

  const baseOffset = targetBaseR - naturalBaseR;
  return raw.map(([r, h]): ProfilePoint => {
    const normH = h / rawTopY; // 0 at base, 1 at rim
    // Smooth blend: full offset at base, zero at rim
    const blend = (1 - normH) * (1 - normH); // quadratic ease
    return [r * scaleR + baseOffset * blend, h * scaleY];
  });
}

export function resolveOuterWall(design: PotteryDesign): ProfilePoint[] {
  const { vessel } = design;

  // Use customPoints whenever available — this allows editing any profile's
  // curve, not just the 'custom' profile.
  if (vessel.customPoints && vessel.customPoints.length >= 3) {
    const profile = pointsToProfile(vessel.customPoints);
    const validation = validateCustomPoints(profile);
    if (!validation.valid) {
      throw new Error(`Invalid custom profile: ${validation.error}`);
    }

    // Scale custom points to match current vessel dimensions.
    // The raw points capture the shape at original authoring dimensions;
    // heightMm / rimDiameterMm may have changed since.
    const rawTopY = profile[profile.length - 1][1];
    const rawRimR = Math.max(...profile.map(([r]) => r));
    const rawOverallH = rawTopY + design.foot.heightMm + vessel.floorThicknessMm;

    const scaleY = rawOverallH > 0 ? vessel.heightMm / rawOverallH : 1;
    const scaleR = rawRimR > 0 ? (vessel.rimDiameterMm / 2) / rawRimR : 1;

    const targetBaseR = vessel.baseDiameterMm / 2;
    const naturalBaseR = profile[0][0] * scaleR;
    const baseOffset = targetBaseR - naturalBaseR;

    if (rawTopY <= 0 || Math.abs(baseOffset) < 0.5) {
      return profile.map(([r, h]): ProfilePoint => [r * scaleR, h * scaleY]);
    }

    return profile.map(([r, h]): ProfilePoint => {
      const normH = h / rawTopY;
      const blend = (1 - normH) * (1 - normH);
      return [r * scaleR + baseOffset * blend, h * scaleY];
    });
  }

  const profileData = PROFILES[vessel.profileKey];
  if (!profileData) {
    throw new Error(`Unknown profile key: ${vessel.profileKey}`);
  }

  const raw: ProfilePoint[] = profileData.outer.map((p): ProfilePoint => [p[0], p[1]]);
  return scaleProfileToDesign(raw, profileData, design);
}

function buildFloorLine(
  innerWall: ProfilePoint[],
  outerWall: ProfilePoint[],
): ProfilePoint[] {
  if (innerWall.length === 0 || outerWall.length === 0) return [];
  const innerBottom = innerWall[0];
  const outerBottom = outerWall[0];
  // Trace the complete floor cross-section:
  // interior surface → centerline → exterior bottom → outer wall base
  // The floor always extends to the centerline (x=0).
  return [
    [innerBottom[0], innerBottom[1]],   // inner wall bottom (right edge of interior floor)
    [0, innerBottom[1]],               // centerline at interior floor level
    [0, outerBottom[1]],               // centerline at exterior floor level
    [outerBottom[0], outerBottom[1]],    // outer wall base (connects to outer wall path)
  ];
}

function buildRimPoints(
  outerWall: ProfilePoint[],
  innerWall: ProfilePoint[],
): ProfilePoint[] {
  if (outerWall.length === 0 || innerWall.length === 0) return [];
  const outerTop = outerWall[outerWall.length - 1];
  const innerTop = innerWall[innerWall.length - 1];
  return [
    [innerTop[0], innerTop[1]],
    [outerTop[0], outerTop[1]],
  ];
}

function interpolateRadius(wall: ProfilePoint[], targetY: number): number {
  if (wall.length === 0) return 0;
  if (targetY <= wall[0][1]) return wall[0][0];
  if (targetY >= wall[wall.length - 1][1]) return wall[wall.length - 1][0];

  for (let i = 1; i < wall.length; i++) {
    if (wall[i][1] >= targetY) {
      const t = (targetY - wall[i - 1][1]) / (wall[i][1] - wall[i - 1][1]);
      return wall[i - 1][0] + t * (wall[i][0] - wall[i - 1][0]);
    }
  }
  return wall[wall.length - 1][0];
}

/**
 * Returns the outer-path points for a given foot style.
 * Used by the foot panel to seed "Customize profile" with the actual preset shape.
 * Points use the same coordinate system as FootGeometry: x = radius, y = negative height.
 */
export function footStyleOuterPath(
  style: FootStyle,
  outerR: number,
  innerR: number,
  h: number,
): Point[] {
  if (style === 'flat') {
    // No foot ring — return a minimal rectangle
    return [
      { x: innerR, y: 0 },
      { x: outerR, y: 0 },
    ];
  }

  const bevel = Math.min(h / 3, (outerR - innerR) * 0.4);

  switch (style) {
    case 'chamfered':
      return [
        { x: innerR, y: 0 },
        { x: outerR, y: 0 },
        { x: outerR, y: -(h - bevel) },
        { x: outerR - bevel, y: -h },
        { x: innerR + bevel, y: -h },
        { x: innerR, y: -(h - bevel) },
      ];
    case 'rounded': {
      const steps = 4;
      const pts: Point[] = [{ x: innerR, y: 0 }, { x: outerR, y: 0 }];
      for (let i = 1; i <= steps; i++) {
        const angle = (i / steps) * (Math.PI / 2);
        pts.push({ x: outerR - bevel * (1 - Math.cos(angle)), y: -(h - bevel + bevel * Math.sin(angle)) });
      }
      for (let i = steps; i >= 1; i--) {
        const angle = (i / steps) * (Math.PI / 2);
        pts.push({ x: innerR + bevel * (1 - Math.cos(angle)), y: -(h - bevel + bevel * Math.sin(angle)) });
      }
      return pts;
    }
    case 'undercut': {
      const undercutDepth = Math.min(h * 0.6, (outerR - innerR) * 0.8);
      return [
        { x: innerR, y: 0 },
        { x: outerR, y: 0 },
        { x: outerR, y: -h },
        { x: innerR + undercutDepth, y: -h },
      ];
    }
    case 'angled':
      return [
        { x: innerR, y: 0 },
        { x: outerR, y: 0 },
        { x: outerR, y: -(h - bevel) },
        { x: outerR - bevel, y: -h },
        { x: innerR, y: -h },
      ];
    default:
      // trimmed, recessed: standard rectangle
      return [
        { x: innerR, y: 0 },
        { x: outerR, y: 0 },
        { x: outerR, y: -h },
        { x: innerR, y: -h },
      ];
  }
}

function buildFootGeometry(design: PotteryDesign): FootGeometry {
  const { foot } = design;
  const outerR = foot.diameterMm / 2;
  const innerR = foot.innerDiameterMm / 2;
  const h = foot.heightMm;

  // Custom path overrides style-based generation
  if (foot.customPath && foot.customPath.length >= 3) {
    return {
      style: foot.style,
      outerPath: foot.customPath.map((p): ProfilePoint => [p.x, p.y]),
      innerPath: foot.customPath.map((p): ProfilePoint => [Math.max(p.x - (outerR - innerR), 0), p.y]),
    };
  }

  // Flat bottom: no foot ring — the vessel sits directly on the floor bottom surface
  if (foot.style === 'flat') {
    return {
      style: foot.style,
      outerPath: [],
      innerPath: [],
    };
  }

  // Style-specific foot ring cross-sections
  let outerPath: ProfilePoint[];
  let innerPath: ProfilePoint[];
  const bevel = Math.min(h / 3, (outerR - innerR) * 0.4);

  switch (foot.style) {
    case 'chamfered': {
      // 45deg bevels on both inner and outer edges at the bottom
      outerPath = [[outerR, 0], [outerR, -(h - bevel)], [outerR - bevel, -h]];
      innerPath = [[innerR, 0], [innerR, -(h - bevel)], [innerR + bevel, -h]];
      break;
    }
    case 'rounded': {
      // Quarter-circle curves on both edges
      const steps = 4;
      outerPath = [[outerR, 0]];
      innerPath = [[innerR, 0]];
      for (let i = 1; i <= steps; i++) {
        const angle = (i / steps) * (Math.PI / 2);
        outerPath.push([outerR - bevel * (1 - Math.cos(angle)), -(h - bevel + bevel * Math.sin(angle))]);
        innerPath.push([innerR + bevel * (1 - Math.cos(angle)), -(h - bevel + bevel * Math.sin(angle))]);
      }
      break;
    }
    case 'undercut': {
      // Outer wall vertical, inner face angles outward (deep bevel for shadow)
      const undercutDepth = Math.min(h * 0.6, (outerR - innerR) * 0.8);
      outerPath = [[outerR, 0], [outerR, -h]];
      innerPath = [[innerR, 0], [innerR + undercutDepth, -h]];
      break;
    }
    case 'angled': {
      // Single 45deg bevel on outer edge only, inner stays vertical
      outerPath = [[outerR, 0], [outerR, -(h - bevel)], [outerR - bevel, -h]];
      innerPath = [[innerR, 0], [innerR, -h]];
      break;
    }
    default: {
      // trimmed, recessed: standard rectangular cross-section
      outerPath = [[outerR, 0], [outerR, -h]];
      innerPath = [[innerR, 0], [innerR, -h]];
    }
  }

  const result: FootGeometry = {
    style: foot.style,
    outerPath,
    innerPath,
  };

  // Drain flange: collar extending below the puck around the drain hole (pourover/dripper)
  if (foot.drainFlangeMm && foot.drainFlangeMm > 0 && innerR > 0) {
    const flangeBottom = -h - foot.drainFlangeMm;
    result.drainFlangePath = [
      [innerR, -h],            // top of flange (bottom of puck at inner edge)
      [innerR, flangeBottom],   // flange wall
      [0, flangeBottom],        // base of flange to center
    ];
  }

  if (foot.style === 'pedestal' && foot.pedestalParams) {
    const pp = foot.pedestalParams;
    const stemTop = -h;
    const stemBottom = stemTop - pp.stemHeightMm;
    const midY = (stemTop + stemBottom) / 2;
    const topR = outerR;
    const midR = pp.stemDiameterMidMm / 2;
    const baseR = pp.baseDiameterMm / 2;

    result.pedestalPath = [
      [topR, stemTop],
      [midR, midY],
      [baseR, stemBottom],
    ];

    result.basePath = [
      [baseR, stemBottom],
      [baseR, stemBottom - 2],
      [0, stemBottom - 2],
    ];
  }

  return result;
}

function buildLidGeometry(design: PotteryDesign): LidGeometry | undefined {
  if (!design.lid) return undefined;

  const { lid, vessel, rim } = design;
  const { params } = lid;
  const outerWall = resolveOuterWall(design);
  const topY = outerWall[outerWall.length - 1][1];
  const rimR = vessel.rimDiameterMm / 2;
  const wt = vessel.wallThicknessMm;
  const lidWt = params.lidWallThicknessMm ?? wt * 0.7;
  const iR = rimR - wt; // inner radius at rim
  const lipH = rim.lipHeightMm;
  const seatType: LidSeatType = params.seatType ?? 'cap';

  // ---- Step A: Seat geometry (determines baseY, seatOuterR, seatPath, rimModification) ----

  let baseY: number;
  let seatOuterR: number;
  let seatPath: ProfilePoint[];
  let rimModification: RimModification | undefined;

  switch (seatType) {
    case 'gallery': {
      const galleryDepth = params.galleryDepthMm ?? 5;
      const galleryWidth = Math.max(wt * 0.8, 3); // at least 3mm shelf
      const galleryR = iR + galleryWidth;
      const rimTopY = topY + lipH;

      baseY = rimTopY - galleryDepth;
      seatOuterR = galleryR - 0.5;
      // Flange that drops into the gallery and sits on the shelf
      seatPath = [
        [seatOuterR, baseY],
        [seatOuterR, baseY - galleryDepth * 0.6],
        [seatOuterR - lidWt, baseY - galleryDepth * 0.6],
        [seatOuterR - lidWt, baseY],
      ];
      rimModification = {
        galleryPath: [
          [iR, rimTopY],
          [iR, rimTopY - galleryDepth],
          [galleryR, rimTopY - galleryDepth],
          [galleryR, topY],
        ],
      };
      break;
    }

    case 'flange': {
      const flangeDepth = params.flangeDepthMm ?? 8;
      const flangeR = iR - 2; // 2mm clearance inside inner wall
      const flangeWt = Math.max(lidWt, 2);
      baseY = topY + lipH;
      seatOuterR = rimR + params.overlapMm;
      // Downward ring with inner step
      seatPath = [
        [flangeR, baseY],
        [flangeR, baseY - flangeDepth],
        [flangeR - flangeWt, baseY - flangeDepth],
        [flangeR - flangeWt, baseY - flangeDepth * 0.3],
        [flangeR - flangeWt * 0.5, baseY - flangeDepth * 0.3],
        [flangeR - flangeWt * 0.5, baseY],
      ];
      break;
    }

    case 'inset': {
      const insetDepth = params.insetDepthMm ?? 5;
      baseY = topY + lipH - insetDepth;
      seatOuterR = iR - 0.5; // tight fit, 0.5mm clearance
      // Rectangular step sitting inside the rim
      seatPath = [
        [seatOuterR, baseY + insetDepth],
        [seatOuterR, baseY],
        [seatOuterR - lidWt, baseY],
        [seatOuterR - lidWt, baseY + insetDepth],
      ];
      break;
    }

    case 'plug': {
      const plugDepth = params.flangeDepthMm ?? 15;
      const plugR = iR - 1;
      baseY = topY + lipH;
      seatOuterR = rimR + params.overlapMm;
      // Hollow cylindrical plug
      seatPath = [
        [plugR, baseY],
        [plugR, baseY - plugDepth],
        [plugR - lidWt, baseY - plugDepth],
        [plugR - lidWt, baseY],
      ];
      break;
    }

    case 'cap':
    default: {
      baseY = topY + lipH;
      seatOuterR = rimR + params.overlapMm;
      // Skirt wrapping over the rim — at least 5mm deep
      const skirtDepth = Math.max(lipH * 1.2, 5);
      seatPath = [
        [seatOuterR, baseY],
        [seatOuterR, baseY - skirtDepth],
        [seatOuterR - 0.5, baseY - skirtDepth],
        [seatOuterR - lidWt, baseY - skirtDepth + 1],
        [seatOuterR - lidWt, baseY],
      ];
      break;
    }
  }

  // ---- Step B: Top shape (uses seatOuterR and baseY from step A) ----

  let outerPath: ProfilePoint[];
  const h = params.heightMm;

  if (params.customOuterPath && params.customOuterPath.length >= 3) {
    // Custom path points are relative to the lid base (y=0 is lid base).
    // Offset by baseY to place the lid at the correct absolute position.
    outerPath = params.customOuterPath.map((p): ProfilePoint => [p.x, p.y + baseY]);
  } else {
    switch (lid.style) {
      case 'domed': {
        const c = params.domeCurvature ?? 0.5;
        const midR = seatOuterR * (1 - c * 0.4);
        const midY = baseY + h * (0.3 + c * 0.3);
        const upperR = seatOuterR * (0.2 + (1 - c) * 0.3);
        const upperY = baseY + h * (0.7 + c * 0.15);
        outerPath = [
          [seatOuterR, baseY],
          [midR, midY],
          [upperR, upperY],
          [0, baseY + h],
        ];
        break;
      }
      case 'flat':
      default:
        outerPath = [
          [seatOuterR, baseY],
          [seatOuterR, baseY + h * 0.15],
          [seatOuterR - h * 0.2, baseY + h * 0.3],
          [0, baseY + h * 0.3],
        ];
        break;
    }
  }

  const innerPath: ProfilePoint[] = outerPath.map(([r, y]) => [
    Math.max(r - lidWt, 0),
    y,
  ]);

  // ---- Knob ----

  const knobR = params.knobDiameterMm / 2;
  const knobBaseY = outerPath[outerPath.length - 1][1];
  const knobTopY = knobBaseY + params.knobHeightMm;
  const knobStyle = params.knobStyle ?? 'button';

  let knobPath: ProfilePoint[];
  let knobInnerPath: ProfilePoint[] | undefined;
  switch (knobStyle) {
    case 'mushroom':
      knobPath = [
        [knobR * 0.35, knobBaseY],
        [knobR * 0.35, knobBaseY + params.knobHeightMm * 0.45],
        [knobR * 0.4, knobBaseY + params.knobHeightMm * 0.5],
        [knobR * 1.3, knobBaseY + params.knobHeightMm * 0.55],
        [knobR * 1.3, knobBaseY + params.knobHeightMm * 0.7],
        [knobR * 1.0, knobBaseY + params.knobHeightMm * 0.9],
        [knobR * 0.4, knobTopY],
        [0, knobTopY],
      ];
      break;
    case 'loop': {
      const loopWt = Math.max(knobR * 0.3, 2);
      knobPath = [
        [knobR, knobBaseY],
        [knobR, knobBaseY + params.knobHeightMm * 0.4],
        [knobR * 0.7, knobBaseY + params.knobHeightMm * 0.85],
        [0, knobTopY],
      ];
      const innerR = knobR - loopWt;
      const innerH = params.knobHeightMm - loopWt;
      if (innerR > 0 && innerH > 0) {
        knobInnerPath = [
          [innerR, knobBaseY],
          [innerR, knobBaseY + innerH * 0.4],
          [innerR * 0.6, knobBaseY + innerH * 0.85],
          [0, knobBaseY + innerH],
        ];
      }
      break;
    }
    case 'sculptural':
      knobPath = [
        [knobR * 0.6, knobBaseY],
        [knobR * 1.1, knobBaseY + params.knobHeightMm * 0.15],
        [knobR * 0.7, knobBaseY + params.knobHeightMm * 0.35],
        [knobR * 1.2, knobBaseY + params.knobHeightMm * 0.55],
        [knobR * 0.8, knobBaseY + params.knobHeightMm * 0.75],
        [knobR * 0.5, knobBaseY + params.knobHeightMm * 0.9],
        [0, knobTopY],
      ];
      break;
    case 'recessed':
      knobPath = [
        [knobR, knobBaseY],
        [knobR, knobBaseY - 1],
        [knobR - 1.5, knobBaseY - 1],
        [knobR - 1.5, knobBaseY - params.knobHeightMm * 0.6],
        [knobR * 0.3, knobBaseY - params.knobHeightMm * 0.7],
        [0, knobBaseY - params.knobHeightMm * 0.7],
      ];
      break;
    case 'button':
    default:
      knobPath = [
        [knobR * 0.8, knobBaseY],
        [knobR, knobBaseY + params.knobHeightMm * 0.1],
        [knobR, knobBaseY + params.knobHeightMm * 0.6],
        [knobR * 0.7, knobBaseY + params.knobHeightMm * 0.85],
        [0, knobTopY],
      ];
      break;
  }

  // ---- Assemble result ----

  const result: LidGeometry = {
    style: lid.style,
    seatType,
    outerPath,
    innerPath,
    knobPath,
    knobInnerPath,
    seatPath,
    liftOffsetMm: 0,
    rimModification,
  };

  if (params.ventHole) {
    const ventR = params.ventHole.diameterMm / 2;
    const posNorm = params.ventHole.positionNorm ?? 0.5;

    // Radial position: interpolate between knob outer edge and lid outer edge
    const knobBaseR = knobPath[0][0];
    const lidOuterR = seatOuterR;
    const holeCenter = knobBaseR + posNorm * (lidOuterR - knobBaseR);

    // Interpolate lid surface Y at the hole's radial position.
    // outerPath is ordered from [seatOuterR, baseY] to [0, topY], radius decreasing.
    const interpY = (path: ProfilePoint[], r: number): number => {
      for (let i = 0; i < path.length - 1; i++) {
        const [r0, y0] = path[i];
        const [r1, y1] = path[i + 1];
        if ((r0 >= r && r >= r1) || (r1 >= r && r >= r0)) {
          const t = r0 !== r1 ? (r - r0) / (r1 - r0) : 0;
          return y0 + t * (y1 - y0);
        }
      }
      return path[0][1];
    };

    const outerY = interpY(outerPath, holeCenter);
    const innerY = interpY(innerPath, holeCenter);

    // Notch through lid thickness at the hole's radial position
    result.ventHolePath = [
      [holeCenter - ventR, outerY],
      [holeCenter - ventR, innerY],
      [holeCenter + ventR, innerY],
      [holeCenter + ventR, outerY],
    ];
  }

  return result;
}

interface HandlePathResult {
  outerPath: Point[];
  innerPath: Point[];
}

function buildPulledHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const span = attachTopMm - attachBottomMm;
  const peakX = wallRAtTop + projection;
  const midY = (attachTopMm + attachBottomMm) / 2;

  // 9-point smooth organic curve with gradual departure from wall
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: wallRAtTop + projection * 0.3, y: attachTopMm - span * 0.05 },
    { x: wallRAtTop + projection * 0.7, y: attachTopMm - span * 0.08 },
    { x: peakX, y: attachTopMm - span * 0.15 },
    { x: peakX + projection * 0.05, y: midY },
    { x: peakX, y: attachBottomMm + span * 0.15 },
    { x: wallRAtBottom + projection * 0.7, y: attachBottomMm + span * 0.08 },
    { x: wallRAtBottom + projection * 0.3, y: attachBottomMm + span * 0.05 },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  // Tapered inner path: thinner at attachment points (~60%), full thickness at mid-loop
  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p, i) => {
    const t = i / (outerPath.length - 1); // 0 at top, 1 at bottom
    const taper = 0.6 + 0.4 * Math.sin(t * Math.PI); // peaks at 1.0 at midpoint
    const localThickness = thickness * taper;
    return {
      x: Math.max(p.x - localThickness, minWall),
      y: p.y,
    };
  });

  return { outerPath, innerPath };
}

function buildSlabHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const cornerR = 2; // small corner radius at bends
  const peakX = wallRAtTop + projection;

  // 90-degree rectangular strap with small corner radii
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: peakX - cornerR, y: attachTopMm },
    { x: peakX, y: attachTopMm - cornerR },
    { x: peakX, y: attachBottomMm + cornerR },
    { x: peakX - cornerR, y: attachBottomMm },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  // Uniform rectangular cross-section: parallel inner path
  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerX = Math.max(peakX - thickness, minWall);
  const innerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: innerX - cornerR, y: attachTopMm },
    { x: innerX, y: attachTopMm - cornerR },
    { x: innerX, y: attachBottomMm + cornerR },
    { x: innerX - cornerR, y: attachBottomMm },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  return { outerPath, innerPath };
}

function buildExtrudedHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const span = attachTopMm - attachBottomMm;
  const peakX = wallRAtTop + projection;
  const midY = (attachTopMm + attachBottomMm) / 2;

  // 7-point smooth arc, slightly more angular than pulled
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: wallRAtTop + projection * 0.5, y: attachTopMm },
    { x: peakX, y: attachTopMm - span * 0.1 },
    { x: peakX, y: midY },
    { x: peakX, y: attachBottomMm + span * 0.1 },
    { x: wallRAtBottom + projection * 0.5, y: attachBottomMm },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  // Constant-thickness inner path: uniform x-offset for consistent cross-section
  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, minWall),
    y: p.y,
  }));

  return { outerPath, innerPath };
}

function buildLugHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const midY = (attachTopMm + attachBottomMm) / 2;
  const halfSpan = (attachTopMm - attachBottomMm) / 2;
  const peakX = wallRAtTop + projection;

  // 5-point compact tab with slight droop
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: peakX * 0.95, y: attachTopMm - halfSpan * 0.1 },
    { x: peakX, y: midY - halfSpan * 0.15 },
    { x: peakX * 0.95, y: attachBottomMm + halfSpan * 0.1 },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, minWall),
    y: p.y,
  }));

  return { outerPath, innerPath };
}

// ---- New handle style builders (Phase 2) -----------------------------------

function buildSCurveHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const span = attachTopMm - attachBottomMm;
  const peakX = wallRAtTop + projection;

  // S-curve: top curves outward, bottom tucks in
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: wallRAtTop + projection * 0.15, y: attachTopMm + span * 0.05 },
    { x: peakX * 0.85, y: attachTopMm },
    { x: peakX, y: attachTopMm - span * 0.2 },
    { x: peakX * 0.9, y: attachTopMm - span * 0.45 },
    { x: wallRAtBottom + projection * 0.5, y: attachBottomMm + span * 0.2 },
    { x: wallRAtBottom + projection * 0.2, y: attachBottomMm + span * 0.05 },
    { x: wallRAtBottom + projection * 0.05, y: attachBottomMm },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, minWall),
    y: p.y,
  }));
  return { outerPath, innerPath };
}

function buildEarHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const midY = (attachTopMm + attachBottomMm) / 2;
  const peakX = wallRAtTop + projection;

  // Small, tight to body, minimal clearance
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: peakX * 0.9, y: attachTopMm - (attachTopMm - midY) * 0.1 },
    { x: peakX, y: midY },
    { x: peakX * 0.9, y: attachBottomMm + (midY - attachBottomMm) * 0.1 },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, minWall),
    y: p.y,
  }));
  return { outerPath, innerPath };
}

function buildVoluteHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const span = attachTopMm - attachBottomMm;
  const peakX = wallRAtTop + projection;
  const midY = (attachTopMm + attachBottomMm) / 2;

  // Scrolled/curled ends — spiral terminations at top and bottom
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: wallRAtTop + projection * 0.2, y: attachTopMm + span * 0.08 },
    { x: wallRAtTop + projection * 0.35, y: attachTopMm + span * 0.03 },
    { x: peakX * 0.85, y: attachTopMm - span * 0.05 },
    { x: peakX, y: attachTopMm - span * 0.15 },
    { x: peakX, y: midY },
    { x: peakX, y: attachBottomMm + span * 0.15 },
    { x: peakX * 0.85, y: attachBottomMm + span * 0.05 },
    { x: wallRAtBottom + projection * 0.35, y: attachBottomMm - span * 0.03 },
    { x: wallRAtBottom + projection * 0.2, y: attachBottomMm - span * 0.08 },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, minWall),
    y: p.y,
  }));
  return { outerPath, innerPath };
}

function buildWideStrapHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  // Wide ribbon-like — uses slab logic with wider, thinner cross-section
  return buildSlabHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness * 0.6);
}

function buildNarrowStrapHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  // Thin ribbon — narrower proportions
  return buildSlabHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection * 0.8, thickness * 0.5);
}

function buildTabLugHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  // Flat tab extending from rim, no clearance
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: wallRAtTop + projection, y: attachTopMm },
    { x: wallRAtTop + projection, y: attachBottomMm },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, minWall),
    y: p.y,
  }));
  return { outerPath, innerPath };
}

function buildVerticalLugHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const midY = (attachTopMm + attachBottomMm) / 2;
  const peakX = wallRAtTop + projection;

  // Vertical orientation — taller than wide
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: peakX * 0.8, y: attachTopMm },
    { x: peakX, y: midY },
    { x: peakX * 0.8, y: attachBottomMm },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, minWall),
    y: p.y,
  }));
  return { outerPath, innerPath };
}

function buildBailHandlePaths(
  wallRAtTop: number,
  _wallRAtBottom: number,
  attachTopMm: number,
  _attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  // Overhead arc — attaches at two rim points, arcs above
  const rise = projection; // rise above rim
  const span = wallRAtTop * 0.8; // half-span

  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: wallRAtTop + span * 0.3, y: attachTopMm + rise * 0.5 },
    { x: wallRAtTop + span * 0.1, y: attachTopMm + rise * 0.85 },
    { x: 0, y: attachTopMm + rise },
    { x: -(wallRAtTop + span * 0.1), y: attachTopMm + rise * 0.85 },
    { x: -(wallRAtTop + span * 0.3), y: attachTopMm + rise * 0.5 },
    { x: -wallRAtTop, y: attachTopMm },
  ];

  const innerPath: Point[] = outerPath.map((p) => ({
    x: p.x > 0 ? Math.max(p.x - thickness, 0) : Math.min(p.x + thickness, 0),
    y: p.y - thickness * 0.5,
  }));
  return { outerPath, innerPath };
}

function buildBridgeHandlePaths(
  wallRAtTop: number,
  _wallRAtBottom: number,
  attachTopMm: number,
  _attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  // Low arc for lids — shallow arc, strap cross-section
  const rise = projection * 0.4;
  const halfSpan = wallRAtTop * 0.6;

  const outerPath: Point[] = [
    { x: halfSpan, y: attachTopMm },
    { x: halfSpan * 0.6, y: attachTopMm + rise * 0.7 },
    { x: 0, y: attachTopMm + rise },
    { x: -halfSpan * 0.6, y: attachTopMm + rise * 0.7 },
    { x: -halfSpan, y: attachTopMm },
  ];

  const innerPath: Point[] = outerPath.map((p) => ({
    x: p.x > 0 ? Math.max(p.x - thickness, 0) : Math.min(p.x + thickness, 0),
    y: p.y - thickness * 0.4,
  }));
  return { outerPath, innerPath };
}

function buildDHandlePaths(
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): HandlePathResult {
  const peakX = wallRAtTop + projection;
  const midY = (attachTopMm + attachBottomMm) / 2;

  // Straight back against wall, curved front for finger grip
  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: peakX, y: attachTopMm },
    { x: peakX + projection * 0.1, y: midY + (attachTopMm - midY) * 0.3 },
    { x: peakX + projection * 0.1, y: midY - (midY - attachBottomMm) * 0.3 },
    { x: peakX, y: attachBottomMm },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  const minWall = Math.min(wallRAtTop, wallRAtBottom);
  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, minWall),
    y: p.y,
  }));
  return { outerPath, innerPath };
}

// ---- Styles that use lugParams (bilateral) --------------------------------
const BILATERAL_STYLES: Set<string> = new Set([
  'lug', 'tab-lug', 'vertical-lug', 'bail', 'bridge',
]);

const LUG_PARAM_STYLES: Set<string> = new Set([
  'lug', 'tab-lug', 'vertical-lug', 'bail', 'bridge',
]);

/**
 * Returns the outer-path points for a given handle style.
 * Used by the handle panel to seed "Customize profile" with the actual preset shape.
 */
export function handleStyleOuterPath(
  style: HandleStyle,
  wallRAtTop: number,
  wallRAtBottom: number,
  attachTopMm: number,
  attachBottomMm: number,
  projection: number,
  thickness: number,
): Point[] {
  const build = (fn: typeof buildPulledHandlePaths) =>
    fn(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness).outerPath;

  switch (style) {
    case 'pulled': return build(buildPulledHandlePaths);
    case 'slab': return build(buildSlabHandlePaths);
    case 'extruded': return build(buildExtrudedHandlePaths);
    case 'lug': return build(buildLugHandlePaths);
    case 's-curve': return build(buildSCurveHandlePaths);
    case 'ear': return build(buildEarHandlePaths);
    case 'volute': return build(buildVoluteHandlePaths);
    case 'wide-strap': return build(buildWideStrapHandlePaths);
    case 'narrow-strap': return build(buildNarrowStrapHandlePaths);
    case 'tab-lug': return build(buildTabLugHandlePaths);
    case 'vertical-lug': return build(buildVerticalLugHandlePaths);
    case 'bail': return build(buildBailHandlePaths);
    case 'bridge': return build(buildBridgeHandlePaths);
    case 'd-handle': return build(buildDHandlePaths);
  }
}

function buildHandleGeometry(design: PotteryDesign): HandleGeometry | undefined {
  if (!design.handle) return undefined;

  const { handle } = design;
  const outerWall = resolveOuterWall(design);
  const topY = outerWall[outerWall.length - 1][1];
  const attachTopMm = handle.attachTop * topY;
  const attachBottomMm = handle.attachBottom * topY;
  const bilateral = BILATERAL_STYLES.has(handle.style);

  const wallRAtTop = interpolateRadius(outerWall, attachTopMm);
  const wallRAtBottom = interpolateRadius(outerWall, attachBottomMm);

  const params = LUG_PARAM_STYLES.has(handle.style) ? handle.lugParams : handle.loopParams;
  const projection = params?.projectionMm ?? 20;
  const thickness = params?.thicknessMm ?? 4;

  let paths: HandlePathResult;

  // Custom outer points override the style-based builder
  if (handle.customOuterPoints && handle.customOuterPoints.length >= 3) {
    const customOuter = handle.customOuterPoints;
    const innerPath = customOuter.map((p) => ({
      x: Math.max(p.x - thickness, 0),
      y: p.y,
    }));
    paths = { outerPath: customOuter, innerPath };
  } else {
    switch (handle.style) {
      case 'pulled':
        paths = buildPulledHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'slab':
        paths = buildSlabHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'extruded':
        paths = buildExtrudedHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'lug':
        paths = buildLugHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 's-curve':
        paths = buildSCurveHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'ear':
        paths = buildEarHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'volute':
        paths = buildVoluteHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'wide-strap':
        paths = buildWideStrapHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'narrow-strap':
        paths = buildNarrowStrapHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'tab-lug':
        paths = buildTabLugHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'vertical-lug':
        paths = buildVerticalLugHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'bail':
        paths = buildBailHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'bridge':
        paths = buildBridgeHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
      case 'd-handle':
        paths = buildDHandlePaths(wallRAtTop, wallRAtBottom, attachTopMm, attachBottomMm, projection, thickness);
        break;
    }
  }

  // Clamp inner path so no point goes inside the vessel wall.
  // Each inner point's x must be >= the wall's outer radius at that height.
  const clampedInner = paths.innerPath.map((p) => ({
    x: Math.max(p.x, interpolateRadius(outerWall, Math.max(0, Math.min(p.y, topY)))),
    y: p.y,
  }));

  const width = params?.widthMm ?? 15;
  const crossSec: HandleCrossSection = (LUG_PARAM_STYLES.has(handle.style)
    ? 'flat'
    : handle.loopParams?.crossSection) ?? 'round';

  return {
    style: handle.style,
    bilateral,
    outerPath: paths.outerPath,
    innerPath: clampedInner,
    attachTopMm,
    attachBottomMm,
    projectionMm: projection,
    widthMm: width,
    thicknessMm: thickness,
    crossSection: crossSec,
  };
}

// ---- Spout builders (standard + new styles) --------------------------------

function buildStandardSpoutPaths(
  wallR: number,
  attachHeightMm: number,
  len: number,
  baseR: number,
  tipR: number,
  angleRad: number,
  outerWall?: ProfilePoint[],
): { outerPath: Point[]; innerPath: Point[] } {
  const tipX = wallR + len * Math.cos(angleRad);
  const tipY = attachHeightMm + len * Math.sin(angleRad);
  const midFrac = 0.3;
  const midX = wallR + len * midFrac * Math.cos(angleRad);
  const midY = attachHeightMm + len * midFrac * Math.sin(angleRad);

  // Anchor at the actual wall radius at the top/bottom of the spout opening
  const topY = attachHeightMm + baseR;
  const botY = attachHeightMm - baseR;
  const wallRTop = outerWall ? interpolateRadius(outerWall, topY) : wallR;
  const wallRBot = outerWall ? interpolateRadius(outerWall, botY) : wallR;

  return {
    outerPath: [
      { x: wallRTop, y: topY },
      { x: midX, y: midY + baseR * 0.8 },
      { x: tipX, y: tipY + tipR },
    ],
    innerPath: [
      { x: wallRBot, y: botY },
      { x: midX, y: midY - baseR * 0.8 },
      { x: tipX, y: tipY - tipR },
    ],
  };
}

function buildGooseneckSpoutPaths(
  wallR: number,
  attachHeightMm: number,
  len: number,
  baseR: number,
  tipR: number,
  outerWall?: ProfilePoint[],
): { outerPath: Point[]; innerPath: Point[] } {
  const riseH = len * 0.7;
  const dropX = len * 0.4;
  const topY = attachHeightMm + baseR;
  const botY = attachHeightMm - baseR;
  const wallRTop = outerWall ? interpolateRadius(outerWall, topY) : wallR;
  const wallRBot = outerWall ? interpolateRadius(outerWall, botY) : wallR;

  const outerPath: Point[] = [
    { x: wallRTop, y: topY },
    { x: wallR + len * 0.15, y: attachHeightMm + riseH * 0.4 + baseR * 0.9 },
    { x: wallR + len * 0.25, y: attachHeightMm + riseH * 0.8 + baseR * 0.7 },
    { x: wallR + len * 0.3, y: attachHeightMm + riseH + tipR },
    { x: wallR + dropX, y: attachHeightMm + riseH * 0.85 + tipR },
  ];
  const innerPath: Point[] = [
    { x: wallRBot, y: botY },
    { x: wallR + len * 0.15, y: attachHeightMm + riseH * 0.4 - baseR * 0.9 },
    { x: wallR + len * 0.25, y: attachHeightMm + riseH * 0.8 - baseR * 0.7 },
    { x: wallR + len * 0.3, y: attachHeightMm + riseH - tipR },
    { x: wallR + dropX, y: attachHeightMm + riseH * 0.85 - tipR },
  ];
  return { outerPath, innerPath };
}

function buildSCurveSpoutPaths(
  wallR: number,
  attachHeightMm: number,
  len: number,
  baseR: number,
  tipR: number,
  angleRad: number,
  outerWall?: ProfilePoint[],
): { outerPath: Point[]; innerPath: Point[] } {
  const riseH = len * 0.3;
  const tipX = wallR + len * Math.cos(angleRad);
  const tipY = attachHeightMm + len * Math.sin(angleRad);
  const topY = attachHeightMm + baseR;
  const botY = attachHeightMm - baseR;
  const wallRTop = outerWall ? interpolateRadius(outerWall, topY) : wallR;
  const wallRBot = outerWall ? interpolateRadius(outerWall, botY) : wallR;

  const outerPath: Point[] = [
    { x: wallRTop, y: topY },
    { x: wallR + len * 0.2, y: attachHeightMm + riseH + baseR * 0.8 },
    { x: wallR + len * 0.5, y: attachHeightMm + riseH * 0.5 + (baseR + tipR) * 0.4 },
    { x: tipX, y: tipY + tipR },
  ];
  const innerPath: Point[] = [
    { x: wallRBot, y: botY },
    { x: wallR + len * 0.2, y: attachHeightMm + riseH - baseR * 0.8 },
    { x: wallR + len * 0.5, y: attachHeightMm + riseH * 0.5 - (baseR + tipR) * 0.4 },
    { x: tipX, y: tipY - tipR },
  ];
  return { outerPath, innerPath };
}

function buildDeepVSpoutPaths(
  wallR: number,
  attachHeightMm: number,
  baseR: number,
  outerWall?: ProfilePoint[],
): { outerPath: Point[]; innerPath: Point[] } {
  const proj = baseR * 1.5;
  const topY = attachHeightMm + baseR;
  const botY = attachHeightMm - baseR;
  const wallRTop = outerWall ? interpolateRadius(outerWall, topY) : wallR;
  const wallRBot = outerWall ? interpolateRadius(outerWall, botY) : wallR;

  const outerPath: Point[] = [
    { x: wallRTop, y: topY },
    { x: wallR + proj, y: attachHeightMm },
    { x: wallRBot, y: botY },
  ];
  const innerPath: Point[] = [
    { x: wallRTop, y: attachHeightMm + baseR * 0.7 },
    { x: wallR + proj * 0.7, y: attachHeightMm },
    { x: wallRBot, y: attachHeightMm - baseR * 0.7 },
  ];
  return { outerPath, innerPath };
}

function buildFoldedLipSpoutPaths(
  wallR: number,
  attachHeightMm: number,
  baseR: number,
  outerWall?: ProfilePoint[],
): { outerPath: Point[]; innerPath: Point[] } {
  const proj = baseR * 1.2;
  const topY = attachHeightMm + baseR;
  const botY = attachHeightMm - baseR;
  const wallRTop = outerWall ? interpolateRadius(outerWall, topY) : wallR;
  const wallRBot = outerWall ? interpolateRadius(outerWall, botY) : wallR;

  const outerPath: Point[] = [
    { x: wallRTop, y: topY },
    { x: wallR + proj, y: attachHeightMm + baseR * 0.3 },
    { x: wallR + proj * 0.9, y: attachHeightMm - baseR * 0.3 },
    { x: wallRBot, y: botY },
  ];
  const innerPath: Point[] = [
    { x: wallRTop, y: attachHeightMm + baseR * 0.7 },
    { x: wallR + proj * 0.7, y: attachHeightMm + baseR * 0.1 },
    { x: wallR + proj * 0.6, y: attachHeightMm - baseR * 0.1 },
    { x: wallRBot, y: attachHeightMm - baseR * 0.7 },
  ];
  return { outerPath, innerPath };
}

function buildAngularCutSpoutPaths(
  wallR: number,
  attachHeightMm: number,
  len: number,
  baseR: number,
  tipR: number,
  angleRad: number,
  outerWall?: ProfilePoint[],
): { outerPath: Point[]; innerPath: Point[] } {
  const tipX = wallR + len * Math.cos(angleRad);
  const tipY = attachHeightMm + len * Math.sin(angleRad);
  const topY = attachHeightMm + baseR;
  const botY = attachHeightMm - baseR;
  const wallRTop = outerWall ? interpolateRadius(outerWall, topY) : wallR;
  const wallRBot = outerWall ? interpolateRadius(outerWall, botY) : wallR;

  const outerPath: Point[] = [
    { x: wallRTop, y: topY },
    { x: wallR + len * 0.3, y: attachHeightMm + baseR * 0.9 },
    { x: tipX, y: tipY + tipR },
  ];
  const innerPath: Point[] = [
    { x: wallRBot, y: botY },
    { x: wallR + len * 0.3, y: attachHeightMm - baseR * 0.9 },
    { x: tipX, y: tipY - tipR },
  ];
  return { outerPath, innerPath };
}

function buildOpenTroughSpoutPaths(
  wallR: number,
  attachHeightMm: number,
  len: number,
  baseR: number,
  tipR: number,
  angleRad: number,
  outerWall?: ProfilePoint[],
): { outerPath: Point[]; innerPath: Point[] } {
  const tipX = wallR + len * Math.cos(angleRad);
  const tipY = attachHeightMm + len * Math.sin(angleRad);
  const topY = attachHeightMm + baseR;
  const wallRTop = outerWall ? interpolateRadius(outerWall, topY) : wallR;
  const wallRMid = outerWall ? interpolateRadius(outerWall, attachHeightMm) : wallR;

  const outerPath: Point[] = [
    { x: wallRTop, y: topY },
    { x: (wallR + tipX) / 2, y: (attachHeightMm + tipY) / 2 + (baseR + tipR) / 2 },
    { x: tipX, y: tipY + tipR },
  ];
  const innerPath: Point[] = [
    { x: wallRMid, y: attachHeightMm },
    { x: (wallR + tipX) / 2, y: (attachHeightMm + tipY) / 2 },
    { x: tipX, y: tipY },
  ];
  return { outerPath, innerPath };
}

function buildDuckBillSpoutPaths(
  wallR: number,
  attachHeightMm: number,
  len: number,
  baseR: number,
  tipR: number,
  angleRad: number,
  outerWall?: ProfilePoint[],
): { outerPath: Point[]; innerPath: Point[] } {
  const tipX = wallR + len * Math.cos(angleRad);
  const tipY = attachHeightMm + len * Math.sin(angleRad);
  const wideR = tipR * 2;
  const topY = attachHeightMm + baseR;
  const botY = attachHeightMm - baseR;
  const wallRTop = outerWall ? interpolateRadius(outerWall, topY) : wallR;
  const wallRBot = outerWall ? interpolateRadius(outerWall, botY) : wallR;

  const outerPath: Point[] = [
    { x: wallRTop, y: topY },
    { x: wallR + len * 0.5, y: (attachHeightMm + tipY) / 2 + baseR * 0.8 },
    { x: tipX, y: tipY + wideR },
  ];
  const innerPath: Point[] = [
    { x: wallRBot, y: botY },
    { x: wallR + len * 0.5, y: (attachHeightMm + tipY) / 2 - baseR * 0.8 },
    { x: tipX, y: tipY - wideR },
  ];
  return { outerPath, innerPath };
}

/**
 * Returns the outer-path points for a given spout style.
 * Used by the spout panel to seed "Customize profile" with the actual preset shape.
 */
export function spoutStyleOuterPath(
  style: SpoutStyle,
  wallR: number,
  attachHeightMm: number,
  lengthMm: number,
  baseR: number,
  tipR: number,
  angleDeg: number,
  outerWall: ProfilePoint[],
): Point[] {
  const angleRad = (angleDeg * Math.PI) / 180;
  let paths: { outerPath: Point[]; innerPath: Point[] };

  switch (style) {
    case 'gooseneck':
      paths = buildGooseneckSpoutPaths(wallR, attachHeightMm, lengthMm, baseR, tipR, outerWall);
      break;
    case 's-curve-spout':
      paths = buildSCurveSpoutPaths(wallR, attachHeightMm, lengthMm, baseR, tipR, angleRad, outerWall);
      break;
    case 'deep-v':
      paths = buildDeepVSpoutPaths(wallR, attachHeightMm, baseR, outerWall);
      break;
    case 'folded-lip':
      paths = buildFoldedLipSpoutPaths(wallR, attachHeightMm, baseR, outerWall);
      break;
    case 'angular-cut':
      paths = buildAngularCutSpoutPaths(wallR, attachHeightMm, lengthMm, baseR, tipR, angleRad, outerWall);
      break;
    case 'open-trough':
      paths = buildOpenTroughSpoutPaths(wallR, attachHeightMm, lengthMm, baseR, tipR, angleRad, outerWall);
      break;
    case 'duck-bill':
      paths = buildDuckBillSpoutPaths(wallR, attachHeightMm, lengthMm, baseR, tipR, angleRad, outerWall);
      break;
    case 'double-lip':
      paths = buildDeepVSpoutPaths(wallR, attachHeightMm, baseR, outerWall);
      break;
    case 'beak-short':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, lengthMm * 0.6, baseR, tipR * 0.5, angleRad, outerWall);
      break;
    case 'beak-long':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, lengthMm * 1.3, baseR, tipR * 0.6, angleRad, outerWall);
      break;
    case 'tapered-tubular':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, lengthMm, baseR * 1.2, tipR * 0.7, angleRad, outerWall);
      break;
    case 'strainer':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, lengthMm, baseR, tipR, angleRad, outerWall);
      break;
    case 'cruet':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, lengthMm * 0.8, baseR * 0.5, tipR * 0.3, angleRad, outerWall);
      break;
    default:
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, lengthMm, baseR, tipR, angleRad, outerWall);
      break;
  }
  return paths.outerPath;
}

function buildSpoutGeometry(design: PotteryDesign): SpoutGeometry | undefined {
  if (!design.spout) return undefined;

  const { spout } = design;
  const outerWall = resolveOuterWall(design);
  const topY = outerWall[outerWall.length - 1][1];
  const attachHeightMm = spout.attachHeightNorm * topY;
  const wallR = interpolateRadius(outerWall, attachHeightMm);

  const angleRad = (spout.angleDeg * Math.PI) / 180;
  const len = spout.lengthMm;
  const baseR = spout.baseDiameterMm / 2;
  const tipR = spout.tipDiameterMm / 2;

  let paths: { outerPath: Point[]; innerPath: Point[] };

  // Custom outer path overrides style-based generation
  if (spout.customOuterPath && spout.customOuterPath.length >= 3) {
    const wallThick = (baseR - tipR) || 2;
    paths = {
      outerPath: spout.customOuterPath,
      innerPath: spout.customOuterPath.map((p) => ({
        x: Math.max(p.x - wallThick, 0),
        y: p.y,
      })),
    };
  } else switch (spout.style) {
    case 'gooseneck':
      paths = buildGooseneckSpoutPaths(wallR, attachHeightMm, len, baseR, tipR, outerWall);
      break;
    case 's-curve-spout':
      paths = buildSCurveSpoutPaths(wallR, attachHeightMm, len, baseR, tipR, angleRad, outerWall);
      break;
    case 'deep-v':
      paths = buildDeepVSpoutPaths(wallR, attachHeightMm, baseR, outerWall);
      break;
    case 'folded-lip':
      paths = buildFoldedLipSpoutPaths(wallR, attachHeightMm, baseR, outerWall);
      break;
    case 'angular-cut':
      paths = buildAngularCutSpoutPaths(wallR, attachHeightMm, len, baseR, tipR, angleRad, outerWall);
      break;
    case 'open-trough':
      paths = buildOpenTroughSpoutPaths(wallR, attachHeightMm, len, baseR, tipR, angleRad, outerWall);
      break;
    case 'duck-bill':
      paths = buildDuckBillSpoutPaths(wallR, attachHeightMm, len, baseR, tipR, angleRad, outerWall);
      break;
    case 'double-lip':
      paths = buildDeepVSpoutPaths(wallR, attachHeightMm, baseR, outerWall);
      break;
    case 'beak-short':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, len * 0.6, baseR, tipR * 0.5, angleRad, outerWall);
      break;
    case 'beak-long':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, len * 1.3, baseR, tipR * 0.6, angleRad, outerWall);
      break;
    case 'tapered-tubular':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, len, baseR * 1.2, tipR * 0.7, angleRad, outerWall);
      break;
    case 'strainer':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, len, baseR, tipR, angleRad, outerWall);
      break;
    case 'cruet':
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, len * 0.8, baseR * 0.5, tipR * 0.3, angleRad, outerWall);
      break;
    default:
      paths = buildStandardSpoutPaths(wallR, attachHeightMm, len, baseR, tipR, angleRad, outerWall);
      break;
  }

  return {
    style: spout.style,
    outerPath: paths.outerPath,
    innerPath: paths.innerPath,
    attachHeightMm,
    angleDeg: spout.angleDeg,
  };
}

function buildSingleProfile(
  outerWall: ProfilePoint[],
  wallThicknessMm: number,
  floorThicknessMm: number,
  scale: number,
  offsetY: number,
  label: string,
  radiusOffset: number = 0,
  wallThicknessFnOpt?: (normH: number) => number,
): RenderedProfile {
  const scaled: ProfilePoint[] = outerWall.map(([r, h]) => [r * scale + radiusOffset, h * scale]);
  const floorY = scaled[0][1] + floorThicknessMm * scale;
  const wtArg: number | ((normH: number) => number) = wallThicknessFnOpt
    ? (normH: number) => wallThicknessFnOpt(normH) * scale
    : wallThicknessMm * scale;
  const innerWall = genInner(scaled, wtArg, 5, floorY);
  const floorLine = buildFloorLine(innerWall, scaled);
  const rimPath = buildRimPoints(scaled, innerWall);

  return {
    outerWall: scaled.map(([r, h]): ProfilePoint => [r, h + offsetY]),
    innerWall: innerWall.map(([r, h]): ProfilePoint => [r, h + offsetY]),
    floorLine: floorLine.map(([r, h]): ProfilePoint => [r, h + offsetY]),
    rimPath: rimPath.map(([r, h]): ProfilePoint => [r, h + offsetY]),
    offsetY,
    scale,
    radiusOffset,
    label,
  };
}

function buildCompanionGeometry(
  design: PotteryDesign,
  primaryOuter: ProfilePoint[],
): CompanionGeometry[] | undefined {
  if (!design.companions || design.companions.length === 0) return undefined;

  const results: CompanionGeometry[] = [];
  const primaryTopY = primaryOuter.length > 0 ? primaryOuter[primaryOuter.length - 1][1] : 0;

  for (const companion of design.companions) {
    const joinHeightMm = companion.joinHeightNorm * primaryTopY;

    // Get companion profile points
    let companionProfile: ProfilePoint[];
    if (companion.profileKey === 'custom' && companion.customPoints) {
      companionProfile = companion.customPoints.map((p): ProfilePoint => [p.x, p.y]);
    } else {
      const profileData = PROFILES[companion.profileKey];
      if (!profileData) continue;
      companionProfile = profileData.outer.map((p): ProfilePoint => [p[0], p[1]]);
    }

    if (companionProfile.length === 0) continue;

    // Scale companion to its own dimensions
    const compTopY = companionProfile[companionProfile.length - 1][1];
    const compMaxR = Math.max(...companionProfile.map((p) => p[0]));
    const scaleY = compTopY > 0 ? companion.heightMm / compTopY : 1;
    const scaleR = compMaxR > 0 ? (companion.rimDiameterMm / 2) / compMaxR : 1;
    const scaledCompanion: ProfilePoint[] = companionProfile.map(
      ([r, h]): ProfilePoint => [r * scaleR, h * scaleY + joinHeightMm],
    );

    // Build combined outer profile: primary up to join, then companion
    const combinedOuter: ProfilePoint[] = [];
    for (const pt of primaryOuter) {
      if (pt[1] <= joinHeightMm) {
        combinedOuter.push(pt);
      }
    }

    // Get primary radius at join height for the transition
    const primaryRAtJoin = interpolateRadius(primaryOuter, joinHeightMm);
    const companionBaseR = scaledCompanion.length > 0 ? scaledCompanion[0][0] : primaryRAtJoin;

    // Apply join style transition
    if (companion.joinStyle === 'neck') {
      // Vertical step inward from primary radius to companion base radius
      combinedOuter.push([primaryRAtJoin, joinHeightMm]);
      if (Math.abs(companionBaseR - primaryRAtJoin) > 0.5) {
        combinedOuter.push([companionBaseR, joinHeightMm]);
      }
    } else if (companion.joinStyle === 'shoulder') {
      // Gradual curve — add an intermediate point
      combinedOuter.push([primaryRAtJoin, joinHeightMm]);
      const midR = (primaryRAtJoin + companionBaseR) / 2;
      const transH = companion.heightMm * 0.15;
      combinedOuter.push([midR, joinHeightMm + transH]);
    } else {
      // step: sharp horizontal ledge
      combinedOuter.push([primaryRAtJoin, joinHeightMm]);
      combinedOuter.push([companionBaseR, joinHeightMm]);
    }

    // Add companion profile points (skip the first if it's at join height)
    for (const pt of scaledCompanion) {
      if (pt[1] > joinHeightMm + 0.1) {
        combinedOuter.push(pt);
      }
    }

    // Generate inner wall for the combined profile
    const companionWtFn = design.vessel.wallThicknessProfile?.length
      ? wallThicknessFn(design.vessel.wallThicknessProfile)
      : undefined;
    const companionWt: number | ((normH: number) => number) = companionWtFn ?? design.vessel.wallThicknessMm;
    const innerWall = genInner(combinedOuter, companionWt);

    results.push({
      outerPath: combinedOuter,
      innerPath: innerWall,
      joinHeightMm,
    });
  }

  return results.length > 0 ? results : undefined;
}

export function composeAssembly(
  design: PotteryDesign,
  setConfig?: SetConfig,
): AssemblyResult {
  const outerWall = resolveOuterWall(design);
  const { vessel } = design;
  const config = setConfig ?? design.setConfig;
  const wtFn = vessel.wallThicknessProfile?.length
    ? wallThicknessFn(vessel.wallThicknessProfile)
    : undefined;

  const profiles: RenderedProfile[] = [];

  if (config?.mode === 'nesting') {
    const count = Math.max(config.count, 1);
    // Build the base profile to measure the actual maximum inner-wall inset,
    // which varies due to taper and floor fillet in genInner.
    const base = buildSingleProfile(outerWall, vessel.wallThicknessMm, vessel.floorThicknessMm, 1, 0, '', 0, wtFn);
    let maxInset = 0;
    const len = Math.min(base.outerWall.length, base.innerWall.length);
    for (let j = 0; j < len; j++) {
      maxInset = Math.max(maxInset, base.outerWall[j][0] - base.innerWall[j][0]);
    }
    for (let i = 0; i < count; i++) {
      const rOffset = (config.nestingGapMm + maxInset) * i;
      profiles.push(
        buildSingleProfile(
          outerWall,
          vessel.wallThicknessMm,
          vessel.floorThicknessMm,
          1,
          0,
          `${i + 1} of ${count}`,
          rOffset,
          wtFn,
        ),
      );
    }
  } else if (config?.mode === 'stacking') {
    const count = Math.max(config.count, 1);
    const topY = outerWall[outerWall.length - 1][1];
    const stackOffset = topY - config.stackingLedgeMm;
    for (let i = 0; i < count; i++) {
      profiles.push(
        buildSingleProfile(
          outerWall,
          vessel.wallThicknessMm,
          vessel.floorThicknessMm,
          1,
          stackOffset * i,
          `${i + 1} of ${count}`,
          0,
          wtFn,
        ),
      );
    }
  } else {
    profiles.push(
      buildSingleProfile(
        outerWall,
        vessel.wallThicknessMm,
        vessel.floorThicknessMm,
        1,
        0,
        '1 of 1',
        0,
        wtFn,
      ),
    );
  }

  const footGeometry = buildFootGeometry(design);
  const lidGeometry = buildLidGeometry(design);
  const handleGeometry = buildHandleGeometry(design);
  const spoutGeometry = buildSpoutGeometry(design);
  const companionGeometry = buildCompanionGeometry(design, outerWall);
  const isFlat = vessel.heightMm / vessel.rimDiameterMm < 0.15;

  return {
    profiles,
    footGeometry,
    lidGeometry,
    handleGeometry,
    spoutGeometry,
    companionGeometry,
    isFlat,
  };
}

export function createDefaultDesign(): PotteryDesign {
  const profile = PROFILES['fargklar-real'];
  const now = new Date().toISOString();
  const clayKey = 'laguna-wc401';
  const clay = CLAY_BODIES[clayKey];

  return {
    schemaVersion: 4,
    meta: {
      name: 'Untitled',
      createdAt: now,
      updatedAt: now,
    },
    vessel: {
      profileKey: 'fargklar-real',
      customPoints: profile.outer.map((p) => ({ x: p[0], y: p[1] })),
      heightMm: profile.outer[profile.outer.length - 1][1],
      rimDiameterMm: profile.rimDiameter,
      baseDiameterMm: profile.foot.outerRadius * 2,
      wallThicknessMm: profile.wallThickness,
      floorThicknessMm: profile.floor.thickness,
      interiorDepthMm: profile.interiorDepth,
    },
    foot: {
      style: 'trimmed',
      heightMm: profile.foot.height,
      diameterMm: profile.foot.outerRadius * 2,
      innerDiameterMm: profile.foot.innerRadius * 2,
    },
    rim: {
      typeKey: 'rounded',
      flareMm: 0,
      lipHeightMm: profile.rimLip.height,
      overHangMm: profile.rimLip.overhang,
    },
    clayBody: {
      key: clayKey,
      name: clay.name,
      shrinkage: clay.shrinkage / 100,
      density: clay.density,
      firingTempC: 1220,
      description: clay.desc,
    },
    glazes: [],
    firingNotes: '',
    lifecycleStage: 'throwing',
    lifecycleHistory: [],
  };
}
