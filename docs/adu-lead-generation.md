# ADU Lead Generation — Ultraplan

A direct-mail lead-gen system that reframes a homeowner's backyard from "yard"
to "underused asset," sells qualified leads to ADU builders. The eligibility
filter is the moat. The rendering is the demo. The rent number is the hook.

---

## 1. Thesis

- **Hook is financial, not aesthetic.** "Your backyard could earn $2,400/mo"
  pre-qualifies the responder as someone who wants income, not someone
  daydreaming about a pool.
- **Eligibility is the moat.** Pool mailers can be sprayed. ADU mailers cannot —
  sending a rendering to a homeowner who legally cannot build burns trust,
  burns the lead, and trains builders to discount the channel. The competitor
  that ships first without an eligibility filter pollutes their own brand.
- **Rendering quality is the bar.** A pool is a blue blob. An ADU is a
  structure with rooflines, doors, shadows, and scale that has to look
  plausible in *that* yard. The rendering pipeline is where most of the
  engineering effort lives.
- **The pitch on the landing page is the asset reframe, not the picture.**
  The picture earns the click. The frame earns the form fill.

---

## 2. Market Selection (Tiered Rollout)

Permissibility, not population, drives priority. State law that overrides
local zoning collapses the eligibility-engine surface area.

| Tier | Geography | Why first | Notes |
|---|---|---|---|
| 1 | CA metros (LA, OC, SD, Bay Area, Sacramento, Inland Empire) | SB 9 + state ADU law overrides locals; high comps | Largest TAM, fewest jurisdictional edge cases |
| 2 | Seattle, Portland metros | State preemption strong; rents support unit economics | Per-city rules still matter |
| 3 | Denver, Boulder, Austin, select TX metros | Permissive but city-by-city | Higher eligibility-engine cost per market |
| Defer | NYC, Boston, most of FL, most of the South | Hostile zoning or low ADU rents | Wait for legal change |

**Pilot city: a single CA jurisdiction (recommend Long Beach or San Jose).**
Tight rules, dense parcels, strong rent comps, manageable footprint.

---

## 3. Pipeline Architecture

```
parcel firehose
   ↓
owner-occupancy + lot-size filter      ← cheap rejects
   ↓
eligibility engine (zoning/setbacks)   ← expensive rejects, before any imagery spend
   ↓
imagery acquisition + lot segmentation
   ↓
buildable envelope + ADU placement
   ↓
rendering
   ↓
rent estimate (range, not point)
   ↓
mailer composition
   ↓
print + mail
   ↓
QR scan → landing page → qualification form
   ↓
lead scoring + routing to builder partners
```

The pipeline is gated. Each stage rejects parcels that fail. Money is spent
in increasing increments per parcel: SQL filter → API lookup → satellite
tile → render → print stamp.

---

## 4. Data Sources

| Need | Source | Cost shape | Notes |
|---|---|---|---|
| Parcel polygons + ownership | Regrid (primary), ATTOM (secondary), county GIS (fallback) | Per-parcel or bulk license | Regrid covers ~150M parcels nationwide |
| Owner-occupancy | Tax assessor exemption flags + mailing-address match | Included in parcel feed | Homestead/owner-occupant exemptions are the strongest signal |
| Zoning | Local GIS layers, ZoneOmics for coverage | $-$$ per market | Encode as rules, don't store raw |
| Setbacks + lot rules | Municipal code scrape + manual encoding per jurisdiction | One-time per market | This is the main per-market work |
| HOA detection | ATTOM HOA flag, parcel-level CC&R lookups | $$ | False negatives are common; weight as soft signal |
| Utility access | Sewer/water service maps from utility districts | Variable | Critical — septic-only lots often disqualified |
| Aerial imagery | Google Static Maps (free tier limits), Nearmap (premium) | Free → $$$ | Use Google for filter passes, Nearmap for finalists |
| Rent comps | Rentometer API, Zillow rent index, HUD FMR floor | Per-lookup | Always use a basket, never a single source |

---

