// ---------------------------------------------------------------------------
// Formbook — Vessel profiles ported from throwform geometry.js
// ---------------------------------------------------------------------------

import type { ProfilePoint, ProfileValidation } from './types';

// ---- Vessel type constants ------------------------------------------------

export const VESSEL = {
  bowl: 'bowl',
  plate: 'plate',
  mug: 'mug',
  cup: 'cup',
  tumbler: 'tumbler',
  serving: 'serving',
  vase: 'vase',
  pitcher: 'pitcher',
  planter: 'planter',
  bakeware: 'bakeware',
  storage: 'storage',
  brewing: 'brewing',
  accessory: 'accessory',
  pet: 'pet',
  fermentation: 'fermentation',
  lighting: 'lighting',
  decorative: 'decorative',
  garden: 'garden',
  spittoon: 'spittoon',
} as const;

export type VesselKey = keyof typeof VESSEL;
export type VesselValue = (typeof VESSEL)[VesselKey];

// ---- Profile data interface -----------------------------------------------

export interface ProfileData {
  /** Display name for this profile. */
  name: string;
  /** Source attribution (e.g. "throwform geometry.js"). */
  source: string;
  /** Vessel classification. */
  vessel: VesselValue;
  /** Category for UI grouping (e.g. "Drinking Vessels"). */
  category?: string;
  /** Subcategory for UI grouping (e.g. "Coffee Mugs"). */
  subcategory?: string;
  /** Rim diameter in mm. */
  rimDiameter: number;
  /** Wall thickness in mm. */
  wallThickness: number;
  /** Interior depth in mm. */
  interiorDepth: number;
  /** Floor configuration. */
  floor: { thickness: number };
  /** Foot ring configuration. */
  foot: { outerRadius: number; innerRadius: number; height: number; drainFlangeMm?: number };
  /** Rim lip configuration. */
  rimLip: { height: number; overhang: number };
  /** Outer wall profile as [radius, height] pairs from foot to rim. */
  outer: ProfilePoint[];
  /** Brand/product this profile was validated against (e.g. "Le Creuset 7oz ramekin"). */
  brandReference?: string;
  /** Whether this profile is user-editable. */
  custom?: boolean;
}

// ---- The 22 original profiles (with category tags) -----------------------

