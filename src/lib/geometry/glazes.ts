// ---------------------------------------------------------------------------
// Formbook — Glaze reference library
// ---------------------------------------------------------------------------

export type GlazeCategory =
  | 'amaco-potters-choice'
  | 'amaco-celadon'
  | 'amaco-satin-matte'
  | 'amaco-shino'
  | 'amaco-teachers-palette'
  | 'mayco-stoneware'
  | 'coyote'
  | 'laguna'
  | 'clayscapes'
  | 'spectrum'
  | 'custom-recipe';

export interface GlazeData {
  /** Display name. */
  name: string;
  /** Brand or manufacturer. */
  brand: string;
  /** Series or product line (e.g. "Potter's Choice"). */
  series?: string;
  /** Product code (e.g. "PC-20"). */
  code?: string;
  /** Firing range as cone string. */
  cone: string;
  /** Atmosphere: oxidation, reduction, or both. */
  atmosphere: string;
  /** Surface finish description. */
  surface: string;
  /** Color description. */
  color: string;
  /** Application notes. */
  application?: string;
  /** Food safety status. */
  foodSafe?: string;
  /** Layering notes. */
  layering?: string;
  /** Studio notes and tips. */
  studioNotes?: string;
  /** Category for grouping in the UI. */
  category: GlazeCategory;
  /** Whether this is a custom recipe (no commercial source). */
  isRecipe?: boolean;
  /** Recipe source URL or book reference. */
  recipeSource?: string;
}

// ---- Category display labels -----------------------------------------------

export const GLAZE_CATEGORY_LABELS: Record<GlazeCategory, string> = {
  'amaco-potters-choice': 'AMACO Potter\'s Choice',
  'amaco-celadon': 'AMACO Celadon',
  'amaco-satin-matte': 'AMACO Satin Matte',
  'amaco-shino': 'AMACO Shino',
  'amaco-teachers-palette': 'AMACO Teacher\'s Palette',
  'mayco-stoneware': 'Mayco Stoneware',
  'coyote': 'Coyote',
  'laguna': 'Laguna',
  'clayscapes': 'Clayscapes',
  'spectrum': 'Spectrum',
  'custom-recipe': 'Custom Recipes',
};

// ---- AMACO Potter's Choice (Cone 5-6 oxidation) ---------------------------