## 5. Eligibility Engine

The single most important component. Architecture must be:

- **Rule-based, not ML.** Each jurisdiction's rules encoded as declarative
  predicates. Auditable. Reviewable by a paralegal.
- **Three outputs per parcel:** `eligible | ineligible | unknown`. Never
  send to `unknown` until promoted to `eligible` by manual review.
- **Per-jurisdiction rule packs** version-controlled. Each pack states:
  - Min lot size for ADU
  - Setback front/side/rear
  - Max ADU footprint (absolute and as % of lot)
  - Max ADU height
  - Owner-occupancy requirement (for JADU, not main ADU under CA law)
  - Parking minimums (often waived under SB 9 / state ADU law)
  - Utility connection requirements
- **Hard disqualifiers run first** (HOA blocks, flood zone AE/VE without
  elevation cert, slope > X%, easements covering buildable area).
- **Confidence score on the eligible bucket.** Top-decile confidence gets
  premium imagery and rendering. Lower-confidence eligible parcels get
  cheaper mailer treatment.

False positives in this engine are the single biggest risk to the business.
Track false-positive rate via builder feedback ("we surveyed and it can't
be built") as a P0 metric.

---

## 6. Imagery and Segmentation

- **Cascade.** Google Static Maps for the wide funnel; Nearmap for parcels
  that pass eligibility and are about to be rendered. Don't pay Nearmap
  rates for parcels that will be rejected anyway.
- **Lot segmentation.** SAM-class model (Segment Anything or successor) to
  separate house, driveway, existing structures, trees, pool, lawn.
- **Buildable envelope computation.** Lot polygon minus setbacks minus
  existing-structure footprint minus tree drip-lines minus easements.
- **Tree handling.** A heritage oak in the buildable area is an
  ineligibility signal in many CA cities. Detect canopy, flag, and either
  reroute placement or downgrade to ineligible.

---

## 7. ADU Placement and Rendering

This is the quality bar. Two-stage pipeline:

1. **Procedural base render** for every eligible parcel.
   - Pick from 4–6 ADU template models (400, 600, 800 sqft variants;
     gable, shed, flat roof).
   - Place at the centroid of the buildable envelope, oriented to maximize
     setback margin and align with property lines.
   - Composite onto satellite tile with shadow direction computed from the
     parcel's lat/long and the satellite capture date (sun azimuth +
     elevation at capture time).
   - Scale to lot — an 800 sqft unit on a 4,000 sqft lot has to read
     visually correct.
2. **Refined render** for the top X% by lead value.
   - Higher-fidelity model, light correction, occlusion against trees.
   - Reserved for parcels in expensive ZIPs where the lead is worth it.

**Non-goals for v1:** drag-to-rotate, 3D walkthroughs, configurable
finishes. The mailer rendering is a single image.

**Style direction:** plausible, not perfect. The goal is "this could be
your yard," not "this is a photoreal commission." Slightly stylized renders
read as illustrative rather than as a financial promise.

---

## 8. Rent Estimate

The number on the mailer is a financial-adjacent claim. Treat it as such.

- **Always a range, never a point.** "$1,900–$2,400/mo" not "$2,150/mo."
- **Range is the 25th–75th percentile** of comps within 1 mile, studio
  or 1BR, filtered to last 12 months.
- **ADU discount factor** applied (10–20% below market for detached units,
  reflecting smaller size and shared-lot perception). Tune per market
  from actual ADU rental data once we have it.
- **Source diversity.** Rentometer, Zillow, HUD FMR as a floor. If sources
  disagree by more than 30%, suppress the number and use a softer hook
  ("rental income potential in your ZIP").
- **Disclaimer copy** vetted by counsel. "Estimate based on comparable
  rentals; actual rent varies." Footer of mailer + landing page.

---

## 9. Mailer

Postcard, 6×11. All-in cost target $1.20–$1.80 (paper, print, postage,
NCOA).

