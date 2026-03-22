// ---------------------------------------------------------------------------
// Formbook — Clay body data ported from throwform App.jsx
// ---------------------------------------------------------------------------

// ---- Clay body data interface ---------------------------------------------

export interface ClayBodyData {
  /** Display name. */
  name: string;
  /** Total shrinkage percentage (wet to fired), e.g. 12 means 12%. */
  shrinkage: number;
  /** Density in g/cm3. */
  density: number;
  /** Firing cone or cone range as a display string. */
  cone: string;
  /** Short description of the clay body characteristics. */
  desc: string;
}

// ---- The 8 clay bodies ----------------------------------------------------

export const CLAY_BODIES: Record<string, ClayBodyData> = {
  custom: {
    name: 'Custom',
    shrinkage: 12,
    density: 1.8,
    cone: '\u2014',
    desc: 'Manual shrinkage %',
  },
  porcelain: {
    name: 'Porcelain',
    shrinkage: 14,
    density: 1.75,
    cone: '10',
    desc: 'Translucent, white, \u039410',
  },
  stoneware: {
    name: 'Stoneware',
    shrinkage: 12,
    density: 1.85,
    cone: '6\u201310',
    desc: 'Standard studio clay',
  },
  earthenware: {
    name: 'Earthenware',
    shrinkage: 6,
    density: 1.7,
    cone: '06\u201302',
    desc: 'Low-fire, terracotta',
  },
  bmix: {
    name: 'B-Mix \u03946',
    shrinkage: 11,
    density: 1.82,
    cone: '5\u20136',
    desc: 'Popular white stoneware',
  },
  speckled: {
    name: 'Speckled',
    shrinkage: 12,
    density: 1.88,
    cone: '6',
    desc: 'Manganese speckle body',
  },
  raku: {
    name: 'Raku',
    shrinkage: 8,
    density: 1.72,
    cone: '06',
    desc: 'Thermal-shock resistant',
  },
  paperclay: {
    name: 'Paper Clay',
    shrinkage: 10,
    density: 1.6,
    cone: '6',
    desc: 'Fiber-reinforced, light',
  },
} as const satisfies Record<string, ClayBodyData>;