const AMACO_PC: Record<string, GlazeData> = {
  'pc-20': {
    name: 'Blue Rutile',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-20',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, fluid, variegated',
    color: 'Flowing blue where thick; breaks brown and amber where thin',
    application: 'Brush 3 thick coats. Leave room at the foot for glaze movement. Very fluid.',
    foodSafe: 'Yes',
    layering: 'Top-tier layering glaze. Pairs with all PC, Celadon, and Shino glazes.',
    studioNotes: 'A top seller. The rutile creates crystalline blue effects. Protect kiln shelves.',
    category: 'amaco-potters-choice',
  },
  'pc-25': {
    name: 'Textured Turquoise',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-25',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, variegated turquoise',
    color: 'Green-beige where thin, beautiful aqua where thick',
    application: 'Brush 3\u20134 coats. Fluid glaze; use stilts or shelf protection.',
    foodSafe: 'Yes',
    layering: 'Combines well with PC-17 Honey Flux, PC-20 Blue Rutile, PC-31 Oatmeal.',
    studioNotes: 'Great for textured ware. Green-to-aqua shift with thickness gives natural variation.',
    category: 'amaco-potters-choice',
  },
  'pc-27': {
    name: 'Tourmaline',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-27',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, opaque, smooth',
    color: 'Intense, opaque blue-green',
    application: 'Brush 3 coats. Apply evenly for consistent color.',
    foodSafe: 'Yes',
    layering: 'Reliable partner for layering experiments.',
    studioNotes: 'One of the more stable/predictable PC colors.',
    category: 'amaco-potters-choice',
  },
  'pc-28': {
    name: 'Frosted Turquoise',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-28',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Satin, smooth with visual crackle pattern',
    color: 'Opaque gray-blue with smooth satiny surface',
    application: 'Heavy application for color-breaking effect. 3 thick coats minimum.',
    foodSafe: 'Yes',
    layering: 'Susceptible to variation from iron fuming from nearby pots.',
    studioNotes: 'Position away from high-iron glazes if consistent color is important.',
    category: 'amaco-potters-choice',
  },
  'pc-30': {
    name: 'Temmoku',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-30',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Textured, satin-matte',
    color: 'Dark brown/tan speckled',
    application: 'Standard 3-coat application. More forgiving than many PC glazes.',
    foodSafe: 'Yes',
    layering: 'Excellent base layer beneath more fluid PC glazes. Fantastic liner glaze.',
    studioNotes: 'One of the most reliable and consistent PC glazes. A workhorse for functional ware.',
    category: 'amaco-potters-choice',
  },
  'pc-31': {
    name: 'Oatmeal',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-31',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, relatively translucent',
    color: 'Toasty, light beige that breaks clear over texture',
    application: 'Brush 3 coats. Clay body will influence final appearance.',
    foodSafe: 'Yes',
    layering: 'Try over PC-33 Iron Lustre for a popular combination.',
    studioNotes: 'Translucent quality and warm neutral tone make it one of the most versatile layering glazes.',
    category: 'amaco-potters-choice',
  },
  'pc-36': {
    name: 'Ironstone',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-36',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy with float',
    color: 'Deep chocolate brown where thin with beige-bronze float where thicker',
    application: 'Brush 3 coats. Float effect develops with adequate thickness.',
    foodSafe: 'Yes',
    layering: 'Popular under PC-46 Lustrous Jade.',
    studioNotes: 'Bronze float over chocolate brown gives an earthy, sophisticated look.',
    category: 'amaco-potters-choice',
  },
  'pc-42': {
    name: 'Seaweed',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-42',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, fluid, variegated',
    color: 'Deep green that breaks brownish over texture',
    application: 'Brush 3 thick coats. Very fluid when thick; leave ample room at the foot.',
    foodSafe: 'Yes',
    layering: 'Layers beautifully with a wide variety of PC glazes.',
    studioNotes: 'One of the more fluid PC glazes. Use cookies or kiln wash.',
    category: 'amaco-potters-choice',
  },
  'pc-46': {
    name: 'Lustrous Jade',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-46',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, opaque',
    color: 'Soft, even green reminiscent of jade',
    application: 'Brush 3 coats. CL seal; not suitable for children 12 and under in wet form.',
    foodSafe: 'Yes (CL label in wet form)',
    layering: 'Popular over PC-36 Ironstone.',
    studioNotes: 'CL seal applies to wet glaze handling, not the fired result.',
    category: 'amaco-potters-choice',
  },
  'pc-53': {
    name: 'Ancient Jasper',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-53',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, fluid, multi-colored',
    color: 'Transitions from soft black to olive green to rust red',
    application: 'Benefits from heavier application. No special cooling cycles needed.',
    foodSafe: 'Yes',
    layering: 'Layers with other PC glazes with striking results.',
    studioNotes: 'One of the most dramatic single-glaze effects. Black-to-green-to-red transition is unique.',
    category: 'amaco-potters-choice',
  },
  'pc-57': {
    name: 'Smokey Merlot',
    brand: 'AMACO',
    series: 'Potter\'s Choice',
    code: 'PC-57',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy with soft float',
    color: 'Warm, dark purple with lilac float',
    application: 'Brush 3 thick coats. Leave room at the foot.',
    foodSafe: 'Yes',
    layering: 'Stunning on smooth surfaces, over texture, and layered with other PC glazes.',
    studioNotes: 'The lilac float gives a distinctive two-tone quality.',
    category: 'amaco-potters-choice',
  },
};

// ---- AMACO Celadon (Cone 5-6 oxidation) ------------------------------------

