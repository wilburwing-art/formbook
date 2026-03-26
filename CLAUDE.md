# CLAUDE.md — formbook

A potter's studio journal. The archive of documented forms is the product. The design session
is the input mechanism. The cross-section and isometric views are the technical plates in the
journal entry. The rib tool is what falls out when a journal entry is complete.

Target user: intermediate to expert production potter, 2–10 years throwing seriously, building
or refining a personal system for documenting and reproducing forms consistently.

---

## Product Framing

A journal entry for a single form contains:
- The form's profile (drawn or built from a preset)
- Key dimensions annotated
- Clay body + shrinkage compensation
- Firing notes (freetext)
- The composed page: isometric view + cross-section + dimension plate + rib silhouette
- The rib tool SVG (derived from the profile, ready to cut or print)

The personal library is a searchable archive of all journal entries. It is the reason to return.
It requires auth and persistent storage from day one.

The social layer (v1.1) lets potters make individual journal entries public, showing the chain:
inspiration source → drawing → documented form → (eventually) fired result. This is the story
no other platform tells.

---

## Scope

### MVP (this build)
- Auth (Supabase email/password, no OAuth in MVP)
- Personal form library: save, name, tag, retrieve
- Design workspace: profile editor + parameter panels + composed page view
- Isometric pen-style SVG renderer (primary view)
- Cross-section SVG renderer (companion technical plate)
- Composed page export: isometric + cross-section + dimensions + rib silhouette on one sheet
- Standalone rib tool SVG export
- PNG screenshot export
- Print stylesheet (clean journal page)
- URL-based template hydration: `?template=<entry_id>` opens a copy with `id` cleared
- Responsive at 375 / 768 / 1280 px
- Light/dark theme with persistence

### Deferred to v1.1
- Social feed (`/feed`)
- Public profiles (`/profile/[username]`)
- Public form entries (`/entry/[id]`)
- Making entries public + rib tool sharing
- Inspiration source linking (attach a reference image to a journal entry)
- Fired result photo attachment
- Gap 2: Compound forms / companions (see note below)
- Gap 4: Perforated body forms (see note below)

**Gap 2 note:** Compound forms involve a second vessel profile joined to the first (e.g., a
bottle with a distinct shoulder and neck). The current `PotteryDesign` type has no slot for a
second `VesselComponent`. When this is designed for v1.1, it will require either a
`companions?: CompanionComponent[]` field (already stubbed in comments) or a profile-segment
model. The current architecture does not rule either out, but deliberately does not stub it.

**Gap 4 note:** Perforated body forms (berry bowls, colanders) require a perforation pattern
layer in the cross-section and isometric renderers. The current type has a commented
`perforations?: PerforationConfig` stub on `VesselComponent`. No rendering logic is written
until v1.1.

Do not scaffold or stub any v1.1 route or feature beyond the type comments noted above.
Their absence is intentional.

### Deferred to v1.2+

Ideas and long-range features. No design work until v1.1 ships.

- **"Inquire about this piece" button** — on public entries, lets a visitor express interest
  in purchasing or commissioning the form from the potter. Needs a contact/inquiry flow, not
  just a mailto link.
- **Kiln space community forum** — rent-a-kiln / shared-studio matchmaking. Entirely separate
  product surface; evaluate whether it belongs in Formbook or is its own thing.
- **Multiple fired-result photos per entry** — v1.1 has a single fired photo attachment;
  extend to a gallery (before/after, multiple angles, glaze tests on the same form).
- **AI form generation from description** — "describe the bowl you want" → generates a
  PotteryDesign + rib tool SVG. Could also feed into ordering a physical rib from a 3D
  printer or commissioning the piece from a local potter.
- **AI aesthetic matching from photos** — upload a photo of your dining room, garden, or
  space; AI analyzes the aesthetic and recommends or generates ceramic forms that complement
  it. Pipeline: photo → style analysis → Formbook technical drawings → rib tool / commission
  flow. Combines the AI generation layer with the inquiry/commissioning feature above.
- **Native app cross-platform testing** — shared test spec that each platform runner
  interprets (React Native / Swift / Kotlin), with agents dispatched per platform in
  parallel. Requires native projects to exist first. Architecture: a common YAML or JSON
  test spec defines user flows and assertions; platform-specific runners (XCUITest for iOS,
  Espresso for Android, Playwright for web) consume the spec and execute against their
  respective builds. Parallel Claude Code agents each own one platform runner.

---

## Visual Design System

This is the highest-priority constraint. Define the visual language before writing any
renderer. Every SVG output must conform to it.

### Reference aesthetic

Industrial design studio drawings. Not a loose artist's sketchbook, not a CAD tool. Confident
pen work with technical intent. Clean ellipses, deliberate line weight hierarchy, construction
lines left visible. The warmth comes from medium and hand, not from looseness. See the
reference images in `/docs/reference/` before writing any renderer.

### Ink and paper

