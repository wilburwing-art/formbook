// ---------------------------------------------------------------------------
// Formbook — Rim type definitions and geometry generator
// Ported from throwform geometry.js:261-440
// ---------------------------------------------------------------------------

import type { Point } from './types';
import { type VesselValue } from './profiles';

// ---- Rim type metadata ----------------------------------------------------

export interface RimTypeDef {
  name: string;
  desc: string;
  icon: string;
  vessels: readonly VesselValue[];
}

export const RIM_TYPES = {
  rounded: {
    name: 'Rounded',
    desc: 'Smooth curved top edge \u2014 resists chipping',
    icon: '\u25E0',
    vessels: ['bowl', 'mug', 'cup', 'tumbler', 'serving', 'plate'],
  },
  beveled: {
    name: 'Beveled',
    desc: 'Angled cut on outside \u2014 feels lighter on the mouth',
    icon: '\u25FF',
    vessels: ['mug', 'cup', 'tumbler'],
  },
  flared: {
    name: 'Flared',
    desc: 'Curves outward \u2014 faster pour, drink cooling',
    icon: '\u2310',
    vessels: ['bowl', 'mug', 'cup', 'serving'],
  },
  tulip: {
    name: 'Tulip',
    desc: 'Curves inward \u2014 concentrates aroma, retains heat',
    icon: '\u2310\u0303',
    vessels: ['mug', 'cup', 'bowl'],
  },
  straight: {
    name: 'Straight',
    desc: 'Extends vertically \u2014 neutral feel, ideal for stacking',
    icon: '\u2502',
    vessels: ['tumbler', 'mug', 'bowl', 'serving'],
  },
  rolled: {
    name: 'Rolled',
    desc: 'Turns back toward body \u2014 reinforced, stronger edge',
    icon: '\u21BA',
    vessels: ['serving', 'bowl', 'mug'],
  },
  tapered: {
    name: 'Tapered',
    desc: 'Thins to a fine edge \u2014 delicate feel, fine porcelain',
    icon: '\u2572',
    vessels: ['cup', 'mug', 'tumbler'],
  },
  flanged: {
    name: 'Flanged',
    desc: 'Flat horizontal shelf \u2014 safe grip, frames food',
    icon: '\u2310',
    vessels: ['plate', 'serving', 'bowl', 'mug', 'cup', 'tumbler'],
  },
  coupe: {
    name: 'Coupe',
    desc: 'No distinct lip \u2014 continuous curve, modern minimal',
    icon: '\u23DC',
    vessels: ['plate', 'bowl', 'serving'],
  },
  thickened: {
    name: 'Thickened',
    desc: 'Bulbous club rim \u2014 most chip-resistant, substantial feel',
    icon: '\u25CF',
    vessels: ['mug', 'bowl', 'serving', 'tumbler', 'cup'],
  },
  stepped: {
    name: 'Stepped',
    desc: 'Inward shoulder recess \u2014 foot seats into rim for stacking',
    icon: '\u2293',
    vessels: ['mug', 'cup', 'tumbler'],
  },
  squared: {
    name: 'Squared',
    desc: 'Sharp flat top \u2014 architectural feel, crisp shadow line',
    icon: '\u25A1',
    vessels: ['mug', 'cup', 'tumbler', 'bowl', 'serving'],
  },
  beaded: {
    name: 'Beaded',
    desc: 'Small rounded bead at edge \u2014 decorative, strengthened lip',
    icon: '\u25CB',
    vessels: ['bowl', 'serving', 'plate', 'mug', 'cup'],
  },
} as const satisfies Record<string, RimTypeDef>;

export type RimTypeKey = keyof typeof RIM_TYPES;

// ---- Rim geometry ---------------------------------------------------------

export type Side = 'L' | 'R';

export interface RimGeometryResult {
  /** SVG path `d` fragment for one side of the rim. */
  path: string;
  /** The maximum Y coordinate reached by this rim (in profile space). */
  topH: number;
}