const AMACO_CELADON: Record<string, GlazeData> = {
  'c-1': {
    name: 'Obsidian',
    brand: 'AMACO',
    series: 'Celadon',
    code: 'C-1',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, deep, pooling',
    color: 'Deep, opaque black that pools and accents texture',
    application: 'Shake well. Brush 3 coats on Cone 04 bisque.',
    foodSafe: 'Yes',
    layering: '100% mixable with all Celadon colors. Looks great under PC glazes.',
    studioNotes: 'A workhorse black. Ideal for carved and textured work.',
    category: 'amaco-celadon',
  },
  'c-27': {
    name: 'Storm',
    brand: 'AMACO',
    series: 'Celadon',
    code: 'C-27',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, transparent',
    color: 'Moody blue-gray transparent',
    application: 'Brush 3 coats. CL label; not suitable for children 12 and under in wet form.',
    foodSafe: 'Yes (CL label in wet form)',
    layering: '100% mixable with other Celadon glazes. Excellent under PC glazes.',
    studioNotes: 'CL label applies to wet handling only.',
    category: 'amaco-celadon',
  },
};

// ---- AMACO Satin Matte (Cone 5-6 oxidation) --------------------------------

const AMACO_SM: Record<string, GlazeData> = {
  'sm-24': {
    name: 'Seafoam',
    brand: 'AMACO',
    series: 'Satin Matte',
    code: 'SM-24',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Satin matte, soft to the touch',
    color: 'Semi-opaque aqua, breaks gently over edges',
    application: 'Brush 3 even coats. Semi-opaque; clay body influences results.',
    foodSafe: 'Yes',
    layering: '100% mixable with other SM glazes (except Orange and Red).',
    studioNotes: 'Satin feel is distinct from both gloss and traditional matte. Flattering on carved surfaces.',
    category: 'amaco-satin-matte',
  },
  'sm-30': {
    name: 'Satin Black',
    brand: 'AMACO',
    series: 'Satin Matte',
    code: 'SM-30',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Satin matte, smooth',
    color: 'Rich, opaque black with soft satin finish',
    application: 'Brush 3 even coats. Opaque coverage at full thickness.',
    foodSafe: 'Yes',
    layering: 'Use to shade other SM colors darker. 100% mixable within SM series.',
    category: 'amaco-satin-matte',
  },
};

// ---- AMACO Shino (Cone 5-6 oxidation) --------------------------------------

const AMACO_SHINO: Record<string, GlazeData> = {
  'sh-11': {
    name: 'Chai Gloss',
    brand: 'AMACO',
    series: 'Shino',
    code: 'SH-11',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, opaque, iron-rich',
    color: 'Varied shades of cream, orange, and brown depending on thickness',
    application: 'Brush irregularly for natural-looking results. 2\u20133 coats.',
    foodSafe: 'Yes',
    layering: '100% mixable within Shino line. Layers beautifully with PC glazes.',
    studioNotes: 'Variation with thickness is what makes shinos special. Textured surfaces enhance the effect.',
    category: 'amaco-shino',
  },
  'sh-31': {
    name: 'Cacao Gloss',
    brand: 'AMACO',
    series: 'Shino',
    code: 'SH-31',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, opaque, iron-rich',
    color: 'Rich chocolate brown, shifts toward rust where thin',
    application: 'Brush irregularly for natural variation. 2\u20133 coats.',
    foodSafe: 'Yes',
    layering: '100% mixable within Shino line. Layers with PC glazes.',
    studioNotes: 'A darker, richer shino. Chocolate-to-rust transition gives a warm surface.',
    category: 'amaco-shino',
  },
};

// ---- AMACO Teacher's Palette (LOW FIRE) ------------------------------------

const AMACO_TP: Record<string, GlazeData> = {
  'tp-52': {
    name: 'Raspberry',
    brand: 'AMACO',
    series: 'Teacher\'s Palette',
    code: 'TP-52',
    cone: '05',
    atmosphere: 'Oxidation',
    surface: 'Gloss, smooth, opaque',
    color: 'Rich, opaque burgundy',
    application: 'Brush 2\u20133 coats. Apply to Cone 04 bisque, fire to Cone 05.',
    foodSafe: 'Yes (lead-free, AP certified)',
    layering: '100% intermixable with all TP and TC glazes.',
    studioNotes: 'LOW FIRE ONLY. Cannot be fired with Cone 5\u20136 glazes.',
    category: 'amaco-teachers-palette',
  },
};

// ---- Mayco Stoneware (Cone 5-10) -------------------------------------------