| Token | Value | Usage |
|---|---|---|
| `--ink` | `#1c1917` | All strokes. Warm near-black, not pure black. |
| `--ink-light` | `#57534e` | Construction lines, hidden geometry, annotations |
| `--ink-faint` | `#a8a29e` | Grid, background texture hints |
| `--paper` | `#ffffff` | Background. Pure white, not cream. |
| `--paper-warm` | `#fafaf9` | Journal page background in composed view |

Dark theme inverts: `--ink` becomes `#e7e5e4`, `--paper` becomes `#0c0a09`.

### Four-level stroke weight hierarchy

This hierarchy is the entire visual language. Every line in every SVG renderer belongs to
exactly one level.

| Level | CSS var | Weight | Style | Usage |
|---|---|---|---|---|
| Outline | `--stroke-outline` | 2.0px | Solid | Outer silhouette of the form |
| Structural | `--stroke-structural` | 1.0px | Solid | Interior walls, rim, foot ring, lid seat |
| Construction | `--stroke-construction` | 0.4px | Dashed `4 4` | Centerline, hidden geometry, ellipse guides |
| Annotation | `--stroke-annotation` | 0.3px | Solid | Dimension lines, leaders, tick marks |

Never use a stroke weight or style outside this set. Never use color to distinguish line types.
Weight and dash pattern carry all the meaning.

### Typography

| Usage | Font | Size | Weight |
|---|---|---|---|
| Dimension values | IBM Plex Mono | 9px | 400 |
| Form name | Fraunces | 13px | 400 |
| Clay body / notes | IBM Plex Mono | 8px | 400 |
| Panel labels | IBM Plex Mono | 10px | 400 |

Annotations in SVG outputs must be inlined as text elements with `font-family: 'IBM Plex Mono',
monospace`. Do not rely on Tailwind or external stylesheets in exported SVGs.

### Centerline rule

Every cross-section and isometric view always shows the vertical centerline as a fine dashed
construction line. It is never hidden. It grounds the drawing technically.

### Hidden geometry rule

When interior geometry passes behind another element (inner wall behind foot ring, inner lid
surface behind flange), render it at `--stroke-construction` weight and dashed, not omitted.
This is standard drafting practice and is what makes these drawings readable as technical
documents.

---

## The Composed Page

The composed page is the primary export artifact and the primary view in the workspace. It is
not a viewport containing a single renderer. It is a page layout containing multiple plates.

### Page layout (portrait, A4 proportions)

```
┌─────────────────────────────────────────────┐
│  [Form name]              [Clay body]        │  <- header row, annotation weight
│                                              │
│  ┌──────────────────┐  ┌───────────────┐    │
│  │                  │  │               │    │
│  │   Isometric      │  │  Cross-       │    │
│  │   view           │  │  section      │    │
│  │   (primary)      │  │  + dims       │    │
│  │                  │  │               │    │
│  └──────────────────┘  └───────────────┘    │
│                                              │
│  ┌──────────────────────────────────────┐   │
│  │  Rib silhouette   Key dimensions     │   │  <- dimension plate
│  └──────────────────────────────────────┘   │
│                                              │
│  [Firing notes freetext]                     │  <- annotation weight
│  [Date]  [Shrinkage]  [Fired volume]         │
└─────────────────────────────────────────────┘
```

The composed page is rendered as a single SVG. The isometric and cross-section plates are
sub-SVGs composed into it. The page background is `--paper-warm`. The plates sit on `--paper`.

The composed page is what gets saved to the library, shared publicly, pinned to a studio wall,
and exported as PNG or print.

---

## Renderers

### Renderer 1: Isometric pen-style SVG (PRIMARY)

This replaces `bowl-3d.tsx`. It is not a Three.js wireframe. It is a programmatically
generated SVG that looks like image 5 in the reference set: a three-quarter above-eye-level
isometric view with the four-level stroke hierarchy applied.

**What it draws:**
- Outer silhouette (outline weight): the rotated profile outline as an isometric projection,
  bilateral left and right paths
- Top ellipse (outline weight): the rim opening
- Interior top surface (structural weight): the inner wall visible from above
- Near-edge construction lines (construction weight): the visible near meridian of the vessel
  body — this is what creates the "panel" look in the reference images. See projection notes
  below for exactly which lines are drawn.
- Foot ring (structural weight)
- Handle, if present (structural weight for outer; construction for hidden attachment geometry)
- Spout, if present
- Lid, if present: shown lifted slightly above the body (as in image 5 of the reference set)
- Pedestal stem, if foot style is pedestal

**Projection parameters:**
- Angle: 30 degrees from horizontal for the top ellipse (standard isometric)
- Eye level: slightly above the form, so the interior rim is just barely visible
- No perspective distortion. True isometric.
- Form is centered in the viewport with breathing room on all sides

**What it does NOT do:**
- No drag-to-rotate
- No shading or fill (the reference images are line-only)
- No textures

**Implementation approach:**

Generate the isometric projection mathematically from the same profile points used by the
cross-section renderer. The profile is a set of (r, y) points in mm.

The vessel is rotationally symmetric. The isometric view shows it from the front-right-above
position. Project each profile point to SVG coordinates as follows:

```
// Right silhouette (positive r side):
x_svg = cx + r * cos(30°)
y_svg = cy - y + r * sin(30°)    // foreshortened vertical

// Left silhouette (mirrored):
x_svg = cx - r * cos(30°)
y_svg = cy - y + r * sin(30°)
```

where `cx, cy` is the viewport center and `y` is the profile height in px (bottom = 0).

The top ellipse is drawn as an SVG `<ellipse>` with `rx = rimRadius_px` and
`ry = rimRadius_px * sin(30°)`.

**Construction lines in the isometric view:**

For a rotationally symmetric vessel viewed from the front-right-above position:
- The front meridian (0°) projects to the near vertical centerline of the silhouette. Draw
  this as a dashed construction line at `x = cx` running the height of the form.
- The 90° and 270° meridians both project onto the outer silhouette edges and are not drawn
  separately.
- The 180° (rear) meridian is hidden behind the body. Draw it dashed at construction weight
  behind the form if it adds depth — only if the eye level makes any portion of the rear
  interior visible.

The "panel" effect in the reference images comes from: (1) the near centerline, (2) the inner
rim edge visible from slightly above, and (3) the top ellipse. Do not add arbitrary vertical
lines beyond these.

This is new geometry code, not a port. Write it in `lib/geometry/isometric.ts`.

### Renderer 2: Cross-section SVG (COMPANION)

Port from throwform App.jsx:106-393 with the following changes applied during the port, not
after:
- Apply the four-level stroke hierarchy from day one. Never use a single stroke weight.
- Centerline always rendered (construction weight, dashed)
- Hidden geometry rendered dashed (construction weight), not omitted
- Background transparent (the cross-section plate sits inside the composed page)
- Dimension annotations use IBM Plex Mono at 9px
- `inlineStyles` prop: when true, calls `resolveCssVars()` from `lib/export/svg.ts` to
  replace all CSS variable references with static hex values before returning the SVG string.
  See SVG Serializer section for how this works. Do not implement ad-hoc var resolution in
  the renderer itself.
- `showDims` prop: when false, omits annotation layer (used in composed page thumbnails)

Gap renderers (all applied during port):
- Pedestal stem between body bottom and base disc (Gap 1)
- Bilateral lug handles (Gap 3)
- Lid vent hole notch (Gap 5)
- Horizontal-emphasis layout when `assembly.isFlat` (Gap 6)

### Renderer 3: Rib silhouette SVG

A clean, print-ready outline of the rib tool profile. No dimensions, no annotations. Just the
silhouette at 1:1 scale with a registration mark and form name. This is what goes to a laser
cutter or gets printed and cut out.

Derived from `lib/export/rib-tool.ts`. Rendered as its own plate within the composed page and
also exportable as a standalone SVG.

---

## State Management

`useDesign` owns all design state via `useReducer`. All mutations go through dispatch. No
`useState` for design fields anywhere.

### Full return type (define before any component is written)

```typescript
export interface UseDesignReturn {
  // Core state
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;

  // Derived geometry (useMemo, never stored)
  assembly: AssemblyResult;
  volumes: VolumeResult;

  // Units
  units: 'mm' | 'in';
  setUnits: (u: 'mm' | 'in') => void;
  fmt: (mm: number) => string;

  // View
  activeView: 'composed' | 'isometric' | 'cross-section';
  setActiveView: (v: 'composed' | 'isometric' | 'cross-section') => void;

  // Library persistence
  saveEntry: () => Promise<void>;
  isSaving: boolean;
  lastSaved: Date | null;
  hasUnsavedChanges: boolean;     // true after any dispatch since last save
  isAuthenticated: boolean;
  saveError: string | null;

  // Export
  exportComposedPng: () => Promise<void>;
  exportComposedSvg: () => Promise<void>;
  exportRibTool: () => void;
  exportPrint: () => void;
}
```

### DesignAction union (in `lib/geometry/types.ts`)

```typescript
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
  | { type: 'SET_NOTES'; notes: string }
  | { type: 'SET_NAME'; name: string }
  | { type: 'LOAD_ENTRY'; design: PotteryDesign }   // ?template= hydration, clears id
  | { type: 'SET_ENTRY_ID'; id: string }            // set id after Supabase insert
  | { type: 'RESET' };
```

Reducer logic in `lib/geometry/reducer.ts`, not inside the hook.

---

## Type Definitions

All types in `lib/geometry/types.ts`.

