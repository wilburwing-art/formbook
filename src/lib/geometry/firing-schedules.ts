// ---------------------------------------------------------------------------
// Formbook — Firing schedule reference library
// ---------------------------------------------------------------------------

export type FiringCategory = 'bisque' | 'glaze';

export interface FiringSegment {
  /** Segment number (1-based). */
  segment: number;
  /** Ramp rate in degrees F per hour. Negative = cooling. */
  rampFPerHr: number | 'free_fall';
  /** Target temperature in degrees F. */
  targetTempF: number;
  /** Hold time at target in minutes. */
  holdMin: number;
  /** Explanation of this segment's purpose. */
  note: string;
}

export interface FiringScheduleData {
  /** Display name. */
  name: string;
  /** Bisque or glaze firing. */
  category: FiringCategory;
  /** Cone rating. */
  cone: string;
  /** Peak temperature in degrees F. */
  peakTempF: number;
  /** Kiln type (electric, gas, etc.). */
  kilnType: string;
  /** Atmosphere (oxidation, reduction, etc.). */
  atmosphere: string;
  /** Approximate total duration in hours. */
  approxDurationHours: number;
  /** What this schedule is for. */
  purpose: string;
  /** Ramp/hold segments. */
  segments: FiringSegment[];
  /** Cooling instructions. */
  cooling: string;
  /** General notes and tips. */
  notes: string;
  /** When to choose this schedule over alternatives. */
  whenToUse: string;
  /** Glazes this schedule is particularly suited for. */
  relatedGlazes: string[];
}

// ---- Category display labels -----------------------------------------------

export const FIRING_CATEGORY_LABELS: Record<FiringCategory, string> = {
  bisque: 'Bisque',
  glaze: 'Glaze',
};

// ---- Bisque schedules ------------------------------------------------------

const BISQUE_SCHEDULES: Record<string, FiringScheduleData> = {
  'bisque-slow-04': {
    name: 'Slow Bisque to Cone 04',
    category: 'bisque',
    cone: '04',
    peakTempF: 1945,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 13,
    purpose: 'Standard slow bisque firing for bone-dry greenware. The slow initial ramp allows residual moisture to escape without cracking or exploding pieces.',
    segments: [
      { segment: 1, rampFPerHr: 80,  targetTempF: 250,  holdMin: 30, note: 'Candle/preheat. Drives off atmospheric moisture. Extend hold for thick or heavy pieces.' },
      { segment: 2, rampFPerHr: 200, targetTempF: 1000, holdMin: 0,  note: 'Chemically bonded water and organic materials burn out.' },
      { segment: 3, rampFPerHr: 100, targetTempF: 1100, holdMin: 0,  note: 'Slow through quartz inversion zone (1063\u00b0F).' },
      { segment: 4, rampFPerHr: 180, targetTempF: 1695, holdMin: 0,  note: 'Faster ramp once past quartz inversion.' },
      { segment: 5, rampFPerHr: 80,  targetTempF: 1945, holdMin: 0,  note: 'Slow final approach to Cone 04.' },
    ],
    cooling: 'Free fall. Do not open kiln until below 250\u00b0F, ideally below 200\u00b0F.',
    notes: 'Based on Bartlett Slow Bisque (BTSB04). Most studio potters bisque to Cone 04. Some bisque to Cone 06 for greater porosity but Cone 04 produces a stronger bisque.',
    whenToUse: 'Default bisque schedule. Use for all standard work.',
    relatedGlazes: [],
  },
  'bisque-fast-04': {
    name: 'Fast Bisque to Cone 04',
    category: 'bisque',
    cone: '04',
    peakTempF: 1945,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 10,
    purpose: 'Faster bisque for fully dry, thin to medium-thickness ware. Saves ~3 hours compared to slow bisque.',
    segments: [
      { segment: 1, rampFPerHr: 150, targetTempF: 250,  holdMin: 15, note: 'Shorter candle. Only safe if ware is completely bone dry.' },
      { segment: 2, rampFPerHr: 300, targetTempF: 1000, holdMin: 0,  note: 'Faster ramp through water/organic burnout zone.' },
      { segment: 3, rampFPerHr: 150, targetTempF: 1100, holdMin: 0,  note: 'Still slows through quartz inversion. Never rush this zone.' },
      { segment: 4, rampFPerHr: 300, targetTempF: 1695, holdMin: 0,  note: 'Faster ramp above quartz inversion.' },
      { segment: 5, rampFPerHr: 150, targetTempF: 1945, holdMin: 0,  note: 'Moderate final approach.' },
    ],
    cooling: 'Free fall. Do not open until below 250\u00b0F.',
    notes: 'Based on Bartlett Fast Bisque (BTFB04). Only use when confident all pieces are thoroughly dry and under 1/2 inch walls. Explosion risk increases with any residual moisture.',
    whenToUse: 'When you need to turn a kiln load faster and all pieces are thin, well-dried work.',
    relatedGlazes: [],
  },
  'bisque-slow-06': {
    name: 'Slow Bisque to Cone 06',
    category: 'bisque',
    cone: '06',
    peakTempF: 1828,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 11,
    purpose: 'A lower bisque temperature that leaves the clay body more porous for better glaze absorption during dipping.',
    segments: [
      { segment: 1, rampFPerHr: 80,  targetTempF: 250,  holdMin: 30, note: 'Candle/preheat.' },
      { segment: 2, rampFPerHr: 200, targetTempF: 1000, holdMin: 0,  note: 'Through water/organic burnout.' },
      { segment: 3, rampFPerHr: 100, targetTempF: 1100, holdMin: 0,  note: 'Slow through quartz inversion.' },
      { segment: 4, rampFPerHr: 180, targetTempF: 1695, holdMin: 0,  note: 'Standard climb.' },
      { segment: 5, rampFPerHr: 80,  targetTempF: 1828, holdMin: 0,  note: 'Final approach to Cone 06.' },
    ],
    cooling: 'Free fall. Do not open until below 250\u00b0F.',
    notes: 'Bisque to Cone 06 produces more porous bisque which grabs more glaze during dipping. Can cause brushing glazes to absorb too quickly. Bisque ware is more fragile than Cone 04 bisque.',
    whenToUse: 'When using dipping glazes and you want better glaze pickup. Not recommended if you brush glazes.',
    relatedGlazes: [],
  },
};