const ORIGINAL_PROFILES: Record<string, ProfileData> = {
  'fargklar-real': {
    name: 'IKEA Färgklar Bowl (EXTRACTED)',
    source: 'throwform geometry.js',
    vessel: VESSEL.bowl,
    category: 'Bowls',
    subcategory: 'Everyday Bowls',
    rimDiameter: 165,
    wallThickness: 5.5,
    interiorDepth: 47,
    floor: { thickness: 8 },
    foot: { outerRadius: 50, innerRadius: 46, height: 3.3 },
    rimLip: { height: 3, overhang: 1.5 },
    outer: [
      [55.3, 0], [59.9, 4.4], [64.2, 9.2], [68.1, 14.6], [71.6, 20.3],
      [74.7, 26.4], [77.5, 32.8], [79.8, 39.5], [81.7, 46.3], [82.3, 49.2],
      [82.9, 52.1], [83.3, 55.1], [83.7, 58.0], [84.0, 61.0], [84.3, 64.0],
      [84.4, 67.0], [84.5, 70.0],
    ],
  },

  'fargklar-deep': {
    name: 'Färgklar Deep Plate',
    source: 'throwform geometry.js',
    vessel: VESSEL.plate,
    category: 'Flat Forms',
    subcategory: 'Plates',
    rimDiameter: 230,
    wallThickness: 5,
    interiorDepth: 32,
    floor: { thickness: 6 },
    foot: { outerRadius: 42, innerRadius: 38, height: 3 },
    rimLip: { height: 2, overhang: 2 },
    outer: [
      [45, 0], [52, 5], [60, 10], [70, 17], [80, 24],
      [90, 31], [100, 38], [108, 44], [113, 48], [115, 50],
    ],
  },

  'cereal': {
    name: 'Classic Cereal Bowl',
    source: 'throwform geometry.js',
    vessel: VESSEL.bowl,
    category: 'Bowls',
    subcategory: 'Everyday Bowls',
    rimDiameter: 152,
    wallThickness: 6,
    interiorDepth: 55,
    floor: { thickness: 10 },
    foot: { outerRadius: 28, innerRadius: 24, height: 4 },
    rimLip: { height: 3, overhang: 1 },
    outer: [
      [30, 0], [36, 10], [45, 20], [55, 30], [63, 40],
      [69, 50], [73, 60], [75.5, 70], [76, 76],
    ],
  },

  'ramen': {
    name: 'Deep Ramen Bowl',
    source: 'throwform geometry.js',
    vessel: VESSEL.bowl,
    category: 'Bowls',
    subcategory: 'Asian Noodle & Soup',
    rimDiameter: 190,
    wallThickness: 6,
    interiorDepth: 68,
    floor: { thickness: 10 },
    foot: { outerRadius: 33, innerRadius: 29, height: 5 },
    rimLip: { height: 3, overhang: 1.5 },
    outer: [
      [35, 0], [44, 14], [56, 26], [68, 38], [80, 50],
      [89, 62], [94, 74], [95, 84], [95, 89],
    ],
  },

  'mug': {
    name: 'Coffee Mug',
    source: 'throwform geometry.js',
    vessel: VESSEL.mug,
    category: 'Drinking Vessels',
    subcategory: 'Coffee Mugs',
    rimDiameter: 82,
    wallThickness: 5,
    interiorDepth: 80,
    floor: { thickness: 8 },
    foot: { outerRadius: 32, innerRadius: 28, height: 3 },
    rimLip: { height: 2, overhang: 1 },
    outer: [
      [33, 0], [34, 10], [35, 20], [36, 30], [37, 40],
      [38, 50], [39, 60], [40, 70], [41, 80], [41, 90],
    ],
  },

  'espresso': {
    name: 'Espresso Demitasse',
    source: 'throwform geometry.js',
    vessel: VESSEL.cup,
    category: 'Drinking Vessels',
    subcategory: 'Coffee Mugs',
    rimDiameter: 57,
    wallThickness: 3.5,
    interiorDepth: 42,
    floor: { thickness: 6 },
    foot: { outerRadius: 20, innerRadius: 17, height: 3 },
    rimLip: { height: 1.5, overhang: 0.5 },
    outer: [
      [22, 0], [23, 6], [24, 12], [25.5, 20], [27, 28],
      [28, 36], [28.5, 44], [28.5, 48],
    ],
  },

  'cappuccino': {
    name: 'Cappuccino Mug',
    source: 'throwform geometry.js',
    vessel: VESSEL.mug,
    category: 'Drinking Vessels',
    subcategory: 'Coffee Mugs',
    rimDiameter: 89,
    wallThickness: 5,
    interiorDepth: 55,
    floor: { thickness: 8 },
    foot: { outerRadius: 30, innerRadius: 26, height: 3 },
    rimLip: { height: 2, overhang: 1 },
    outer: [
      [32, 0], [34, 8], [37, 16], [39, 24], [41, 32],
      [43, 40], [44, 48], [44.5, 55], [44.5, 60],
    ],
  },

  'latte': {
    name: 'Latte Mug',
    source: 'throwform geometry.js',
    vessel: VESSEL.mug,
    category: 'Drinking Vessels',
    subcategory: 'Coffee Mugs',
    rimDiameter: 89,
    wallThickness: 5,
    interiorDepth: 95,
    floor: { thickness: 8 },
    foot: { outerRadius: 32, innerRadius: 28, height: 3 },
    rimLip: { height: 2, overhang: 1 },
    outer: [
      [34, 0], [35, 12], [36, 24], [37, 36], [38, 48],
      [39, 60], [40, 72], [41.5, 84], [43, 95], [44.5, 103],
    ],
  },

  'camp': {
    name: 'Camp / Diner Mug',
    source: 'throwform geometry.js',
    vessel: VESSEL.mug,
    category: 'Drinking Vessels',
    subcategory: 'Coffee Mugs',
    rimDiameter: 89,
    wallThickness: 6.5,
    interiorDepth: 75,
    floor: { thickness: 10 },
    foot: { outerRadius: 35, innerRadius: 31, height: 2.5 },
    rimLip: { height: 2.5, overhang: 1 },
    outer: [
      [36, 0], [36.5, 10], [37, 20], [37.5, 30], [38, 40],
      [39, 50], [40, 60], [41.5, 70], [43, 78], [44.5, 84],
    ],
  },

  'stacking': {
    name: 'Stacking Mug (Frustum)',
    source: 'throwform geometry.js',
    vessel: VESSEL.mug,
    category: 'Drinking Vessels',
    subcategory: 'Coffee Mugs',
    rimDiameter: 102,
    wallThickness: 5.5,
    interiorDepth: 52,
    floor: { thickness: 9 },
    foot: { outerRadius: 38, innerRadius: 34, height: 3 },
    rimLip: { height: 2, overhang: 0.5 },
    outer: [
      [40, 0], [41, 7], [43, 14], [45, 22], [47, 30],
      [48.5, 38], [50, 46], [51, 52], [51, 57],
    ],
  },

  'stacking-stepped': {
    name: 'Stacking Mug (Stepped)',
    source: 'throwform geometry.js',
    vessel: VESSEL.mug,
    category: 'Drinking Vessels',
    subcategory: 'Coffee Mugs',
    rimDiameter: 88,
    wallThickness: 5.5,
    interiorDepth: 55,
    floor: { thickness: 9 },
    foot: { outerRadius: 30, innerRadius: 26, height: 3 },
    rimLip: { height: 3, overhang: 0.5 },
    outer: [
      [32, 0], [32.5, 5], [33.5, 10], [37, 14], [42, 17],
      [44, 20], [44, 28], [44, 36], [44, 44], [44, 52], [44, 58],
    ],
  },

  'teacup': {
    name: 'Japanese Tea Cup',
    source: 'throwform geometry.js',
    vessel: VESSEL.cup,
    category: 'Drinking Vessels',
    subcategory: 'Tea Cups',
    rimDiameter: 76,
    wallThickness: 4,
    interiorDepth: 50,
    floor: { thickness: 6 },
    foot: { outerRadius: 22, innerRadius: 18, height: 5 },
    rimLip: { height: 2, overhang: 0.5 },
    outer: [
      [24, 0], [27, 8], [31, 16], [34, 24], [36, 32],
      [37.5, 40], [38, 48], [38, 55],
    ],
  },

  'serving': {
    name: 'Serving Bowl',
    source: 'throwform geometry.js',
    vessel: VESSEL.serving,
    category: 'Bowls',
    subcategory: 'Serving Bowls',
    rimDiameter: 254,
    wallThickness: 7,
    interiorDepth: 70,
    floor: { thickness: 12 },
    foot: { outerRadius: 55, innerRadius: 50, height: 5 },
    rimLip: { height: 4, overhang: 3 },
    outer: [
      [58, 0], [65, 8], [75, 16], [86, 24], [97, 34],
      [107, 44], [115, 54], [121, 64], [125, 74], [127, 82], [127, 88],
    ],
  },

  'plate': {
    name: 'Wide Rimmed Plate',
    source: 'throwform geometry.js',
    vessel: VESSEL.plate,
    category: 'Flat Forms',
    subcategory: 'Plates',
    rimDiameter: 267,
    wallThickness: 5,
    interiorDepth: 15,
    floor: { thickness: 7 },
    foot: { outerRadius: 55, innerRadius: 50, height: 3 },
    rimLip: { height: 2, overhang: 3 },
    outer: [
      [58, 0], [70, 3], [85, 6], [100, 9], [115, 12],
      [127, 15], [133, 18], [133.5, 20],
    ],
  },

  'tumbler': {
    name: 'Whiskey Tumbler',
    source: 'throwform geometry.js',
    vessel: VESSEL.tumbler,
    category: 'Drinking Vessels',
    subcategory: 'Cups & Tumblers',
    rimDiameter: 89,
    wallThickness: 6,
    interiorDepth: 72,
    floor: { thickness: 10 },
    foot: { outerRadius: 35, innerRadius: 31, height: 3 },
    rimLip: { height: 2, overhang: 0.5 },
    outer: [
      [36, 0], [37, 10], [38, 18], [39, 28], [40, 38],
      [41, 48], [42, 58], [43, 68], [44, 78], [44.5, 85],
    ],
  },

  'coupe-dinner': {
    name: 'Coupe Dinner Plate',
    source: 'throwform geometry.js',
    vessel: VESSEL.plate,
    category: 'Flat Forms',
    subcategory: 'Plates',
    rimDiameter: 260,
    wallThickness: 4.5,
    interiorDepth: 19,
    floor: { thickness: 7 },
    foot: { outerRadius: 70, innerRadius: 65, height: 3.5 },
    rimLip: { height: 1.5, overhang: 0.5 },
    outer: [
      [73, 0], [82, 3], [94, 6], [106, 9], [116, 12],
      [124, 16], [128, 18], [130, 19],
    ],
  },

  'coupe-salad': {
    name: 'Coupe Side Plate',
    source: 'throwform geometry.js',
    vessel: VESSEL.plate,
    category: 'Flat Forms',
    subcategory: 'Plates',
    rimDiameter: 197,
    wallThickness: 4,
    interiorDepth: 13,
    floor: { thickness: 6 },
    foot: { outerRadius: 57, innerRadius: 52, height: 3 },
    rimLip: { height: 1.5, overhang: 0.5 },
    outer: [
      [60, 0], [68, 2], [78, 4], [88, 7], [95, 10],
      [97.5, 12], [98.5, 13],
    ],
  },

  'plowl': {
    name: 'Plowl',
    source: 'throwform geometry.js',
    vessel: VESSEL.bowl,
    category: 'Bowls',
    subcategory: 'Everyday Bowls',
    rimDiameter: 229,
    wallThickness: 4.5,
    interiorDepth: 30,
    floor: { thickness: 8 },
    foot: { outerRadius: 68, innerRadius: 63, height: 3.5 },
    rimLip: { height: 2, overhang: 1 },
    outer: [
      [72, 0], [80, 5], [90, 10], [100, 16], [107, 22],
      [112, 27], [114.5, 30],
    ],
  },

  'blate': {
    name: 'Blate',
    source: 'throwform geometry.js',
    vessel: VESSEL.bowl,
    category: 'Bowls',
    subcategory: 'Everyday Bowls',
    rimDiameter: 216,
    wallThickness: 4.5,
    interiorDepth: 38,
    floor: { thickness: 8 },
    foot: { outerRadius: 62, innerRadius: 57, height: 3.5 },
    rimLip: { height: 2, overhang: 1 },
    outer: [
      [65, 0], [72, 6], [80, 13], [90, 20], [98, 28],
      [104, 34], [108, 38],
    ],
  },

  'belly-mug': {
    name: 'Belly Mug',
    source: 'throwform geometry.js',
    vessel: VESSEL.mug,
    category: 'Drinking Vessels',
    subcategory: 'Coffee Mugs',
    rimDiameter: 82,
    wallThickness: 5,
    interiorDepth: 90,
    floor: { thickness: 8 },
    foot: { outerRadius: 32, innerRadius: 28, height: 3 },
    rimLip: { height: 2.5, overhang: 1 },
    outer: [
      [34, 0], [37, 12], [40, 24], [43, 36], [44, 48],
      [43.5, 60], [42, 72], [41, 82], [41, 90],
    ],
  },

  'wine-tumbler': {
    name: 'Wine Tumbler',
    source: 'throwform geometry.js',
    vessel: VESSEL.tumbler,
    category: 'Drinking Vessels',
    subcategory: 'Cups & Tumblers',
    rimDiameter: 79,
    wallThickness: 4.5,
    interiorDepth: 80,
    floor: { thickness: 8 },
    foot: { outerRadius: 30, innerRadius: 26, height: 3 },
    rimLip: { height: 2, overhang: 0.5 },
    outer: [
      [32, 0], [33, 10], [34.5, 20], [36, 30], [37, 40],
      [38, 50], [38.5, 60], [39, 70], [39.5, 80],
    ],
  },

  'custom': {
    name: 'Custom Bowl',
    source: 'throwform geometry.js',
    vessel: VESSEL.bowl,
    category: 'Custom',
    subcategory: 'Custom',
    rimDiameter: 160,
    wallThickness: 5,
    interiorDepth: 50,
    floor: { thickness: 8 },
    foot: { outerRadius: 35, innerRadius: 31, height: 4 },
    rimLip: { height: 3, overhang: 1 },
    outer: [
      [38, 0], [46, 10], [56, 20], [66, 30], [74, 40],
      [79, 50], [80, 60],
    ],
    custom: true,
  },
} as const satisfies Record<string, ProfileData>;