```typescript
export interface PotteryDesign {
  schemaVersion: number;            // increment when shape changes; used by deserializer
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
  firingNotes: string;
  _unknown?: Record<string, unknown>; // forward-compat: unknown fields preserved on round-trip
  // v1.1: companions?: CompanionComponent[];
  // v1.1: inspirationUrl?: string;
  // v1.1: firedPhotoUrl?: string;
}

export interface DesignMeta {
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface VesselComponent {
  profileKey: string;               // key into PROFILES, or 'custom'
  customPoints?: Point[];
  heightMm: number;
  rimDiameterMm: number;
  baseDiameterMm: number;
  wallThicknessMm: number;
  floorThicknessMm: number;
  interiorDepthMm: number;
  // v1.1: perforations?: PerforationConfig;
}

export interface FootComponent {
  style: 'trimmed' | 'flat' | 'recessed' | 'pedestal';
  heightMm: number;
  diameterMm: number;
  innerDiameterMm: number;
  pedestalParams?: PedestalParams;  // active when style === 'pedestal' (Gap 1)
}

export interface PedestalParams {
  stemHeightMm: number;
  stemDiameterMidMm: number;        // tapers; mid is narrowest point
  baseDiameterMm: number;
}

export interface RimConfig {
  typeKey: string;
  flareMm: number;
  lipHeightMm: number;
  overHangMm: number;
}

export interface LidComponent {
  style: 'flat' | 'domed' | 'inset' | 'flange';
  params: LidParams;
}

export interface LidParams {
  heightMm: number;
  overlapMm: number;
  knobHeightMm: number;
  knobDiameterMm: number;
  ventHole?: { diameterMm: number }; // Gap 5
}

export interface HandleComponent {
  style: 'pulled' | 'slab' | 'extruded' | 'lug';
  attachTop: number;                // normalized 0-1
  attachBottom: number;
  loopParams?: LoopParams;          // active when style !== 'lug'
  lugParams?: LugParams;            // active when style === 'lug' (Gap 3)
}

export interface LoopParams {
  projectionMm: number;
  widthMm: number;
  thicknessMm: number;
}

export interface LugParams {
  projectionMm: number;
  widthMm: number;
  thicknessMm: number;
}

export interface SpoutComponent {
  style: 'pulled' | 'pinched' | 'extruded' | 'thrown';
  attachHeightNorm: number;
  lengthMm: number;
  baseDiameterMm: number;
  tipDiameterMm: number;
  angleDeg: number;
}

export interface InsertComponent {
  style: 'strainer' | 'filter' | 'shelf';
  heightNorm: number;
  diameterMm: number;
}

export interface SetConfig {
  mode: 'nesting' | 'stacking';
  count: number;
  nestingGapMm: number;
  stackingLedgeMm: number;
}

export interface ClayBody {
  key: string;
  name: string;
  shrinkage: number;                // decimal, e.g. 0.12
  density: number;                  // g/cm3
  firingTempC: number;
  description: string;
}

export interface Point { x: number; y: number; }

export interface VolumeResult {
  interiorMl: number;
  firedInteriorMl: number;          // after shrinkage
  wallCm3: number;
  clayWeightG: number;
  glazeAreaCm2: number;
}

export interface AssemblyResult {
  profiles: RenderedProfile[];
  footGeometry: FootGeometry;
  lidGeometry?: LidGeometry;
  handleGeometry?: HandleGeometry;
  spoutGeometry?: SpoutGeometry;
  isFlat: boolean;                  // height / rimDiameter < 0.15 (Gap 6)
}
```

---

## Custom Profile Validation

The custom profile editor must validate points before passing them to `composeAssembly()`.
Invalid profiles must never reach the renderers. Apply these checks in
`lib/geometry/profiles.ts` as `validateCustomPoints(points: Point[]): ProfileValidation`:

```typescript
export interface ProfileValidation {
  valid: boolean;
  error?: 'too_few_points' | 'self_intersecting' | 'negative_wall_thickness';
}
```

Rules:
- Minimum 3 points
- Profile must be monotonically ordered in y (no backtracking vertically)
- After `genInner()` is applied, no inner wall point may have r <= 0 (wall thickness gone
  negative). If this occurs, clamp `wallThicknessMm` to the minimum value that keeps all
  inner points positive, and surface a warning to the user via a stat in the stats bar.

When `validateCustomPoints` returns invalid, the renderers receive the last valid assembly
and a validation banner is shown above the composed page view. The export actions remain
available on the last valid state.

---

## SVG Serializer

`lib/export/svg.ts` is the single place where CSS variable references are resolved to static
values for export. No renderer implements its own var resolution. Two functions handle the
sync/async split:

```typescript
// Synchronous: resolves all var(--token) references to static hex values.
// No font embedding. Used by renderer `inlineStyles` prop.
export function resolveCssVars(
  svgString: string,
  theme: 'light' | 'dark',
): string

// Async: resolves CSS vars AND embeds fonts as base64 @font-face declarations.
// Dynamically imports lib/export/fonts.ts to avoid bundling font data eagerly.
// Used only in the export path (composed SVG download, PNG screenshot).
export async function resolveCssVarsWithFonts(
  svgString: string,
  theme: 'light' | 'dark',
): Promise<string>
```

Both use a static token map (not `getComputedStyle`) to guarantee deterministic output in
both browser and server contexts. The token map is derived from the CSS vars defined in
`globals.css` and must be kept in sync with it manually. Do not call `getComputedStyle`
inside the export path.