const MAYCO: Record<string, GlazeData> = {
  'sw-140': {
    name: 'Black Matte',
    brand: 'Mayco',
    series: 'Stoneware',
    code: 'SW-140',
    cone: '5\u201310',
    atmosphere: 'Oxidation or Reduction',
    surface: 'True matte, smooth',
    color: 'Solid black matte at full thickness',
    application: 'Brush 2\u20133 coats. Thicker = more opaque. No movement at Cone 5/6.',
    foodSafe: 'Yes',
    layering: 'Good base or liner. Stability makes it safe under more active glazes.',
    studioNotes: 'Zero movement at Cone 5/6 makes this one of the most dependable matte blacks.',
    category: 'mayco-stoneware',
  },
  'sw-101': {
    name: 'Stoned Denim',
    brand: 'Mayco',
    series: 'Stoneware',
    code: 'SW-101',
    cone: '5\u201310',
    atmosphere: 'Oxidation or Reduction',
    surface: 'Satin to matte, blue',
    color: 'Medium denim blue with slight variation',
    application: 'Brush 2\u20133 coats. Results vary with thickness and clay body.',
    foodSafe: 'Yes',
    layering: 'Popular as a base under SW-131 Birch.',
    studioNotes: 'Less active than AMACO PC blues, making it more predictable for production.',
    category: 'mayco-stoneware',
  },
  'sw-119': {
    name: 'Cinnabar',
    brand: 'Mayco',
    series: 'Stoneware',
    code: 'SW-119',
    cone: '5\u201310',
    atmosphere: 'Oxidation or Reduction',
    surface: 'Glossy, iron-red',
    color: 'Warm iron red with depth and movement',
    application: 'Brush 2\u20133 coats. Results influenced by thickness and firing conditions.',
    foodSafe: 'Yes',
    layering: 'Frequently shown as a base glaze under Mayco Flux glazes.',
    studioNotes: 'A popular iron red that performs across a wide firing range.',
    category: 'mayco-stoneware',
  },
  'sw-131': {
    name: 'Birch',
    brand: 'Mayco',
    series: 'Stoneware',
    code: 'SW-131',
    cone: '5\u201310',
    atmosphere: 'Oxidation or Reduction',
    surface: 'Satin, warm tones',
    color: 'Warm, light tan/birch color with gentle variation',
    application: 'Brush 2\u20133 coats.',
    foodSafe: 'Yes',
    layering: 'Works well over SW-101 Stoned Denim.',
    studioNotes: 'A versatile neutral. Good for functional ware where a warm, natural look is desired.',
    category: 'mayco-stoneware',
  },
  'sw-401': {
    name: 'Light Flux',
    brand: 'Mayco',
    series: 'Stoneware',
    code: 'SW-401',
    cone: '5\u201310',
    atmosphere: 'Oxidation or Reduction',
    surface: 'Flowing, interactive',
    color: 'Not a standalone color; enhances movement in companion glazes',
    application: 'Apply 2\u20133 coats under or over another mid-range glaze.',
    foodSafe: 'Yes (when used alone; test combinations)',
    layering: 'Apply over or under any SW glaze to create unique reactions.',
    studioNotes: 'A utility glaze, not a color. Transforms companion glazes by increasing movement.',
    category: 'mayco-stoneware',
  },
};

// ---- Coyote (Cone 5-6 oxidation) -------------------------------------------

