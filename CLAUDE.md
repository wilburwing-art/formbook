# CLAUDE.md — formbook

A potter's studio journal. The design session is the input mechanism. The cross-section and
isometric views are the technical plates in the journal entry. The rib tool is what falls out
when a journal entry is complete.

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

The personal library is a searchable archive of all journal entries. The social layer (v1.1)
lets potters make individual journal entries public, showing the chain: inspiration source ->
drawing -> documented form -> fired result.

---

## Current State

MVP and v1.1 social layer are complete. 268 unit tests + 181 E2E tests. Zero build errors.

Shipped features: auth (email/password + Google/Apple OAuth), personal library, design
workspace, isometric + cross-section renderers, composed page export (SVG/PNG/print),
rib tool SVG, social feed, public profiles/entries, bookmarks, follows, notifications
(email via Resend + web push), fired result photos (multi-photo gallery), analytics,
landing page, inquire-about-this-piece (email via notifications API), responsive at
375/768/1280.

---

## Deferred to v1.2+

- Kiln space community forum
- AI form generation from description
- AI aesthetic matching from photos
- Native app + cross-platform testing
- Studio geofence reminders
- Searchable feed and library (full-text + faceted search)
- Siri / voice assistant integration
- Piece lifecycle / stage tracking
- Sketchbook library layout (bin-packing tessellation view)

---

## Visual Design System

This is the highest-priority constraint. Every SVG output must conform to it. See reference
images in `/docs/reference/` and `reference-frame.svg` before writing any renderer.

### Reference aesthetic

Industrial design studio drawings. Confident pen work with technical intent. Clean ellipses,
deliberate line weight hierarchy, construction lines left visible. Not a loose sketchbook,
not a CAD tool.

### Ink and paper

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--ink` | `#1c1917` | `#e7e5e4` | All strokes. Warm near-black, not pure black. |
| `--ink-light` | `#57534e` | — | Construction lines, hidden geometry, annotations |
| `--ink-faint` | `#a8a29e` | — | Grid, background texture hints |
| `--paper` | `#ffffff` | `#0c0a09` | Background |
| `--paper-warm` | `#fafaf9` | — | Journal page background in composed view |

### Four-level stroke weight hierarchy

Every line in every SVG renderer belongs to exactly one level. No exceptions.

| Level | CSS var | Weight | Style | Usage |
|---|---|---|---|---|
| Outline | `--stroke-outline` | 2.0px | Solid | Outer silhouette |
| Structural | `--stroke-structural` | 1.0px | Solid | Interior walls, rim, foot ring, lid seat |
| Construction | `--stroke-construction` | 0.4px | Dashed `4 4` | Centerline, hidden geometry, ellipse guides |
| Annotation | `--stroke-annotation` | 0.3px | Solid | Dimension lines, leaders, tick marks |

Never use color to distinguish line types. Weight and dash pattern carry all the meaning.

### Typography

| Usage | Font | Size | Weight |
|---|---|---|---|
| Dimension values | IBM Plex Mono | 11px | 400 |
| Form name | Fraunces | 16px | 400 |
| Clay body / notes | IBM Plex Mono | 9px | 400 |
| Panel labels | IBM Plex Mono | 10px | 400 |

SVG annotations must use inlined `font-family: 'IBM Plex Mono', monospace`.

### Rules

- **Centerline:** Always visible in cross-section and isometric views. Dashed construction weight.
- **Hidden geometry:** Rendered dashed at construction weight, never omitted.

---

## Composed Page Layout

The primary export artifact. Portrait, A4 proportions. Rendered as a single SVG.

```
┌─────────────────────────────────────────────┐
│  [Form name]              [Clay body]        │  header, annotation weight
│  ┌──────────────────┐  ┌───────────────┐    │
│  │  Isometric view  │  │ Cross-section │    │
│  │  (primary)       │  │ + dims        │    │
│  └──────────────────┘  └───────────────┘    │
│  ┌──────────────────────────────────────┐   │
│  │  Rib silhouette   Key dimensions     │   │  dimension plate
│  └──────────────────────────────────────┘   │
│  [Firing notes]  [Date]  [Shrinkage]         │
└─────────────────────────────────────────────┘
```

Background: `--paper-warm`. Plates sit on `--paper`.

---

## Cross-Check Protocol

When fixing a bug in any design component (rim, foot, handle, spout, lid), apply this
checklist before reporting done. The same class of bug almost always exists in sibling
components and views.

### Component siblings

If the bug is in the rim's customize profile, check the same behavior in:
foot, handle, spout, lid. These five share the same architecture:
- Panel checkbox → seed points → CurveEditor → customPath/customOuterPoints
- Assembly builder consumes custom path, falls back to style builder
- Renderer switches between custom path and preset geometry