// ---- Merged profile set ---------------------------------------------------

import { LIBRARY_PROFILES } from './profile-library';
import { softBase } from './profile-generators';

// Apply smooth bottom-to-wall transition to original bowl profiles.
// The hand-coded points for bowls open too abruptly at the base.
const BOWL_KEYS = [
  'fargklar-real', 'cereal', 'ramen', 'serving', 'plowl', 'blate', 'custom',
] as const;

const smoothedOriginals: Record<string, ProfileData> = { ...ORIGINAL_PROFILES };
for (const key of BOWL_KEYS) {
  const p = smoothedOriginals[key];
  smoothedOriginals[key] = { ...p, outer: softBase(p.outer) };
}

export const PROFILES: Record<string, ProfileData> = {
  ...smoothedOriginals,
  ...LIBRARY_PROFILES,
};

// ---- Custom profile validation --------------------------------------------

/**
 * Validates a set of custom profile points (as [radius, height] tuples).
 *
 * Rules:
 * - Minimum 3 points required.
 * - Height values must be monotonically non-decreasing (no vertical backtracking).
 *   This catches self-intersecting profiles that fold back on themselves.
 *
 * Note: negative wall thickness detection requires wallThickness and genInner(),
 * which is handled at the assembly level, not here. This function validates
 * the raw point geometry only.
 */
export function validateCustomPoints(
  points: [number, number][],
): ProfileValidation {
  if (points.length < 3) {
    return { valid: false, error: 'too_few_points' };
  }

  // Check monotonically non-decreasing height (y component at index 1).
  // A profile that backtracks vertically is considered self-intersecting
  // because when revolved around the axis it creates an overlapping surface.
  for (let i = 1; i < points.length; i++) {
    if (points[i][1] < points[i - 1][1]) {
      return { valid: false, error: 'self_intersecting' };
    }
  }

  return { valid: true };
}

/**
 * Computes a short hash of a profile's outer wall geometry.
 * Used to detect when a profile definition has changed between saves.
 */
export function hashProfileOuter(outer: readonly ProfilePoint[]): string {
  // Simple FNV-1a 32-bit hash of point coordinates rounded to 1 decimal
  let hash = 0x811c9dc5;
  for (const [r, h] of outer) {
    const str = `${Math.round(r * 10)},${Math.round(h * 10)};`;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
  }
  return (hash >>> 0).toString(36);
}