`resolveCssVarsWithFonts` injects a `<defs><style>` block into the SVG containing IBM Plex
Mono and Fraunces as base64-encoded `@font-face` declarations. The font files are loaded via
dynamic `import('./fonts')` in `lib/export/fonts.ts` and bundled at build time. This is
required for both the standalone SVG export and the PNG screenshot path.

Renderers use the `inlineStyles` prop as a boolean flag that triggers calling `resolveCssVars`
(sync, no fonts) before returning the SVG string. They do not contain any token-resolution
logic themselves.

---

## PNG Screenshot Export

Do not use `html2canvas`. It has known failure modes with SVG rendering, CSS variable
resolution, and custom fonts that make it unreliable for this use case.

### Primary approach: `resvg-js`

The composed page is already a self-contained SVG after `resolveCssVarsWithFonts()`. The
screenshot pipeline:

1. Call `exportComposedSvgString()` (async) to get the fully serialized SVG string with CSS
   vars resolved and fonts base64-embedded.
2. Pass the SVG string to `resvg-js` for rasterization:

```typescript
import { Resvg } from '@resvg/resvg-js';

export async function svgToPng(svgString: string, scale = 2): Promise<Blob> {
  const resvg = new Resvg(svgString, { fitTo: { mode: 'zoom', value: scale } });
  const pngData = resvg.render();
  return new Blob([pngData.asPng()], { type: 'image/png' });
}
```

This approach works fully client-side, has no DOM dependency, and handles embedded fonts
correctly because the font data is already inside the SVG.

### Fallback approach: native Canvas + drawImage

If `resvg-js` WASM is unavailable (e.g., in certain CSP environments), fall back to:

1. Get the serialized SVG via `exportComposedSvgString()` (fonts already embedded).
2. Create a Blob URL from the SVG string.
3. Draw to an offscreen canvas with `drawImage`.
4. Export via `canvas.toBlob('image/png')`.

Use the resvg-js path by default. Detect and log which path was taken.

---

## `composed_svg` Lifecycle

The `composed_svg` column in Supabase stores the serialized composed page SVG for use as
a library thumbnail. The following rules govern when it is written and read:

**On save:** `saveEntry()` always regenerates `composed_svg` from the current design state
before writing to Supabase. There is no dirty flag for the thumbnail — it is always fresh
on save. `saveEntry()` awaits `getComposedSvgString()` (async, returns `Promise<string>`)
to get the serialized SVG before writing.

**On library load:** The library grid renders the stored `composed_svg` directly as an inline
SVG thumbnail. No regeneration on read.

**Empty state:** If a library entry has `composed_svg = null` (entries saved before this field
existed, or a save that failed mid-flight), the library card renders a placeholder: the form
name centered in an `--ink-faint` bordered box at the same dimensions as a normal thumbnail.
It does not render a broken image or an empty box.

**Schema version mismatch:** If the deserialized design has a `schemaVersion` lower than
the current version, the stored `composed_svg` is considered stale. Regenerate and re-save
silently on next open. See Serialization section.

---

## Serialization and Schema Versioning

`lib/utils/design-serializer.ts` exports:

```typescript
export const CURRENT_SCHEMA_VERSION = 1;

export function serialize(design: PotteryDesign): string   // JSON.stringify
export function deserialize(raw: string): PotteryDesign    // with migration
```

`deserialize` reads `schemaVersion` from the raw JSON. If it is below
`CURRENT_SCHEMA_VERSION`, it runs the design through a migration chain:

```typescript
const migrations: Record<number, (d: unknown) => unknown> = {
  // 1: (d) => { /* migrate from v0 to v1 */ return d; }
};
```

In MVP, only `schemaVersion: 1` exists and no migrations are needed. Add a migration entry
whenever the `PotteryDesign` shape changes.

### Unknown-field preservation

`deserialize()` uses a `KNOWN_KEYS` set that explicitly lists all expected `PotteryDesign`
top-level keys. Any key in the raw JSON that is not in `KNOWN_KEYS` is collected into the
`_unknown` field. `serialize()` spreads `_unknown` back to the root level (omitting the
`_unknown` key itself) so that forward-written data survives round-trips through older code.

This means a newer version of the schema can add fields, and an older version of the code
will carry them through without loss.

---

## Geometry Library

### Module map