The relevant panels and their seed functions:

| Component | Panel | Seed function | Assembly builder |
|---|---|---|---|
| Rim | `panels/rim-panel.tsx` | `rimSeedPoints` | `rimGeometry` in `rim-types.ts` |
| Foot | `panels/foot-panel.tsx` | `footStyleOuterPath` | `buildFootGeometry` in `assembly.ts` |
| Handle | `panels/handle-panel.tsx` | `handleStyleOuterPath` | `buildHandleGeometry` in `assembly.ts` |
| Spout | `panels/spout-panel.tsx` | `spoutStyleOuterPath` | `buildSpoutGeometry` in `assembly.ts` |
| Lid | `panels/lid-panel.tsx` | (custom path seeded from lid builder) | `buildLidGeometry` in `assembly.ts` |

### View siblings

If the bug is visible in one view, check it renders correctly in all views that
display the same geometry:

| View | Renderer | Notes |
|---|---|---|
| Section | `renderers/cross-section.tsx` | Primary view. Has insight overlays. |
| Profile | `renderers/elevation-view.tsx` | Bilateral (mirrored). Has insight overlays. |
| Detail | `renderers/detail-view.tsx` | Zoomed region. No insight overlays (clipped). |
| Composed | `renderers/composed-page.tsx` | Export artifact. Embeds CrossSection. |
| Spinner | `form-spinner.tsx` | Library preview. Embeds CrossSection. |
| Isometric | `renderers/isometric-view.tsx` | 3D projection. Separate geometry pipeline. |

### Prop threading

If a new prop is added to a renderer's interface, wire it at every instantiation site.
Current CrossSection call sites: `design-workspace.tsx`, `composed-page.tsx`, `form-spinner.tsx`.
Current DetailView call sites: `design-workspace.tsx`.

### Applying this protocol

When a user reports a bug like "X doesn't work in the foot panel" or "Y looks wrong in
profile view":
1. Fix the reported bug.
2. Check the same behavior in every row of the component siblings table.
3. Check the same rendering in every row of the view siblings table.
4. If any sibling has the same bug, fix it in the same session.

---

## Key Architecture Decisions

### State management

`useDesign` owns all design state via `useReducer`. All mutations go through `dispatch`.
No `useState` for design fields. `assembly` and `volumes` are derived via `useMemo`, never
stored. Reducer logic lives in `lib/geometry/reducer.ts`.

### SVG export pipeline

`lib/export/svg.ts` is the single place where CSS variable references are resolved.
- `resolveCssVars(svg, theme)` — sync, no fonts. Used by renderer `inlineStyles` prop.
- `resolveCssVarsWithFonts(svg, theme)` — async, embeds fonts as base64. Used for export/screenshot.

Both use a static token map (not `getComputedStyle`). No renderer implements its own var
resolution.

### PNG screenshot

resvg-js only (canvas fallback if WASM unavailable). No html2canvas.

### `composed_svg` lifecycle

- **On save:** always regenerated from current design state before writing to Supabase.
- **On library load:** rendered directly as inline SVG thumbnail.
- **Empty state:** placeholder card with form name, not a broken image.
- **Schema version mismatch:** regenerate and re-save silently on next open.

### Serialization

`lib/utils/design-serializer.ts` — `serialize()` / `deserialize()` with migration chain
and unknown-field preservation (`_unknown` field for forward-compat round-trips).

### Auth routing

- `/design` does not gate on auth. Saving is the auth gate.
- Unauthenticated save -> sessionStorage persist -> `/auth?returnTo=/design` -> restore.
- `/library` requires auth.
- `?template=<entry_id>` loads a copy with `id` cleared. Works without auth.

### Responsive

- 375px: parameter panel as Vaul bottom sheet (64px collapsed, 70vh max)
- 768px+: fixed left sidebar
- View switcher horizontal scroll on mobile

---

## Architecture Invariants

These rules exist because each has been violated multiple times. Tests in
`src/lib/architecture.test.ts` enforce them — if a test fails, the rule was broken.

### Customize profile seeds must use style builders

Every panel with a "Customize profile" checkbox must seed the custom path by calling
the component's exported style builder function (e.g., `rimSeedPoints`, `footStyleOuterPath`,
`handleStyleOuterPath`, `spoutStyleOuterPath`). Never compute a generic seed shape inline.
The seed must exactly match the active preset's geometry so the shape doesn't jump on toggle.