/**
 * Generates SVG path commands for a rim type on one side of the cross-section.
 *
 * @param type    - Rim type key (e.g. "rounded", "beveled")
 * @param iR      - Inner wall radius at top of wall
 * @param oR      - Outer wall radius at top of wall
 * @param h       - Height of the wall top (Y baseline for the rim)
 * @param lipH    - Lip height parameter
 * @param overhang - How far the rim extends beyond the outer wall
 * @param wt      - Wall thickness
 * @param flareMm - Outward radial flare (mm), applied linearly from base to top
 * @param tx      - X-coordinate transform: radius -> SVG X
 * @param ty      - Y-coordinate transform: height -> SVG Y
 * @param side    - Which side: "L" or "R"
 */
export function rimGeometry(
  type: RimTypeKey,
  iR: number,
  oR: number,
  h: number,
  lipH: number,
  overhang: number,
  wt: number,
  flareMm: number,
  tx: (r: number) => number,
  ty: (h: number) => number,
  side: Side,
): RimGeometryResult {
  const X = side === 'R' ? tx : (r: number) => tx(-r);
  const lh = Math.max(lipH, 1.5);
  const ov = Math.max(overhang, 0.5);
  /** Linear flare offset: 0 at wall top (h), flareMm at rim top (h + lh). */
  const fl = (y: number) => flareMm * Math.max(0, Math.min(1, (y - h) / lh));

  switch (type) {
    case 'rounded': {
      const topH = h + lh;
      const fTop = fl(topH);
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR + fTop)},${ty(topH)} ${X(oR + fTop)},${ty(topH)} ${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'beveled': {
      const topH = h + lh;
      const fTop = fl(topH);
      const fBevel = fl(h + lh * 0.3);
      const bevelStart = oR + ov * 0.3;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR + fTop)},${ty(topH)} L${X(bevelStart + fTop)},${ty(topH)} L${X(oR + ov + fBevel)},${ty(h + lh * 0.3)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'flared': {
      const flareR = oR + ov + wt * 0.8;
      const topH = h + lh;
      const midH = h + lh * 0.7;
      const fTop = fl(topH);
      const fMid = fl(midH);
      const fOver = fl(topH + lh * 0.3);
      const fLow = fl(h + lh * 0.1);
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR - ov * 0.3 + fTop)},${ty(topH)} ${X(iR + wt * 0.5 + fOver)},${ty(topH + lh * 0.3)} ${X(flareR + fMid)},${ty(midH)} C${X(flareR + ov * 0.2 + fMid)},${ty(midH - lh * 0.2)} ${X(oR + ov * 0.5 + fLow)},${ty(h + lh * 0.1)} ${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.3,
      };
    }

    case 'tulip': {
      const topH = h + lh;
      const inwardR = iR - wt * 0.6;
      const fTop = fl(topH);
      const fMid3 = fl(h + lh * 0.3);
      const fMid8 = fl(topH - lh * 0.2);
      const fOver = fl(topH + lh * 0.15);
      const fMid5 = fl(h + lh * 0.5);
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR + fMid3)},${ty(h + lh * 0.3)} ${X(inwardR + fMid8)},${ty(topH - lh * 0.2)} ${X(inwardR + fTop)},${ty(topH)} C${X(inwardR + fOver)},${ty(topH + lh * 0.15)} ${X(oR + fTop)},${ty(topH)} ${X(oR + fMid5)},${ty(h + lh * 0.5)} L${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.15,
      };
    }

    case 'straight': {
      const topH = h + lh;
      const fTop = fl(topH);
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR + fTop)},${ty(topH)} L${X(oR + fTop)},${ty(topH)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'rolled': {
      const topH = h + lh;
      const rollR = oR + ov;
      const rollBackR = oR - wt * 0.15;
      const fTop7 = fl(topH - lh * 0.3);
      const fOver = fl(topH + lh * 0.1);
      const fMid3 = fl(h + lh * 0.3);
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR + fTop7)},${ty(topH - lh * 0.3)} C${X(iR + fOver)},${ty(topH + lh * 0.1)} ${X(rollR + fOver)},${ty(topH + lh * 0.1)} ${X(rollR + fTop7)},${ty(topH - lh * 0.3)} C${X(rollR + fTop7)},${ty(topH - lh * 0.7)} ${X(rollBackR + fMid3)},${ty(h + lh * 0.3)} ${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.1,
      };
    }

    case 'tapered': {
      const topH = h + lh;
      const thinR = iR + (oR - iR) * 0.15;
      const midH = h + lh * 0.5;
      const fTop = fl(topH);
      const fMid = fl(midH);
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR + fMid)},${ty(midH)} L${X(thinR + fTop)},${ty(topH)} L${X(oR + fMid)},${ty(midH)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'flanged': {
      const shelfW = ov + wt * 1.5;
      const topH = h + lh;
      const shelfR = oR + shelfW;
      const fTop = fl(topH);
      const fShelf = fl(topH - lh * 0.6);
      const fLow = fl(h + lh * 0.1);
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR + fTop)},${ty(topH)} L${X(shelfR + fTop)},${ty(topH)} L${X(shelfR + fShelf)},${ty(topH - lh * 0.6)} C${X(shelfR - shelfW * 0.1 + fShelf)},${ty(topH - lh * 0.7)} ${X(oR + shelfW * 0.1 + fLow)},${ty(h + lh * 0.1)} ${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'coupe': {
      const topH = h + lh * 0.4;
      const midR = (iR + oR) / 2;
      const fTop = fl(topH);
      const fOver = fl(topH + lh * 0.15);
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR + fTop)},${ty(topH)} ${X(midR + fOver)},${ty(topH + lh * 0.15)} ${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.15,
      };
    }

    case 'thickened': {
      const topH = h + lh;
      const bulge = wt * 0.4;
      const outerBulge = oR + bulge;
      const innerBulge = iR - bulge * 0.5;
      const fMid3 = fl(h + lh * 0.3);
      const fMid5 = fl(h + lh * 0.5);
      const fTop7 = fl(topH - lh * 0.3);
      const fOver = fl(topH + lh * 0.1);
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR + fMid3)},${ty(h + lh * 0.3)} ${X(innerBulge + fMid5)},${ty(h + lh * 0.5)} ${X(innerBulge + fTop7)},${ty(topH - lh * 0.3)} C${X(innerBulge + fOver)},${ty(topH + lh * 0.1)} ${X(outerBulge + fOver)},${ty(topH + lh * 0.1)} ${X(outerBulge + fTop7)},${ty(topH - lh * 0.3)} C${X(outerBulge + fMid5)},${ty(h + lh * 0.5)} ${X(oR + fMid3)},${ty(h + lh * 0.3)} ${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.1,
      };
    }

    case 'stepped': {
      const topH = h + lh;
      const stepFrac = 0.45;
      const stepH = h + lh * stepFrac;
      const stepInset = wt * 0.6;
      const stepIR = iR - stepInset;
      const fStep = fl(stepH);
      const fTop = fl(topH);
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR + fStep)},${ty(stepH)} L${X(stepIR + fStep)},${ty(stepH)} L${X(stepIR + fTop)},${ty(topH)} L${X(oR + fTop)},${ty(topH)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'squared': {
      // Sharp flat top with slight chamfer on inner edge
      const topH = h + lh;
      const chamfer = lh * 0.15;
      const fCham = fl(topH - chamfer);
      const fTop = fl(topH);
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR + fCham)},${ty(topH - chamfer)} L${X(iR + wt * 0.1 + fTop)},${ty(topH)} L${X(oR + fTop)},${ty(topH)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'beaded': {
      // Small rounded bead sits on top of the wall
      const beadR = lh * 0.45;
      const beadCenterH = h + lh - beadR;
      const beadCenterR = (iR + oR) / 2;
      const topH = h + lh;
      const fBead = fl(beadCenterH);
      const fOver = fl(topH + beadR * 0.3);
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR + fBead)},${ty(beadCenterH)} C${X(iR + fOver)},${ty(topH + beadR * 0.3)} ${X(beadCenterR - wt * 0.1 + fOver)},${ty(topH + beadR * 0.3)} ${X(beadCenterR + fOver)},${ty(topH + beadR * 0.3)} C${X(beadCenterR + wt * 0.1 + fOver)},${ty(topH + beadR * 0.3)} ${X(oR + fOver)},${ty(topH + beadR * 0.3)} ${X(oR + fBead)},${ty(beadCenterH)} L${X(oR)},${ty(h)}`,
        topH: topH + beadR * 0.3,
      };
    }

    default: {
      const _exhaustive: never = type;
      return { path: '', topH: h + lh };
    }
  }
}

// ---------------------------------------------------------------------------
// Seed points for custom profile initialization
// ---------------------------------------------------------------------------

/** Sample a cubic bezier at parameter t. */
function sampleCubic(
  p0x: number, p0y: number,
  p1x: number, p1y: number,
  p2x: number, p2y: number,
  p3x: number, p3y: number,
  t: number,
): Point {
  const u = 1 - t;
  return {
    x: u * u * u * p0x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * p3x,
    y: u * u * u * p0y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * p3y,
  };
}

/** Sample N interior points along a cubic bezier (excludes endpoints). */
function sampleCubicN(
  p0x: number, p0y: number,
  p1x: number, p1y: number,
  p2x: number, p2y: number,
  p3x: number, p3y: number,
  n: number,
): Point[] {
  const pts: Point[] = [];
  for (let i = 1; i <= n; i++) {
    pts.push(sampleCubic(p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, i / (n + 1)));
  }
  return pts;
}

/**
 * Returns seed points for a rim type in local coordinates.
 * x = radius, y = height above wall top (y=0 at base, y=lipH at top).
 * Includes flare. Points trace inner wall up, across top, outer wall down.
 */
export function rimSeedPoints(
  type: RimTypeKey,
  iR: number,
  oR: number,
  lipH: number,
  overhang: number,
  wt: number,
  flareMm: number,
): Point[] {
  const lh = Math.max(lipH, 1.5);
  const ov = Math.max(overhang, 0.5);
  const fl = (y: number) => flareMm * Math.max(0, Math.min(1, y / lh));

  switch (type) {
    case 'rounded': {
      // Cubic bezier: (iR,0) -> ctrl(iR,lh) ctrl(oR,lh) -> (oR,0)
      const fTop = fl(lh);
      return [
        { x: iR, y: 0 },
        ...sampleCubicN(iR, 0, iR + fTop, lh, oR + fTop, lh, oR, 0, 6),
        { x: oR, y: 0 },
      ];
    }

    case 'beveled': {
      const fTop = fl(lh);
      const fBevel = fl(lh * 0.3);
      const bevelStart = oR + ov * 0.3;
      return [
        { x: iR, y: 0 },
        { x: iR + fTop, y: lh },
        { x: bevelStart + fTop, y: lh },
        { x: oR + ov + fBevel, y: lh * 0.3 },
        { x: oR, y: 0 },
      ];
    }

    case 'flared': {
      const flareR = oR + ov + wt * 0.8;
      const midH = lh * 0.7;
      const fTop = fl(lh);
      const fMid = fl(midH);
      const fOver = fl(lh + lh * 0.3);
      const fLow = fl(lh * 0.1);
      // Two cubic segments
      const seg1 = sampleCubicN(
        iR, 0, iR - ov * 0.3 + fTop, lh, iR + wt * 0.5 + fOver, lh + lh * 0.3, flareR + fMid, midH, 4,
      );
      const seg2 = sampleCubicN(
        flareR + fMid, midH, flareR + ov * 0.2 + fMid, midH - lh * 0.2, oR + ov * 0.5 + fLow, lh * 0.1, oR, 0, 4,
      );
      return [
        { x: iR, y: 0 },
        ...seg1,
        { x: flareR + fMid, y: midH },
        ...seg2,
        { x: oR, y: 0 },
      ];
    }

    case 'tulip': {
      const inwardR = iR - wt * 0.6;
      const fTop = fl(lh);
      const fMid3 = fl(lh * 0.3);
      const fMid8 = fl(lh * 0.8);
      const fOver = fl(lh * 1.15);
      const fMid5 = fl(lh * 0.5);
      const seg1 = sampleCubicN(
        iR, 0, iR + fMid3, lh * 0.3, inwardR + fMid8, lh * 0.8, inwardR + fTop, lh, 4,
      );
      const seg2 = sampleCubicN(
        inwardR + fTop, lh, inwardR + fOver, lh * 1.15, oR + fTop, lh, oR + fMid5, lh * 0.5, 4,
      );
      return [
        { x: iR, y: 0 },
        ...seg1,
        { x: inwardR + fTop, y: lh },
        ...seg2,
        { x: oR + fMid5, y: lh * 0.5 },
        { x: oR, y: 0 },
      ];
    }

    case 'straight': {
      const fTop = fl(lh);
      return [
        { x: iR, y: 0 },
        { x: iR + fTop, y: lh },
        { x: oR + fTop, y: lh },
        { x: oR, y: 0 },
      ];
    }

    case 'rolled': {
      const rollR = oR + ov;
      const rollBackR = oR - wt * 0.15;
      const fTop7 = fl(lh * 0.7);
      const fOver = fl(lh * 1.1);
      const fMid3 = fl(lh * 0.3);
      const seg1 = sampleCubicN(
        iR + fTop7, lh * 0.7, iR + fOver, lh * 1.1, rollR + fOver, lh * 1.1, rollR + fTop7, lh * 0.7, 4,
      );
      const seg2 = sampleCubicN(
        rollR + fTop7, lh * 0.7, rollR + fTop7, lh * 0.3, rollBackR + fMid3, lh * 0.3, oR, 0, 4,
      );
      return [
        { x: iR, y: 0 },
        { x: iR + fTop7, y: lh * 0.7 },
        ...seg1,
        { x: rollR + fTop7, y: lh * 0.7 },
        ...seg2,
        { x: oR, y: 0 },
      ];
    }

    case 'tapered': {
      const thinR = iR + (oR - iR) * 0.15;
      const fTop = fl(lh);
      const fMid = fl(lh * 0.5);
      return [
        { x: iR, y: 0 },
        { x: iR + fMid, y: lh * 0.5 },
        { x: thinR + fTop, y: lh },
        { x: oR + fMid, y: lh * 0.5 },
        { x: oR, y: 0 },
      ];
    }

    case 'flanged': {
      const shelfW = ov + wt * 1.5;
      const shelfR = oR + shelfW;
      const fTop = fl(lh);
      const fShelf = fl(lh * 0.4);
      const fLow = fl(lh * 0.1);
      // Shelf top is angular, underside curves back via cubic
      const seg = sampleCubicN(
        shelfR + fShelf, lh * 0.4, shelfR - shelfW * 0.1 + fShelf, lh * 0.3, oR + shelfW * 0.1 + fLow, lh * 0.1, oR, 0, 4,
      );
      return [
        { x: iR, y: 0 },
        { x: iR + fTop, y: lh },
        { x: shelfR + fTop, y: lh },
        { x: shelfR + fShelf, y: lh * 0.4 },
        ...seg,
        { x: oR, y: 0 },
      ];
    }

    case 'coupe': {
      const topH = lh * 0.4;
      const midR = (iR + oR) / 2;
      const fTop = fl(topH);
      const fOver = fl(topH + lh * 0.15);
      return [
        { x: iR, y: 0 },
        ...sampleCubicN(iR, 0, iR + fTop, topH, midR + fOver, topH + lh * 0.15, oR, 0, 6),
        { x: oR, y: 0 },
      ];
    }

    case 'thickened': {
      const bulge = wt * 0.4;
      const outerBulge = oR + bulge;
      const innerBulge = iR - bulge * 0.5;
      const fMid3 = fl(lh * 0.3);
      const fMid5 = fl(lh * 0.5);
      const fTop7 = fl(lh * 0.7);
      const fOver = fl(lh * 1.1);
      const seg1 = sampleCubicN(
        iR, 0, iR + fMid3, lh * 0.3, innerBulge + fMid5, lh * 0.5, innerBulge + fTop7, lh * 0.7, 3,
      );
      const seg2 = sampleCubicN(
        innerBulge + fTop7, lh * 0.7, innerBulge + fOver, lh * 1.1, outerBulge + fOver, lh * 1.1, outerBulge + fTop7, lh * 0.7, 3,
      );
      const seg3 = sampleCubicN(
        outerBulge + fTop7, lh * 0.7, outerBulge + fMid5, lh * 0.5, oR + fMid3, lh * 0.3, oR, 0, 3,
      );
      return [
        { x: iR, y: 0 },
        ...seg1,
        { x: innerBulge + fTop7, y: lh * 0.7 },
        ...seg2,
        { x: outerBulge + fTop7, y: lh * 0.7 },
        ...seg3,
        { x: oR, y: 0 },
      ];
    }

    case 'stepped': {
      const stepFrac = 0.45;
      const stepH = lh * stepFrac;
      const stepInset = wt * 0.6;
      const stepIR = iR - stepInset;
      const fStep = fl(stepH);
      const fTop = fl(lh);
      return [
        { x: iR, y: 0 },
        { x: iR + fStep, y: stepH },
        { x: stepIR + fStep, y: stepH },
        { x: stepIR + fTop, y: lh },
        { x: oR + fTop, y: lh },
        { x: oR, y: 0 },
      ];
    }

    case 'squared': {
      const chamfer = lh * 0.15;
      const fCham = fl(lh - chamfer);
      const fTop = fl(lh);
      return [
        { x: iR, y: 0 },
        { x: iR + fCham, y: lh - chamfer },
        { x: iR + wt * 0.1 + fTop, y: lh },
        { x: oR + fTop, y: lh },
        { x: oR, y: 0 },
      ];
    }

    case 'beaded': {
      const beadR = lh * 0.45;
      const beadCenterH = lh - beadR;
      const beadCenterR = (iR + oR) / 2;
      const topH = lh;
      const fBead = fl(beadCenterH);
      const fOver = fl(topH + beadR * 0.3);
      const seg1 = sampleCubicN(
        iR + fBead, beadCenterH, iR + fOver, topH + beadR * 0.3,
        beadCenterR - wt * 0.1 + fOver, topH + beadR * 0.3, beadCenterR + fOver, topH + beadR * 0.3, 3,
      );
      const seg2 = sampleCubicN(
        beadCenterR + fOver, topH + beadR * 0.3, beadCenterR + wt * 0.1 + fOver, topH + beadR * 0.3,
        oR + fOver, topH + beadR * 0.3, oR + fBead, beadCenterH, 3,
      );
      return [
        { x: iR, y: 0 },
        { x: iR + fBead, y: beadCenterH },
        ...seg1,
        { x: beadCenterR + fOver, y: topH + beadR * 0.3 },
        ...seg2,
        { x: oR + fBead, y: beadCenterH },
        { x: oR, y: 0 },
      ];
    }

    default: {
      const _exhaustive: never = type;
      void _exhaustive;
      return [
        { x: iR, y: 0 },
        { x: iR, y: lh },
        { x: oR, y: lh },
        { x: oR, y: 0 },
      ];
    }
  }
}
