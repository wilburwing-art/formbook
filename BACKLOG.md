# formbook session backlog

The queue for one-item-per-session work. `ROADMAP.md` stays the long list (with its `[needs-input]` and `[blocked]` markers); this file is the ordered, session-sized slice. Written 2026-11-17 from measurements on that date: `npx tsc --noEmit` clean, `npx vitest run` 457 passed in 19 files, last commit 2026-04-09, three PRs still open (#2, #3, #4), and an uncommitted DXF export in the tree. Re-measure before starting an item, because the counts move.

**How to read it**

- Take the first unticked item in "Queue" from the top that is not marked "Needs owner". One item per session.
- "Needs owner" items are skipped until the owner clears the blocker.
- Estimates are hours for one session.

## Queue

- [ ] **1. Land the in-flight DXF export and rib-tool cleanup.** ~3 h. The tree holds `src/lib/export/dxf.ts` and `dxf.test.ts` (untracked), edits to `src/lib/export/rib-tool.ts` (removes the unused `filletArc` helper), `src/components/design/design-workspace.tsx` (one line), `package-lock.json`, and `docs/monetization.md` (untracked). Read the diff first. Done: DXF export is reachable from the rib tool export UI beside SVG and STL (wire it if it is not), `npx tsc --noEmit` and `npx vitest run` pass, and each file is committed by named path in coherent commits or listed with a reason it was left out.

- [ ] **2. Triage the three open PRs.** ~4 h. PR #3 and PR #4 are two builds of the same ROADMAP task (studio affiliation v1, string field on profile, filterable in feed); PR #2 adds test coverage for rib engrave text-to-paths. Done: for each, the diff is read and either its branch is rebased onto main and landed (with `npx tsc --noEmit` and `npx vitest run` green, plus the e2e specs for the touched pages), or it is closed with a comment saying why. Exactly one studio affiliation implementation lands, with its Supabase migration in `supabase/migrations/`, and the ROADMAP line is marked done.

- [ ] **3. Reconcile docs with disk.** ~3 h. `CLAUDE.md` says "268 unit tests + 181 E2E tests"; disk shows 457 unit tests. `ROADMAP.md` "Rules for the agent" say to open a PR per task, which the Workflow block in `CLAUDE.md` replaces. `docs/profile-audit.md` lists limitations the code has since fixed (commit `17b91f6`: volume now in `form-selector.tsx`, handle, spout and lid panels exist, variable wall thickness and rim types shipped, the kombucha/vinegar duplicate is gone from `src/`). Done: every count in `CLAUDE.md` and `README.md` matches a command run that session (unit count from vitest, e2e count from `npx playwright test --list`), the ROADMAP agent rules match the Workflow block, and each limitation in the audit is ticked shipped (with the file that proves it) or left open and copied into this backlog as an item.

- [ ] **4. Profile reference attribution.** ~4 h. `src/lib/geometry/profile-library.ts` sets `source: 'ceramics reference library'` on every library profile, while `docs/profile-audit.md` holds a per-profile brand reference table (for example `ramekin`: Le Creuset 7oz). Done: library profiles carry a `reference` field filled from that table, `profile-library` tests fail when a profile named in the table has none, and the profile detail view in the form selector shows the reference. Skip profiles whose table entry says only "Standard" with no brand or spec.

- [ ] **5. Profile versioning for saved designs.** ~6 h. Audit limitation 13: a change to a library profile's geometry alters every saved design that references its `profileKey`. Done: `lib/utils/design-serializer.ts` stores a geometry hash at save with a migration-chain entry for old saves (existing saves keep working with no hash), a design whose stored hash differs from the current profile reports drift on deserialize, the design workspace shows a one-line notice with the option to keep the saved geometry or adopt the new profile, and tests cover no-hash, matching-hash and drifted-hash.

- [ ] **6. Base diameter in the dimension annotations.** ~3 h. Audit suggestion 2. First confirm it is still missing in `renderers/cross-section.tsx`, `composed-page.tsx` and the dimension plate. Done: base (foot) outer diameter appears at annotation weight in the cross-section and the composed page, follows the four-level stroke rules in `CLAUDE.md`, the cross-check protocol was run across sibling views (section, profile, detail, composed, spinner), and renderer tests cover it.

- [ ] **7. E2E suite health.** ~4 h. Nothing has run `npm run test:e2e:safe` since April by any record. Done: the suite is run once at 375, 768 and 1280 widths, every failure is either fixed or marked skipped with a one-line reason in the spec, and the pass and fail counts are written into `CLAUDE.md`.

## Needs owner

- **New-user signup is broken** (ROADMAP): either disable email confirmation in the Supabase dashboard or buy a domain and verify it in Resend. Blocks every real user, so it comes before any growth work.
- **Domain name** (ROADMAP): choose and buy. Blocks Resend verification, Capacitor iOS/Android and the store submissions.
- **Google and Apple OAuth** in Supabase: need Google Cloud Console credentials and an Apple Developer Services ID and key.
- **Stripe and freemium gating**, **RevenueCat**, **monetization direction** (`docs/monetization.md` is speculative and deferred).
- **"Order this rib" with Ponoko or SendCutSend** and **Glazy API import**: need partner accounts or API approval.
- **Instructor mode** and **studio entity (v2)**: product calls, and v2 waits on v1 adoption signal.
- **Daily roadmap agent.** `ROADMAP.md` describes an agent that opens one PR per run; no PR has opened since 2026-04-13. Retire it in favor of `/next`, or revive it. Owner call.
- **v1.2 candidates** in `CLAUDE.md` (searchable feed and library, AI form generation, piece lifecycle tracking, sketchbook layout): run `/spec` on one when ready; none are backlog items yet.
