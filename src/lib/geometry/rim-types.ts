// ---------------------------------------------------------------------------
// Formbook — Rim type definitions and geometry generator
// Ported from throwform geometry.js:261-440
// ---------------------------------------------------------------------------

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
  tx: (r: number) => number,
  ty: (h: number) => number,
  side: Side,
): RimGeometryResult {
  const X = side === 'R' ? tx : (r: number) => tx(-r);
  const lh = Math.max(lipH, 1.5);
  const ov = Math.max(overhang, 0.5);

  switch (type) {
    case 'rounded': {
      const topH = h + lh;
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR)},${ty(topH)} ${X(oR)},${ty(topH)} ${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'beveled': {
      const topH = h + lh;
      const bevelStart = oR + ov * 0.3;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR)},${ty(topH)} L${X(bevelStart)},${ty(topH)} L${X(oR + ov)},${ty(h + lh * 0.3)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'flared': {
      const flareR = oR + ov + wt * 0.8;
      const topH = h + lh;
      const midH = h + lh * 0.7;
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR - ov * 0.3)},${ty(topH)} ${X(iR + wt * 0.5)},${ty(topH + lh * 0.3)} ${X(flareR)},${ty(midH)} C${X(flareR + ov * 0.2)},${ty(midH - lh * 0.2)} ${X(oR + ov * 0.5)},${ty(h + lh * 0.1)} ${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.3,
      };
    }

    case 'tulip': {
      const topH = h + lh;
      const inwardR = iR - wt * 0.6;
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR)},${ty(h + lh * 0.3)} ${X(inwardR)},${ty(topH - lh * 0.2)} ${X(inwardR)},${ty(topH)} C${X(inwardR)},${ty(topH + lh * 0.15)} ${X(oR)},${ty(topH)} ${X(oR)},${ty(h + lh * 0.5)} L${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.15,
      };
    }

    case 'straight': {
      const topH = h + lh;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR)},${ty(topH)} L${X(oR)},${ty(topH)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'rolled': {
      const topH = h + lh;
      const rollR = oR + ov;
      const rollBackR = oR - wt * 0.15;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR)},${ty(topH - lh * 0.3)} C${X(iR)},${ty(topH + lh * 0.1)} ${X(rollR)},${ty(topH + lh * 0.1)} ${X(rollR)},${ty(topH - lh * 0.3)} C${X(rollR)},${ty(topH - lh * 0.7)} ${X(rollBackR)},${ty(h + lh * 0.3)} ${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.1,
      };
    }

    case 'tapered': {
      const topH = h + lh;
      const thinR = iR + (oR - iR) * 0.15;
      const midH = h + lh * 0.5;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR)},${ty(midH)} L${X(thinR)},${ty(topH)} L${X(oR)},${ty(midH)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'flanged': {
      const shelfW = ov + wt * 1.5;
      const topH = h + lh;
      const shelfR = oR + shelfW;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR)},${ty(topH)} L${X(shelfR)},${ty(topH)} L${X(shelfR)},${ty(topH - lh * 0.6)} C${X(shelfR - shelfW * 0.1)},${ty(topH - lh * 0.7)} ${X(oR + shelfW * 0.1)},${ty(h + lh * 0.1)} ${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'coupe': {
      const topH = h + lh * 0.4;
      const midR = (iR + oR) / 2;
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR)},${ty(topH)} ${X(midR)},${ty(topH + lh * 0.15)} ${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.15,
      };
    }

    case 'thickened': {
      const topH = h + lh;
      const bulge = wt * 0.4;
      const outerBulge = oR + bulge;
      const innerBulge = iR - bulge * 0.5;
      return {
        path: `M${X(iR)},${ty(h)} C${X(iR)},${ty(h + lh * 0.3)} ${X(innerBulge)},${ty(h + lh * 0.5)} ${X(innerBulge)},${ty(topH - lh * 0.3)} C${X(innerBulge)},${ty(topH + lh * 0.1)} ${X(outerBulge)},${ty(topH + lh * 0.1)} ${X(outerBulge)},${ty(topH - lh * 0.3)} C${X(outerBulge)},${ty(h + lh * 0.5)} ${X(oR)},${ty(h + lh * 0.3)} ${X(oR)},${ty(h)}`,
        topH: topH + lh * 0.1,
      };
    }

    case 'stepped': {
      const topH = h + lh;
      const stepFrac = 0.45;
      const stepH = h + lh * stepFrac;
      const stepInset = wt * 0.6;
      const stepIR = iR - stepInset;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR)},${ty(stepH)} L${X(stepIR)},${ty(stepH)} L${X(stepIR)},${ty(topH)} L${X(oR)},${ty(topH)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'squared': {
      // Sharp flat top with slight chamfer on inner edge
      const topH = h + lh;
      const chamfer = lh * 0.15;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR)},${ty(topH - chamfer)} L${X(iR + wt * 0.1)},${ty(topH)} L${X(oR)},${ty(topH)} L${X(oR)},${ty(h)}`,
        topH,
      };
    }

    case 'beaded': {
      // Small rounded bead sits on top of the wall
      const beadR = lh * 0.45;
      const beadCenterH = h + lh - beadR;
      const beadCenterR = (iR + oR) / 2;
      const topH = h + lh;
      return {
        path: `M${X(iR)},${ty(h)} L${X(iR)},${ty(beadCenterH)} C${X(iR)},${ty(topH + beadR * 0.3)} ${X(beadCenterR - wt * 0.1)},${ty(topH + beadR * 0.3)} ${X(beadCenterR)},${ty(topH + beadR * 0.3)} C${X(beadCenterR + wt * 0.1)},${ty(topH + beadR * 0.3)} ${X(oR)},${ty(topH + beadR * 0.3)} ${X(oR)},${ty(beadCenterH)} L${X(oR)},${ty(h)}`,
        topH: topH + beadR * 0.3,
      };
    }

    default: {
      const _exhaustive: never = type;
      return { path: '', topH: h + lh };
    }
  }
}