| Module | Source | Purpose |
|---|---|---|
| `lib/geometry/types.ts` | New | Full type tree + DesignAction |
| `lib/geometry/profiles.ts` | geometry.js:1-209 | 16 PROFILES + validateCustomPoints() |
| `lib/geometry/rim-types.ts` | geometry.js:261-440 | 11 RIM_TYPES + rimGeometry() |
| `lib/geometry/clay-bodies.ts` | App.jsx:39-48 | 8 CLAY_BODIES |
| `lib/geometry/volumes.ts` | geometry.js:214-256 | computeVolumes() |
| `lib/geometry/curves.ts` | geometry.js:767-851 + App.jsx:884-901 | Fillet, spline, genInner() |
| `lib/geometry/isometric.ts` | New | Isometric projection from profile points |
| `lib/geometry/assembly.ts` | New | composeAssembly() |
| `lib/geometry/reducer.ts` | New | designReducer(state, action) |
| `lib/geometry/index.ts` | New | Barrel export |
| `lib/export/rib-tool.ts` | geometry.js:449-605 | Rib polygon generator |
| `lib/export/composed-page.ts` | New | async exportComposedSvgString() |
| `lib/export/screenshot.ts` | New | resvg-js wrapper (canvas fallback) |
| `lib/export/print.ts` | New | Print stylesheet helpers |
| `lib/export/svg.ts` | New | resolveCssVars() (sync) + resolveCssVarsWithFonts() (async, lazy font embed) |
| `lib/export/fonts.ts` | New | Base64 font assets (IBM Plex Mono, Fraunces) |
| `lib/utils/units.ts` | New | mm/imperial formatting |
| `lib/utils/design-serializer.ts` | New | serialize() / deserialize() with migrations |

### assembly.ts — design before coding

`composeAssembly()` is the highest-risk module. No throwform analogue. Design fully before
writing any code.

**Inputs:** `PotteryDesign`, `SetConfig | undefined`

**Responsibilities:**
1. Resolve profile points from `vessel.profileKey` (or `vessel.customPoints`)
2. Run `validateCustomPoints()` if `profileKey === 'custom'`. Throw if invalid.
3. Apply `genInner()` / fillet for inner wall
4. Apply rim geometry
5. Nesting: N scaled profiles with gap, label each
6. Stacking: N translated profiles with ledge geometry
7. Foot geometry including pedestal stem (Gap 1)
8. Lid geometry on first profile only
9. Handle geometry: bilateral for lug (Gap 3)
10. Spout geometry
11. Set `isFlat = vessel.heightMm / vessel.rimDiameterMm < 0.15` (Gap 6)
12. Return `AssemblyResult`

Write unit tests for every responsibility before this module is used by any renderer.

### isometric.ts — design before coding

`projectIsometric(profile: Point[], params: IsoParams): IsoGeometry`

**Inputs:** profile points in mm (r, y pairs), vessel/foot/handle dimensions

**Outputs:** SVG path data for each stroke-weight layer (outline, structural, construction)

**Projection:**
- Standard isometric: `x_svg = cx ± r * cos(30°)`, `y_svg = cy - y + r * sin(30°)`
- Right silhouette uses `+r * cos(30°)`, left silhouette uses `-r * cos(30°)`
- Top ellipse: `<ellipse rx=rimRadius ry=rimRadius*sin(30°)>`
- Interior visibility: eye level is slightly above the form; show inner rim edge at structural
  weight
- Near centerline: dashed vertical construction line at `x = cx` for full form height
- Rear meridian: drawn dashed at construction weight only if any portion is visible from the
  chosen eye level (typically it is not)

Write unit tests: given a cylinder profile, left and right output paths are symmetric about
`x = cx`; given a known bowl profile, top ellipse `rx` and `ry` match expected values;
centerline path starts at top of form and ends at bottom.

---

## Supabase Schema (MVP)

Supabase is in MVP scope. Personal storage is not optional.

```sql
create table entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users not null,
  name        text not null default 'Untitled',
  design      jsonb not null,
  composed_svg text,               -- null allowed; see composed_svg lifecycle
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

alter table entries enable row level security;
create policy "owner access" on entries
  for all using (auth.uid() = user_id);

create index on entries (user_id, updated_at desc);
```

`lib/supabase/client.ts` — browser client (anon key)
`lib/supabase/server.ts` — server client (server components only)

---

## Auth and Routing

### Sign-in / sign-up

`/app/auth/page.tsx` — email/password only. No OAuth in MVP. After successful auth, redirect
to the URL stored in the `returnTo` query param if present and same-origin, otherwise redirect
to `/library`.

### Anonymous workspace

`/design` does not gate on auth. Anyone can use the workspace without signing in. Saving is
the auth gate:

1. If unauthenticated, `saveEntry()` serializes the current design to `sessionStorage`,
   then redirects to `/auth?returnTo=/design`.
2. After sign-in, `/design` checks `sessionStorage` for saved state, restores it via
   `LOAD_ENTRY` dispatch, and clears the storage key.
3. `/library` requires auth — it redirects to `/auth?returnTo=/library` if no session.

The Save button shows "Sign in to save" when `isAuthenticated` is false.

### Template hydration

When a user hits `/design?template=<entry_id>`:
1. The design page reads the `template` param, loads the entry, clears `id`, and opens the
   workspace normally.
2. If the user is not signed in, the workspace still opens — auth is only required to save.

The `returnTo` param must be URL-encoded and validated as a same-origin path before use.

---

## Execution Plan

Phases 0–9 are complete. 76 tests passing, zero build errors.

