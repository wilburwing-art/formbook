// ---------------------------------------------------------------------------
// Formbook — Extended profile library: ~113 profiles from ceramics reference
// All dimensions in mm, using midpoint of PDF dimension ranges.
// ---------------------------------------------------------------------------

import type { ProfileData } from './profiles';
import {
  cylinder,
  tapered,
  barrel,
  tulip,
  bowl,
  plate,
  bottle,
  coupe,
  softBase,
} from './profile-generators';

// Helper: inches to mm
const IN = 25.4;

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
  },
): ProfileData {
  const wt = opts.wallThickness ?? 5;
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
      outerRadius: opts.footOuter ?? opts.rimDiameter * 0.18,
      innerRadius: opts.footInner ?? opts.rimDiameter * 0.15,
      height: opts.footHeight ?? 3,
    },
    rimLip: {
      height: opts.rimLipHeight ?? 2,
      overhang: opts.rimLipOverhang ?? 1,
    },
    outer,
  };
}

export const LIBRARY_PROFILES: Record<string, ProfileData> = {
  // ===== DRINKING VESSELS / COFFEE MUGS =====================================

  'classic-cylinder-mug': lib(
    'Classic Cylinder Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    softBase(cylinder(4 * IN, 3.25 * IN / 2, 3.25 * IN / 2)),
    { rimDiameter: 3.25 * IN, wallThickness: 5.5, interiorDepth: 3.5 * IN },
  ),

  'tapered-conical-mug': lib(
    'Tapered / Conical Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    softBase(tapered(4 * IN, 3.75 * IN / 2, 2.75 * IN / 2)),
    { rimDiameter: 3.75 * IN, wallThickness: 5 },
  ),

  'barrel-rounded-mug': lib(
    'Barrel / Rounded Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    barrel(4.5 * IN, 3.25 * IN / 2, 3.25 * IN / 2, 4 * IN / 2, 0.45),
    { rimDiameter: 3.25 * IN, wallThickness: 5 },
  ),

  'tulip-mug': lib(
    'Tulip Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    tulip(3.5 * IN, 3.25 * IN / 2, 2.75 * IN / 2, 0.6, 2.75 * IN / 2),
    { rimDiameter: 3.25 * IN, wallThickness: 4.5 },
  ),

  'wide-shallow-mug': lib(
    'Wide & Shallow Mug', 'mug', 'Drinking Vessels', 'Coffee Mugs',
    bowl(2.25 * IN, 4.5 * IN / 2, 2.75 * IN / 2, 0.5),
    { rimDiameter: 4.5 * IN, wallThickness: 5 },
  ),

  'demitasse': lib(
    'Demitasse / Espresso Cup', 'cup', 'Drinking Vessels', 'Coffee Mugs',
    softBase(cylinder(2.25 * IN, 2.25 * IN / 2, 1.75 * IN / 2)),
    { rimDiameter: 2.25 * IN, wallThickness: 4, interiorDepth: 1.75 * IN },
  ),

  // ===== DRINKING VESSELS / TEA CUPS ========================================

  'english-teacup': lib(
    'English Teacup', 'cup', 'Drinking Vessels', 'Tea Cups',
    bowl(2.75 * IN, 3.75 * IN / 2, 2.25 * IN / 2, 0.6),
    { rimDiameter: 3.75 * IN, wallThickness: 4 },
  ),

  'gaiwan': lib(
    'Gaiwan', 'cup', 'Drinking Vessels', 'Tea Cups',
    bowl(3.25 * IN, 3.25 * IN / 2, 1.75 * IN / 2, 0.5),
    { rimDiameter: 3.25 * IN, wallThickness: 3.5 },
  ),

  'yunomi': lib(
    'Yunomi', 'cup', 'Drinking Vessels', 'Tea Cups',
    softBase(tapered(3.5 * IN, 2.75 * IN / 2, 2.25 * IN / 2)),
    { rimDiameter: 2.75 * IN, wallThickness: 4, footHeight: 5 },
  ),

  'chawan': lib(
    'Chawan (Matcha Bowl)', 'cup', 'Drinking Vessels', 'Tea Cups',
    bowl(3.5 * IN, 4.5 * IN / 2, 2.25 * IN / 2, 0.5),
    { rimDiameter: 4.5 * IN, wallThickness: 5, footHeight: 8 },
  ),

  'tulip-teacup': lib(
    'Tulip Teacup', 'cup', 'Drinking Vessels', 'Tea Cups',
    tulip(2.75 * IN, 3.25 * IN / 2, 2.75 * IN / 2, 0.6, 2.25 * IN / 2),
    { rimDiameter: 3.25 * IN, wallThickness: 3.5 },
  ),

  'tasting-cup': lib(
    'Tasting Cup (Pinming)', 'cup', 'Drinking Vessels', 'Tea Cups',
    softBase(cylinder(1.75 * IN, 1.75 * IN / 2, 1.25 * IN / 2)),
    { rimDiameter: 1.75 * IN, wallThickness: 3, interiorDepth: 1.25 * IN },
  ),

  'moroccan-glass': lib(
    'Moroccan / Turkish Glass', 'cup', 'Drinking Vessels', 'Tea Cups',
    barrel(3.25 * IN, 2.25 * IN / 2, 1.75 * IN / 2, 2.5 * IN / 2, 0.5),
    { rimDiameter: 2.25 * IN, wallThickness: 3.5 },
  ),

  // ===== DRINKING VESSELS / CUPS & TUMBLERS =================================

  'tumbler-cup': lib(
    'Tumbler', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    softBase(tapered(4.75 * IN, 3.25 * IN / 2, 2.75 * IN / 2)),
    { rimDiameter: 3.25 * IN, wallThickness: 5 },
  ),

  'wine-goblet': lib(
    'Wine Cup / Goblet', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    bowl(5 * IN, 3.25 * IN / 2, 2.75 * IN / 2, 0.4),
    { rimDiameter: 3.25 * IN, wallThickness: 4, footHeight: 5 },
  ),

  'whiskey-rocks': lib(
    'Whiskey / Rocks Cup', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    softBase(cylinder(3.25 * IN, 3.25 * IN / 2, 2.75 * IN / 2)),
    { rimDiameter: 3.25 * IN, wallThickness: 6, floorThickness: 12 },
  ),

  'sipper-travel': lib(
    'Sipper / Travel Cup', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    softBase(cylinder(6 * IN, 3.25 * IN / 2, 2.75 * IN / 2)),
    { rimDiameter: 3.25 * IN, wallThickness: 5 },
  ),

  'yeti-rambler-14': lib(
    'YETI Rambler 14 oz Stackable Mug', 'mug', 'Drinking Vessels', 'Cups & Tumblers',
    [
      [44, 0], [45, 5], [47, 12], [49, 22], [50, 32],
      [50.5, 45], [51, 58], [51, 70], [51, 82], [51, 89],
    ],
    { rimDiameter: 102, wallThickness: 8, interiorDepth: 89, floorThickness: 7,
      footOuter: 44, footInner: 39, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0 },
  ),

  'yeti-rambler-20': lib(
    'YETI Rambler 20 oz Tumbler', 'tumbler', 'Drinking Vessels', 'Cups & Tumblers',
    [
      [35, 0], [35.5, 8], [36.5, 20], [37.5, 35], [38.5, 50],
      [39.5, 65], [40.5, 80], [41, 95], [41.5, 110], [42, 125],
      [43, 140], [43.5, 155], [44, 165], [44.5, 175],
    ],
    { rimDiameter: 89, wallThickness: 8, interiorDepth: 160, floorThickness: 7,
      footOuter: 35, footInner: 30, footHeight: 2, rimLipHeight: 3, rimLipOverhang: 0 },
  ),

  'sake-cup': lib(
    'Sake Cup (Ochoko)', 'cup', 'Drinking Vessels', 'Cups & Tumblers',
    bowl(2 * IN, 2.25 * IN / 2, 1.75 * IN / 2, 0.4),
    { rimDiameter: 2.25 * IN, wallThickness: 3 },
  ),

  'mezcal-copita': lib(
    'Mezcal Copita / Jicara', 'cup', 'Drinking Vessels', 'Cups & Tumblers',
    bowl(2 * IN, 3 * IN / 2, 1.25 * IN / 2, 0.6),
    { rimDiameter: 3 * IN, wallThickness: 3.5 },
  ),

  'handleless-latte': lib(
    'Handleless Latte Cup', 'cup', 'Drinking Vessels', 'Cups & Tumblers',
    bowl(3 * IN, 3.25 * IN / 2, 2.25 * IN / 2, 0.4),
    { rimDiameter: 3.25 * IN, wallThickness: 5.5 },
  ),

  // ===== BOWLS / EVERYDAY BOWLS =============================================

  'cereal-breakfast': lib(
    'Cereal / Breakfast Bowl', 'bowl', 'Bowls', 'Everyday Bowls',
    bowl(2.75 * IN, 6 * IN / 2, 3.25 * IN / 2, 0.5),
    { rimDiameter: 6 * IN, wallThickness: 5.5 },
  ),

  'western-soup': lib(
    'Western Soup Bowl', 'bowl', 'Bowls', 'Everyday Bowls',
    bowl(2.5 * IN, 7 * IN / 2, 3.5 * IN / 2, 0.4),
    { rimDiameter: 7 * IN, wallThickness: 5, rimLipOverhang: 3 },
  ),

  'pasta-bowl': lib(
    'Pasta Bowl', 'bowl', 'Bowls', 'Everyday Bowls',
    plate(2.5 * IN, 9 * IN / 2, 4.5 * IN / 2, 20),
    { rimDiameter: 9 * IN, wallThickness: 5, rimLipOverhang: 3 },
  ),

  'rice-bowl': lib(
    'Rice Bowl', 'bowl', 'Bowls', 'Everyday Bowls',
    bowl(2.25 * IN, 4.5 * IN / 2, 2.25 * IN / 2, 0.5),
    { rimDiameter: 4.5 * IN, wallThickness: 4, footHeight: 6 },
  ),

  'dipping-sauce': lib(
    'Dipping / Sauce Dish', 'bowl', 'Bowls', 'Everyday Bowls',
    bowl(1.125 * IN, 3.25 * IN / 2, 2 * IN / 2, 0.4),
    { rimDiameter: 3.25 * IN, wallThickness: 3.5 },
  ),

  // ===== BOWLS / ASIAN NOODLE & SOUP ========================================

  'ramen-bowl-lg': lib(
    'Ramen Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    bowl(4 * IN, 9 * IN / 2, 3.75 * IN / 2, 0.5),
    { rimDiameter: 9 * IN, wallThickness: 6 },
  ),

  'pho-bowl': lib(
    'Pho Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    bowl(3.5 * IN, 8 * IN / 2, 3.25 * IN / 2, 0.5),
    { rimDiameter: 8 * IN, wallThickness: 6 },
  ),

  'donburi-bowl': lib(
    'Donburi Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    bowl(3.5 * IN, 6.75 * IN / 2, 3.25 * IN / 2, 0.3),
    { rimDiameter: 6.75 * IN, wallThickness: 5.5 },
  ),

  'laksa-curry': lib(
    'Laksa / Curry Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    bowl(4 * IN, 7.75 * IN / 2, 3.25 * IN / 2, 0.35),
    { rimDiameter: 7.75 * IN, wallThickness: 5.5 },
  ),

  'congee-bowl': lib(
    'Congee / Jook Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    bowl(3 * IN, 6.5 * IN / 2, 3.25 * IN / 2, 0.55),
    { rimDiameter: 6.5 * IN, wallThickness: 5 },
  ),

  'udon-soba': lib(
    'Udon / Soba Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    bowl(3.5 * IN, 7.75 * IN / 2, 3.75 * IN / 2, 0.45),
    { rimDiameter: 7.75 * IN, wallThickness: 5.5 },
  ),

  'wonton-soup': lib(
    'Wonton / Small Soup Bowl', 'bowl', 'Bowls', 'Asian Noodle & Soup',
    bowl(2.5 * IN, 5.25 * IN / 2, 2.75 * IN / 2, 0.45),
    { rimDiameter: 5.25 * IN, wallThickness: 5 },
  ),

  // ===== BOWLS / SERVING BOWLS ==============================================

  'shallow-serving': lib(
    'Shallow Serving Bowl', 'serving', 'Bowls', 'Serving Bowls',
    bowl(2.5 * IN, 11.5 * IN / 2, 7 * IN / 2, 0.5),
    { rimDiameter: 11.5 * IN, wallThickness: 6 },
  ),

  'deep-round-serving': lib(
    'Deep Round Serving Bowl', 'serving', 'Bowls', 'Serving Bowls',
    bowl(5 * IN, 10.5 * IN / 2, 5.5 * IN / 2, 0.45),
    { rimDiameter: 10.5 * IN, wallThickness: 7 },
  ),

  'footed-pedestal-bowl': lib(
    'Footed / Pedestal Bowl', 'serving', 'Bowls', 'Serving Bowls',
    bowl(5 * IN, 9.5 * IN / 2, 5 * IN / 2, 0.5),
    { rimDiameter: 9.5 * IN, wallThickness: 6, footHeight: 6 },
  ),

  'tureen': lib(
    'Tureen', 'serving', 'Bowls', 'Serving Bowls',
    barrel(8 * IN, 10.5 * IN / 2, 6 * IN / 2, 11 * IN / 2, 0.5),
    { rimDiameter: 10.5 * IN, wallThickness: 7 },
  ),

  'punch-centerpiece': lib(
    'Punch / Centerpiece Bowl', 'serving', 'Bowls', 'Serving Bowls',
    bowl(7 * IN, 14 * IN / 2, 7 * IN / 2, 0.5),
    { rimDiameter: 14 * IN, wallThickness: 7 },
  ),

  'family-sharing': lib(
    'Family Sharing Bowl', 'serving', 'Bowls', 'Serving Bowls',
    bowl(3.75 * IN, 10.5 * IN / 2, 6 * IN / 2, 0.5),
    { rimDiameter: 10.5 * IN, wallThickness: 6 },
  ),

  // ===== BOWLS / MIXING & PREP ==============================================

  'mixing-bowl': lib(
    'Ceramic Mixing Bowl', 'serving', 'Bowls', 'Mixing & Prep',
    bowl(5 * IN, 10.5 * IN / 2, 6 * IN / 2, 0.5),
    { rimDiameter: 10.5 * IN, wallThickness: 7 },
  ),

  'batter-pouring': lib(
    'Batter / Pouring Bowl', 'serving', 'Bowls', 'Mixing & Prep',
    bowl(4.25 * IN, 8 * IN / 2, 4.5 * IN / 2, 0.5),
    { rimDiameter: 8 * IN, wallThickness: 6 },
  ),

  'pinch-prep': lib(
    'Pinch / Prep Bowl', 'bowl', 'Bowls', 'Mixing & Prep',
    bowl(1.5 * IN, 3.25 * IN / 2, 2 * IN / 2, 0.5),
    { rimDiameter: 3.25 * IN, wallThickness: 3.5, floorThickness: 5 },
  ),

  'tossing-salad': lib(
    'Tossing / Salad Prep Bowl', 'serving', 'Bowls', 'Mixing & Prep',
    bowl(4.5 * IN, 12.5 * IN / 2, 7 * IN / 2, 0.5),
    { rimDiameter: 12.5 * IN, wallThickness: 7 },
  ),

  // ===== FLAT FORMS / PLATES ================================================

  'dinner-plate-std': lib(
    'Dinner Plate', 'plate', 'Flat Forms', 'Plates',
    plate(1.125 * IN, 10.5 * IN / 2, 4.5 * IN / 2, 1.25 * IN),
    { rimDiameter: 10.5 * IN, wallThickness: 5, rimLipOverhang: 3 },
  ),

  'salad-dessert-plate': lib(
    'Salad / Dessert Plate', 'plate', 'Flat Forms', 'Plates',
    plate(0.875 * IN, 8.25 * IN / 2, 3.75 * IN / 2, 1 * IN),
    { rimDiameter: 8.25 * IN, wallThickness: 4.5 },
  ),

  'bread-appetizer': lib(
    'Bread / Appetizer Plate', 'plate', 'Flat Forms', 'Plates',
    plate(0.625 * IN, 6.5 * IN / 2, 3 * IN / 2, 0.75 * IN),
    { rimDiameter: 6.5 * IN, wallThickness: 4 },
  ),

  'charger-underplate': lib(
    'Charger / Underplate', 'plate', 'Flat Forms', 'Plates',
    plate(0.625 * IN, 13 * IN / 2, 5 * IN / 2, 2 * IN),
    { rimDiameter: 13 * IN, wallThickness: 5 },
  ),

  'coupe-plate': lib(
    'Coupe Plate', 'plate', 'Flat Forms', 'Plates',
    coupe(1 * IN, 9.5 * IN / 2, 4 * IN / 2),
    { rimDiameter: 9.5 * IN, wallThickness: 4.5 },
  ),

  'flat-pizza-plate': lib(
    'Flat / Pizza Plate', 'plate', 'Flat Forms', 'Plates',
    plate(0.375 * IN, 11.5 * IN / 2, 5 * IN / 2, 0),
    { rimDiameter: 11.5 * IN, wallThickness: 5, floorThickness: 10 },
  ),

  // ===== FLAT FORMS / PLATTERS & TRAYS ======================================

  'round-platter': lib(
    'Round Platter', 'plate', 'Flat Forms', 'Platters & Trays',
    plate(1.125 * IN, 14 * IN / 2, 6 * IN / 2, 1 * IN),
    { rimDiameter: 14 * IN, wallThickness: 6 },
  ),

  'cake-stand': lib(
    'Pedestal Cake Stand', 'plate', 'Flat Forms', 'Platters & Trays',
    plate(0.75 * IN, 12 * IN / 2, 5 * IN / 2, 0.5 * IN),
    { rimDiameter: 12 * IN, wallThickness: 5, footHeight: 8 },
  ),

  'spoon-rest': lib(
    'Spoon Rest / Catchall', 'plate', 'Flat Forms', 'Platters & Trays',
    coupe(0.75 * IN, 5 * IN / 2, 2 * IN / 2),
    { rimDiameter: 5 * IN, wallThickness: 4 },
  ),

  // ===== BAKEWARE ===========================================================

  'ramekin': lib(
    'Ramekin', 'bowl', 'Bakeware', 'Bakeware',
    softBase(cylinder(2 * IN, 3.5 * IN / 2, 3 * IN / 2)),
    { rimDiameter: 3.5 * IN, wallThickness: 5.5, floorThickness: 8 },
  ),

  'souffle-dish': lib(
    'Souffle Dish', 'bowl', 'Bakeware', 'Bakeware',
    softBase(cylinder(4.25 * IN, 7 * IN / 2, 6.25 * IN / 2)),
    { rimDiameter: 7 * IN, wallThickness: 6 },
  ),

  'cocotte': lib(
    'Round Cocotte / Dutch Oven', 'bowl', 'Bakeware', 'Bakeware',
    barrel(5 * IN, 10 * IN / 2, 8.5 * IN / 2, 10.5 * IN / 2, 0.5),
    { rimDiameter: 10 * IN, wallThickness: 7 },
  ),

  'pie-dish': lib(
    'Pie Dish', 'plate', 'Bakeware', 'Bakeware',
    plate(1.75 * IN, 9.5 * IN / 2, 7.5 * IN / 2, 0.5 * IN),
    { rimDiameter: 9.5 * IN, wallThickness: 5 },
  ),

  'tart-quiche': lib(
    'Tart / Quiche Dish', 'plate', 'Bakeware', 'Bakeware',
    plate(1.25 * IN, 10 * IN / 2, 9.5 * IN / 2, 0),
    { rimDiameter: 10 * IN, wallThickness: 4.5 },
  ),

  'bean-pot': lib(
    'Baking Crock / Bean Pot', 'mug', 'Bakeware', 'Bakeware',
    barrel(6.5 * IN, 6 * IN / 2, 5 * IN / 2, 8 * IN / 2, 0.5),
    { rimDiameter: 6 * IN, wallThickness: 7 },
  ),

  // ===== STORAGE ============================================================

  'kitchen-canister': lib(
    'Kitchen Canister', 'mug', 'Storage', 'Jars & Canisters',
    cylinder(6.5 * IN, 5 * IN / 2, 5 * IN / 2),
    { rimDiameter: 5 * IN, wallThickness: 5.5 },
  ),

  'cookie-jar': lib(
    'Cookie Jar', 'mug', 'Storage', 'Jars & Canisters',
    barrel(10 * IN, 6 * IN / 2, 5 * IN / 2, 8 * IN / 2, 0.45),
    { rimDiameter: 6 * IN, wallThickness: 6 },
  ),

  'butter-crock': lib(
    'Butter Crock / Keeper', 'mug', 'Storage', 'Jars & Canisters',
    cylinder(3.5 * IN, 3.75 * IN / 2, 3.75 * IN / 2),
    { rimDiameter: 3.75 * IN, wallThickness: 5 },
  ),

  'salt-cellar': lib(
    'Salt Cellar / Salt Pig', 'bowl', 'Storage', 'Jars & Canisters',
    bowl(3.5 * IN, 3.5 * IN / 2, 2.5 * IN / 2, 0.4),
    { rimDiameter: 3.5 * IN, wallThickness: 5 },
  ),

  'honey-pot': lib(
    'Honey Pot', 'mug', 'Storage', 'Jars & Canisters',
    barrel(4.25 * IN, 3.5 * IN / 2, 3.5 * IN / 2, 4.5 * IN / 2, 0.5),
    { rimDiameter: 3.5 * IN, wallThickness: 5 },
  ),

  'garlic-keeper': lib(
    'Garlic Keeper', 'mug', 'Storage', 'Jars & Canisters',
    barrel(4.75 * IN, 4.5 * IN / 2, 4 * IN / 2, 5 * IN / 2, 0.5),
    { rimDiameter: 4.5 * IN, wallThickness: 5.5 },
  ),

  // ===== VASES ==============================================================

  'bud-vase': lib(
    'Bud Vase', 'vase', 'Vases', 'Vases',
    bottle(6.5 * IN, 1.5 * IN / 2, 2.5 * IN / 2, 0.6, 2.5 * IN / 2),
    { rimDiameter: 1.5 * IN, wallThickness: 4 },
  ),

  'cylinder-vase': lib(
    'Cylinder Vase', 'vase', 'Vases', 'Vases',
    cylinder(11 * IN, 5 * IN / 2, 5 * IN / 2),
    { rimDiameter: 5 * IN, wallThickness: 5 },
  ),

  'bottle-neck-vase': lib(
    'Bottle / Neck Vase', 'vase', 'Vases', 'Vases',
    bottle(13 * IN, 2.25 * IN / 2, 7.5 * IN / 2, 0.55, 5 * IN / 2),
    { rimDiameter: 2.25 * IN, wallThickness: 5.5 },
  ),

  'urn-amphora': lib(
    'Urn / Amphora Vase', 'vase', 'Vases', 'Vases',
    barrel(16 * IN, 5.5 * IN / 2, 4 * IN / 2, 10 * IN / 2, 0.45),
    { rimDiameter: 5.5 * IN, wallThickness: 6 },
  ),

  'wide-mouth-vase': lib(
    'Wide-Mouth Arrangement Vase', 'vase', 'Vases', 'Vases',
    tapered(8 * IN, 6.5 * IN / 2, 5 * IN / 2),
    { rimDiameter: 6.5 * IN, wallThickness: 5.5 },
  ),

  'trumpet-flared-vase': lib(
    'Trumpet / Flared Vase', 'vase', 'Vases', 'Vases',
    bottle(13 * IN, 8 * IN / 2, 6 * IN / 2, 0.4, 3.5 * IN / 2),
    { rimDiameter: 8 * IN, wallThickness: 5 },
  ),

  'ikebana-vessel': lib(
    'Ikebana / Low Vessel', 'vase', 'Vases', 'Vases',
    bowl(3 * IN, 9 * IN / 2, 6 * IN / 2, 0.5),
    { rimDiameter: 9 * IN, wallThickness: 5 },
  ),

  // ===== PITCHERS ===========================================================

  'water-pitcher': lib(
    'Water Pitcher', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    tapered(9.5 * IN, 5 * IN / 2, 4.5 * IN / 2),
    { rimDiameter: 5 * IN, wallThickness: 6 },
  ),

  'cream-pitcher': lib(
    'Cream Pitcher / Creamer', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    tapered(4 * IN, 3 * IN / 2, 2.5 * IN / 2),
    { rimDiameter: 3 * IN, wallThickness: 4 },
  ),

  'gravy-boat': lib(
    'Gravy Boat / Sauciere', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    bowl(4 * IN, 4 * IN / 2, 3.5 * IN / 2, 0.4),
    { rimDiameter: 4 * IN, wallThickness: 5 },
  ),

  'stoneware-jug': lib(
    'Stoneware Jug', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    barrel(10 * IN, 4 * IN / 2, 4 * IN / 2, 7 * IN / 2, 0.45),
    { rimDiameter: 4 * IN, wallThickness: 6 },
  ),

  'oil-vinegar-cruet': lib(
    'Oil / Vinegar Cruet', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    bottle(6 * IN, 0.75 * IN / 2, 3.5 * IN / 2, 0.55, 3 * IN / 2),
    { rimDiameter: 0.75 * IN, wallThickness: 4 },
  ),

  'syrup-pitcher': lib(
    'Syrup Pitcher / Small Pourer', 'pitcher', 'Pitchers', 'Pitchers & Pourers',
    tapered(4.25 * IN, 2.5 * IN / 2, 2.25 * IN / 2),
    { rimDiameter: 2.5 * IN, wallThickness: 4 },
  ),

  // ===== PLANTERS ===========================================================

  'standard-tapered-pot': lib(
    'Standard Tapered Pot', 'planter', 'Planters', 'Planters',
    tapered(6.75 * IN, 8 * IN / 2, 5.5 * IN / 2),
    { rimDiameter: 8 * IN, wallThickness: 6 },
  ),

  'cylinder-planter': lib(
    'Cylinder Planter', 'planter', 'Planters', 'Planters',
    cylinder(7 * IN, 7 * IN / 2, 7 * IN / 2),
    { rimDiameter: 7 * IN, wallThickness: 6 },
  ),

  'hanging-planter': lib(
    'Hanging Planter', 'planter', 'Planters', 'Planters',
    bowl(4.5 * IN, 6 * IN / 2, 4 * IN / 2, 0.4),
    { rimDiameter: 6 * IN, wallThickness: 5 },
  ),

  'succulent-pot': lib(
    'Succulent / Shallow Pot', 'planter', 'Planters', 'Planters',
    coupe(2.5 * IN, 6 * IN / 2, 5 * IN / 2),
    { rimDiameter: 6 * IN, wallThickness: 5 },
  ),

  'orchid-pot': lib(
    'Orchid Pot', 'planter', 'Planters', 'Planters',
    cylinder(6 * IN, 5.5 * IN / 2, 4 * IN / 2),
    { rimDiameter: 5.5 * IN, wallThickness: 5 },
  ),

  'floor-planter': lib(
    'Floor Planter', 'planter', 'Planters', 'Planters',
    tapered(14 * IN, 14 * IN / 2, 11 * IN / 2),
    { rimDiameter: 14 * IN, wallThickness: 8 },
  ),

  // ===== BREWING ============================================================

  'v60-dripper': lib(
    'Conical Dripper (V60)', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    tapered(3.5 * IN, 4.5 * IN / 2, 1 * IN / 2),
    { rimDiameter: 4.5 * IN, wallThickness: 4 },
  ),

  'v60-ceramic-01': lib(
    'V60 Ceramic Coffee Dripper 01', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    tapered(64, 50, 18),
    { rimDiameter: 100, wallThickness: 5, interiorDepth: 58, floorThickness: 6,
      footOuter: 18, footInner: 14, footHeight: 2 },
  ),

  'hario-v60-03-plastic': lib(
    'Hario V60-03 Plastic Dripper', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    [
      [17.5, 0], [22, 12], [27.5, 25], [33.5, 38], [39.5, 50], [46, 62],
      [52, 73], [57.5, 84], [62.5, 93], [66, 101], [68.5, 108], [69.5, 111],
    ],
    { rimDiameter: 137, wallThickness: 3, interiorDepth: 75.6, floorThickness: 3,
      footOuter: 40, footInner: 17.5, footHeight: 8, rimLipHeight: 2, rimLipOverhang: 1 },
  ),

  'kalita-dripper': lib(
    'Flat-Bottom Dripper (Kalita)', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    tapered(3 * IN, 4.75 * IN / 2, 3 * IN / 2),
    { rimDiameter: 4.75 * IN, wallThickness: 4 },
  ),

  'pour-over-carafe': lib(
    'Pour-Over Carafe', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    tapered(5 * IN, 4.25 * IN / 2, 3.5 * IN / 2),
    { rimDiameter: 4.25 * IN, wallThickness: 4.5 },
  ),

  'tea-strainer': lib(
    'Tea Strainer / Infuser', 'brewing', 'Brewing', 'Coffee & Tea Brewing',
    cylinder(2.5 * IN, 3.5 * IN / 2, 3 * IN / 2),
    { rimDiameter: 3.5 * IN, wallThickness: 3.5 },
  ),

  // ===== ACCESSORIES ========================================================

  'utensil-crock': lib(
    'Utensil Crock', 'accessory', 'Accessories', 'Kitchen Accessories',
    cylinder(6.75 * IN, 5.75 * IN / 2, 5.25 * IN / 2),
    { rimDiameter: 5.75 * IN, wallThickness: 6 },
  ),

  'coaster': lib(
    'Coaster', 'accessory', 'Accessories', 'Kitchen Accessories',
    plate(0.375 * IN, 4 * IN / 2, 3.5 * IN / 2, 0),
    { rimDiameter: 4 * IN, wallThickness: 3 },
  ),

  'trivet': lib(
    'Trivet / Pot Stand', 'accessory', 'Accessories', 'Kitchen Accessories',
    plate(0.75 * IN, 7 * IN / 2, 6.5 * IN / 2, 0),
    { rimDiameter: 7 * IN, wallThickness: 5, floorThickness: 12 },
  ),

  'teapot-warmer': lib(
    'Teapot Stand / Warmer', 'accessory', 'Accessories', 'Kitchen Accessories',
    cylinder(3 * IN, 6 * IN / 2, 5 * IN / 2),
    { rimDiameter: 6 * IN, wallThickness: 4 },
  ),

  'soap-dish': lib(
    'Soap Dish', 'accessory', 'Accessories', 'Bathroom',
    plate(1.125 * IN, 4.75 * IN / 2, 3.5 * IN / 2, 0),
    { rimDiameter: 4.75 * IN, wallThickness: 4 },
  ),

  'soap-dispenser': lib(
    'Soap / Lotion Dispenser', 'accessory', 'Accessories', 'Bathroom',
    cylinder(7 * IN, 3.5 * IN / 2, 3.5 * IN / 2),
    { rimDiameter: 3.5 * IN, wallThickness: 4.5 },
  ),

  'bath-tumbler': lib(
    'Tumbler / Toothbrush Holder', 'accessory', 'Accessories', 'Bathroom',
    tapered(4.5 * IN, 3 * IN / 2, 2.75 * IN / 2),
    { rimDiameter: 3 * IN, wallThickness: 4 },
  ),

  'cotton-jar': lib(
    'Cotton Jar / Q-Tip Holder', 'accessory', 'Accessories', 'Bathroom',
    cylinder(4.25 * IN, 3.5 * IN / 2, 3.5 * IN / 2),
    { rimDiameter: 3.5 * IN, wallThickness: 4 },
  ),

  // ===== PET ================================================================

  'standard-pet-bowl': lib(
    'Standard Pet Bowl', 'pet', 'Pet', 'Pet Bowls',
    bowl(3 * IN, 7 * IN / 2, 5.5 * IN / 2, 0.4),
    { rimDiameter: 7 * IN, wallThickness: 6, floorThickness: 10 },
  ),

  'elevated-pet-bowl': lib(
    'Elevated / Raised Pet Bowl', 'pet', 'Pet', 'Pet Bowls',
    bowl(2.5 * IN, 6 * IN / 2, 4.5 * IN / 2, 0.4),
    { rimDiameter: 6 * IN, wallThickness: 5.5, footHeight: 8 },
  ),

  'cat-whisker-bowl': lib(
    'Cat Whisker-Friendly Bowl', 'pet', 'Pet', 'Pet Bowls',
    bowl(2 * IN, 5.5 * IN / 2, 4.5 * IN / 2, 0.6),
    { rimDiameter: 5.5 * IN, wallThickness: 5 },
  ),

  // ===== FERMENTATION =======================================================

  'kombucha-jar': lib(
    'Kombucha Brewing Jar', 'fermentation', 'Fermentation', 'Fermentation & Brewing',
    cylinder(12 * IN, 7 * IN / 2, 7 * IN / 2),
    { rimDiameter: 7 * IN, wallThickness: 7 },
  ),

  'tokkuri': lib(
    'Sake Bottle (Tokkuri)', 'fermentation', 'Fermentation', 'Fermentation & Brewing',
    bottle(6 * IN, 1.5 * IN / 2, 3.5 * IN / 2, 0.6, 3 * IN / 2),
    { rimDiameter: 1.5 * IN, wallThickness: 4 },
  ),

  'vinegar-crock': lib(
    'Vinegar Crock / Mother Jar', 'fermentation', 'Fermentation', 'Fermentation & Brewing',
    cylinder(12 * IN, 7 * IN / 2, 7 * IN / 2),
    { rimDiameter: 7 * IN, wallThickness: 7 },
  ),

  'ceramic-growler': lib(
    'Ceramic Growler / Jug', 'fermentation', 'Fermentation', 'Fermentation & Brewing',
    barrel(10 * IN, 3 * IN / 2, 4 * IN / 2, 6 * IN / 2, 0.45),
    { rimDiameter: 3 * IN, wallThickness: 6 },
  ),

  // ===== LIGHTING ===========================================================

  'taper-holder': lib(
    'Taper Candle Holder', 'lighting', 'Lighting', 'Candle Holders',
    tapered(3.5 * IN, 1 * IN / 2, 4 * IN / 2),
    { rimDiameter: 1 * IN, wallThickness: 4 },
  ),

  'votive-holder': lib(
    'Votive / Tealight Holder', 'lighting', 'Lighting', 'Candle Holders',
    cylinder(2.5 * IN, 3 * IN / 2, 2.5 * IN / 2),
    { rimDiameter: 3 * IN, wallThickness: 4 },
  ),

  'luminary': lib(
    'Luminary / Pierced Lantern', 'lighting', 'Lighting', 'Candle Holders',
    cylinder(7.5 * IN, 5.5 * IN / 2, 4.5 * IN / 2),
    { rimDiameter: 5.5 * IN, wallThickness: 5 },
  ),

  'candle-vessel': lib(
    'Candle Vessel / Pour Container', 'lighting', 'Lighting', 'Candle Holders',
    cylinder(3.5 * IN, 3.5 * IN / 2, 3.5 * IN / 2),
    { rimDiameter: 3.5 * IN, wallThickness: 4 },
  ),

  // ===== DECORATIVE =========================================================

  'wall-plaque': lib(
    'Wall Plaque / Medallion', 'decorative', 'Decorative', 'Decorative Objects',
    plate(1.25 * IN, 10 * IN / 2, 9 * IN / 2, 0),
    { rimDiameter: 10 * IN, wallThickness: 5, floorThickness: 15 },
  ),

  // ===== SMOKING ============================================================

  'ashtray': lib(
    'Ashtray', 'accessory', 'Smoking', 'Smoking Accessories',
    bowl(1.5 * IN, 5.5 * IN / 2, 4 * IN / 2, 0.4),
    { rimDiameter: 5.5 * IN, wallThickness: 5, floorThickness: 10 },
  ),

  'stash-jar': lib(
    'Lidded Stash Jar', 'accessory', 'Smoking', 'Smoking Accessories',
    cylinder(4 * IN, 3.5 * IN / 2, 3.5 * IN / 2),
    { rimDiameter: 3.5 * IN, wallThickness: 4.5 },
  ),

  'houseplant-ashtray': lib(
    'Houseplant Ashtray by Seth', 'accessory', 'Smoking', 'Smoking Accessories',
    bowl(2.5 * IN, 4 * IN / 2, 3 * IN / 2, 0.3),
    { rimDiameter: 4 * IN, wallThickness: 6, floorThickness: 10 },
  ),

  // ===== SPITTOON ============================================================

  'spittoon': lib(
    'Spittoon', 'spittoon', 'Specialty', 'Spittoons',
    [
      [3.5 * IN / 2, 0],            // base
      [5.5 * IN / 2, 1 * IN],       // lower body swells out
      [6 * IN / 2, 2 * IN],         // widest body
      [5.5 * IN / 2, 3 * IN],       // upper body narrows
      [3.5 * IN / 2, 4 * IN],       // waist / neck
      [4 * IN / 2, 4.75 * IN],      // funnel begins
      [7 * IN / 2, 5.75 * IN],      // wide funnel rim
    ],
    { rimDiameter: 7 * IN, wallThickness: 5, interiorDepth: 5 * IN, floorThickness: 10 },
  ),

  // ===== SMALL FORMS ========================================================

  'egg-cup': lib(
    'Egg Cup', 'accessory', 'Small Forms', 'Small Forms',
    tapered(2.5 * IN, 1.75 * IN / 2, 2.25 * IN / 2),
    { rimDiameter: 1.75 * IN, wallThickness: 3.5, footHeight: 6 },
  ),

  'mortar': lib(
    'Mortar', 'bowl', 'Small Forms', 'Small Forms',
    bowl(4 * IN, 5.5 * IN / 2, 3.5 * IN / 2, 0.3),
    { rimDiameter: 5.5 * IN, wallThickness: 8, floorThickness: 15 },
  ),

  'ring-holder': lib(
    'Ring Holder / Jewelry Cone', 'accessory', 'Small Forms', 'Small Forms',
    tapered(4 * IN, 0.625 * IN / 2, 3.5 * IN / 2),
    { rimDiameter: 0.625 * IN, wallThickness: 3 },
  ),

  // ===== GARDEN =============================================================

  'birdbath-bowl': lib(
    'Birdbath Bowl', 'garden', 'Garden', 'Garden Accessories',
    bowl(2.25 * IN, 17 * IN / 2, 7 * IN / 2, 0.6),
    { rimDiameter: 17 * IN, wallThickness: 7 },
  ),

  'garden-lantern': lib(
    'Garden Lantern / Torch', 'garden', 'Garden', 'Garden Accessories',
    cylinder(9 * IN, 6.5 * IN / 2, 5.5 * IN / 2),
    { rimDiameter: 6.5 * IN, wallThickness: 5.5 },
  ),
};