**Front:**
- Address line: "Your backyard at 1234 Maple St"
- Hero rendering
- Rent range overlay
- Single-line subhead reframing the asset: "An underused 1,800 sqft of
  your lot could be income-producing."

**Back:**
- "Why your yard qualifies" — three short bullets pulled from the
  eligibility engine output (lot size, zoning class, setback fit). This
  is the trust earner; it shows the sender did real work.
- QR to landing page (parcel-keyed URL).
- Brand mark, address, regulatory disclosures.

**A/B framework from day one.** Vary: rent range vs. annual figure,
rendering style, subhead copy, QR size. Track scan rate per variant.

---

## 10. Landing Page

Lead with the **frame**, not the rendering.

- Above the fold: "Your yard is your most underused asset. Here's what
  it could do." The rendering is below, not the headline.
- Show the recipient's specific parcel rendering and rent range, keyed by
  the QR token.
- Qualification form, 5 fields max:
  1. Confirm address (pre-filled)
  2. Are you the owner? (binary)
  3. Timeline (now / 6 mo / 12 mo / exploring)
  4. Financing readiness (cash / HELOC / mortgage / unsure)
  5. Email + phone
- Trust signals: county data citation, comps citation, "we don't share
  your data with anyone except matched builders."
- No phone-bait. The form is the conversion event.

---

## 11. Lead Scoring and Routing

Score each completed form on:

- Owner verified (yes/no — 10x weight)
- Timeline (sub-6mo = 5x, 6–12mo = 3x, 12mo+ = 1x)
- Financing readiness (cash/HELOC = 3x, mortgage = 2x, unsure = 1x)
- Eligibility confidence from engine (high = 2x)
- ZIP rent tier (top quartile = 1.5x)

**Tiers sold to builders:**

| Tier | Price | Exclusivity | Builder count |
|---|---|---|---|
| Hot | $600–$800 | Exclusive (1 builder) | 1 |
| Warm | $250–$400 | Shared (up to 3) | 3 |
| Cold | $100–$150 | Shared (up to 5) | 5 |

Builder onboarding contract specifies SLA on response time (under 4 hours
on Hot tier or the lead is recycled).

---

## 12. Unit Economics

Working numbers, sanity-checked against the user's framing.

**Per-parcel costs (full pipeline):**
- Parcel data + eligibility lookup: $0.05–$0.15
- Imagery + segmentation: $0.10–$0.40 (avg, with Nearmap only on finalists)
- Rendering compute: $0.05–$0.20
- Mailer all-in: $1.20–$1.80
- **Total per piece mailed: $1.50–$2.50**

**Funnel assumptions:**
- 0.3% scan rate on eligible mailings (financial hook should beat the
  ~0.15% baseline of generic real-estate mail; validate)
- 40% of scanners complete the form
- 50% of completes pass owner verification → qualified leads
- Implied: 0.06% of mailed pieces become qualified leads
- **Cost per qualified lead: ~$2,500 / 0.06% per 1k = ~$2,500 / 6 = ~$417 per qualified lead at midpoint mailer cost**