| Phase | Summary | Status |
|---|---|---|
| 0 | Source verification, visual reference | Done |
| 1 | Bootstrap (Next.js, Supabase, vitest, CSS vars, fonts) | Done |
| 2 | Geometry library (types, profiles, rims, clay bodies, volumes, curves, assembly, isometric, reducer, serializer, rib-tool, svg export) | Done |
| 3 | UI primitives (slider, button, card, stat, checkbox, toggle-group, textarea) | Done |
| 4 | Hooks (use-theme, use-units, use-design) | Done |
| 5 | Renderers (cross-section, isometric-view, rib-silhouette, composed-page) | Done |
| 6 | Parameter panels (body, rim, foot, lid, handle, spout, set, clay, notes, custom-profile-editor) | Done |
| 7 | Workspace assembly (form-selector, stats-bar, export-bar, view-switcher, parameter-panel, design-workspace, composed-page export, screenshot, print) | Done |
| 8 | Library and auth (auth page, library page, design page, landing page) | Done |
| 9 | Polish (print, responsive QA, theme toggle, accessibility, empty states) | Done |

### Responsive bottom sheet (375px)

The parameter panel at 375px renders as a bottom sheet using the Vaul `Drawer` component
(`vaul` package). Structure:

- `Drawer.Root` > `Drawer.Trigger` (64px fixed bar at bottom) > `Drawer.Portal` >
  `Drawer.Overlay` + `Drawer.Content`
- 70vh max height. Vaul manages open/close state and swipe gestures.
- `md:hidden` — only renders on mobile. Desktop uses the fixed left sidebar.
- The composed page view is visible behind the collapsed trigger bar.

---

## Project Structure

```
formbook/
├── docs/
│   └── reference/
│       ├── sketch-01.png through sketch-05.png
│       └── reference-frame.svg        # Visual contract — stroke hierarchy
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css                # All CSS vars, font imports, both themes
│   │   ├── auth/
│   │   │   └── page.tsx
│   │   ├── library/
│   │   │   └── page.tsx
│   │   └── design/
│   │       └── page.tsx
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   └── server.ts
│   │   ├── geometry/
│   │   │   ├── types.ts
│   │   │   ├── profiles.ts
│   │   │   ├── profiles.test.ts
│   │   │   ├── rim-types.ts
│   │   │   ├── clay-bodies.ts
│   │   │   ├── volumes.ts
│   │   │   ├── volumes.test.ts
│   │   │   ├── curves.ts
│   │   │   ├── curves.test.ts
│   │   │   ├── isometric.ts
│   │   │   ├── isometric.test.ts
│   │   │   ├── assembly.ts
│   │   │   ├── assembly.test.ts
│   │   │   ├── reducer.ts
│   │   │   ├── reducer.test.ts
│   │   │   ├── integration.test.ts
│   │   │   └── index.ts
│   │   ├── export/
│   │   │   ├── fonts.ts
│   │   │   ├── svg.ts
│   │   │   ├── rib-tool.ts
│   │   │   ├── composed-page.ts
│   │   │   ├── screenshot.ts
│   │   │   └── print.ts
│   │   └── utils/
│   │       ├── units.ts
│   │       └── design-serializer.ts
│   ├── components/
│   │   ├── ui/
│   │   │   ├── slider.tsx
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── stat.tsx
│   │   │   ├── checkbox.tsx
│   │   │   ├── toggle-group.tsx
│   │   │   └── textarea.tsx
│   │   └── design/
│   │       ├── design-workspace.tsx
│   │       ├── form-selector.tsx
│   │       ├── parameter-panel.tsx
│   │       ├── view-switcher.tsx
│   │       ├── stats-bar.tsx
│   │       ├── export-bar.tsx
│   │       ├── custom-profile-editor.tsx
│   │       ├── shrinkage-card.tsx
│   │       ├── renderers/
│   │       │   ├── composed-page.tsx
│   │       │   ├── cross-section.tsx
│   │       │   ├── isometric-view.tsx
│   │       │   └── rib-silhouette.tsx
│   │       └── panels/
│   │           ├── body-panel.tsx
│   │           ├── rim-panel.tsx
│   │           ├── foot-panel.tsx
│   │           ├── lid-panel.tsx
│   │           ├── handle-panel.tsx
│   │           ├── spout-panel.tsx
│   │           ├── set-panel.tsx
│   │           ├── clay-panel.tsx
│   │           └── notes-panel.tsx
│   └── hooks/
│       ├── use-design.ts
│       ├── use-units.ts
│       └── use-theme.ts
└── vitest.config.ts
```

---

## Constraints

**State:** All design mutations through `dispatch`. `assembly` and `volumes` derived via
`useMemo`, never stored.

**Visual:** Every SVG line belongs to one of the four named stroke levels. No exceptions.
No hardcoded colors anywhere. The reference-frame.svg is the authority.

**Styling:** All colors via CSS vars. No hardcoded hex in components. No arbitrary Tailwind
values. Both themes defined in `globals.css` from Phase 1, never patched later.

**Export:** Composed page SVG and standalone rib tool SVG must be fully self-contained.
`resolveCssVarsWithFonts(svg, theme)` (async) is the only mechanism for resolving vars and
embedding fonts in exports. No Tailwind classes, no unresolved CSS vars, no external font
references in any export.

