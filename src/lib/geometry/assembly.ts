import type {
  PotteryDesign,
  SetConfig,
  AssemblyResult,
  RenderedProfile,
  FootGeometry,
  LidGeometry,
  HandleGeometry,
  SpoutGeometry,
  CompanionGeometry,
  ProfilePoint,
  Point,
} from './types';
import { PROFILES, validateCustomPoints } from './profiles';
import { genInner } from './curves';
import { CLAY_BODIES } from './clay-bodies';

function pointsToProfile(pts: Point[]): ProfilePoint[] {
  return pts.map((p) => [p.x, p.y]);
}

/**
 * Scale raw profile points so that the top of the profile matches
 * vessel.heightMm (overall height including foot + floor) and the
 * max radius matches vessel.rimDiameterMm / 2.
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

  return raw.map(([r, h]): ProfilePoint => [r * scaleR, h * scaleY]);
}

function resolveOuterWall(design: PotteryDesign): ProfilePoint[] {
  const { vessel } = design;

  if (vessel.profileKey === 'custom') {
    if (!vessel.customPoints || vessel.customPoints.length === 0) {
      throw new Error('Custom profile selected but no custom points provided');
    }
    const profile = pointsToProfile(vessel.customPoints);
    const validation = validateCustomPoints(profile);
    if (!validation.valid) {
      throw new Error(`Invalid custom profile: ${validation.error}`);
    }
    return profile;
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
  floorThicknessMm: number,
): ProfilePoint[] {
  if (innerWall.length === 0) return [];
  const bottomPt = innerWall[0];
  const floorY = Math.max(bottomPt[1] - floorThicknessMm, 0);
  return [
    [bottomPt[0], bottomPt[1]],
    [0, bottomPt[1]],
    [0, floorY],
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

function buildFootGeometry(design: PotteryDesign): FootGeometry {
  const { foot } = design;
  const outerR = foot.diameterMm / 2;
  const innerR = foot.innerDiameterMm / 2;
  const h = foot.heightMm;

  const outerPath: ProfilePoint[] = [
    [outerR, 0],
    [outerR, -h],
  ];

  const innerPath: ProfilePoint[] = [
    [innerR, 0],
    [innerR, -h],
  ];

  const result: FootGeometry = {
    style: foot.style,
    outerPath,
    innerPath,
  };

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
  const overlapR = rimR - params.overlapMm;
  const liftOffset = rim.lipHeightMm + 2;
  const baseY = topY + liftOffset;

  let outerPath: ProfilePoint[];
  switch (lid.style) {
    case 'domed':
      outerPath = [
        [overlapR, baseY],
        [rimR, baseY],
        [rimR * 0.8, baseY + params.heightMm * 0.5],
        [rimR * 0.4, baseY + params.heightMm * 0.85],
        [0, baseY + params.heightMm],
      ];
      break;
    case 'flat':
      outerPath = [
        [overlapR, baseY],
        [rimR, baseY],
        [rimR, baseY + params.heightMm * 0.3],
        [0, baseY + params.heightMm * 0.3],
      ];
      break;
    case 'inset':
      outerPath = [
        [overlapR, baseY - params.overlapMm * 0.5],
        [overlapR, baseY],
        [rimR * 0.9, baseY + params.heightMm * 0.5],
        [0, baseY + params.heightMm * 0.5],
      ];
      break;
    case 'flange':
      outerPath = [
        [overlapR, baseY - params.overlapMm],
        [rimR + params.overlapMm, baseY],
        [rimR, baseY + params.heightMm * 0.4],
        [0, baseY + params.heightMm * 0.4],
      ];
      break;
  }

  const wt = vessel.wallThicknessMm * 0.7;
  const innerPath: ProfilePoint[] = outerPath.map(([r, h]) => [
    Math.max(r - wt, 0),
    h,
  ]);

  const knobR = params.knobDiameterMm / 2;
  const knobBaseY = outerPath[outerPath.length - 1][1];
  const knobTopY = knobBaseY + params.knobHeightMm;

  const knobPath: ProfilePoint[] = [
    [knobR, knobBaseY],
    [knobR * 1.1, knobBaseY + params.knobHeightMm * 0.3],
    [knobR * 0.8, knobBaseY + params.knobHeightMm * 0.8],
    [0, knobTopY],
  ];

  const seatPath: ProfilePoint[] = [
    [overlapR, baseY],
    [overlapR, baseY - params.overlapMm * 0.3],
  ];

  const result: LidGeometry = {
    style: lid.style,
    outerPath,
    innerPath,
    knobPath,
    seatPath,
    liftOffsetMm: liftOffset,
  };

  if (params.ventHole) {
    const ventR = params.ventHole.diameterMm / 2;
    const ventY = knobBaseY;
    result.ventHolePath = [
      [ventR, ventY],
      [ventR, ventY + wt],
      [0, ventY + wt],
      [0, ventY],
    ];
  }

  return result;
}

function buildHandleGeometry(design: PotteryDesign): HandleGeometry | undefined {
  if (!design.handle) return undefined;

  const { handle } = design;
  const outerWall = resolveOuterWall(design);
  const topY = outerWall[outerWall.length - 1][1];
  const attachTopMm = handle.attachTop * topY;
  const attachBottomMm = handle.attachBottom * topY;
  const bilateral = handle.style === 'lug';

  const wallRAtTop = interpolateRadius(outerWall, attachTopMm);
  const wallRAtBottom = interpolateRadius(outerWall, attachBottomMm);

  const params = handle.style === 'lug' ? handle.lugParams : handle.loopParams;
  const projection = params?.projectionMm ?? 20;
  const thickness = params?.thicknessMm ?? 4;

  const midY = (attachTopMm + attachBottomMm) / 2;
  const peakX = wallRAtTop + projection;

  const outerPath: Point[] = [
    { x: wallRAtTop, y: attachTopMm },
    { x: peakX, y: attachTopMm + (midY - attachTopMm) * 0.3 },
    { x: peakX, y: midY },
    { x: peakX, y: attachBottomMm - (attachBottomMm - midY) * 0.3 },
    { x: wallRAtBottom, y: attachBottomMm },
  ];

  const innerPath: Point[] = outerPath.map((p) => ({
    x: Math.max(p.x - thickness, Math.min(wallRAtTop, wallRAtBottom)),
    y: p.y,
  }));

  return {
    style: handle.style,
    bilateral,
    outerPath,
    innerPath,
    attachTopMm,
    attachBottomMm,
    projectionMm: projection,
  };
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

  const tipX = wallR + len * Math.cos(angleRad);
  const tipY = attachHeightMm + len * Math.sin(angleRad);

  const midFrac = 0.3;
  const midX = wallR + len * midFrac * Math.cos(angleRad);
  const midY = attachHeightMm + len * midFrac * Math.sin(angleRad);

  const outerPath: Point[] = [
    { x: wallR, y: attachHeightMm + baseR },
    { x: midX, y: midY + baseR * 0.8 },
    { x: tipX, y: tipY + tipR },
  ];

  const innerPath: Point[] = [
    { x: wallR, y: attachHeightMm - baseR },
    { x: midX, y: midY - baseR * 0.8 },
    { x: tipX, y: tipY - tipR },
  ];

  return {
    style: spout.style,
    outerPath,
    innerPath,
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
): RenderedProfile {
  const scaled: ProfilePoint[] = outerWall.map(([r, h]) => [r * scale, h * scale]);
  const innerWall = genInner(scaled, wallThicknessMm * scale);
  const floorLine = buildFloorLine(innerWall, floorThicknessMm * scale);
  const rimPath = buildRimPoints(scaled, innerWall);

  return {
    outerWall: scaled.map(([r, h]): ProfilePoint => [r, h + offsetY]),
    innerWall: innerWall.map(([r, h]): ProfilePoint => [r, h + offsetY]),
    floorLine: floorLine.map(([r, h]): ProfilePoint => [r, h + offsetY]),
    rimPath: rimPath.map(([r, h]): ProfilePoint => [r, h + offsetY]),
    offsetY,
    scale,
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
    const innerWall = genInner(combinedOuter, design.vessel.wallThicknessMm);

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

  const profiles: RenderedProfile[] = [];

  if (config?.mode === 'nesting') {
    const count = Math.max(config.count, 1);
    for (let i = 0; i < count; i++) {
      const gapFactor = (config.nestingGapMm * i) / (vessel.rimDiameterMm / 2);
      const scale = 1 + gapFactor;
      profiles.push(
        buildSingleProfile(
          outerWall,
          vessel.wallThicknessMm,
          vessel.floorThicknessMm,
          scale,
          0,
          `${i + 1} of ${count}`,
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
  const clayKey = Object.keys(CLAY_BODIES)[0];
  const clay = CLAY_BODIES[clayKey];

  return {
    schemaVersion: 2,
    meta: {
      name: 'Untitled',
      createdAt: now,
      updatedAt: now,
    },
    vessel: {
      profileKey: 'fargklar-real',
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
    firingNotes: '',
  };
}