const COYOTE: Record<string, GlazeData> = {
  'mbg-140': {
    name: 'Black Licorice (Oilspot)',
    brand: 'Coyote',
    code: 'MBG-140',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, mottled; oilspot with overcoats',
    color: 'Mottled glossy black alone; oilspot patterns with Texas Two-Step overcoat',
    application: 'Step One Undercoat. Brush 2\u20133 coats, let dry, then apply Step Two Overcoat.',
    foodSafe: 'Test all foodware',
    layering: 'Designed for Texas Two-Step Overcoats: Sea Mist, Midnight Sun, Blue Lagoon, Desert Sand, Ironwood.',
    studioNotes: 'Replicates Cone 10 oilspot effects at Cone 6. Try wax resist after first layer.',
    category: 'coyote',
  },
  'archies-base': {
    name: 'Archie\'s Base',
    brand: 'Coyote',
    series: 'Archie\'s Series',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, highly fluid and reactive',
    color: 'Pale pink or cream alone; dramatic color changes when layered',
    application: 'Very runny; only overlap upper 2/3 of piece. Wax the foot well.',
    foodSafe: 'Test all foodware',
    layering: 'Flows and interacts dramatically. Strongly affected by slow-cooling.',
    studioNotes: 'Challenging but rewarding. Low-expansion; can shiver on high-expansion clay bodies. Always test fit.',
    category: 'coyote',
  },
  'mbg-023': {
    name: 'Midnight Blue',
    brand: 'Coyote',
    code: 'MBG-023',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, deep blue',
    color: 'Rich, deep midnight blue',
    application: '2\u20133 coats brushed, 1 coat dipped.',
    foodSafe: 'Test all foodware',
    layering: 'Works well with other Coyote glazes.',
    studioNotes: 'A solid, dependable blue from Coyote\u2019s standard gloss line.',
    category: 'coyote',
  },
  'mbg-010': {
    name: 'Shino',
    brand: 'Coyote',
    code: 'MBG-010',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Satin, warm, shino-style',
    color: 'Warm shino with orange and cream tones',
    application: 'Irregular application enhances the natural shino character.',
    foodSafe: 'Test all foodware',
    layering: 'Works alone or layered with other Coyote glazes.',
    studioNotes: 'Coyote\u2019s take on the classic shino effect. Reliable.',
    category: 'coyote',
  },
};

// ---- Laguna (Cone 5) -------------------------------------------------------

const LAGUNA_GLAZES: Record<string, GlazeData> = {
  'ms-222': {
    name: 'Sang de Boeuf',
    brand: 'Laguna',
    series: 'Dynasty',
    code: 'MS-222',
    cone: '5',
    atmosphere: 'Oxidation',
    surface: 'Gloss',
    color: 'Deep, rich ox-blood red',
    application: 'Test on your clay body first. Apply evenly for best color development.',
    foodSafe: 'Non-toxic (ASTM C-1023/D-4236)',
    studioNotes: 'A historically prized glaze effect now accessible commercially.',
    category: 'laguna',
  },
  'ms-37': {
    name: 'Turkish Amber',
    brand: 'Laguna',
    code: 'MS-37',
    cone: '5',
    atmosphere: 'Oxidation',
    surface: 'Gloss, warm amber',
    color: 'Warm amber; varies with clay body and thickness',
    foodSafe: 'Non-toxic (ASTM standards)',
    studioNotes: 'Versatile warm tone.',
    category: 'laguna',
  },
  'wc-107': {
    name: 'Antique Jade',
    brand: 'Laguna',
    series: 'Mystic Series',
    code: 'WC-107',
    cone: '5',
    atmosphere: 'Oxidation',
    surface: 'Semi-opaque',
    color: 'Jade green with semi-opaque quality',
    foodSafe: 'Non-toxic (ASTM C-1023/D-4236)',
    studioNotes: 'Semi-opaque quality allows clay body interaction, adding depth to the jade coloring.',
    category: 'laguna',
  },
  'ms-65': {
    name: 'Moroccan Sand',
    brand: 'Laguna',
    series: 'Moroccan Sand Series',
    code: 'MS-65',
    cone: '5',
    atmosphere: 'Oxidation',
    surface: 'Textured, sandy matte',
    color: 'Sandy, textured matte finish',
    foodSafe: 'Non-toxic (ASTM standards)',
    studioNotes: 'Popular for its distinctive textured surface.',
    category: 'laguna',
  },
};

// ---- Clayscapes (Cone 5-6 oxidation) ---------------------------------------