When adding a new component with a "Customize profile" feature:
1. Write an exported `*StyleOuterPath` / `*SeedPoints` function that returns the actual
   geometry for every style variant.
2. Call it from the panel's checkbox handler.
3. Add it to the architecture test's `panels` array.

### Insight overlays must render in all interactive views

Any view using profile-space `tx`/`ty` transforms (CrossSection, ElevationView) must call
`useInsights()` and render `allOverlays`. Detail views are exempt because they clip to small
regions where global overlays don't apply.

### CrossSection props must be threaded everywhere

Every place `<CrossSection>` is instantiated must pass all design-derived props. The
architecture test checks for `rimFlare`, `rimCustomPath`, and `perforations`. When adding
a new prop to `CrossSectionProps`, add it to the test's `requiredProps` array and wire it
at every call site.

---

## Constraints

- **Visual:** Every SVG line belongs to one of the four stroke levels. No hardcoded colors.
  `reference-frame.svg` is the authority.
- **Styling:** All colors via CSS vars. No hardcoded hex in components. No arbitrary Tailwind
  values. Both themes in `globals.css`.
- **Export:** All exported SVGs must be self-contained. `resolveCssVarsWithFonts` is the only
  mechanism for var resolution + font embedding. No Tailwind classes in exported SVGs.
- **Screenshot:** resvg-js only. No html2canvas.
- **TypeScript:** `strict: true`. Zero `any`.
- **Isometric renderer:** SVG only. No Three.js/WebGL. No drag-to-rotate.
- **Build config:** `next.config.ts` needs `turbopack: {}` (Next.js 16) and `webpack` block
  with `asyncWebAssembly: true` + `.wasm` asset rule for resvg-js.
- **Tests:** Co-located with source. `npx vitest run` for unit tests. `npx playwright test`
  for E2E (375/768/1280 viewports).

---

## Build & Test Commands

```bash
npm run build          # TypeScript check + Next.js build
npm run dev            # Dev server
npx vitest run         # Unit tests
npx playwright test    # E2E tests (requires dev server running)
```

---

## Workflow

Read by the user-level `/spec`, `/next` and `/gaps` commands. One backlog item per fresh session. This block wins over the "Rules for the agent" section of `ROADMAP.md` (feature branch and PR per task).

- **Backlog files:** `BACKLOG.md` (the "Queue" section, top to bottom), then `docs/PLAN-gap-backlog-*.md` and `docs/PLAN-backlog-*.md`, oldest first. `ROADMAP.md` is the source for `/spec`.
- **Session rules:** none beyond this block. Use subagents for broad search; do the build directly. Next.js here is a breaking-change version, so read the matching guide in `node_modules/next/dist/docs/` (see `AGENTS.md`) before touching framework APIs.
- **Verify:** `npx tsc --noEmit` after every edit, then `npx vitest run <path>` for the touched module. Before a commit that changes UI, run the e2e spec for that page (`npm run test:e2e:safe`). `npm run build` only before a push that changes config or routes. Renderer changes also run the cross-check protocol above.
- **Blocked markers:** "Needs owner" in an item's text or under the "Needs owner" heading, and the `[needs-input]` and `[blocked]` tags in `ROADMAP.md`.
- **Commit and push:** stage by named path only (the tree can hold another session's work). Push straight to main. No attribution lines. A Supabase migration is committed with the code that needs it, and applying it to the live project is an owner step.
- **Standing rules:** the Visual Design System and Constraints sections above stay settled (four stroke levels, CSS vars only, resvg-js only, no Three.js, `strict` TypeScript with zero `any`). The Architecture Invariants have tests in `src/lib/architecture.test.ts`; a new panel or CrossSection prop updates them. No fake or placeholder data: a failing Supabase call is reported, not stubbed.
- **Lenses for `/gaps`:**
  1. `feature`: shipped data and logic with no screen (geometry in `src/lib/geometry` that no panel exposes, export formats with no button).
  2. `rib`: the rib tool path from profile to cut file: Ponoko DFM rules, SVG, DXF and STL parity, fabrication guide.
  3. `profiles`: library profiles against `docs/profile-audit.md` and real product specs, duplicates, missing references.
  4. `reach`: first session path to a kept artifact (composed page or rib SVG) without signing in, and the signup path once it works.
  5. `accessibility`: contrast in both themes, keyboard use of the curve editor, labels on panels, tap targets at 375 px.
  6. `competitive`: other pottery and ceramics design tools, the Glazy relationship, rib and template makers.
  7. `coverage`: untested modules by coverage rather than by name, e2e gaps per page.
  8. `social`: feed, follows, notifications, public entry pages: empty states and the cross-check of privacy defaults.
