// ---------------------------------------------------------------------------
// Formbook — Full type tree for the pottery design app
// ---------------------------------------------------------------------------

// ---- Primitives -----------------------------------------------------------

/** A 2D point used in custom profile editing and general geometry. */
export interface Point {
  x: number;
  y: number;
}

/**
 * Profile data stored as [radius, height] tuples.
 * This is the format used by the throwform source and carried over
 * for outer wall profile data. Converters in profiles.ts bridge
 * between ProfilePoint and Point when needed.
 */
export type ProfilePoint = [radius: number, height: number];

// ---- Design metadata ------------------------------------------------------

export interface DesignMeta {
  name: string;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

// ---- Vessel ---------------------------------------------------------------

export interface VesselComponent {
  profileKey: string;               // key into PROFILES, or 'custom'
  /** Hash of the profile's outer wall at save time. Used to detect geometry
   *  changes in the profile library between saves. */
  profileHash?: string;
  customPoints?: Point[];
  heightMm: number;
  rimDiameterMm: number;
  baseDiameterMm: number;
  wallThicknessMm: number;
  /** Variable wall thickness: [[normHeight 0–1, thicknessMm], ...].
   *  Overrides uniform wallThicknessMm when present. Linearly interpolated. */
  wallThicknessProfile?: [number, number][];
  floorThicknessMm: number;
  interiorDepthMm: number;
  perforations?: PerforationConfig;
}

// ---- Perforations (v1.1) --------------------------------------------------

export type PerforationPattern = 'grid' | 'radial' | 'random';

export interface PerforationConfig {
  pattern: PerforationPattern;
  holeDiameterMm: number;
  spacingMm: number;
  startHeightNorm: number;          // 0–1 along vessel height
  endHeightNorm: number;            // 0–1 along vessel height
}

// ---- Foot -----------------------------------------------------------------

export type FootStyle = 'trimmed' | 'flat' | 'recessed' | 'pedestal' | 'chamfered' | 'rounded' | 'undercut' | 'angled';

export interface FootComponent {
  style: FootStyle;
  heightMm: number;
  diameterMm: number;
  innerDiameterMm: number;
  drainFlangeMm?: number;           // collar height below puck around drain hole (pourover/dripper)
  pedestalParams?: PedestalParams;  // active when style === 'pedestal' (Gap 1)
  customPath?: Point[];             // overrides style-based geometry when present
}

export interface PedestalParams {
  stemHeightMm: number;
  stemDiameterMidMm: number;       // tapers; mid is narrowest point
  baseDiameterMm: number;
}

// ---- Rim ------------------------------------------------------------------

export interface RimConfig {
  typeKey: string;
  flareMm: number;
  lipHeightMm: number;
  overHangMm: number;
  customPath?: Point[];             // overrides rimGeometry() when present
}

// ---- Lid ------------------------------------------------------------------

export type LidStyle = 'flat' | 'domed';

export type LidSeatType = 'cap' | 'gallery' | 'flange' | 'inset' | 'plug';

export interface LidComponent {
  style: LidStyle;
  params: LidParams;
}

export interface LidParams {
  heightMm: number;
  overlapMm: number;
  knobHeightMm: number;
  knobDiameterMm: number;
  ventHole?: {
    diameterMm: number;
    /** 0 = lid base, 1 = knob base. Default 1 (knob base) for backward compat. */
    positionNorm?: number;
    /** Number of holes around the lid. Default 1 (single centered hole). */
    count?: number;
  };
  knobStyle?: 'button' | 'mushroom' | 'loop' | 'sculptural' | 'recessed';
  seatType: LidSeatType;
  galleryDepthMm?: number;    // active when seatType === 'gallery'
  flangeDepthMm?: number;     // active when seatType === 'flange' or 'plug'
  insetDepthMm?: number;      // active when seatType === 'inset' (default 5)
  lidWallThicknessMm?: number; // overrides default (vessel wt * 0.7)
  domeCurvature?: number;     // 0 = barely curved, 1 = hemispherical (default 0.5)
  customOuterPath?: Point[];  // overrides style-based outerPath when present
}

// ---- Handle ---------------------------------------------------------------

export type HandleStyle =
  | 'pulled' | 'slab' | 'extruded' | 'lug'
  | 's-curve' | 'ear' | 'volute'
  | 'wide-strap' | 'narrow-strap'
  | 'tab-lug' | 'vertical-lug'
  | 'bail' | 'bridge'
  | 'd-handle';

export interface HandleComponent {
  style: HandleStyle;
  attachTop: number;                // normalized 0–1 along vessel height
  attachBottom: number;             // normalized 0–1 along vessel height
  loopParams?: LoopParams;          // active when style !== 'lug'
  lugParams?: LugParams;            // active when style === 'lug' (Gap 3)
  customOuterPoints?: Point[];      // overrides style-based outerPath when present
}

export type HandleCrossSection = 'round' | 'oval' | 'flat' | 'D-section';

export interface LoopParams {
  projectionMm: number;
  widthMm: number;
  thicknessMm: number;
  /** Cross-section shape of the handle body. Default: 'oval'. */
  crossSection?: HandleCrossSection;
}

export interface LugParams {
  projectionMm: number;
  widthMm: number;
  thicknessMm: number;
}

// ---- Spout ----------------------------------------------------------------

export type SpoutStyle =
  | 'pulled' | 'pinched' | 'extruded' | 'thrown'
  | 'deep-v' | 'folded-lip'
  | 'tapered-tubular' | 's-curve-spout' | 'gooseneck'
  | 'angular-cut'
  | 'open-trough' | 'double-lip'
  | 'beak-short' | 'beak-long'
  | 'duck-bill'
  | 'strainer'
  | 'cruet';

export interface SpoutComponent {
  style: SpoutStyle;
  attachHeightNorm: number;         // normalized 0–1 along vessel height
  lengthMm: number;
  baseDiameterMm: number;
  tipDiameterMm: number;
  angleDeg: number;
  customOuterPath?: Point[];
}

// ---- Insert ---------------------------------------------------------------

export type InsertStyle = 'strainer' | 'filter' | 'shelf';

export interface InsertComponent {
  style: InsertStyle;
  heightNorm: number;               // normalized 0–1 along interior height
  diameterMm: number;
}

// ---- Set configuration ----------------------------------------------------

export type SetMode = 'nesting' | 'stacking';

export interface SetConfig {
  mode: SetMode;
  count: number;
  nestingGapMm: number;
  stackingLedgeMm: number;
}

// ---- Clay body ------------------------------------------------------------

export interface ClayBody {
  key: string;
  name: string;
  shrinkage: number;                // decimal, e.g. 0.12 = 12%
  density: number;                  // g/cm3
  firingTempC: number;
  description: string;
  source?: string;                  // origin location for foraged/wild clay
  cone?: string;                    // firing cone (e.g. "6", "06–02")
}

// ---- Firing schedule selection ---------------------------------------------

export interface FiringScheduleSelection {
  key: string;
  name: string;
  category: string;
  cone: string;
  peakTempF: number;
  approxDurationHours: number;
}

// ---- Glaze selection ------------------------------------------------------

export interface GlazeSelection {
  key: string;
  name: string;
  brand: string;
  cone: string;
  surface: string;
  color: string;
  notes: string;
}

// ---- Lifecycle tracking ---------------------------------------------------

export const LIFECYCLE_STAGES = [
  'throwing', 'trimming', 'greenware', 'bone-dry',
  'bisque-firing', 'bisque', 'glazing', 'glaze-firing',
  'finished', 'reclaim', 'seconds',
] as const;

export type LifecycleStage = typeof LIFECYCLE_STAGES[number];

export const LIFECYCLE_PIPELINE: LifecycleStage[] = [
  'throwing', 'trimming', 'greenware', 'bone-dry',
  'bisque-firing', 'bisque', 'glazing', 'glaze-firing', 'finished',
];

export interface LifecycleEvent {
  stage: LifecycleStage;
  timestamp: string;
  notes?: string;
}

export const STAGE_LABELS: Record<LifecycleStage, string> = {
  'throwing': 'Throwing',
  'trimming': 'Trimming',
  'greenware': 'Greenware',
  'bone-dry': 'Bone Dry',
  'bisque-firing': 'Bisque Firing',
  'bisque': 'Bisque',
  'glazing': 'Glazing',
  'glaze-firing': 'Glaze Firing',
  'finished': 'Finished',
  'reclaim': 'Reclaimed',
  'seconds': 'Seconds',
};

export const STAGE_COLORS: Record<LifecycleStage, string> = {
  'throwing': '#a8a29e',
  'trimming': '#a8a29e',
  'greenware': '#a3c9a8',
  'bone-dry': '#d4c5a9',
  'bisque-firing': '#e8a87c',
  'bisque': '#c9956b',
  'glazing': '#7fb3d3',
  'glaze-firing': '#e8a87c',
  'finished': '#6b8f71',
  'reclaim': '#78716c',
  'seconds': '#78716c',
};

// ---- Root design document -------------------------------------------------

export interface PotteryDesign {
  schemaVersion: number;            // increment when shape changes
  id?: string;                      // undefined for unsaved; cleared on template hydration
  userId?: string;
  meta: DesignMeta;
  vessel: VesselComponent;
  foot: FootComponent;
  rim: RimConfig;
  lid?: LidComponent;
  handle?: HandleComponent;
  spout?: SpoutComponent;
  insert?: InsertComponent;
  setConfig?: SetConfig;
  clayBody: ClayBody;
  glazes: GlazeSelection[];
  firingSchedule?: FiringScheduleSelection;
  firingNotes: string;
  forkedFrom?: string;               // entry ID this was forked from
  _unknown?: Record<string, unknown>;
  companions?: CompanionComponent[];
  inspirationUrl?: string;
  firedPhotoUrl?: string;
  firedPhotos?: string[];
  inspoPhotos?: string[];
  tags?: string[];
  lifecycleStage: LifecycleStage;
  lifecycleHistory: LifecycleEvent[];
}

// ---- Companion forms (v1.1) -----------------------------------------------

export type CompanionJoinStyle = 'neck' | 'shoulder' | 'step';

export interface CompanionComponent {
  profileKey: string;               // key into PROFILES, or 'custom'
  customPoints?: Point[];
  heightMm: number;
  rimDiameterMm: number;
  baseDiameterMm: number;
  joinHeightNorm: number;           // 0–1 along primary vessel height where this joins
  joinStyle: CompanionJoinStyle;
}

export interface CompanionGeometry {
  /** Combined outer wall profile after join transition. */
  outerPath: ProfilePoint[];
  /** Combined inner wall profile after join transition. */
  innerPath: ProfilePoint[];
  /** Join transition point height in mm. */
  joinHeightMm: number;
}

// ---- Computed results -----------------------------------------------------

export interface VolumeResult {
  interiorMl: number;
  firedInteriorMl: number;          // after shrinkage
  wallCm3: number;
  clayWeightG: number;
  glazeAreaCm2: number;
  cgHeightMm: number;               // center of gravity height from base
}

// ---- Balance / CG suggestion -----------------------------------------------

export interface BalanceVisualization {
  /** CG point in vessel coordinates (x=0, y=height from base in mm). */
  cgPoint: Point;
  /** Lever line from handle grip center through CG. */
  leverLine: { from: Point; to: Point };
  /** Perpendicular to lever line through CG — optimal spout direction. */
  perpendicularLine: { from: Point; to: Point };
}

export interface BalanceSuggestion {
  handle: { attachTop: number; attachBottom: number } | null;
  spout: { attachHeightNorm: number; angleDeg: number } | null;
  visualization: BalanceVisualization;
}

// ---- Assembly results -----------------------------------------------------

/**
 * A rendered profile is the fully resolved set of SVG-ready path data
 * for one vessel instance (original, or one copy in a nesting/stacking set).
 */
export interface RenderedProfile {
  /** Outer wall path as [radius, height] pairs in mm. */
  outerWall: ProfilePoint[];
  /** Inner wall path as [radius, height] pairs in mm. */
  innerWall: ProfilePoint[];
  /** Floor line connecting inner wall bottom to centerline. */
  floorLine: ProfilePoint[];
  /** Rim profile path data. */
  rimPath: ProfilePoint[];
  /** Vertical offset from the base (used for stacking). */
  offsetY: number;
  /** Scale factor relative to the primary (used for nesting). */
  scale: number;
  /** Additive radius offset in mm (used for nesting). */
  radiusOffset: number;
  /** Label for this instance, e.g. "1 of 4". */
  label: string;
}

export interface FootGeometry {
  style: FootStyle;
  /** Outer boundary of the foot as [radius, height] pairs. */
  outerPath: ProfilePoint[];
  /** Inner boundary of the foot (foot ring inner wall). */
  innerPath: ProfilePoint[];
  /** Pedestal stem path, present when style === 'pedestal'. */
  pedestalPath?: ProfilePoint[];
  /** Base disc path for pedestal foot. */
  basePath?: ProfilePoint[];
  /** Drain collar path extending below the puck (pourover/dripper). */
  drainFlangePath?: ProfilePoint[];
}

export interface RimModification {
  /** Gallery ledge profile to overlay on the vessel rim (right side only). */
  galleryPath: ProfilePoint[];
}

export interface LidGeometry {
  style: LidStyle;
  seatType: LidSeatType;
  /** Outer lid surface as [radius, height] pairs. */
  outerPath: ProfilePoint[];
  /** Inner lid surface (visible in cross-section). */
  innerPath: ProfilePoint[];
  /** Knob outline as [radius, height] pairs. */
  knobPath: ProfilePoint[];
  /** Inner arch for loop-style knobs (renders the hole). */
  knobInnerPath?: ProfilePoint[];
  /** Seat contact geometry (flange, plug, skirt, or contact edge). */
  seatPath: ProfilePoint[];
  /** Vent hole notch path, present when ventHole is configured. */
  ventHolePath?: ProfilePoint[];
  /** Vertical offset for the lid above the vessel top. */
  liftOffsetMm: number;
  /** Gallery rim modification, present when seatType === 'gallery'. */
  rimModification?: RimModification;
}

export interface HandleGeometry {
  style: HandleStyle;
  /** Whether this handle is rendered on both sides (true for lug). */
  bilateral: boolean;
  /**
   * Outer profile of the handle as [x, y] pairs in mm,
   * positioned relative to the vessel attachment points.
   */
  outerPath: Point[];
  /**
   * Inner profile of the handle (the inside of the loop or lug).
   */
  innerPath: Point[];
  /** Attachment zone on the vessel — top point in mm from base. */
  attachTopMm: number;
  /** Attachment zone on the vessel — bottom point in mm from base. */
  attachBottomMm: number;
  /** Projection distance from the vessel wall. */
  projectionMm: number;
  /** Width of the handle cross-section in mm. */
  widthMm: number;
  /** Thickness of the handle cross-section in mm. */
  thicknessMm: number;
  /** Cross-section shape. */
  crossSection: HandleCrossSection;
}

export interface SpoutGeometry {
  style: SpoutStyle;
  /** Outer profile of the spout as [x, y] pairs in mm. */
  outerPath: Point[];
  /** Inner profile (bore) of the spout as [x, y] pairs in mm. */
  innerPath: Point[];
  /** Attachment point on the vessel wall in mm from base. */
  attachHeightMm: number;
  /** Angle of the spout from horizontal in degrees. */
  angleDeg: number;
}

export interface AssemblyResult {
  profiles: RenderedProfile[];
  footGeometry: FootGeometry;
  lidGeometry?: LidGeometry;
  handleGeometry?: HandleGeometry;
  spoutGeometry?: SpoutGeometry;
  companionGeometry?: CompanionGeometry[];
  /** true when height / rimDiameter < 0.15 (Gap 6 — flat forms). */
  isFlat: boolean;
}

// ---- Profile validation ---------------------------------------------------

export type ProfileValidationError =
  | 'too_few_points'
  | 'self_intersecting'
  | 'negative_wall_thickness';

export interface ProfileValidation {
  valid: boolean;
  error?: ProfileValidationError;
}

// ---- Isometric projection -------------------------------------------------

export interface IsoParams {
  /** Isometric tilt angle in degrees (typically 30). */
  angleDeg: number;
  /** Center X of the viewport in SVG px. */
  cx: number;
  /** Center Y of the viewport in SVG px. */
  cy: number;
  /** Scale factor: mm to SVG px. */
  scale: number;
  /** Whether to show the lid lifted above the body. */
  showLid: boolean;
  /** Lid lift distance in mm (visual separation above the body). */
  lidLiftMm: number;
  /** Foot drop distance in mm (exploded view separation below the body). */
  footDropMm?: number;
  /** Handle horizontal shift in mm (exploded view separation from the body). */
  handleShiftMm?: number;
  /** Spout horizontal shift in mm (exploded view separation from the body). */
  spoutShiftMm?: number;
}

/**
 * The output of the isometric projection. Each field contains
 * SVG path `d` attribute strings or element descriptors, grouped
 * by stroke-weight level.
 */
export interface IsoGeometry {
  /** Filled regions (lowest layer) — underside shadow, foot ring mass. */
  fill: IsoPath[];
  /** Outline-weight paths (2.0px solid) — outer silhouette. */
  outline: IsoPath[];
  /** Structural-weight paths (1.0px solid) — inner walls, foot, lid, handle. */
  structural: IsoPath[];
  /** Construction-weight paths (0.4px dashed) — centerline, hidden geometry. */
  construction: IsoPath[];
  /** Top rim ellipse. */
  topEllipse: IsoEllipse;
  /** Inner rim ellipse (visible from slightly above). */
  innerEllipse?: IsoEllipse;
  /** Foot bottom ellipse. */
  footEllipse?: IsoEllipse;
  /** Lid ellipse, when lid is present. */
  lidEllipse?: IsoEllipse;
}

export interface IsoPath {
  /** SVG path `d` attribute value. */
  d: string;
  /** Human-readable label for debugging. */
  label: string;
}

export interface IsoEllipse {
  /** Center X in SVG px. */
  cx: number;
  /** Center Y in SVG px. */
  cy: number;
  /** Horizontal radius in SVG px. */
  rx: number;
  /** Vertical radius in SVG px (foreshortened). */
  ry: number;
  /** Stroke level for this ellipse. */
  strokeLevel: 'outline' | 'structural' | 'construction';
}

// ---- Design actions (state reducer) ---------------------------------------

export type DesignAction =
  | { type: 'SET_PROFILE'; profileKey: string }
  | { type: 'SET_BODY'; patch: Partial<VesselComponent> }
  | { type: 'SET_RIM'; patch: Partial<RimConfig> }
  | { type: 'SET_FOOT'; patch: Partial<FootComponent> }
  | { type: 'SET_LID'; lid: LidComponent | null }
  | { type: 'SET_HANDLE'; handle: HandleComponent | null }
  | { type: 'SET_SPOUT'; spout: SpoutComponent | null }
  | { type: 'SET_INSERT'; insert: InsertComponent | null }
  | { type: 'SET_CONFIG'; patch: Partial<SetConfig> }
  | { type: 'SET_CLAY'; clayKey: string }
  | { type: 'SET_CLAY_CUSTOM'; patch: Partial<ClayBody> }
  | { type: 'SET_FORKED_FROM'; id: string }
  | { type: 'SET_NOTES'; notes: string }
  | { type: 'SET_NAME'; name: string }
  | { type: 'LOAD_ENTRY'; design: PotteryDesign }
  | { type: 'SET_ENTRY_ID'; id: string }
  | { type: 'SET_INSPIRATION_URL'; url: string }
  | { type: 'SET_FIRED_PHOTO_URL'; url: string }
  | { type: 'ADD_FIRED_PHOTO'; path: string }
  | { type: 'REMOVE_FIRED_PHOTO'; index: number }
  | { type: 'ADD_INSPO_PHOTO'; path: string }
  | { type: 'REMOVE_INSPO_PHOTO'; index: number }
  | { type: 'ADD_COMPANION'; companion: CompanionComponent }
  | { type: 'REMOVE_COMPANION'; index: number }
  | { type: 'SET_COMPANION'; index: number; patch: Partial<CompanionComponent> }
  | { type: 'SET_PERFORATIONS'; perforations: PerforationConfig | null }
  | { type: 'ADD_GLAZE'; glazeKey: string }
  | { type: 'REMOVE_GLAZE'; index: number }
  | { type: 'SET_GLAZE_NOTES'; index: number; notes: string }
  | { type: 'REORDER_GLAZES'; from: number; to: number }
  | { type: 'SET_FIRING_SCHEDULE'; scheduleKey: string | null }
  | { type: 'SET_LIFECYCLE_STAGE'; stage: LifecycleStage; notes?: string }
  | { type: 'ADD_TAG'; tag: string }
  | { type: 'REMOVE_TAG'; tag: string }
  | { type: 'RESET' };
