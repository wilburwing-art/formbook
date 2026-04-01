// ---------------------------------------------------------------------------
// Formbook — Extended profile library: ~113 profiles from ceramics reference
// All dimensions in mm. Point arrays baked from generators with
// form-specific character modifications (shoulder, belly, concavity).
// ---------------------------------------------------------------------------

import type { ProfileData } from './profiles';

// Per-vessel-type foot proportions (as fraction of rim diameter).
// Real pottery foot sizes vary dramatically by form — bowls have wide feet
// for stability, mugs have narrow feet, plates have medium feet.
const FOOT_DEFAULTS: Record<string, { outerFrac: number; innerFrac: number; height: number }> = {
  bowl:         { outerFrac: 0.25, innerFrac: 0.21, height: 5 },
  plate:        { outerFrac: 0.22, innerFrac: 0.19, height: 3.5 },
  mug:          { outerFrac: 0.38, innerFrac: 0.33, height: 3 },
  cup:          { outerFrac: 0.30, innerFrac: 0.25, height: 5 },
  tumbler:      { outerFrac: 0.38, innerFrac: 0.33, height: 3 },
  serving:      { outerFrac: 0.24, innerFrac: 0.20, height: 5 },
  vase:         { outerFrac: 0.35, innerFrac: 0.30, height: 4 },
  pitcher:      { outerFrac: 0.35, innerFrac: 0.30, height: 4 },
  planter:      { outerFrac: 0.40, innerFrac: 0.35, height: 3 },
  brewing:      { outerFrac: 0.22, innerFrac: 0.17, height: 4 },
  accessory:    { outerFrac: 0.35, innerFrac: 0.30, height: 3 },
  pet:          { outerFrac: 0.30, innerFrac: 0.25, height: 4 },
  fermentation: { outerFrac: 0.25, innerFrac: 0.21, height: 4 },
  lighting:     { outerFrac: 0.35, innerFrac: 0.30, height: 3 },
  decorative:   { outerFrac: 0.40, innerFrac: 0.36, height: 3 },
  garden:       { outerFrac: 0.22, innerFrac: 0.18, height: 5 },
  spittoon:     { outerFrac: 0.25, innerFrac: 0.21, height: 4 },
};

function lib(
  name: string,
  vessel: string,
  category: string,
  subcategory: string,
  outer: [number, number][],
  opts: {
    rimDiameter: number;
    wallThickness?: number;
    interiorDepth?: number;
    floorThickness?: number;
    footOuter?: number;
    footInner?: number;
    footHeight?: number;
    rimLipHeight?: number;
    rimLipOverhang?: number;
    drainFlange?: number;
    brandReference?: string;
  },
): ProfileData {
  const wt = opts.wallThickness ?? 5;
  const footDef = FOOT_DEFAULTS[vessel] ?? { outerFrac: 0.25, innerFrac: 0.21, height: 4 };
  return {
    name,
    source: 'ceramics reference library',
    vessel: vessel as ProfileData['vessel'],
    category,
    subcategory,
    rimDiameter: opts.rimDiameter,
    wallThickness: wt,
    interiorDepth: opts.interiorDepth ?? outer[outer.length - 1][1] * 0.85,
    floor: { thickness: opts.floorThickness ?? 8 },
    foot: {
      outerRadius: opts.footOuter ?? opts.rimDiameter * footDef.outerFrac,
      innerRadius: opts.footInner ?? opts.rimDiameter * footDef.innerFrac,
      height: opts.footHeight ?? footDef.height,
      ...(opts.drainFlange != null ? { drainFlangeMm: opts.drainFlange } : {}),
    },
    rimLip: {
      height: opts.rimLipHeight ?? 2,
      overhang: opts.rimLipOverhang ?? 1,
    },
    outer,
    ...(opts.brandReference ? { brandReference: opts.brandReference } : {}),
  };
}