const CLAYSCAPES: Record<string, GlazeData> = {
  'clayscapes-spearmint': {
    name: 'Spearmint',
    brand: 'Clayscapes',
    cone: '5\u20137',
    atmosphere: 'Oxidation',
    surface: 'Glossy, semi-translucent',
    color: 'Warm olive green with hints of yellow; breaks to rutile-yellow where thin',
    application: 'Dry glaze for dipping/pouring. Wet pints shipping Spring 2026.',
    foodSafe: 'Yes',
    layering: 'Semi-translucency makes it good for layering.',
    studioNotes: 'On red clay: warm olive green with yellow and blue hints.',
    category: 'clayscapes',
  },
  'clayscapes-arctic-blue': {
    name: 'Arctic Blue',
    brand: 'Clayscapes',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, blue',
    color: 'Vivid, icy blue that breaks over texture',
    foodSafe: 'Yes (test finished ware)',
    layering: 'Layers well with Cream and Starry Night.',
    studioNotes: 'A popular Clayscapes signature color.',
    category: 'clayscapes',
  },
  'clayscapes-starry-night': {
    name: 'Starry Night',
    brand: 'Clayscapes',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, dark with visual depth',
    color: 'Deep, dark glaze with subtle variation suggesting a night sky',
    foodSafe: 'Yes (test finished ware)',
    layering: 'Often used as a base in layering.',
    studioNotes: 'One of the more dramatic Clayscapes colors.',
    category: 'clayscapes',
  },
  'clayscapes-cream': {
    name: 'Cream',
    brand: 'Clayscapes',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy, opaque warm white',
    color: 'Warm cream/off-white, breaks subtly over texture',
    foodSafe: 'Yes (test finished ware)',
    layering: 'Excellent base glaze. Pairs with virtually any Clayscapes color.',
    studioNotes: 'A versatile neutral. Popular for functional dinnerware.',
    category: 'clayscapes',
  },
};

// ---- Spectrum (Cone 4-6) ---------------------------------------------------

const SPECTRUM: Record<string, GlazeData> = {
  'spectrum-1176': {
    name: 'Texture Charcoal',
    brand: 'Spectrum',
    code: '1176',
    cone: '4\u20136',
    atmosphere: 'Oxidation',
    surface: 'Textured, matte, charcoal gray',
    color: 'Dark charcoal gray with distinctive rough texture',
    foodSafe: 'Check product labeling',
    studioNotes: 'The physical texture is the defining feature. Consider appropriateness for intended use.',
    category: 'spectrum',
  },
  'spectrum-1505': {
    name: 'Ancient Copper',
    brand: 'Spectrum',
    code: '1505',
    cone: '4\u20136',
    atmosphere: 'Oxidation',
    surface: 'Glossy with metallic quality',
    color: 'Copper-toned with aged, antique quality',
    foodSafe: 'Check product labeling',
    studioNotes: 'Metallic quality gives a distinctive look for decorative work.',
    category: 'spectrum',
  },
};

// ---- Custom Recipes --------------------------------------------------------