**Screenshot:** resvg-js only (canvas fallback if WASM unavailable). No html2canvas.

**TypeScript:** `strict: true`. Zero `any`. `npm run build` passes at end of every phase.

**Tests:** Co-located with source. All geometry and reducer tests pass before Phase 3.

**Isometric renderer:** SVG only. No Three.js. No WebGL. No drag-to-rotate.

**Build config:** `next.config.ts` requires `turbopack: {}` for Next.js 16 and a `webpack`
block with `asyncWebAssembly: true` plus a `.wasm` asset rule for resvg-js WASM support.

**3D scanning:** Not in scope. The caliper-input mode in the custom profile editor (snap a
point to a measured diameter) is the appropriate analog.

---

## Verification Checklist

**Build**
- [ ] `npm run build` — zero TypeScript errors
- [ ] `npx vitest run` — all tests pass

**Auth and library**
- [ ] Sign up with email/password
- [ ] Sign in, land on library
- [ ] Empty library state prompts to create first form
- [ ] Save a form, it appears in library with composed_svg thumbnail
- [ ] Library entry with null composed_svg renders named placeholder card
- [ ] Click library entry, workspace opens with that design loaded
- [ ] `/design` loads without auth (anonymous workspace)
- [ ] Unauthenticated Save → sessionStorage persist → auth redirect → restore on return
- [ ] Save button shows "Sign in to save" when unauthenticated

**Template hydration + auth redirect**
- [ ] `?template=<entry_id>` while signed in: loads design, id is cleared
- [ ] `?template=<entry_id>` while signed out: redirects to `/auth?returnTo=...`
- [ ] After sign-in from auth redirect, lands on design page with template loaded

**Core design workflow**
- [ ] Select form from form-selector (isometric SVG previews, not static images)
- [ ] Adjust body params, composed page updates live
- [ ] Change clay body, stats update
- [ ] Add firing notes, appear in composed page footer
- [ ] Enable nesting (count 4) — cross-section shows 4 scaled profiles
- [ ] Enable lid — lid on first profile only in nesting view
- [ ] Enable stacking (count 3) with handle — handle on each stacked profile
- [ ] `hasUnsavedChanges` indicator appears after any edit; clears after save

**Custom profile validation**
- [ ] Profile with < 3 points shows validation warning in stats bar
- [ ] Self-intersecting profile shows validation warning; last valid assembly still rendered
- [ ] Wall thickness clamped if genInner() would produce negative r; warning shown

**Visual contract (check against reference-frame.svg)**
- [ ] Outline strokes are heaviest (2.0px)
- [ ] Structural strokes are medium (1.0px)
- [ ] Centerline is always visible, dashed, fine (0.4px)
- [ ] Hidden geometry is dashed, not omitted
- [ ] Annotations are IBM Plex Mono 9px
- [ ] Ink color is #1c1917, not pure black
- [ ] No Tailwind classes on any SVG element

**Isometric renderer**
- [ ] Three-quarter above-eye-level projection
- [ ] Left and right silhouettes are symmetric about the vertical centerline
- [ ] Near centerline construction line visible, dashed
- [ ] Top ellipse correct proportions (ry = rx * sin30)
- [ ] Lid shown lifted above body when present
- [ ] No extraneous vertical panel lines beyond the near centerline
- [ ] No drag-to-rotate, no shading, no fill

**Composed page**
- [ ] Isometric view left, cross-section right
- [ ] Rib silhouette and key dimensions in lower plate
- [ ] Form name and clay body in header
- [ ] Firing notes in footer

**Gap 1 — Stemmed forms**
- [ ] Foot style pedestal: tapered stem in both cross-section and isometric

**Gap 3 — Lug handles**
- [ ] Lug style: handles on both sides in cross-section and isometric

**Gap 5 — Lid vent**
- [ ] Vent hole enabled: notch in cross-section lid

**Gap 6 — Flat forms**
- [ ] Plate profile: horizontal-emphasis cross-section layout

**Export**
- [ ] "Export Page" produces self-contained SVG: no external deps, fonts base64-embedded,
      all CSS vars resolved
- [ ] "Rib Tool" triggers immediate SVG download, no modal
- [ ] "Screenshot" produces PNG via resvg-js; custom fonts render correctly
- [ ] Print preview shows clean journal page, controls hidden

**Serialization**
- [ ] Round-trip serialize/deserialize is lossless
- [ ] schemaVersion field present in all saved entries
- [ ] Entries missing schemaVersion deserialize without crash (treated as v0)

**Custom profile**
- [ ] Drag points to build a profile
- [ ] Caliper-input: click point, enter diameter, point snaps to value
- [ ] Rim geometry applies correctly
- [ ] Assembly uses custom points

**Responsive**
- [ ] 375px: parameter panel accessible as bottom sheet; 64px collapsed height
- [ ] 375px: composed page visible behind collapsed sheet
- [ ] 768px: parameter panel visible and usable
- [ ] 1280px: full two-column

**Theme**
- [ ] Light/dark toggle works
- [ ] Persists across reload (key: formbook-theme)
