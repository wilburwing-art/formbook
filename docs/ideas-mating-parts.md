# Ideas: mating parts and laser-cut fit aids

Parked 2026-11-25. Not in the `BACKLOG.md` queue, so `/next` will not pick these up.
Promote one with `/spec` when ready.

## Where this came from

Clement Zheng's Joinery (https://clementzheng.github.io/joinery/, help article at
https://www.instructables.com/id/Joinery-Joints-for-Laser-Cut-Assemblies/). You load an SVG
of flat parts, assign male/female joint profiles to edges, and export an SVG that cuts and
slots together. The page states no license and links no source repo, so borrow the idea
and write our own geometry.

What transfers to pottery: a male/female pair. In a potter's work the pairs are a lid
against its seat, and a mug foot against a saucer well. Formbook already knows one side of
each pair from a saved entry, so it can derive the other side.

## 1. Lid made to fit an existing entry

Today the lid is part of the same design (`LidComponent`, seat types `cap`, `gallery`,
`flange`, `inset`, `plug`, built in `buildLidGeometry` in `src/lib/geometry/assembly.ts`).

The idea: start a new journal entry from a saved pot, with the seat dimensions copied
over. Then the lid gets its own profile, rib and page, and a lid can be thrown later for
a pot that is already fired.

- Inputs from the parent entry: rim diameter, wall thickness, seat type, gallery depth,
  clay body and shrinkage.
- Fit tolerance as an explicit parameter (clearance in mm at the seat).
- Laser-cut fit aids, cut from the same sheet as the rib:
  - Go/no-go calipers for the gallery or flange diameter, at greenware size (before
    shrinkage).
  - A lid profile rib, already covered by the existing rib export once the lid is its
    own entry.
- Open question: is a lid its own entry linked to its parent, or a second form inside
  the parent entry? This decides the schema change.

## 2. Small plate that fits a coffee mug

The phrase can mean two things:

- **Mug topper**: a small plate that sits on the rim to keep coffee warm and doubles as a
  cookie plate. It fits the mug's rim diameter, sitting inside or overlapping.
- **Saucer**: the well matches the mug's foot ring diameter.

For both, generate a plate profile from a saved mug entry (rim or foot dimensions as
input), with a clearance parameter. The plate gets its own rib.

Laser-cut aid: a ring gauge sized to the mug's rim or foot, to check the plate's
seat or well while trimming.

## 3. Profile gauge stand (from the first look at Joinery)

The rib profile as a plate with a tab, plus a base with a slot, so the profile stands
upright beside the wheel while throwing. This is the closest use of Joinery's actual
joint concept.

## Constraints that apply to all three

- **Shrinkage**: both mating pieces must be sized at greenware dimensions. If the lid or
  plate uses a different clay body than its parent, the fit math has to compensate for
  both shrinkage rates.
- **Kerf and material thickness**: any slot or gauge needs width = material thickness +
  kerf allowance. Take these from the Ponoko DFM rules already used for the rib export.
- **Exports**: SVG and DXF parity with the rib tool (`src/lib/export/rib-tool.ts`,
  `src/lib/export/dxf.ts`).