// ---- Glaze schedules -------------------------------------------------------

const GLAZE_SCHEDULES: Record<string, FiringScheduleData> = {
  'glaze-cone6-standard': {
    name: 'Standard Cone 6 Glaze',
    category: 'glaze',
    cone: '6',
    peakTempF: 2232,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 8,
    purpose: 'The workhorse cone 6 glaze firing. Suitable for most commercial glazes.',
    segments: [
      { segment: 1, rampFPerHr: 200, targetTempF: 250,  holdMin: 15, note: 'Brief candle to drive off moisture from glazing.' },
      { segment: 2, rampFPerHr: 300, targetTempF: 1000, holdMin: 0,  note: 'Moderate ramp through water burnout.' },
      { segment: 3, rampFPerHr: 150, targetTempF: 1100, holdMin: 0,  note: 'Slow through quartz inversion zone.' },
      { segment: 4, rampFPerHr: 250, targetTempF: 2100, holdMin: 0,  note: 'Main climb. Glazes begin melting around 1800\u20132000\u00b0F.' },
      { segment: 5, rampFPerHr: 108, targetTempF: 2232, holdMin: 15, note: 'Slow final approach at Orton standard rate. 15-min hold for even heat.' },
    ],
    cooling: 'Free fall. Kiln off. Do not open until below 250\u00b0F.',
    notes: 'The 108\u00b0F/hr final ramp matches Orton\u2019s standard cone firing rate. Many controllers overfire; Digitalfire recommends targeting 2195\u20132200\u00b0F and verifying with self-supporting cones.',
    whenToUse: 'Default glaze firing for most commercial mid-range glazes.',
    relatedGlazes: ['All AMACO Potter\u2019s Choice', 'AMACO Celadon', 'AMACO Satin Matte', 'AMACO Shino', 'Mayco Stoneware', 'Most Coyote glazes', 'Laguna Cone 5 glazes'],
  },
  'glaze-cone6-drop-and-hold': {
    name: 'Cone 6 Drop-and-Hold (PLC6DS)',
    category: 'glaze',
    cone: '6',
    peakTempF: 2200,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 9,
    purpose: 'Addresses pinholing and blistering by dropping below peak and soaking, allowing bubbles to burst and heal.',
    segments: [
      { segment: 1, rampFPerHr: 300, targetTempF: 250,  holdMin: 60, note: 'Candle/dry hold. Extend for thick or heavy pieces.' },
      { segment: 2, rampFPerHr: 400, targetTempF: 2100, holdMin: 0,  note: 'Fast climb. Safe for bisqued ware.' },
      { segment: 3, rampFPerHr: 108, targetTempF: 2200, holdMin: 10, note: 'Slow final approach. Verify with witness cones.' },
      { segment: 4, rampFPerHr: -500, targetTempF: 2100, holdMin: 30, note: 'Drop 100\u00b0F, soak 30 min. Glaze heals pinholes and blisters at this viscosity.' },
    ],
    cooling: 'Free fall from 2100\u00b0F.',
    notes: 'From Digitalfire\u2019s PLC6DS schedule. A targeted soak below peak to heal surface defects, not a slow cool. Eliminates most blisters and many pinholes without the color changes that slow cooling produces.',
    whenToUse: 'When you experience pinholing, blistering, or unhealed glaze surfaces. Especially useful for dark-bodied clays that generate more gases.',
    relatedGlazes: ['All commercial glazes', 'Custom recipes with pinholing issues'],
  },
  'glaze-cone6-slow-cool': {
    name: 'Cone 6 Slow Cool (C6DHSC)',
    category: 'glaze',
    cone: '6',
    peakTempF: 2200,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 14,
    purpose: 'Drop-and-hold followed by controlled slow cooling. Encourages crystal growth in rutile, iron, titanium, and high-calcium glazes.',
    segments: [
      { segment: 1, rampFPerHr: 300, targetTempF: 250,  holdMin: 60, note: 'Candle/dry hold.' },
      { segment: 2, rampFPerHr: 400, targetTempF: 2100, holdMin: 0,  note: 'Fast climb.' },
      { segment: 3, rampFPerHr: 108, targetTempF: 2200, holdMin: 10, note: 'Slow final approach.' },
      { segment: 4, rampFPerHr: -500, targetTempF: 2100, holdMin: 30, note: 'Drop-and-hold for pinhole/blister healing.' },
      { segment: 5, rampFPerHr: -150, targetTempF: 1400, holdMin: 0,  note: 'Slow cool at 150\u00b0F/hr. This is where crystal growth occurs.' },
    ],
    cooling: 'Free fall from 1400\u00b0F.',
    notes: 'From Digitalfire\u2019s C6DHSC. The 150\u00b0F/hr cool from 2100\u00b0F to 1400\u00b0F transforms rutile blues, iron crystals, and calcium mattes. WARNING: May matte some glossy glazes. High-MgO glazes (dolomite, talc) will crystallize and become stony matte.',
    whenToUse: 'For rutile-variegated, iron saturate, or calcium matte glazes that benefit from slow cooling.',
    relatedGlazes: ['Floating Blue', 'Gold Tenmoku', 'Alberta Slip Rutile Blue', 'Coyote Archie\u2019s series', 'Any rutile glaze', 'Iron saturate glazes', 'Calcium matte glazes'],
  },
  'glaze-cone6-iron-reds': {
    name: 'Cone 6 Iron Reds (C6IRED)',
    category: 'glaze',
    cone: '6',
    peakTempF: 2200,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 16,
    purpose: 'Specialized schedule for iron red glazes. Includes a hold at 1750\u00b0F during cooling for iron red crystal development.',
    segments: [
      { segment: 1, rampFPerHr: 300, targetTempF: 250,  holdMin: 60, note: 'Candle/dry hold.' },
      { segment: 2, rampFPerHr: 400, targetTempF: 2100, holdMin: 0,  note: 'Fast climb.' },
      { segment: 3, rampFPerHr: 108, targetTempF: 2200, holdMin: 10, note: 'Slow final approach.' },
      { segment: 4, rampFPerHr: -500, targetTempF: 2100, holdMin: 60, note: 'Drop-and-hold. Longer hold (60 min) for thorough maturation.' },
      { segment: 5, rampFPerHr: -150, targetTempF: 1750, holdMin: 60, note: 'Cool to 1750\u00b0F, hold 60 min. Iron red crystal development zone.' },
      { segment: 6, rampFPerHr: -150, targetTempF: 1400, holdMin: 0,  note: 'Continue slow cool to 1400\u00b0F.' },
    ],
    cooling: 'Free fall from 1400\u00b0F.',
    notes: 'The 1750\u00b0F hold is key to developing iron red colors. Without it, iron saturate glazes tend to fire brown or black. AMACO notes that for PC-53 Ancient Jasper, soaking can diminish reds; test against the standard schedule.',
    whenToUse: 'For iron red / iron saturate glazes where red color development is the goal. Test first.',
    relatedGlazes: ['AMACO PC-53 Ancient Jasper', 'Iron saturate custom recipes', 'Sang de Boeuf style glazes'],
  },
  'glaze-cone6-mastering': {
    name: 'Mastering Cone 6 Glazes Schedule',
    category: 'glaze',
    cone: '6',
    peakTempF: 2200,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 10,
    purpose: 'From Hesselberth and Roy\u2019s Mastering Cone 6 Glazes. Well-tested schedule optimized for clean glaze surfaces.',
    segments: [
      { segment: 1, rampFPerHr: 150, targetTempF: 220,  holdMin: 60, note: 'Candle hold at 220\u00b0F to drive off moisture.' },
      { segment: 2, rampFPerHr: 300, targetTempF: 2000, holdMin: 0,  note: 'Steady climb to 2000\u00b0F.' },
      { segment: 3, rampFPerHr: 150, targetTempF: 2200, holdMin: 0,  note: 'Slower approach to peak.' },
      { segment: 4, rampFPerHr: -400, targetTempF: 1900, holdMin: 60, note: 'Drop 300\u00b0F and hold 60 minutes for clearing soak.' },
      { segment: 5, rampFPerHr: -120, targetTempF: 1400, holdMin: 0,  note: 'Slow cool through crystallization zone.' },
    ],
    cooling: 'Free fall from 1400\u00b0F.',
    notes: 'The 300\u00b0F drop to 1900\u00b0F and 60-minute hold is more aggressive than Digitalfire\u2019s 100\u00b0F drop. Extensively tested with recipes in the book.',
    whenToUse: 'If working from Mastering Cone 6 Glazes recipes, or want an alternative to Digitalfire schedules.',
    relatedGlazes: ['Recipes from Mastering Cone 6 Glazes', 'General cone 6 commercial glazes'],
  },
  'glaze-cone6-steven-hill': {
    name: 'Steven Hill Single-Fire / Glaze',
    category: 'glaze',
    cone: '6',
    peakTempF: 2180,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 14,
    purpose: 'Designed for raw glazing (glazing greenware, no bisque). Can also be used for bisqued ware. Very slow initial ramp for drying greenware.',
    segments: [
      { segment: 1, rampFPerHr: 200, targetTempF: 220,  holdMin: 180, note: '1\u20133 hour hold at 220\u00b0F to dry greenware. Reduce to 30\u201360 min for bisqued ware.' },
      { segment: 2, rampFPerHr: 100, targetTempF: 500,  holdMin: 0,   note: 'Very slow through steam danger zone.' },
      { segment: 3, rampFPerHr: 200, targetTempF: 1000, holdMin: 0,   note: 'Moderate ramp through organic burnout.' },
      { segment: 4, rampFPerHr: 100, targetTempF: 2180, holdMin: 60,  note: 'Slow climb to 2180\u00b0F (Cone 5) with 60-min hold to reach Cone 6.' },
    ],
    cooling: 'Free fall, or controlled cool at 150\u00b0F/hr to 1400\u00b0F for enhanced results.',
    notes: 'Steven Hill is known for spraying glazes onto raw pots and single firing. The key insight is using a Cone 5 endpoint with a long hold to reach Cone 6, avoiding overfiring.',
    whenToUse: 'For single firing (raw glazing). Also works as a slower, more conservative general glaze schedule.',
    relatedGlazes: ['Any cone 6 glaze; particularly suited to sprayed glazes'],
  },
  'glaze-cone5-standard': {
    name: 'Standard Cone 5 Glaze',
    category: 'glaze',
    cone: '5',
    peakTempF: 2167,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 8,
    purpose: 'For glazes and clay bodies rated specifically for Cone 5. Some bodies like Laguna B-3 Brown should not exceed Cone 5.',
    segments: [
      { segment: 1, rampFPerHr: 200, targetTempF: 250,  holdMin: 15, note: 'Brief candle.' },
      { segment: 2, rampFPerHr: 300, targetTempF: 1000, holdMin: 0,  note: 'Standard climb.' },
      { segment: 3, rampFPerHr: 150, targetTempF: 1100, holdMin: 0,  note: 'Slow through quartz inversion.' },
      { segment: 4, rampFPerHr: 250, targetTempF: 2050, holdMin: 0,  note: 'Main climb.' },
      { segment: 5, rampFPerHr: 108, targetTempF: 2167, holdMin: 15, note: 'Slow final approach to Cone 5 with hold.' },
    ],
    cooling: 'Free fall.',
    notes: 'If your clay body is Cone 5 max, do not use a Cone 6 schedule even if your glazes are rated Cone 5\u20136; the clay body is the limiting factor.',
    whenToUse: 'When using clay bodies with max firing of Cone 5 (Laguna B-3 Brown, B-Mix with Speckles).',
    relatedGlazes: ['All Cone 5\u20136 glazes fired to the lower end', 'Laguna Cone 5 glazes'],
  },
  'glaze-cone05-low-fire': {
    name: 'Low Fire Glaze to Cone 05',
    category: 'glaze',
    cone: '05',
    peakTempF: 1888,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 6,
    purpose: 'For low-fire glazes like AMACO Teacher\u2019s Palette. This is a separate firing from mid-range work.',
    segments: [
      { segment: 1, rampFPerHr: 200, targetTempF: 250,  holdMin: 15, note: 'Brief candle.' },
      { segment: 2, rampFPerHr: 300, targetTempF: 1000, holdMin: 0,  note: 'Standard climb.' },
      { segment: 3, rampFPerHr: 200, targetTempF: 1695, holdMin: 0,  note: 'Continue climb.' },
      { segment: 4, rampFPerHr: 120, targetTempF: 1888, holdMin: 10, note: 'Slow approach to Cone 05. Brief hold for even temperature.' },
    ],
    cooling: 'Free fall.',
    notes: 'Apply low-fire glazes to Cone 04 bisqued ware. The glaze firing is lower than the bisque temperature. Do NOT fire low-fire glazes with mid-range work.',
    whenToUse: 'Exclusively for Cone 05 low-fire glazes. Separate from mid-range firing.',
    relatedGlazes: ['AMACO TP-52 Raspberry', 'All AMACO Teacher\u2019s Palette glazes', 'Other Cone 05 commercial glazes'],
  },
  'glaze-cone6-coyote-archies': {
    name: 'Coyote Archie\u2019s Series Optimized',
    category: 'glaze',
    cone: '5\u20136',
    peakTempF: 2200,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 12,
    purpose: 'Optimized for Coyote\u2019s Archie\u2019s series glazes, which are strongly affected by slow cooling.',
    segments: [
      { segment: 1, rampFPerHr: 200, targetTempF: 250,  holdMin: 30, note: 'Candle.' },
      { segment: 2, rampFPerHr: 300, targetTempF: 1000, holdMin: 0,  note: 'Standard climb.' },
      { segment: 3, rampFPerHr: 150, targetTempF: 1100, holdMin: 0,  note: 'Slow through quartz inversion.' },
      { segment: 4, rampFPerHr: 250, targetTempF: 2100, holdMin: 0,  note: 'Main climb.' },
      { segment: 5, rampFPerHr: 108, targetTempF: 2200, holdMin: 15, note: 'Slow final approach.' },
      { segment: 6, rampFPerHr: -100, targetTempF: 1400, holdMin: 0,  note: 'Slow cool at 100\u00b0F/hr for maximum crystal development.' },
    ],
    cooling: 'Free fall from 1400\u00b0F.',
    notes: 'Coyote recommends firing Archie\u2019s glazes to witness Cone 5\u20136 with a slow cool. Slower cooling = more dramatic effects. NOTE: Archie\u2019s glazes are low-expansion and may shiver on high-expansion clay bodies. Always test for fit.',
    whenToUse: 'For Coyote Archie\u2019s series or any reactive glaze that benefits from extended crystal development.',
    relatedGlazes: ['Coyote Archie\u2019s Base', 'Coyote Archie\u2019s Ice Blue', 'Coyote Archie\u2019s Opal'],
  },
  'glaze-cone6-bartlett-fast': {
    name: 'Bartlett Fast Glaze Cone 6',
    category: 'glaze',
    cone: '6',
    peakTempF: 2232,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 6,
    purpose: 'The fast glaze schedule pre-programmed into Bartlett Genesis controllers. Quick but may produce more pinholes.',
    segments: [
      { segment: 1, rampFPerHr: 570, targetTempF: 1982, holdMin: 0, note: 'Very fast ramp. Older kilns may not maintain this rate.' },
      { segment: 2, rampFPerHr: 200, targetTempF: 2232, holdMin: 0, note: 'Slower final approach. No hold at peak.' },
    ],
    cooling: 'Free fall.',
    notes: 'What fires when you press "Cone 6 Fast" on a Bartlett controller. Skips the candle, ignores quartz inversion, no hold at peak. If your glazes look fine with this schedule, no reason to change. But if you experience pinholes, switching to PLC6DS is the single biggest improvement you can make.',
    whenToUse: 'Quick firings when surface quality is not critical, or as a baseline for comparison.',
    relatedGlazes: ['Any cone 6 glaze (results may not be optimal)'],
  },
  'glaze-cone6-bartlett-slow': {
    name: 'Bartlett Slow Glaze Cone 6',
    category: 'glaze',
    cone: '6',
    peakTempF: 2232,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 9,
    purpose: 'The slow glaze schedule pre-programmed into Bartlett Genesis controllers. Better surface quality than fast.',
    segments: [
      { segment: 1, rampFPerHr: 150, targetTempF: 250,  holdMin: 0, note: 'Slow initial ramp.' },
      { segment: 2, rampFPerHr: 400, targetTempF: 1982, holdMin: 0, note: 'Main climb.' },
      { segment: 3, rampFPerHr: 120, targetTempF: 2232, holdMin: 0, note: 'Slow final approach. No hold at peak.' },
    ],
    cooling: 'Free fall.',
    notes: 'Better than fast schedule due to slower initial ramp and slower final approach. Still no hold at peak. Consider adding a 10\u201315 minute hold if your controller allows it.',
    whenToUse: 'A reasonable default if you do not want to program a custom schedule.',
    relatedGlazes: ['Any cone 6 glaze'],
  },
  'glaze-cone6-single-fire': {
    name: 'Cone 6 Single Fire (Once Fire)',
    category: 'glaze',
    cone: '6',
    peakTempF: 2200,
    kilnType: 'electric',
    atmosphere: 'oxidation',
    approxDurationHours: 16,
    purpose: 'For firing greenware directly with glaze applied, skipping the bisque step entirely.',
    segments: [
      { segment: 1, rampFPerHr: 100, targetTempF: 220,  holdMin: 180, note: 'Slow ramp and 3-hour hold to dry greenware in the kiln. Failure here = explosions.' },
      { segment: 2, rampFPerHr: 50,  targetTempF: 500,  holdMin: 0,   note: 'Very slow through steam danger zone.' },
      { segment: 3, rampFPerHr: 100, targetTempF: 1100, holdMin: 0,   note: 'Slow through organic burnout and quartz inversion.' },
      { segment: 4, rampFPerHr: 200, targetTempF: 2100, holdMin: 0,   note: 'Moderate climb once past danger zones.' },
      { segment: 5, rampFPerHr: 108, targetTempF: 2200, holdMin: 15,  note: 'Slow final approach with hold.' },
      { segment: 6, rampFPerHr: -500, targetTempF: 2100, holdMin: 30,  note: 'Drop-and-hold for surface quality.' },
    ],
    cooling: 'Free fall from 2100\u00b0F, or slow cool at 150\u00b0F/hr to 1400\u00b0F.',
    notes: 'Single firing eliminates the bisque step. Requires thoroughly dry greenware, careful glaze application (spraying/dipping preferred), and very slow early firing. Test thoroughly before committing production work.',
    whenToUse: 'When you want to eliminate the bisque step. Best for experienced potters comfortable with raw glazing.',
    relatedGlazes: ['Glazes that apply well to greenware (dipping glazes with good clay content)'],
  },
};

// ---- Combined export -------------------------------------------------------

export const FIRING_SCHEDULES: Record<string, FiringScheduleData> = {
  ...BISQUE_SCHEDULES,
  ...GLAZE_SCHEDULES,
};