That's higher than the user's gut estimate. Pressure test by:
- Pushing scan rate up (rendering quality, headline test)
- Pushing form-fill conversion up (landing page work)
- Eligibility tightening (don't mail marginal parcels)

**Sell-side:**
- Mix of Hot/Warm/Cold ~ 1:2:2
- Blended ASP ~$300/lead

**Margin:** thin to break-even at v1 numbers. Becomes attractive as
- Rendering pipeline cost drops with scale
- Builder partner LTV grows (repeat purchasers, exclusive territory deals)
- Self-serve buyer portal cuts sales cost

The user's $1.50 paper to $200–$400 lead math holds **only if** the
qualification rate is closer to 20% of responses — which is achievable
with strong eligibility filtering and form design, but should not be
assumed.

---

## 13. Legal and Compliance

- **Financial claims.** Rent range copy reviewed by counsel. Footer
  disclaimer on every mailer and every landing page. Avoid "you will
  earn" — always "estimated" or "potential."
- **CAN-SPAM / TCPA.** Mailer is fine; SMS follow-up to leads requires
  separate consent capture.
- **Lead broker licensing.** Some states regulate lead brokering for
  contractors. Check CA Business and Professions Code, plus state
  contractor board rules in each market.
- **Data privacy.** Parcel + owner data is public, but combining it with
  a personalized rendering pushes into "consumer profile" territory in
  CA under CCPA. Provide a data deletion path.
- **FTC endorsement / testimonial guides** if any case studies are used
  on the landing page.

---

## 14. Phased Rollout

**Phase 0 — Manual pilot (4–6 weeks).**
- Single CA city. 100 parcels hand-picked.
- Eligibility done in spreadsheet by a paralegal.
- Renderings done in Photoshop by a designer.
- 100-piece mail drop.
- Goal: validate scan and form-fill rates. No automation.

**Phase 1 — Semi-automated (8–12 weeks).**
- Eligibility engine v1 for the pilot city.
- Procedural rendering pipeline v1 (3 templates).
- 500–1,000 pieces/mo across 2–3 CA cities.
- One builder partner per city.

**Phase 2 — Pipeline v1 (3–6 months).**
- 5,000+ pieces/mo across CA.
- Multi-template rendering, refined-render tier.
- Builder portal v1 (lead inbox, billing).
- A/B testing framework live.

**Phase 3 — Multi-state.**
- Add WA + OR.
- Per-state eligibility rule packs.
- Per-state builder rosters.

**Phase 4 — Self-serve.**
- Landing page expanded into "check your yard" tool — homeowner-initiated
  funnel, no mailer required. Lower CAC channel for in-market homeowners.

---

## 15. KPIs

| Metric | Phase 0 target | Phase 2 target |
|---|---|---|
| Scan rate (QR / mailed) | 0.4%+ | 0.5%+ |
| Form-fill rate (filled / scanned) | 30%+ | 45%+ |
| Owner-verified rate | 50%+ | 60%+ |
| Eligibility false-positive rate | <10% | <3% |
| Cost per qualified lead | <$500 | <$250 |
| Builder retention (90-day repeat) | n/a | 70%+ |
| Lead → close rate (builder-reported) | n/a | 8%+ |

---

## 16. Risks

1. **Eligibility false positives degrade builder trust.** Mitigation:
   conservative rule packs, builder feedback loop, lead recycling on
   confirmed-ineligible.
2. **Rendering quality competitive parity.** Pool competitors will copy
   the financial hook before they copy the rendering quality. Invest
   ahead.
3. **Rent claims attract regulator attention.** Mitigation: ranges,
   sources, disclaimers, no "guaranteed" language anywhere.
4. **Builder pay-on-close vs pay-on-lead pressure.** Builders will push
   for pay-on-close as volume grows. Resist; pay-on-lead is the
   defensible model. Offer exclusivity tiers as the upgrade path.
5. **State law shifts.** ADU permissiveness is currently expanding, but
   a backlash is possible (HOA carve-outs, owner-occupancy revivals).
   Monitor; diversify markets.
6. **Imagery licensing.** Nearmap and Google have terms-of-use limits on
   derivative imagery in printed materials. Verify rights for the exact
   use case before scaling print.
7. **Postal rate increases.** Direct mail unit economics are sensitive
   to postage. Lock in EDDM or presort rates where possible.

---

## 17. Team (Phase 1 minimum)

- 1× data/backend engineer — parcel ETL, eligibility engine, builder portal
- 1× ML/CV engineer — segmentation, placement, rendering pipeline
- 1× designer — rendering templates, mailer + landing page craft
- 1× ops / direct mail manager — print vendor, NCOA, drop scheduling
- 1× sales — builder roster, exclusivity contracts
- Fractional legal counsel — compliance review of every market and every
  major copy change

---

## 18. The One-Sentence Pitch

We tell homeowners their backyard is an underused income asset, prove
it with a parcel-specific rendering and a defensible rent range, and
sell the responders to ADU builders who pay for filtered, in-market
leads.