const CUSTOM_RECIPES: Record<string, GlazeData> = {
  'gold-tenmoku': {
    name: 'Gold Tenmoku',
    brand: 'Custom Recipe',
    cone: '6',
    atmosphere: 'Oxidation',
    surface: 'Glossy, iron crystal effects',
    color: 'Dark brown/black with yellow-gold iron crystal specks; reddish-amber where thin',
    application: 'Double-dip to compensate for lithium migration.',
    studioNotes: 'Can have high thermal expansion (crazing risk). High flux ratio is intentional for iron crystal development.',
    recipeSource: 'glazy.org/recipes/351071',
    isRecipe: true,
    category: 'custom-recipe',
  },
  'isas-bomb-blue': {
    name: 'Isa\'s Bomb Blue',
    brand: 'Custom Recipe',
    cone: '5\u20136',
    atmosphere: 'Oxidation',
    surface: 'Textured, variegated blue',
    color: 'Vibrant, textured blue with rutile-driven variegation',
    application: 'Full dip 2 seconds, invert second glaze 1 second, third glaze on top quarter.',
    studioNotes: 'Documented combination: Tenmoku Gold / Silky Black / Isa\'s Bomb Blue.',
    recipeSource: 'glazy.org/recipes/319098',
    isRecipe: true,
    category: 'custom-recipe',
  },
  'campana-grey': {
    name: 'Campana Grey',
    brand: 'Custom Recipe',
    cone: '6',
    atmosphere: 'Oxidation',
    surface: 'Glossy, fluid, breaks over texture',
    color: 'Fluid gray/blue that pools in low-lying areas',
    application: 'VERY runny. Always use cookies under pots.',
    studioNotes: 'The fluidity is both its beauty and its challenge.',
    recipeSource: 'ceramicartsnetwork.org/ceramic-recipes',
    isRecipe: true,
    category: 'custom-recipe',
  },
  'blue-celadon': {
    name: 'Blue Celadon',
    brand: 'Custom Recipe',
    cone: '6',
    atmosphere: 'Oxidation or Reduction',
    surface: 'Transparent to semi-transparent, glossy',
    color: 'Translucent blue-green in the East Asian celadon tradition',
    application: 'Apply thick (2\u20133 coats). Use Grolleg kaolin body (low titania).',
    studioNotes: 'Blue is the hardest celadon color. Small amounts of tin oxide and barium carbonate improve blue.',
    recipeSource: 'ceramicartsnetwork.org/ceramic-recipes',
    isRecipe: true,
    category: 'custom-recipe',
  },
  'floating-blue': {
    name: 'Floating Blue',
    brand: 'Custom Recipe',
    cone: '6',
    atmosphere: 'Oxidation or Reduction',
    surface: 'Glossy, variegated, floating effects',
    color: 'Blue where thick, amber/brown where thin; dramatic floating/variegating effects',
    studioNotes: 'One of the most iconic cone 6 glazes. Original uses Gerstley Borate. Rutile quality varies; test new batches.',
    recipeSource: 'digitalfire.com or glazy.org',
    isRecipe: true,
    category: 'custom-recipe',
  },
  'silky-black': {
    name: 'Silky Black',
    brand: 'Custom Recipe',
    cone: '6',
    atmosphere: 'Oxidation',
    surface: 'Glossy to satin, smooth black',
    color: 'Smooth, rich black',
    studioNotes: 'Key glaze in Kline\u2019s layering combinations with Tenmoku Gold and Isa\u2019s Bomb Blue.',
    recipeSource: 'Gabriel Kline\u2019s Amazing Glaze Recipes and Combinations',
    isRecipe: true,
    category: 'custom-recipe',
  },
  'val-cushings-fake-ash': {
    name: 'Val Cushing\'s Fake Ash',
    brand: 'Custom Recipe',
    cone: '6',
    atmosphere: 'Oxidation',
    surface: 'Glossy, variegated, ash-like quality',
    color: 'Warm, variegated quality of wood ash glaze without using ash',
    studioNotes: 'Developed by Val Cushing at Alfred University. A versatile base that accepts many colorant additions.',
    recipeSource: 'glazy.org (search "Cushing Fake Ash")',
    isRecipe: true,
    category: 'custom-recipe',
  },
  'coleman-tenmoku': {
    name: 'Coleman Tenmoku',
    brand: 'Custom Recipe',
    cone: '10 (adaptable to 6)',
    atmosphere: 'Reduction (adaptable)',
    surface: 'Glossy, deep brown/black with red break',
    color: 'Deep, rich brown-black that breaks to red-amber where thin',
    studioNotes: 'The gold standard tenmoku. Cone 6 adaptations require flux adjustments (boron, lithium, or zinc).',
    recipeSource: 'glazy.org (search "Coleman Tenmoku")',
    isRecipe: true,
    category: 'custom-recipe',
  },
  'pinnell-celadon': {
    name: 'Pinnell Celadon',
    brand: 'Custom Recipe',
    cone: '6',
    atmosphere: 'Reduction or Oxidation (with modifications)',
    surface: 'Glossy, transparent, pooling',
    color: 'Translucent blue-green celadon with depth and traditional character',
    application: 'Apply thick (1/8\u20133/16 inch). Use Grolleg kaolin body.',
    studioNotes: 'Original by Peter Pinnell for Cone 10, adapted by John Britt for Cone 6. Substitute Nepheline Syenite for Custer Feldspar and add 10% Gerstley Borate.',
    recipeSource: 'John Britt\u2019s "Celadons at Six" on ceramicartsnetwork.org',
    isRecipe: true,
    category: 'custom-recipe',
  },
};

// ---- Combined export -------------------------------------------------------

export const GLAZES: Record<string, GlazeData> = {
  ...AMACO_PC,
  ...AMACO_CELADON,
  ...AMACO_SM,
  ...AMACO_SHINO,
  ...AMACO_TP,
  ...MAYCO,
  ...COYOTE,
  ...LAGUNA_GLAZES,
  ...CLAYSCAPES,
  ...SPECTRUM,
  ...CUSTOM_RECIPES,
};