export const LIBRARY_PROFILES: Record<string, ProfileData> = {
  // ===== DRINKING VESSELS / COFFEE MUGS =====================================

  'tapered-conical-mug': lib(
    'Tapered / Conical Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    [
      [32, 0], [32.4, 10.8], [33.8, 21.6], [34.7, 32.4], [35.6, 43.2],
      [36.5, 54], [37.5, 64.8], [38.5, 75.6], [39.5, 86.4], [40.5, 97.2],
      [41.5, 108],
    ],
    { rimDiameter: 83, wallThickness: 5, interiorDepth: 100,
      footOuter: 32, footInner: 28, footHeight: 3 ,
      brandReference: 'East Fork / Haand 10oz'},
  ),

  'barrel-rounded-mug': lib(
    'Barrel / Rounded Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    [
      [40, 0], [40.5, 9.5], [42.1, 19], [44.5, 28.5], [47.5, 38],
      [50.9, 47.5], [49.5, 57], [48.1, 66.5], [46.9, 76], [46.1, 85.5],
      [45.8, 95], [45, 104.5], [44, 114],
    ],
    { rimDiameter: 89, wallThickness: 5, interiorDepth: 105,
      footOuter: 40, footInner: 36, footHeight: 3 ,
      brandReference: 'River Craft 16oz / Firebrand'},
  ),

  'tulip-mug': lib(
    'Tulip Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    [
      [35, 0], [35, 8.5], [35, 17], [35, 25.5], [35, 34],
      [35, 42.5], [34.5, 51], [34.9, 59.5], [38.3, 68], [40.9, 76.5],
      [42.7, 85], [43.7, 93.5], [44, 102],
    ],
    { rimDiameter: 89, wallThickness: 4.5, interiorDepth: 95,
      footOuter: 35, footInner: 31, footHeight: 3 ,
      brandReference: 'GKWW 10oz / Craftribal'},
  ),

  'wide-shallow-mug': lib(
    'Wide & Shallow Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    [
      [32, 0], [33.2, 5.5], [36.6, 10.9], [38.4, 16.4], [40, 21.8],
      [41.4, 27.3], [42.8, 32.7], [44.1, 38.2], [45.4, 43.6], [46.6, 49.1],
      [48.1, 54.5], [49.8, 60],
    ],
    { rimDiameter: 97, wallThickness: 5, interiorDepth: 50,
      footOuter: 32, footInner: 28, footHeight: 3 ,
      brandReference: 'Felt+Fat Cappuccino'},
  ),

  // ===== DRINKING VESSELS / TEA CUPS ========================================

  'english-teacup': lib(
    'English Teacup', 'cup', 'Drinking Vessels', 'Tea Cups',
    [
      [25, 0], [26.7, 6.5], [31.2, 13.1], [33.5, 19.6], [35.3, 26.2],
      [37.1, 32.7], [38.7, 39.3], [40.3, 45.8], [41.8, 52.4], [43.2, 58.9],
      [45, 65.5], [46.8, 72],
    ],
    { rimDiameter: 92, wallThickness: 3.5, interiorDepth: 62,
      footOuter: 25, footInner: 22, footHeight: 4,
      brandReference: 'Royal Albert Old Country Roses' },
  ),

  'gaiwan': lib(
    'Gaiwan', 'cup', 'Drinking Vessels', 'Tea Cups',
    [
      [20, 0], [21.9, 4.5], [27.4, 9.1], [30.2, 13.6], [32.6, 18.2],
      [34.9, 22.7], [37.1, 27.3], [39.2, 31.8], [41.3, 36.4], [43.2, 40.9],
      [45.5, 45.5], [47.8, 50],
    ],
    { rimDiameter: 95, wallThickness: 2, interiorDepth: 42,
      footOuter: 20, footInner: 17, footHeight: 5 ,
      brandReference: 'Traditional Chinese 110ml'},
  ),

  'yunomi': lib(
    'Yunomi', 'cup', 'Drinking Vessels', 'Tea Cups',
    [
      [28, 0], [28.3, 8.5], [29.3, 17], [30, 25.5], [30.6, 34],
      [31.3, 42.5], [32, 51], [32.8, 59.5], [33.5, 68], [34.2, 76.5],
      [35, 85],
    ],
    { rimDiameter: 70, wallThickness: 4, interiorDepth: 75,
      footOuter: 28, footInner: 24, footHeight: 6 ,
      brandReference: 'Mino Ware traditional'},
  ),

  'chawan': lib(
    'Chawan (Matcha Bowl)', 'cup', 'Drinking Vessels', 'Tea Cups',
    [
      [25, 0], [27.6, 7.1], [35.1, 14.2], [39, 21.3], [42.3, 28.4],
      [45.5, 35.5], [48.5, 42.5], [51.4, 49.6], [54.1, 56.7], [56.8, 63.8],
      [59.8, 70.9], [62.8, 78],
    ],
    { rimDiameter: 125, wallThickness: 5, interiorDepth: 65,
      footOuter: 25, footInner: 20, footHeight: 10 ,
      brandReference: 'Yamaki Ikai 12.5cm standard'},
  ),

  'tulip-teacup': lib(
    'Tulip Teacup', 'cup', 'Drinking Vessels', 'Tea Cups',
    [
      [28, 0], [28.1, 5.8], [28.4, 11.7], [28.8, 17.5], [29.4, 23.3],
      [30.2, 29.2], [30.5, 35], [31.7, 40.8], [35.7, 46.7], [38.6, 52.5],
      [40.5, 58.3], [41.6, 64.2], [42, 70],
    ],
    { rimDiameter: 84, wallThickness: 3.5, interiorDepth: 60,
      footOuter: 28, footInner: 24, footHeight: 5 },
  ),

  'tasting-cup': lib(
    'Tasting Cup (Pinming)', 'cup', 'Drinking Vessels', 'Tea Cups',
    [
      [16, 0], [16.3, 3.8], [17.1, 7.6], [17.7, 11.4], [18.3, 15.2],
      [18.9, 19], [19.5, 22.8], [20.1, 26.6], [20.7, 30.4], [21.4, 34.2],
      [22, 38],
    ],
    { rimDiameter: 44, wallThickness: 2.5, interiorDepth: 30,
      footOuter: 16, footInner: 13, footHeight: 3 },
  ),

  'moroccan-glass': lib(
    'Moroccan / Turkish Glass', 'cup', 'Drinking Vessels', 'Tea Cups',
    [
      [22, 0], [22.4, 7.9], [23.5, 15.8], [25.3, 23.8], [27.6, 31.7],
      [30.2, 39.6], [31.7, 47.5], [31, 55.4], [30.4, 63.3], [30, 71.3],
      [29.8, 79.2], [29.5, 87.1], [29, 95],
    ],
    { rimDiameter: 58, wallThickness: 3, interiorDepth: 85,
      footOuter: 22, footInner: 19, footHeight: 3 ,
      brandReference: 'Traditional Turkish tea glass'},
  ),

  // ===== DRINKING VESSELS / CUPS & TUMBLERS =================================

  'tumbler-cup': lib(
    'Tumbler', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    [
      [35, 0], [35.3, 11.4], [36.3, 22.8], [37, 34.2], [37.6, 45.6],
      [38.3, 57], [39, 68.4], [39.8, 79.8], [40.5, 91.2], [41.2, 102.6],
      [42, 114],
    ],
    { rimDiameter: 83, wallThickness: 5, interiorDepth: 105,
      footOuter: 35, footInner: 31, footHeight: 3 },
  ),

  'wine-goblet': lib(
    'Wine Cup / Goblet', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    [
      [35, 0], [35.8, 11], [38, 22], [39.2, 33], [40.3, 44],
      [41.4, 55], [42.4, 66], [43.4, 77], [44.3, 88], [45.2, 99],
      [46.4, 110], [47.8, 121],
    ],
    { rimDiameter: 95, wallThickness: 4, interiorDepth: 110,
      footOuter: 35, footInner: 30, footHeight: 6 ,
      brandReference: 'Stemless wine glass standard'},
  ),

  'sipper-travel': lib(
    'Sipper / Travel Cup', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    [
      [35, 0], [35, 17.8], [35, 35.6], [35, 53.4], [35, 71.2],
      [35, 89], [35, 106.8], [35, 124.6], [35, 142.4], [35, 160.2],
      [35, 178],
    ],
    { rimDiameter: 70, wallThickness: 5, interiorDepth: 165,
      footOuter: 35, footInner: 31, footHeight: 3 ,
      brandReference: 'Kyocera 17oz travel mug'},
  ),

  // ── YETI Rambler line ──────────────────────────────────────────────────
  // All dims from yeti.com spec pages. Height = overall incl. foot+floor.
  // Width = rim dia (YETI "width" on handled mugs includes handle — ignored).
  // Wall 8mm = double-wall vacuum insulation thickness.

  'yeti-rambler-4-espresso': lib(
    'YETI Rambler 4 oz Stackable Espresso Cup', 'cup', 'Drinking Vessels', 'Cups & Tumblers',
    // 2.7"H (69mm) x 2.6"W (66mm rim dia). Squat, nearly straight-sided.
    [
      [29, 0], [29.5, 5], [30.5, 12], [31.5, 22], [32, 32],
      [32.5, 42], [33, 52], [33, 62],
    ],
    { rimDiameter: 66, wallThickness: 6, interiorDepth: 48, floorThickness: 5,
      footOuter: 29, footInner: 25, footHeight: 1.5, rimLipHeight: 2, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 4oz Stackable Espresso Cup'},
  ),

  'yeti-rambler-8-cup': lib(
    'YETI Rambler 8 oz Stackable Cup', 'cup', 'Drinking Vessels', 'Cups & Tumblers',
    // 4.3"H (109mm) x 2.8"W (71mm rim dia). Tall espresso/cortado size.
    [
      [30, 0], [30.3, 5], [31, 14], [31.8, 26], [32.5, 38],
      [33.2, 50], [33.8, 62], [34.3, 74], [34.8, 84], [35, 92],
      [35.3, 98],
    ],
    { rimDiameter: 71, wallThickness: 7, interiorDepth: 85, floorThickness: 6,
      footOuter: 30, footInner: 26, footHeight: 2, rimLipHeight: 2.5, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 8oz Stackable Cup'},
  ),

  'yeti-rambler-10-mug': lib(
    'YETI Rambler 10 oz Stackable Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    // 4.5"H (114mm) x 3.5" lip dia (89mm). Handle adds width to 4.6".
    [
      [38, 0], [38.5, 5], [39.5, 14], [40.5, 26], [41.5, 38],
      [42, 50], [42.5, 60], [43, 70], [43.5, 80], [44, 90],
      [44.3, 98], [44.5, 103],
    ],
    { rimDiameter: 89, wallThickness: 8, interiorDepth: 90, floorThickness: 7,
      footOuter: 38, footInner: 33, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 10oz Stackable Mug'},
  ),

  'yeti-rambler-14-mug': lib(
    'YETI Rambler 14 oz Stackable Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    // 5.3"H (~135mm) x 3.5" lip dia (89mm). Taller version of the 10oz mug.
    [
      [37, 0], [37.5, 5], [38.5, 15], [39.5, 28], [40.5, 42],
      [41.5, 56], [42, 68], [42.5, 80], [43, 90], [43.5, 100],
      [44, 110], [44.3, 118], [44.5, 124],
    ],
    { rimDiameter: 89, wallThickness: 8, interiorDepth: 110, floorThickness: 7,
      footOuter: 37, footInner: 32, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 14oz Stackable Mug'},
  ),

  'yeti-rambler-16-cup': lib(
    'YETI Rambler 16 oz Stackable Cup', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    // 5.0"H (127mm) x 3.5"W (89mm rim dia).
    [
      [35.5, 0], [35.8, 5], [36.5, 14], [37.5, 26], [38.5, 38],
      [39.5, 50], [40.5, 62], [41.5, 74], [42.3, 86], [43, 96],
      [43.6, 106], [44.1, 114], [44.5, 118],
    ],
    { rimDiameter: 89, wallThickness: 8, interiorDepth: 105, floorThickness: 7,
      footOuter: 35.5, footInner: 30, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 16oz Stackable Cup'},
  ),

  'yeti-rambler-20-tumbler': lib(
    'YETI Rambler 20 oz Tumbler', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    // 6.6"H (168mm) x 3.5"W (89mm rim dia). Classic tapered tumbler.
    [
      [35, 0], [35.3, 6], [36, 16], [37, 30], [38, 44],
      [39, 58], [40, 72], [41, 86], [41.8, 100], [42.5, 114],
      [43.2, 128], [43.8, 142], [44.2, 152], [44.5, 159],
    ],
    { rimDiameter: 89, wallThickness: 8, interiorDepth: 145, floorThickness: 7,
      footOuter: 35, footInner: 30, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 20oz Tumbler'},
  ),

  'yeti-rambler-20-cup': lib(
    'YETI Rambler 20 oz Stackable Cup', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    // 6.5"H (165mm) x 3.5"W (89mm rim dia). Slightly shorter than 20oz tumbler.
    [
      [35.5, 0], [35.8, 6], [36.5, 16], [37.5, 30], [38.5, 44],
      [39.5, 58], [40.5, 72], [41.2, 86], [42, 100], [42.8, 114],
      [43.4, 128], [43.8, 140], [44.2, 150], [44.5, 156],
    ],
    { rimDiameter: 89, wallThickness: 8, interiorDepth: 142, floorThickness: 7,
      footOuter: 35.5, footInner: 30, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 20oz Stackable Cup'},
  ),

  'yeti-rambler-20-travel': lib(
    'YETI Rambler 20 oz Travel Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    // 7.4"H (188mm) x 3.5" body dia (89mm). StrongHold lid. Handle adds width.
    [
      [36, 0], [36.3, 6], [37, 18], [38, 34], [39, 50],
      [40, 66], [41, 82], [41.5, 98], [42, 114], [42.5, 130],
      [43, 146], [43.5, 158], [44, 168], [44.5, 178],
    ],
    { rimDiameter: 89, wallThickness: 8, interiorDepth: 165, floorThickness: 7,
      footOuter: 36, footInner: 31, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 20oz Travel Mug'},
  ),

  'yeti-rambler-24-mug': lib(
    'YETI Rambler 24 oz Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    // 6.4"H (163mm) x 3.8" body dia (~97mm). Wide camp mug with handle.
    [
      [40, 0], [40.5, 6], [41.5, 16], [42.5, 30], [43.5, 44],
      [44.5, 58], [45.5, 72], [46, 86], [46.5, 100], [47, 112],
      [47.5, 124], [48, 136], [48.3, 146], [48.5, 154],
    ],
    { rimDiameter: 97, wallThickness: 8, interiorDepth: 138, floorThickness: 7,
      footOuter: 40, footInner: 35, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 24oz Mug'},
  ),

  'yeti-rambler-30-tumbler': lib(
    'YETI Rambler 30 oz Tumbler', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    // 7.8"H (198mm) x 4.0"W (102mm rim dia).
    [
      [40, 0], [40.3, 6], [41, 18], [42, 34], [43, 50],
      [44, 66], [45, 82], [46, 98], [46.8, 114], [47.5, 130],
      [48.2, 146], [48.8, 162], [49.8, 178], [50.5, 188],
    ],
    { rimDiameter: 102, wallThickness: 8, interiorDepth: 175, floorThickness: 7,
      footOuter: 40, footInner: 35, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 30oz Tumbler'},
  ),

  'yeti-rambler-30-cup': lib(
    'YETI Rambler 30 oz Stackable Cup', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    // 7.8"H (198mm) x 4.0"W (102mm rim dia). Same dims as 30oz tumbler.
    [
      [40.5, 0], [40.8, 6], [41.5, 18], [42.5, 34], [43.5, 50],
      [44.5, 66], [45.5, 82], [46.2, 98], [47, 114], [47.8, 130],
      [48.5, 146], [49.2, 162], [50, 178], [50.5, 188],
    ],
    { rimDiameter: 102, wallThickness: 8, interiorDepth: 175, floorThickness: 7,
      footOuter: 40.5, footInner: 35, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 30oz Stackable Cup'},
  ),

  'yeti-rambler-30-travel': lib(
    'YETI Rambler 30 oz Travel Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    // 8.3"H (211mm) x 4.0" body dia (102mm). StrongHold lid. Tallest travel mug.
    [
      [40, 0], [40.3, 6], [41, 20], [42, 38], [43, 56],
      [44, 74], [45, 92], [45.8, 110], [46.5, 128], [47.2, 146],
      [48, 164], [49, 178], [50, 190], [50.5, 200],
    ],
    { rimDiameter: 102, wallThickness: 8, interiorDepth: 190, floorThickness: 7,
      footOuter: 40, footInner: 35, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 30oz Travel Mug'},
  ),

  'yeti-rambler-35-straw': lib(
    'YETI Rambler 35 oz Straw Mug', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    // 9.8"H (249mm) x 4.0" body dia (~102mm). Handle + straw lid.
    [
      [40, 0], [40.3, 6], [41, 20], [42, 40], [43, 60],
      [44, 80], [45, 100], [46, 120], [47, 140], [47.8, 160],
      [48.5, 180], [49.5, 200], [50.2, 220], [50.5, 234],
    ],
    { rimDiameter: 102, wallThickness: 8, interiorDepth: 225, floorThickness: 7,
      footOuter: 40, footInner: 35, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 35oz Straw Mug'},
  ),

  'yeti-rambler-42-straw': lib(
    'YETI Rambler 42 oz Straw Mug', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    // 10.8"H (274mm) x 4.0" body dia (~102mm). Largest Rambler.
    [
      [40, 0], [40.3, 6], [41, 22], [42, 44], [43, 66],
      [44, 88], [45, 110], [46, 132], [46.8, 154], [47.5, 176],
      [48.2, 198], [49, 220], [50, 244], [50.5, 265],
    ],
    { rimDiameter: 102, wallThickness: 8, interiorDepth: 250, floorThickness: 7,
      footOuter: 40, footInner: 35, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0,
      brandReference: 'YETI Rambler 42oz Straw Mug'},
  ),

  'yeti-rambler-jr-10': lib(
    'YETI Rambler Jr. 10 oz Kids Tumbler', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    // 6.8"H (173mm) x 3.0"W (76mm rim dia). Tall narrow kids tumbler.
    [
      [30, 0], [30.3, 6], [31, 16], [31.8, 30], [32.5, 44],
      [33.2, 58], [33.8, 72], [34.5, 86], [35, 100], [35.5, 114],
      [36, 128], [36.8, 142], [37.5, 155], [38, 164],
    ],
    { rimDiameter: 76, wallThickness: 7, interiorDepth: 150, floorThickness: 6,
      footOuter: 30, footInner: 26, footHeight: 2, rimLipHeight: 2.5, rimLipOverhang: 0,
      brandReference: 'YETI Rambler Jr. 10oz Kids Tumbler'},
  ),

  'sake-cup': lib(
    'Sake Cup (Ochoko)', 'cup', 'Drinking Vessels', 'Cups & Tumblers',
    [
      [15, 0], [15.6, 4.1], [17.5, 8.2], [18.5, 12.3], [19.5, 16.4],
      [20.3, 20.5], [21.2, 24.5], [22, 28.6], [22.8, 32.7], [23.5, 36.8],
      [24.6, 40.9], [25.8, 45],
    ],
    { rimDiameter: 51, wallThickness: 3, interiorDepth: 38,
      footOuter: 15, footInner: 12, footHeight: 3 ,
      brandReference: 'Traditional ochoko'},
  ),

  'mezcal-copita': lib(
    'Mezcal Copita / Jicara', 'cup', 'Drinking Vessels', 'Cups & Tumblers',
    [
      [16, 0], [17.6, 3.5], [21.9, 6.9], [24.1, 10.4], [25.9, 13.8],
      [27.5, 17.3], [29.1, 20.7], [30.6, 24.2], [32, 27.6], [33.4, 31.1],
      [35, 34.5], [36.8, 38],
    ],
    { rimDiameter: 73, wallThickness: 3, interiorDepth: 30,
      footOuter: 16, footInner: 13, footHeight: 3 ,
      brandReference: 'Traditional jicara'},
  ),

  'handleless-latte': lib(
    'Handleless Latte Cup', 'cup', 'Drinking Vessels', 'Cups & Tumblers',
    [
      [30, 0], [30.9, 6.1], [33.8, 12.2], [35.3, 18.3], [36.7, 24.4],
      [38, 30.5], [39.2, 36.5], [40.4, 42.6], [41.6, 48.7], [42.8, 54.8],
      [44.2, 60.9], [45.8, 67],
    ],
    { rimDiameter: 90, wallThickness: 5, interiorDepth: 56,
      footOuter: 30, footInner: 26, footHeight: 3 ,
      brandReference: 'NotNeutral LINO Small Latte 8oz'},
  ),

  // ===== BOWLS / EVERYDAY BOWLS =============================================

  'western-soup': lib(
    'Western Soup Bowl', 'bowl', 'Bowls', 'Everyday Bowls',
    [
      [40, 0], [42.5, 6.4], [50, 12.7], [54.1, 19.1], [57.8, 25.5],
      [61.3, 31.8], [64.6, 38.2], [67.9, 44.5], [71, 50.9], [74.1, 57.3],
      [77.4, 63.6], [80.8, 70],
    ],
    { rimDiameter: 160, wallThickness: 5, interiorDepth: 58,
      footOuter: 40, footInner: 36, footHeight: 4, rimLipOverhang: 3 ,
      brandReference: 'Le Creuset Heritage 22oz'},
  ),

  'pasta-bowl': lib(
    'Pasta Bowl', 'bowl', 'Bowls', 'Everyday Bowls',
    [
      [68, 0], [74, 4.1], [84, 10.2], [96, 19.4], [104.8, 24.9],
      [108, 33.2], [112.8, 35.8], [124, 42.1], [140, 51],
    ],
    { rimDiameter: 280, wallThickness: 5, interiorDepth: 38,
      footOuter: 68, footInner: 62, footHeight: 4, rimLipOverhang: 3 ,
      brandReference: 'Acopa 24oz wide-rim'},
  ),

  'rice-bowl': lib(
    'Rice Bowl', 'bowl', 'Bowls', 'Everyday Bowls',
    [
      [25, 0], [27.5, 5.5], [34.5, 10.9], [38.2, 16.4], [41.4, 21.8],
      [44.4, 27.3], [47.2, 32.7], [49.9, 38.2], [52.6, 43.6], [55.1, 49.1],
      [57.9, 54.5], [60.8, 60],
    ],
    { rimDiameter: 120, wallThickness: 4, interiorDepth: 50,
      footOuter: 25, footInner: 21, footHeight: 7 ,
      brandReference: 'Standard Japanese 12cm'},
  ),

  'dipping-sauce': lib(
    'Dipping / Sauce Dish', 'bowl', 'Bowls', 'Everyday Bowls',
    [
      [20, 0], [21.3, 2.6], [25.3, 5.3], [27.4, 7.9], [29.3, 10.5],
      [31.2, 13.2], [32.9, 15.8], [34.6, 18.5], [36.3, 21.1], [37.9, 23.7],
      [39.8, 26.4], [41.8, 29],
    ],
    { rimDiameter: 83, wallThickness: 3.5, interiorDepth: 22,
      footOuter: 20, footInner: 17, footHeight: 3 },
  ),

  // ===== BOWLS / ASIAN NOODLE & SOUP ========================================

  'ramen-bowl-lg': lib(
    'Ramen Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    [
      [42, 0], [46.1, 7.5], [57.8, 15.1], [63.9, 22.6], [69.2, 30.2],
      [74.1, 37.7], [78.8, 45.3], [83.3, 52.8], [87.7, 60.4], [91.9, 67.9],
      [96.3, 75.5], [100.8, 83],
    ],
    { rimDiameter: 200, wallThickness: 6, interiorDepth: 70,
      footOuter: 42, footInner: 37, footHeight: 5 ,
      brandReference: 'Mino Ware 19-20cm'},
  ),

  'pho-bowl': lib(
    'Pho Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    [
      [42, 0], [46.3, 7.7], [58.4, 15.5], [64.6, 23.2], [70.1, 30.9],
      [75.2, 38.6], [80.1, 46.4], [84.7, 54.1], [89.3, 61.8], [93.6, 69.5],
      [98.2, 77.3], [102.8, 85],
    ],
    { rimDiameter: 203, wallThickness: 6, interiorDepth: 72,
      footOuter: 42, footInner: 37, footHeight: 5 ,
      brandReference: 'Standard Vietnamese 8 inch'},
  ),

  'donburi-bowl': lib(
    'Donburi Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    [
      [32, 0], [34.7, 7.7], [43, 15.5], [47.9, 23.2], [52.3, 30.9],
      [56.6, 38.6], [60.7, 46.4], [64.7, 54.1], [68.6, 61.8], [72.5, 69.5],
      [76.6, 77.3], [80.8, 85],
    ],
    { rimDiameter: 160, wallThickness: 5.5, interiorDepth: 72,
      footOuter: 32, footInner: 28, footHeight: 5 ,
      brandReference: 'Musubi Kiln 16cm'},
  ),

  'laksa-curry': lib(
    'Laksa / Curry Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    [
      [40, 0], [43.3, 8.2], [53.2, 16.4], [58.8, 24.5], [63.9, 32.7],
      [68.7, 40.9], [73.4, 49.1], [77.9, 57.3], [82.3, 65.5], [86.6, 73.6],
      [91.2, 81.8], [95.8, 90],
    ],
    { rimDiameter: 190, wallThickness: 5.5, interiorDepth: 76,
      footOuter: 40, footInner: 35, footHeight: 5 },
  ),

  'congee-bowl': lib(
    'Congee / Jook Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    [
      [35, 0], [38.5, 6.9], [48.4, 13.8], [53.3, 20.7], [57.6, 27.6],
      [61.5, 34.5], [65.3, 41.5], [68.9, 48.4], [72.3, 55.3], [75.6, 62.2],
      [79.2, 69.1], [82.8, 76],
    ],
    { rimDiameter: 165, wallThickness: 5, interiorDepth: 62,
      footOuter: 35, footInner: 30, footHeight: 5 },
  ),

  'udon-soba': lib(
    'Udon / Soba Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    [
      [42, 0], [45.5, 7.7], [55.9, 15.5], [61.4, 23.2], [66.2, 30.9],
      [70.8, 38.6], [75.1, 46.4], [79.3, 54.1], [83.4, 61.8], [87.4, 69.5],
      [91.5, 77.3], [95.8, 85],
    ],
    { rimDiameter: 190, wallThickness: 5.5, interiorDepth: 72,
      footOuter: 42, footInner: 37, footHeight: 5 },
  ),

  'wonton-soup': lib(
    'Wonton / Small Soup Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    [
      [30, 0], [32.5, 5.8], [39.7, 11.6], [43.5, 17.5], [46.9, 23.3],
      [50.1, 29.1], [53.1, 34.9], [56.1, 40.7], [58.9, 46.5], [61.7, 52.4],
      [64.7, 58.2], [67.8, 64],
    ],
    { rimDiameter: 133, wallThickness: 5, interiorDepth: 52,
      footOuter: 30, footInner: 26, footHeight: 4 },
  ),

  // ===== BOWLS / SERVING BOWLS ==============================================

  'shallow-serving': lib(
    'Shallow Serving Bowl', 'serving', 'Bowls', 'Serving Bowls',
    [
      [80, 0], [84.3, 5.8], [96.4, 11.6], [102.6, 17.5], [108.1, 23.3],
      [113.2, 29.1], [118.1, 34.9], [122.7, 40.7], [127.3, 46.5], [131.6, 52.4],
      [136.2, 58.2], [140.8, 64],
    ],
    { rimDiameter: 280, wallThickness: 6, interiorDepth: 50,
      footOuter: 80, footInner: 74, footHeight: 5 },
  ),

  'deep-round-serving': lib(
    'Deep Round Serving Bowl', 'serving', 'Bowls', 'Serving Bowls',
    [
      [65, 0], [69.1, 10.5], [81.2, 20.9], [87.7, 31.4], [93.3, 41.8],
      [98.7, 52.3], [103.8, 62.7], [108.7, 73.2], [113.4, 83.6], [118.1, 94.1],
      [122.9, 104.5], [127.8, 115],
    ],
    { rimDiameter: 254, wallThickness: 7, interiorDepth: 100,
      footOuter: 65, footInner: 58, footHeight: 5 },
  ),

  'footed-pedestal-bowl': lib(
    'Footed / Pedestal Bowl', 'serving', 'Bowls', 'Serving Bowls',
    [
      [55, 0], [59.4, 10.5], [71.9, 20.9], [78.4, 31.4], [84, 41.8],
      [89.3, 52.3], [94.4, 62.7], [99.2, 73.2], [103.8, 83.6], [108.3, 94.1],
      [113, 104.5], [117.8, 115],
    ],
    { rimDiameter: 235, wallThickness: 6, interiorDepth: 95,
      footOuter: 55, footInner: 48, footHeight: 8 },
  ),

  'tureen': lib(
    'Tureen', 'serving', 'Bowls', 'Serving Bowls',
    [
      [76, 0], [78.5, 16.7], [85.7, 33.3], [97.1, 50], [111.8, 66.7],
      [128.7, 83.3], [138.8, 100], [135.8, 116.7], [133.2, 133.3], [131.3, 150],
      [130.3, 166.7], [129, 183.3], [127, 200],
    ],
    { rimDiameter: 254, wallThickness: 7, interiorDepth: 170,
      footOuter: 76, footInner: 68, footHeight: 6 },
  ),

  'punch-centerpiece': lib(
    'Punch / Centerpiece Bowl', 'serving', 'Bowls', 'Serving Bowls',
    [
      [89, 0], [95.3, 16.2], [113.3, 32.4], [122.6, 48.5], [130.7, 64.7],
      [138.3, 80.9], [145.5, 97.1], [152.4, 113.3], [159.1, 129.5], [165.6, 145.6],
      [172.2, 161.8], [178.8, 178],
    ],
    { rimDiameter: 356, wallThickness: 7, interiorDepth: 152,
      footOuter: 89, footInner: 80, footHeight: 6 },
  ),

  'family-sharing': lib(
    'Family Sharing Bowl', 'serving', 'Bowls', 'Serving Bowls',
    [
      [70, 0], [74, 8.6], [85.5, 17.3], [91.5, 25.9], [96.7, 34.5],
      [101.6, 43.2], [106.2, 51.8], [110.6, 60.5], [114.9, 69.1], [119, 77.7],
      [123.4, 86.4], [127.8, 95],
    ],
    { rimDiameter: 254, wallThickness: 6, interiorDepth: 78,
      footOuter: 70, footInner: 63, footHeight: 5 },
  ),

  // ===== BOWLS / MIXING & PREP ==============================================

  'mixing-bowl': lib(
    'Ceramic Mixing Bowl', 'serving', 'Bowls', 'Mixing & Prep',
    [
      [70, 0], [74.5, 11.5], [87.2, 23.1], [93.8, 34.6], [99.5, 46.2],
      [104.9, 57.7], [110, 69.3], [114.9, 80.8], [119.6, 92.4], [124.2, 103.9],
      [129, 115.5], [133.8, 127],
    ],
    { rimDiameter: 267, wallThickness: 7, interiorDepth: 108,
      footOuter: 70, footInner: 63, footHeight: 5 },
  ),

  'batter-pouring': lib(
    'Batter / Pouring Bowl', 'serving', 'Bowls', 'Mixing & Prep',
    [
      [57, 0], [60.2, 9.8], [69.3, 19.6], [74, 29.5], [78.1, 39.3],
      [81.9, 49.1], [85.6, 58.9], [89.1, 68.7], [92.4, 78.5], [95.7, 88.4],
      [99.2, 98.2], [102.8, 108],
    ],
    { rimDiameter: 203, wallThickness: 6, interiorDepth: 90,
      footOuter: 57, footInner: 51, footHeight: 4 },
  ),

  'pinch-prep': lib(
    'Pinch / Prep Bowl', 'bowl', 'Bowls', 'Mixing & Prep',
    [
      [22, 0], [23.3, 3.5], [27.2, 6.9], [29.2, 10.4], [30.9, 13.8],
      [32.5, 17.3], [34.1, 20.7], [35.5, 24.2], [37, 27.6], [38.3, 31.1],
      [40, 34.5], [41.8, 38],
    ],
    { rimDiameter: 83, wallThickness: 3.5, interiorDepth: 30,
      floorThickness: 5, footOuter: 22, footInner: 18, footHeight: 3 },
  ),

  'tossing-salad': lib(
    'Tossing / Salad Prep Bowl', 'serving', 'Bowls', 'Mixing & Prep',
    [
      [89, 0], [94, 10.4], [108.1, 20.7], [115.4, 31.1], [121.8, 41.5],
      [127.8, 51.8], [133.4, 62.2], [138.9, 72.5], [144.1, 82.9], [149.2, 93.3],
      [154.5, 103.6], [159.8, 114],
    ],
    { rimDiameter: 318, wallThickness: 7, interiorDepth: 95,
      footOuter: 89, footInner: 80, footHeight: 5 },
  ),

  // ===== FLAT FORMS / PLATES ================================================

  'dinner-plate-std': lib(
    'Dinner Plate', 'plate', 'Flat Forms', 'Plates',
    [
      [57, 0], [63.6, 2.3], [74.6, 5.8], [87.8, 11], [98, 14.1],
      [101, 18.9], [105.8, 20.4], [117, 23.9], [133, 29],
    ],
    { rimDiameter: 267, wallThickness: 5, interiorDepth: 18,
      footOuter: 57, footInner: 52, footHeight: 3.5, rimLipOverhang: 3 ,
      brandReference: 'Standard 10.5-inch dinner plate'},
  ),

  'salad-dessert-plate': lib(
    'Salad / Dessert Plate', 'plate', 'Flat Forms', 'Plates',
    [
      [48, 0], [52.8, 1.8], [60.8, 4.4], [70.4, 8.4], [77.6, 10.7],
      [80, 14.3], [83.8, 15.5], [92.5, 18.2], [105, 22],
    ],
    { rimDiameter: 210, wallThickness: 4.5, interiorDepth: 14,
      footOuter: 48, footInner: 43, footHeight: 3 ,
      brandReference: 'Heath Ceramics Coupe 8.25 inch'},
  ),

  'bread-appetizer': lib(
    'Bread / Appetizer Plate', 'plate', 'Flat Forms', 'Plates',
    [
      [38, 0], [41.9, 1.3], [48.4, 3.2], [56.2, 6.1], [62.1, 7.8],
      [64, 10.4], [66.9, 11.2], [73.5, 13.2], [83, 16],
    ],
    { rimDiameter: 165, wallThickness: 4, interiorDepth: 10,
      footOuter: 38, footInner: 34, footHeight: 3 },
  ),

  'charger-underplate': lib(
    'Charger / Underplate', 'plate', 'Flat Forms', 'Plates',
    [
      [64, 0], [71.5, 1.3], [84, 3.2], [99, 6.1], [110.6, 7.8],
      [114, 10.4], [121.7, 11.2], [139.5, 13.2], [165, 16],
    ],
    { rimDiameter: 330, wallThickness: 5, interiorDepth: 10,
      footOuter: 64, footInner: 58, footHeight: 3 },
  ),

  'coupe-plate': lib(
    'Coupe Plate', 'plate', 'Flat Forms', 'Plates',
    [
      [51, 0], [52.1, 2.5], [55.2, 5], [60.4, 7.5], [67.4, 10],
      [76.2, 12.5], [86.5, 15], [98, 17.5], [110.4, 20], [122.9, 22.5],
      [137, 25],
    ],
    { rimDiameter: 273, wallThickness: 4.5, interiorDepth: 19,
      footOuter: 51, footInner: 46, footHeight: 3.5 ,
      brandReference: 'Heath Ceramics Coupe Dinner'},
  ),

  'flat-pizza-plate': lib(
    'Flat / Pizza Plate', 'plate', 'Flat Forms', 'Plates',
    [
      [64, 0], [76.3, 0.8], [96.8, 2], [121.4, 3.8], [141.6, 4.9],
      [146, 6.5], [146, 10],
    ],
    { rimDiameter: 292, wallThickness: 5, interiorDepth: 6,
      floorThickness: 10, footOuter: 64, footInner: 58, footHeight: 3 },
  ),

  // ===== FLAT FORMS / PLATTERS & TRAYS ======================================

  'round-platter': lib(
    'Round Platter', 'plate', 'Flat Forms', 'Platters & Trays',
    [
      [76, 0], [87.6, 2.3], [106.8, 5.8], [129.9, 11], [148.4, 14.1],
      [153, 18.9], [156.8, 20.4], [165.5, 23.9], [178, 29],
    ],
    { rimDiameter: 356, wallThickness: 6, interiorDepth: 19,
      footOuter: 76, footInner: 70, footHeight: 4 },
  ),

  'cake-stand': lib(
    'Pedestal Cake Stand', 'plate', 'Flat Forms', 'Platters & Trays',
    [
      [64, 0], [75.3, 1.5], [94, 3.8], [116.5, 7.2], [134.8, 9.3],
      [139, 12.4], [141, 13.3], [145.5, 15.7], [152, 19],
    ],
    { rimDiameter: 305, wallThickness: 5, interiorDepth: 10,
      footOuter: 64, footInner: 57, footHeight: 10 },
  ),

  'spoon-rest': lib(
    'Spoon Rest / Catchall', 'plate', 'Flat Forms', 'Platters & Trays',
    [
      [25, 0], [25.5, 1.9], [26.9, 3.8], [29.3, 5.7], [32.4, 7.6],
      [36.4, 9.5], [41.1, 11.4], [46.3, 13.3], [51.9, 15.2], [57.3, 17.1],
      [64, 19],
    ],
    { rimDiameter: 127, wallThickness: 4, interiorDepth: 13,
      footOuter: 25, footInner: 22, footHeight: 3 },
  ),

  // ===== BAKEWARE ===========================================================

  'ramekin': lib(
    'Ramekin', 'bowl', 'Bakeware', 'Bakeware',
    [
      [40, 0], [40.3, 5.6], [41.3, 11.2], [42, 16.8], [42.7, 22.4],
      [43.4, 28], [44.1, 33.6], [44.8, 39.2], [45.5, 44.8], [46.3, 50.4],
      [47, 56],
    ],
    { rimDiameter: 94, wallThickness: 5.5, interiorDepth: 45,
      floorThickness: 8, footOuter: 40, footInner: 36, footHeight: 3 ,
      brandReference: 'Le Creuset 7oz ramekin'},
  ),

  'souffle-dish': lib(
    'Souffle Dish', 'bowl', 'Bakeware', 'Bakeware',
    [
      [108, 0], [108.6, 10.8], [110.5, 21.6], [111.7, 32.4], [113, 43.2],
      [114.3, 54], [115.6, 64.8], [116.9, 75.6], [118.3, 86.4], [119.6, 97.2],
      [121, 108],
    ],
    { rimDiameter: 241, wallThickness: 6, interiorDepth: 95,
      footOuter: 108, footInner: 100, footHeight: 4 ,
      brandReference: 'Le Creuset 1qt soufflé'},
  ),

  'cocotte': lib(
    'Round Cocotte / Dutch Oven', 'bowl', 'Bakeware', 'Bakeware',
    [
      [108, 0], [109, 14.3], [111.8, 28.5], [116.2, 42.8], [122, 57],
      [128.6, 71.3], [132.5, 85.5], [131.1, 99.8], [129.8, 114], [129, 128.3],
      [128.5, 142.5], [127.9, 156.8], [127, 171],
    ],
    { rimDiameter: 254, wallThickness: 7, interiorDepth: 140,
      footOuter: 108, footInner: 100, footHeight: 5 ,
      brandReference: 'Le Creuset 4.5qt Round Dutch Oven'},
  ),

  'pie-dish': lib(
    'Pie Dish', 'plate', 'Bakeware', 'Bakeware',
    [
      [95, 0], [97, 3.5], [100.2, 8.8], [104.1, 16.7], [104.8, 21.5],
      [108, 28.6], [110, 30.9], [114.5, 36.3], [121, 44],
    ],
    { rimDiameter: 241, wallThickness: 5, interiorDepth: 32,
      footOuter: 95, footInner: 88, footHeight: 3 },
  ),

  'tart-quiche': lib(
    'Tart / Quiche Dish', 'plate', 'Bakeware', 'Bakeware',
    [
      [121, 0], [121.9, 2.6], [123.4, 6.4], [125.2, 12.2], [123.2, 15.6],
      [127, 20.8], [127, 32],
    ],
    { rimDiameter: 254, wallThickness: 4.5, interiorDepth: 25,
      footOuter: 121, footInner: 114, footHeight: 3 },
  ),

  'bean-pot': lib(
    'Baking Crock / Bean Pot', 'mug', 'Bakeware', 'Bakeware',
    [
      [64, 0], [65.5, 13.8], [69.7, 27.5], [76.5, 41.3], [85.2, 55],
      [95.3, 68.8], [99.7, 82.5], [93.6, 96.3], [88.3, 110], [84.6, 123.8],
      [82.7, 137.5], [80.1, 151.3], [76, 165],
    ],
    { rimDiameter: 152, wallThickness: 7, interiorDepth: 140,
      footOuter: 64, footInner: 57, footHeight: 4 },
  ),

  // ===== STORAGE ============================================================

  'kitchen-canister': lib(
    'Kitchen Canister', 'mug', 'Storage', 'Jars & Canisters',
    [
      [64, 0], [64, 16.5], [64, 33], [64, 49.5], [64, 66],
      [64, 82.5], [64, 99], [64, 115.5], [64, 132], [64, 148.5],
      [64, 165],
    ],
    { rimDiameter: 127, wallThickness: 5.5, interiorDepth: 150,
      footOuter: 64, footInner: 58, footHeight: 3 },
  ),

  'cookie-jar': lib(
    'Cookie Jar', 'mug', 'Storage', 'Jars & Canisters',
    [
      [64, 0], [65.8, 21.2], [71.1, 42.3], [79.4, 63.5], [89.9, 84.7],
      [101.5, 105.8], [96.4, 127], [91.2, 148.2], [86.8, 169.3], [83.9, 190.5],
      [82.6, 211.7], [79.7, 232.8], [76, 254],
    ],
    { rimDiameter: 152, wallThickness: 6, interiorDepth: 225,
      footOuter: 64, footInner: 57, footHeight: 4 },
  ),

  'butter-crock': lib(
    'Butter Crock / Keeper', 'mug', 'Storage', 'Jars & Canisters',
    [
      [48, 0], [48, 8.9], [48, 17.8], [48, 26.7], [48, 35.6],
      [48, 44.5], [48, 53.4], [48, 62.3], [48, 71.2], [48, 80.1],
      [48, 89],
    ],
    { rimDiameter: 95, wallThickness: 5, interiorDepth: 76,
      footOuter: 48, footInner: 43, footHeight: 3 },
  ),

  'salt-cellar': lib(
    'Salt Cellar / Salt Pig', 'bowl', 'Storage', 'Jars & Canisters',
    [
      [32, 0], [32.8, 8.1], [35, 16.2], [36.2, 24.3], [37.3, 32.4],
      [38.4, 40.5], [39.4, 48.5], [40.4, 56.6], [41.3, 64.7], [42.2, 72.8],
      [43.4, 80.9], [44.8, 89],
    ],
    { rimDiameter: 89, wallThickness: 5, interiorDepth: 72,
      footOuter: 32, footInner: 28, footHeight: 3 },
  ),

  'honey-pot': lib(
    'Honey Pot', 'mug', 'Storage', 'Jars & Canisters',
    [
      [44, 0], [44.5, 9], [46, 18], [48.3, 27], [51.3, 36],
      [54.7, 45], [55.8, 54], [52.8, 63], [50.2, 72], [48.3, 81],
      [47.3, 90], [46, 99], [44, 108],
    ],
    { rimDiameter: 89, wallThickness: 5, interiorDepth: 92,
      footOuter: 44, footInner: 39, footHeight: 3 },
  ),

  'garlic-keeper': lib(
    'Garlic Keeper', 'mug', 'Storage', 'Jars & Canisters',
    [
      [51, 0], [51.5, 10.1], [53, 20.2], [55.3, 30.3], [58.3, 40.3],
      [61.7, 50.4], [63.4, 60.5], [61.7, 70.6], [60.3, 80.7], [59.3, 90.8],
      [58.8, 100.8], [58.1, 110.9], [57, 121],
    ],
    { rimDiameter: 114, wallThickness: 5.5, interiorDepth: 102,
      footOuter: 51, footInner: 45, footHeight: 3 },
  ),

  // ===== VASES ==============================================================

  'bud-vase': lib(
    'Bud Vase', 'vase', 'Vases', 'Vases',
    [
      [32, 0], [32, 13.8], [32, 27.5], [32, 41.3], [32, 55],
      [32, 68.8], [32, 82.5], [32, 96.3], [30.7, 110], [28.8, 123.8],
      [26.7, 137.5], [24.1, 151.3], [19, 165],
    ],
    { rimDiameter: 38, wallThickness: 4, interiorDepth: 145,
      footOuter: 32, footInner: 28, footHeight: 3 },
  ),

  'cylinder-vase': lib(
    'Cylinder Vase', 'vase', 'Vases', 'Vases',
    [
      [76, 0], [76, 27.9], [76, 55.8], [76, 83.7], [76, 111.6],
      [76, 139.5], [76, 167.4], [76, 195.3], [76, 223.2], [76, 251.1],
      [76, 279],
    ],
    { rimDiameter: 152, wallThickness: 5, interiorDepth: 260,
      footOuter: 76, footInner: 70, footHeight: 4 ,
      brandReference: 'Bauer Pottery 11-inch Ringware'},
  ),

  'bottle-neck-vase': lib(
    'Bottle / Neck Vase', 'vase', 'Vases', 'Vases',
    [
      [64, 0], [64.9, 27.5], [67.4, 55], [71.6, 82.5], [77, 110],
      [83.5, 137.5], [90.6, 165], [92, 192.5], [84.1, 220], [75.4, 247.5],
      [65.4, 275], [53, 302.5], [29, 330],
    ],
    { rimDiameter: 57, wallThickness: 5.5, interiorDepth: 300,
      footOuter: 64, footInner: 57, footHeight: 4 },
  ),

  'urn-amphora': lib(
    'Urn / Amphora Vase', 'vase', 'Vases', 'Vases',
    [
      [51, 0], [54.7, 33.8], [65.3, 67.7], [81.9, 101.5], [102.8, 135.3],
      [126.1, 169.2], [114.8, 203], [103.2, 236.8], [93.8, 270.7], [87.3, 304.5],
      [84.4, 338.3], [78.2, 372.2], [70, 406],
    ],
    { rimDiameter: 140, wallThickness: 6, interiorDepth: 370,
      footOuter: 51, footInner: 45, footHeight: 5 },
  ),

  'wide-mouth-vase': lib(
    'Wide-Mouth Arrangement Vase', 'vase', 'Vases', 'Vases',
    [
      [64, 0], [65.8, 20.3], [67.6, 40.6], [69.4, 60.9], [71.2, 81.2],
      [73.1, 101.5], [75, 121.8], [77, 142.1], [79, 162.4], [81, 182.7],
      [83, 203],
    ],
    { rimDiameter: 165, wallThickness: 5.5, interiorDepth: 185,
      footOuter: 64, footInner: 57, footHeight: 4 },
  ),

  'trumpet-flared-vase': lib(
    'Trumpet / Flared Vase', 'vase', 'Vases', 'Vases',
    [
      [44, 0], [45.7, 27.5], [50.6, 55], [58.2, 82.5], [67.7, 110],
      [76.4, 137.5], [78.7, 165], [81.1, 192.5], [83.7, 220], [86.6, 247.5],
      [89.9, 275], [94, 302.5], [102, 330],
    ],
    { rimDiameter: 203, wallThickness: 5, interiorDepth: 300,
      footOuter: 44, footInner: 38, footHeight: 4 },
  ),

  'ikebana-vessel': lib(
    'Ikebana / Low Vessel', 'vase', 'Vases', 'Vases',
    [
      [76, 0], [78.7, 6.9], [86.4, 13.8], [90.3, 20.7], [93.8, 27.6],
      [97, 34.5], [100.1, 41.5], [103.1, 48.4], [105.9, 55.3], [108.7, 62.2],
      [111.7, 69.1], [114.8, 76],
    ],
    { rimDiameter: 229, wallThickness: 5, interiorDepth: 60,
      footOuter: 76, footInner: 70, footHeight: 4 },
  ),

  // ===== PITCHERS ===========================================================

  'water-pitcher': lib(
    'Water Pitcher', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    [
      [57, 0], [57.6, 24.8], [58.3, 49.6], [59, 74.4], [59.6, 99.2],
      [60.3, 124], [61, 148.8], [61.8, 173.6], [62.5, 198.4], [63.2, 223.2],
      [64, 248],
    ],
    { rimDiameter: 127, wallThickness: 6, interiorDepth: 225,
      footOuter: 57, footInner: 51, footHeight: 4 ,
      brandReference: 'LAIL Design'},
  ),

  'cream-pitcher': lib(
    'Cream Pitcher / Creamer', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    [
      [32, 0], [32.6, 10.2], [33.1, 20.4], [33.7, 30.6], [34.2, 40.8],
      [34.8, 51], [35.4, 61.2], [36.1, 71.4], [36.7, 81.6], [37.4, 91.8],
      [38, 102],
    ],
    { rimDiameter: 76, wallThickness: 4, interiorDepth: 85,
      footOuter: 32, footInner: 28, footHeight: 3 },
  ),

  'gravy-boat': lib(
    'Gravy Boat / Sauciere', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    [
      [44, 0], [44.4, 9.3], [45.8, 18.5], [46.5, 27.8], [47.1, 37.1],
      [47.7, 46.4], [48.3, 55.6], [48.9, 64.9], [49.4, 74.2], [50, 83.5],
      [50.8, 92.7], [51.8, 102],
    ],
    { rimDiameter: 102, wallThickness: 5, interiorDepth: 82,
      footOuter: 44, footInner: 39, footHeight: 3 },
  ),

  'stoneware-jug': lib(
    'Stoneware Jug', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    [
      [51, 0], [52.8, 21.2], [58.1, 42.3], [66.4, 63.5], [76.9, 84.7],
      [88.5, 105.8], [80.9, 127], [73.1, 148.2], [66.8, 169.3], [62.5, 190.5],
      [60.6, 211.7], [56.5, 232.8], [51, 254],
    ],
    { rimDiameter: 102, wallThickness: 6, interiorDepth: 225,
      footOuter: 51, footInner: 45, footHeight: 4 },
  ),

  'oil-vinegar-cruet': lib(
    'Oil / Vinegar Cruet', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    [
      [38, 0], [38.2, 12.7], [38.7, 25.3], [39.5, 38], [40.5, 50.7],
      [41.8, 63.3], [43.1, 76], [42.5, 88.7], [38.4, 101.3], [33.9, 114],
      [28.7, 126.7], [22.4, 139.3], [10, 152],
    ],
    { rimDiameter: 19, wallThickness: 4, interiorDepth: 130,
      footOuter: 38, footInner: 34, footHeight: 3 },
  ),

  'syrup-pitcher': lib(
    'Syrup Pitcher / Small Pourer', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    [
      [29, 0], [29.3, 10.8], [29.5, 21.6], [29.8, 32.4], [30.1, 43.2],
      [30.4, 54], [30.7, 64.8], [31, 75.6], [31.3, 86.4], [31.7, 97.2],
      [32, 108],
    ],
    { rimDiameter: 64, wallThickness: 4, interiorDepth: 92,
      footOuter: 29, footInner: 25, footHeight: 3 },
  ),

  // ===== PLANTERS ===========================================================

  'standard-tapered-pot': lib(
    'Standard Tapered Pot', 'planter', 'Planters', 'Planters',
    [
      [76, 0], [79.3, 18.4], [82.6, 36.8], [85.9, 55.2], [89.3, 73.6],
      [92.8, 92], [96.3, 110.4], [99.9, 128.8], [103.6, 147.2], [107.3, 165.6],
      [111, 184],
    ],
    { rimDiameter: 222, wallThickness: 6, interiorDepth: 165,
      footOuter: 76, footInner: 70, footHeight: 3 ,
      brandReference: 'Pennington 8-inch terracotta'},
  ),

  'cylinder-planter': lib(
    'Cylinder Planter', 'planter', 'Planters', 'Planters',
    [
      [89, 0], [89, 17.8], [89, 35.6], [89, 53.4], [89, 71.2],
      [89, 89], [89, 106.8], [89, 124.6], [89, 142.4], [89, 160.2],
      [89, 178],
    ],
    { rimDiameter: 178, wallThickness: 6, interiorDepth: 160,
      footOuter: 89, footInner: 82, footHeight: 3 },
  ),

  'hanging-planter': lib(
    'Hanging Planter', 'planter', 'Planters', 'Planters',
    [
      [51, 0], [52.6, 10.4], [57.3, 20.7], [59.8, 31.1], [62.1, 41.5],
      [64.3, 51.8], [66.4, 62.2], [68.4, 72.5], [70.4, 82.9], [72.3, 93.3],
      [74.5, 103.6], [76.8, 114],
    ],
    { rimDiameter: 152, wallThickness: 5, interiorDepth: 95,
      footOuter: 51, footInner: 45, footHeight: 3 },
  ),

  'succulent-pot': lib(
    'Succulent / Shallow Pot', 'planter', 'Planters', 'Planters',
    [
      [64, 0], [64.1, 6.4], [64.6, 12.8], [65.3, 19.2], [66.3, 25.6],
      [67.5, 32], [68.9, 38.4], [70.6, 44.8], [72.3, 51.2], [73.5, 57.6],
      [76, 64],
    ],
    { rimDiameter: 152, wallThickness: 5, interiorDepth: 48,
      footOuter: 64, footInner: 57, footHeight: 3 },
  ),

  'orchid-pot': lib(
    'Orchid Pot', 'planter', 'Planters', 'Planters',
    [
      [51, 0], [52.8, 15.2], [54.6, 30.4], [56.4, 45.6], [58.3, 60.8],
      [60.2, 76], [62.1, 91.2], [64, 106.4], [66, 121.6], [68, 136.8],
      [70, 152],
    ],
    { rimDiameter: 140, wallThickness: 5, interiorDepth: 135,
      footOuter: 51, footInner: 45, footHeight: 3 },
  ),

  'floor-planter': lib(
    'Floor Planter', 'planter', 'Planters', 'Planters',
    [
      [140, 0], [143.6, 35.6], [147.1, 71.2], [150.8, 106.8], [154.4, 142.4],
      [158.2, 178], [162, 213.6], [166, 249.2], [169.9, 284.8], [174, 320.4],
      [178, 356],
    ],
    { rimDiameter: 356, wallThickness: 8, interiorDepth: 320,
      footOuter: 140, footInner: 130, footHeight: 5 },
  ),

  // ===== BREWING ============================================================

  'v60-ceramic-01': lib(
    'Hario V60-01 Ceramic Dripper', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    [
      [16, 0], [19, 8.2], [22, 16.4], [25, 24.6], [28.2, 32.8],
      [31.3, 41], [34.6, 49.2], [37.8, 57.4], [41.2, 65.6], [44.6, 73.8],
      [48, 82],
    ],
    { rimDiameter: 95, wallThickness: 4, interiorDepth: 72, floorThickness: 5,
      footOuter: 16, footInner: 12, footHeight: 2, drainFlange: 5,
      brandReference: 'Hario V60-01 Ceramic'},
  ),

  'hario-v60-03-plastic': lib(
    'Hario V60-03 Plastic Dripper', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    [
      [17.5, 0], [22, 12], [27.5, 25], [33.5, 38], [39.5, 50], [46, 62],
      [52, 73], [57.5, 84], [62.5, 93], [66, 101], [68.5, 108], [69.5, 111],
    ],
    { rimDiameter: 137, wallThickness: 3, interiorDepth: 75.6, floorThickness: 3,
      footOuter: 40, footInner: 17.5, footHeight: 8, drainFlange: 8, rimLipHeight: 2, rimLipOverhang: 1,
      brandReference: 'Hario V60-03'},
  ),

  'kalita-dripper': lib(
    'Kalita Wave 185 Dripper', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    [
      [38, 0], [39.9, 6.6], [41.7, 13.2], [43.6, 19.8], [45.6, 26.4],
      [47.6, 33], [49.6, 39.6], [51.6, 46.2], [53.7, 52.8], [55.9, 59.4],
      [58, 66],
    ],
    { rimDiameter: 115, wallThickness: 3, interiorDepth: 55,
      footOuter: 38, footInner: 25, footHeight: 6 ,
      brandReference: 'Kalita Wave 185'},
  ),

  'pour-over-carafe': lib(
    'Pour-Over Carafe', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    [
      [44, 0], [44.9, 12.7], [45.9, 25.4], [46.8, 38.1], [47.8, 50.8],
      [48.8, 63.5], [49.8, 76.2], [50.8, 88.9], [51.9, 101.6], [52.9, 114.3],
      [54, 127],
    ],
    { rimDiameter: 108, wallThickness: 4.5, interiorDepth: 110,
      footOuter: 44, footInner: 39, footHeight: 3 },
  ),

  'tea-strainer': lib(
    'Tea Strainer / Infuser', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    [
      [38, 0], [38.6, 6.4], [39.1, 12.8], [39.7, 19.2], [40.3, 25.6],
      [40.9, 32], [41.5, 38.4], [42.1, 44.8], [42.7, 51.2], [43.4, 57.6],
      [44, 64],
    ],
    { rimDiameter: 89, wallThickness: 3.5, interiorDepth: 52,
      footOuter: 38, footInner: 34, footHeight: 3 },
  ),

  // ===== ACCESSORIES ========================================================

  'utensil-crock': lib(
    'Utensil Crock', 'accessory', 'Accessories', 'Kitchen Accessories',
    [
      [67, 0], [67.6, 17.1], [68.1, 34.2], [68.7, 51.3], [69.3, 68.4],
      [69.9, 85.5], [70.5, 102.6], [71.1, 119.7], [71.7, 136.8], [72.4, 153.9],
      [73, 171],
    ],
    { rimDiameter: 146, wallThickness: 6, interiorDepth: 155,
      footOuter: 67, footInner: 61, footHeight: 3 },
  ),

  'coaster': lib(
    'Coaster', 'accessory', 'Accessories', 'Kitchen Accessories',
    [
      [44, 0], [45.1, 0.8], [46.8, 2], [48.9, 3.8], [49.5, 4.9],
      [51, 6.5], [51, 10],
    ],
    { rimDiameter: 102, wallThickness: 3, interiorDepth: 5,
      floorThickness: 8, footOuter: 44, footInner: 40, footHeight: 2 },
  ),

  'trivet': lib(
    'Trivet / Pot Stand', 'accessory', 'Accessories', 'Kitchen Accessories',
    [
      [83, 0], [83.9, 1.5], [85.4, 3.8], [87.2, 7.2], [86.3, 9.3],
      [89, 12.4], [89, 19],
    ],
    { rimDiameter: 178, wallThickness: 5, interiorDepth: 8,
      floorThickness: 12, footOuter: 83, footInner: 76, footHeight: 3 },
  ),

  'teapot-warmer': lib(
    'Teapot Stand / Warmer', 'accessory', 'Accessories', 'Kitchen Accessories',
    [
      [64, 0], [65.1, 7.6], [66.3, 15.2], [67.4, 22.8], [68.6, 30.4],
      [69.8, 38], [71, 45.6], [72.2, 53.2], [73.5, 60.8], [74.7, 68.4],
      [76, 76],
    ],
    { rimDiameter: 152, wallThickness: 4, interiorDepth: 65,
      footOuter: 64, footInner: 57, footHeight: 3 },
  ),

  'soap-dish': lib(
    'Soap Dish', 'accessory', 'Accessories', 'Bathroom',
    [
      [44, 0], [46.4, 2.3], [50.4, 5.8], [55.2, 11], [58.2, 14.1],
      [60, 18.9], [60, 29],
    ],
    { rimDiameter: 121, wallThickness: 4, interiorDepth: 18,
      footOuter: 44, footInner: 40, footHeight: 3 },
  ),

  'soap-dispenser': lib(
    'Soap / Lotion Dispenser', 'accessory', 'Accessories', 'Bathroom',
    [
      [44, 0], [44, 17.8], [44, 35.6], [44, 53.4], [44, 71.2],
      [44, 89], [44, 106.8], [44, 124.6], [44, 142.4], [44, 160.2],
      [44, 178],
    ],
    { rimDiameter: 89, wallThickness: 4.5, interiorDepth: 160,
      footOuter: 44, footInner: 39, footHeight: 3 },
  ),

  'bath-tumbler': lib(
    'Tumbler / Toothbrush Holder', 'accessory', 'Accessories', 'Bathroom',
    [
      [35, 0], [35.3, 11.4], [35.5, 22.8], [35.8, 34.2], [36.1, 45.6],
      [36.4, 57], [36.7, 68.4], [37, 79.8], [37.3, 91.2], [37.7, 102.6],
      [38, 114],
    ],
    { rimDiameter: 76, wallThickness: 4, interiorDepth: 100,
      footOuter: 35, footInner: 31, footHeight: 3 },
  ),

  'cotton-jar': lib(
    'Cotton Jar / Q-Tip Holder', 'accessory', 'Accessories', 'Bathroom',
    [
      [44, 0], [44, 10.8], [44, 21.6], [44, 32.4], [44, 43.2],
      [44, 54], [44, 64.8], [44, 75.6], [44, 86.4], [44, 97.2],
      [44, 108],
    ],
    { rimDiameter: 89, wallThickness: 4, interiorDepth: 95,
      footOuter: 44, footInner: 39, footHeight: 3 },
  ),

  // ===== PET ================================================================

  'standard-pet-bowl': lib(
    'Standard Pet Bowl', 'pet', 'Pet', 'Pet Bowls',
    [
      [70, 0], [71.2, 6.9], [74.8, 13.8], [76.7, 20.7], [78.5, 27.6],
      [80.1, 34.5], [81.7, 41.5], [83.2, 48.4], [84.7, 55.3], [86.2, 62.2],
      [87.9, 69.1], [89.8, 76],
    ],
    { rimDiameter: 178, wallThickness: 6, interiorDepth: 58,
      floorThickness: 10, footOuter: 70, footInner: 63, footHeight: 4 },
  ),

  'elevated-pet-bowl': lib(
    'Elevated / Raised Pet Bowl', 'pet', 'Pet', 'Pet Bowls',
    [
      [57, 0], [58.2, 5.8], [61.8, 11.6], [63.7, 17.5], [65.5, 23.3],
      [67.1, 29.1], [68.7, 34.9], [70.2, 40.7], [71.7, 46.5], [73.2, 52.4],
      [74.9, 58.2], [76.8, 64],
    ],
    { rimDiameter: 152, wallThickness: 5.5, interiorDepth: 48,
      footOuter: 57, footInner: 51, footHeight: 10 },
  ),

  'cat-whisker-bowl': lib(
    'Cat Whisker-Friendly Bowl', 'pet', 'Pet', 'Pet Bowls',
    [
      [57, 0], [58, 4.6], [60.9, 9.3], [62.2, 13.9], [63.4, 18.5],
      [64.5, 23.2], [65.5, 27.8], [66.5, 32.5], [67.4, 37.1], [68.3, 41.7],
      [69.5, 46.4], [70.8, 51],
    ],
    { rimDiameter: 140, wallThickness: 5, interiorDepth: 38,
      footOuter: 57, footInner: 51, footHeight: 4 },
  ),

  // ===== FERMENTATION =======================================================

  'kombucha-jar': lib(
    'Kombucha Brewing Jar', 'fermentation', 'Fermentation', 'Fermentation & Brewing',
    [
      [95, 0], [96, 26], [97, 52], [97.5, 78], [97.5, 104],
      [97, 130], [96.5, 156], [96, 182], [95, 208], [93, 234],
      [90, 260],
    ],
    { rimDiameter: 180, wallThickness: 7, interiorDepth: 235,
      footOuter: 95, footInner: 88, footHeight: 4 },
  ),

  'tokkuri': lib(
    'Sake Bottle (Tokkuri)', 'fermentation', 'Fermentation', 'Fermentation & Brewing',
    [
      [38, 0], [38.1, 12.7], [38.6, 25.3], [39.2, 38], [40.1, 50.7],
      [41.2, 63.3], [42.4, 76], [43.7, 88.7], [41.4, 101.3], [37.9, 114],
      [33.8, 126.7], [28.8, 139.3], [19, 152],
    ],
    { rimDiameter: 38, wallThickness: 4, interiorDepth: 130,
      footOuter: 38, footInner: 34, footHeight: 4 },
  ),

  'vinegar-crock': lib(
    'Vinegar Crock / Mother Jar', 'fermentation', 'Fermentation', 'Fermentation & Brewing',
    [
      [82, 0], [83, 32], [84, 64], [85, 96], [85.5, 128],
      [86, 160], [86, 192], [85.5, 224], [84, 256], [81, 288],
      [76, 310], [72, 325],
    ],
    { rimDiameter: 145, wallThickness: 7, interiorDepth: 300,
      footOuter: 82, footInner: 75, footHeight: 4 },
  ),

  'ceramic-growler': lib(
    'Ceramic Growler / Jug', 'fermentation', 'Fermentation', 'Fermentation & Brewing',
    [
      [51, 0], [52.2, 21.2], [55.7, 42.3], [61.2, 63.5], [68, 84.7],
      [75.7, 105.8], [67.9, 127], [60.1, 148.2], [53.8, 169.3], [49.5, 190.5],
      [47.6, 211.7], [43.5, 232.8], [38, 254],
    ],
    { rimDiameter: 76, wallThickness: 6, interiorDepth: 225,
      footOuter: 51, footInner: 45, footHeight: 4 },
  ),

  // ===== LIGHTING ===========================================================

  'taper-holder': lib(
    'Taper Candle Holder', 'lighting', 'Lighting', 'Candle Holders',
    [
      [51, 0], [47, 8.9], [43, 17.8], [39, 26.7], [35.1, 35.6],
      [31.3, 44.5], [27.5, 53.4], [23.8, 62.3], [20.2, 71.2], [16.6, 80.1],
      [13, 89],
    ],
    { rimDiameter: 25, wallThickness: 4, interiorDepth: 25,
      footOuter: 51, footInner: 45, footHeight: 3 },
  ),

  'votive-holder': lib(
    'Votive / Tealight Holder', 'lighting', 'Lighting', 'Candle Holders',
    [
      [32, 0], [32.6, 6.4], [33.1, 12.8], [33.7, 19.2], [34.3, 25.6],
      [34.9, 32], [35.5, 38.4], [36.1, 44.8], [36.7, 51.2], [37.4, 57.6],
      [38, 64],
    ],
    { rimDiameter: 76, wallThickness: 4, interiorDepth: 52,
      footOuter: 32, footInner: 28, footHeight: 3 },
  ),

  'luminary': lib(
    'Luminary / Pierced Lantern', 'lighting', 'Lighting', 'Candle Holders',
    [
      [57, 0], [58.2, 19.1], [59.5, 38.2], [60.7, 57.3], [62, 76.4],
      [63.3, 95.5], [64.6, 114.6], [65.9, 133.7], [67.3, 152.8], [68.6, 171.9],
      [70, 191],
    ],
    { rimDiameter: 140, wallThickness: 5, interiorDepth: 172,
      footOuter: 57, footInner: 51, footHeight: 4 },
  ),

  'candle-vessel': lib(
    'Candle Vessel / Pour Container', 'lighting', 'Lighting', 'Candle Holders',
    [
      [44, 0], [44, 8.9], [44, 17.8], [44, 26.7], [44, 35.6],
      [44, 44.5], [44, 53.4], [44, 62.3], [44, 71.2], [44, 80.1],
      [44, 89],
    ],
    { rimDiameter: 89, wallThickness: 4, interiorDepth: 76,
      footOuter: 44, footInner: 39, footHeight: 3 },
  ),

  // ===== DECORATIVE =========================================================

  'wall-plaque': lib(
    'Wall Plaque / Medallion', 'decorative', 'Decorative', 'Decorative Objects',
    [
      [114, 0], [116, 2.6], [119.2, 6.4], [123.1, 12.2], [123.2, 15.6],
      [127, 20.8], [127, 32],
    ],
    { rimDiameter: 254, wallThickness: 5, interiorDepth: 10,
      floorThickness: 15, footOuter: 114, footInner: 108, footHeight: 3 },
  ),

  // ===== SMOKING ============================================================

  'ashtray': lib(
    'Ashtray', 'accessory', 'Smoking', 'Smoking Accessories',
    [
      [51, 0], [52.2, 3.5], [55.8, 6.9], [57.7, 10.4], [59.5, 13.8],
      [61.1, 17.3], [62.7, 20.7], [64.2, 24.2], [65.7, 27.6], [67.2, 31.1],
      [68.9, 34.5], [70.8, 38],
    ],
    { rimDiameter: 140, wallThickness: 5, interiorDepth: 25,
      floorThickness: 10, footOuter: 51, footInner: 45, footHeight: 3 },
  ),

  'stash-jar': lib(
    'Lidded Stash Jar', 'accessory', 'Smoking', 'Smoking Accessories',
    [
      [44, 0], [44, 10.2], [44, 20.4], [44, 30.6], [44, 40.8],
      [44, 51], [44, 61.2], [44, 71.4], [44, 81.6], [44, 91.8],
      [44, 102],
    ],
    { rimDiameter: 89, wallThickness: 4.5, interiorDepth: 85,
      footOuter: 44, footInner: 39, footHeight: 3 },
  ),

  'houseplant-ashtray': lib(
    'Houseplant Ashtray by Seth', 'accessory', 'Smoking', 'Smoking Accessories',
    [
      [38, 0], [38.7, 5.8], [41, 11.6], [42.3, 17.5], [43.5, 23.3],
      [44.7, 29.1], [45.8, 34.9], [46.9, 40.7], [47.9, 46.5], [49, 52.4],
      [50.3, 58.2], [51.8, 64],
    ],
    { rimDiameter: 102, wallThickness: 6, interiorDepth: 45,
      floorThickness: 10, footOuter: 38, footInner: 33, footHeight: 3 },
  ),

  // ===== SPITTOON ============================================================

  'spittoon': lib(
    'Spittoon', 'spittoon', 'Specialty', 'Spittoons',
    [
      [44, 0],       // base
      [70, 25],      // lower body swells out
      [76, 51],      // widest body
      [70, 76],      // upper body narrows
      [44, 102],     // waist / neck
      [51, 121],     // funnel begins
      [89, 146],     // wide funnel rim
    ],
    { rimDiameter: 178, wallThickness: 5, interiorDepth: 127,
      floorThickness: 10, footOuter: 44, footInner: 38, footHeight: 4 },
  ),

  // ===== SMALL FORMS ========================================================

  'egg-cup': lib(
    'Egg Cup', 'accessory', 'Small Forms', 'Small Forms',
    [
      [29, 0], [28.3, 6.4], [27.5, 12.8], [26.8, 19.2], [26.1, 25.6],
      [25.4, 32], [24.7, 38.4], [24, 44.8], [23.3, 51.2], [22.7, 57.6],
      [22, 64],
    ],
    { rimDiameter: 44, wallThickness: 3.5, interiorDepth: 30,
      footOuter: 29, footInner: 25, footHeight: 6 },
  ),

  'mortar': lib(
    'Mortar', 'bowl', 'Small Forms', 'Small Forms',
    [
      [44, 0], [45.5, 9.3], [50, 18.5], [52.6, 27.8], [55, 37.1],
      [57.3, 46.4], [59.5, 55.6], [61.7, 64.9], [63.8, 74.2], [65.9, 83.5],
      [68.3, 92.7], [70.8, 102],
    ],
    { rimDiameter: 140, wallThickness: 8, interiorDepth: 76,
      floorThickness: 15, footOuter: 44, footInner: 38, footHeight: 4 },
  ),

  'ring-holder': lib(
    'Ring Holder / Jewelry Cone', 'accessory', 'Small Forms', 'Small Forms',
    [
      [44, 0], [40.2, 10.2], [36.4, 20.4], [32.6, 30.6], [29, 40.8],
      [25.3, 51], [21.8, 61.2], [18.2, 71.4], [14.8, 81.6], [11.4, 91.8],
      [8, 102],
    ],
    { rimDiameter: 16, wallThickness: 3, interiorDepth: 10,
      footOuter: 44, footInner: 39, footHeight: 3 },
  ),

  // ===== GARDEN =============================================================

  'birdbath-bowl': lib(
    'Birdbath Bowl', 'garden', 'Garden', 'Garden Accessories',
    [
      [89, 0], [99.2, 5.2], [126.7, 10.4], [140.1, 15.5], [151.6, 20.7],
      [162.1, 25.9], [172.1, 31.1], [181.6, 36.3], [190.6, 41.5], [199.4, 46.6],
      [208.1, 51.8], [216.8, 57],
    ],
    { rimDiameter: 432, wallThickness: 7, interiorDepth: 40,
      footOuter: 89, footInner: 80, footHeight: 5 },
  ),

  'garden-lantern': lib(
    'Garden Lantern / Torch', 'garden', 'Garden', 'Garden Accessories',
    [
      [70, 0], [71.2, 22.9], [72.5, 45.8], [73.7, 68.7], [75, 91.6],
      [76.3, 114.5], [77.6, 137.4], [78.9, 160.3], [80.3, 183.2], [81.6, 206.1],
      [83, 229],
    ],
    { rimDiameter: 165, wallThickness: 5.5, interiorDepth: 210,
      footOuter: 70, footInner: 63, footHeight: 4 },
  ),
};
