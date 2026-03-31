# Profile Library Audit

## Limitations & Improvement Suggestions

### App/Site Limitations

1. **No volume display in profile picker** — When browsing profiles, there's no volume indicator. Potters choosing between similar forms (e.g., 14oz vs 20oz tumbler) can't compare capacity without loading each one.

2. **No base diameter shown in profile cards** — The mini profile preview doesn't indicate base/foot diameter, which is critical for kiln shelf planning and trimming decisions.

3. **Generic profiles lack distinctive character** — Many profiles use shape generators (cylinder, tapered, barrel, bowl) that produce mathematically smooth curves. Real pottery forms have subtle inflection points, shoulder transitions, and base-to-wall junctions that give them character. Generator-based profiles all look similar within a category.

4. **No profile comparison mode** — Can't overlay two profiles to compare proportions. Potters frequently want to see how their custom form compares to a known product.

5. **Foot geometry defaults are too uniform** — The `lib()` helper defaults footOuter to `rimDiameter * 0.18` and footInner to `rimDiameter * 0.15`. This produces undersized feet for bowls and oversized feet for mugs. Real foot proportions vary dramatically by form type.

6. **No "inspired by" attribution on profiles** — When a profile is modeled after a specific brand product (e.g., YETI Rambler, Le Creuset ramekin), there's no way to indicate that in the UI. This would help potters understand the reference point.

7. **interiorDepth defaults to `height * 0.85`** — This is a rough heuristic. For plates it's way off (should be much less). For thick-walled mugs it overestimates. Each form should have an explicit interiorDepth.

8. **Duplicate profiles visible in picker** — Multiple V60 drippers, cereal bowls, espresso cups, and tumblers appear without clear differentiation. Users can't tell which is the "better" version.

9. **No rim profile variation** — All profiles use the same rimLip model (height + overhang). Real pottery has rolled rims, squared rims, beaded rims, flared rims, etc. The current model can only represent a simple thickened lip.

10. **Wall thickness is uniform** — Real thrown forms have variable wall thickness (thicker at base, thinner at rim). The constant wallThickness parameter produces unrealistic cross-sections for tall or flared forms.

11. **No brand/source attribution in profile data** — The `source` field on library profiles all say "ceramics reference library". There's no way to record what real product a profile was validated against, making it hard to maintain accuracy over time.

12. **Generator-based profiles can't express asymmetric details** — Forms like pour-over drippers with spouts, pitchers with pulled lips, or teapots with lids are represented as pure revolution solids. The profile system can only model rotationally symmetric forms.

13. **No profile versioning** — When a profile's geometry changes (like this audit), there's no migration path for saved designs that reference the old version. The design serializer stores `profileKey` but the actual rendered geometry could shift if the profile definition changes.

14. **Kombucha jar and vinegar crock are identical** — Both use `cylinder(305, 89, 89)` with `rimDiameter: 178`. These are functionally the same vessel and should be differentiated (different proportions, rim treatment, etc.) or consolidated.

15. **No handle geometry** — Mugs, pitchers, and teacups have no handle representation. For a potter's journal, handle placement, cross-section, and pull length are important dimensions to document.

### Improvement Suggestions

1. **Add capacity/volume to profile cards** in the form selector
2. **Add base diameter** to the dimension annotations
3. **Replace generator-based profiles** with hand-tuned point arrays for the most common forms
4. **Add profile overlay/compare** feature
5. **Per-form-type foot defaults** instead of ratio-based defaults
6. **Show brand reference** in profile detail view
7. **Variable wall thickness model** — at minimum, allow specifying wall thickness at base vs rim
8. **Rim profile types** — add a rimStyle enum (rolled, squared, beaded, flared, tapered)
9. **Add handle parameters** — placement height, pull length, cross-section shape
10. **Profile versioning** — hash the geometry and store it with saved designs so changes don't silently alter existing entries
11. **Differentiate identical profiles** — kombucha jar vs vinegar crock need distinct proportions
12. **Add source/brand field** to profile data for attribution and maintenance

---

## Per-Profile Audit Log

### Duplicates Removed

| Removed Key | Removed Name | Kept Key | Reason |
|---|---|---|---|
| `v60-dripper` | Conical Dripper (V60) | `hario-v60-03-plastic` | Generic tapered shape, no base geometry |
| `demitasse` | Demitasse / Espresso Cup | `espresso` | Original has hand-tuned points |
| `classic-cylinder-mug` | Classic Cylinder Mug | `mug` | Original has hand-tuned points |
| `whiskey-rocks` | Whiskey / Rocks Cup | `tumbler` | Nearly identical to original tumbler |
| `cereal-breakfast` | Cereal / Breakfast Bowl | `cereal` | Original has hand-tuned points |

### Profile Updates

<!-- Format: | Key | Brand Reference | Changes Made | -->

| Key | Brand Reference | Changes Made |
|---|---|---|
| `tapered-conical-mug` | East Fork "The Mug" / Haand 10oz | Fixed dims: 83mm rim, 108mm H (was 95mm/102mm). Added explicit foot/depth. |
| `barrel-rounded-mug` | River Craft 16oz / Firebrand | Fixed dims: 89mm rim, 114mm H. Explicit foot geometry. |
| `tulip-mug` | GKWW 10oz / Craftribal | Height 89mm->102mm (was too short). Rim 83->89mm. |
| `wide-shallow-mug` | Felt+Fat Cappuccino / NotNeutral | Rim 114->97mm, H 57->60mm (was too wide). Cappuccino proportions. |
| `english-teacup` | Royal Albert Old Country Roses | Rim 95->92mm, H 70->72mm. Thinner wall 4->3.5mm. Proper foot. |
| `gaiwan` | Traditional Chinese 110ml | Major fix: rim 83->95mm, H 83->50mm (was square, should be wide+shallow). Wall 3.5->2mm. |
| `yunomi` | Mino Ware traditional | Rim 70mm, H 89->85mm. Proper foot height 6mm. |
| `chawan` | Yamaki Ikai / standard 12.5cm | Rim 114->125mm, H 89->78mm. Foot 8->10mm. Wider, shallower. |
| `tulip-teacup` | General teacup proportions | Rim 83->84mm, H 70mm. Explicit foot. |
| `tasting-cup` | Standard Pinming 40ml | Rim 44mm, H 44->38mm. Thinner wall 3->2.5mm. |
| `moroccan-glass` | Traditional Turkish/Moroccan | H 83->95mm. Rim 57->58mm. Thinner wall. |
| `tumbler-cup` | Generic ceramic tumbler | Rim 83mm, H 121->114mm. Explicit foot. |
| `wine-goblet` | Stemless wine glass proportions | Rim 83->95mm, H 127->121mm. Foot 5->6mm. |
| `sipper-travel` | Kyocera 17oz travel mug | Rim 83->70mm, H 152->178mm (narrower, taller for cup holders). |
| `yeti-rambler-14` | YETI.com specs (4" rim, 3.75" H) | Height 89->95mm to match actual 3.75". |
| `sake-cup` | Dimensions.com ochoko reference | Rim 57->51mm, H 51->45mm. More compact. |
| `mezcal-copita` | Traditional jicara 2-3oz | Rim 76->73mm, H 51->38mm (shallower). |
| `handleless-latte` | NotNeutral LINO Small Latte 8oz | Rim 83->90mm, H 76->67mm (wider, shallower). |
| `western-soup` | Le Creuset Heritage 22oz | Rim 178->160mm, H 64->70mm. Explicit foot. |
| `pasta-bowl` | Acopa 24oz wide-rim | Rim 229->280mm, H 64->51mm. Wide flat rim, shallower well. |
| `rice-bowl` | Standard Japanese 12cm | Rim 114->120mm, H 57->60mm. Foot 6->7mm. |
| `dipping-sauce` | Standard 3.25" sauce dish | Explicit dims/foot, no significant change. |
| `ramen-bowl-lg` | Mino Ware 19-20cm | Rim 229->200mm (was too large for standard ramen). |
| `pho-bowl` | Standard Vietnamese 8" | Rim 203mm (unchanged). Height 89->85mm. Explicit foot. |
| `donburi-bowl` | Musubi Kiln 16cm standard | Rim 171->160mm. Proper foot for rice bowl. |
| `laksa-curry` | Standard curry bowl | Rim 197->190mm. Explicit depth/foot. |
| `congee-bowl` | Standard congee bowl | Explicit dims/foot, minor adjustments. |
| `udon-soba` | Standard udon bowl | Explicit dims/foot, no significant change. |
| `wonton-soup` | Small soup bowl standard | Explicit dims/foot. |
| `shallow-serving` | Crate & Barrel 18th Street | Rim 292->280mm, H 64mm. Large flat serving. |
| `deep-round-serving` | General 10" serving bowl | Explicit dims/foot. |
| `footed-pedestal-bowl` | Pedestal bowl standard | Explicit foot height 8mm. |
| `tureen` | Standard tureen | Explicit dims/foot. |
| `punch-centerpiece` | 14" punch bowl | Explicit dims. |
| `family-sharing` | Standard 10" sharing bowl | Explicit dims/foot. |
| `mixing-bowl` | Standard 10.5" mixing bowl | Explicit dims/foot. |
| `batter-pouring` | Standard 8" pouring bowl | Explicit dims/foot. |
| `pinch-prep` | Standard 3.25" prep bowl | Explicit dims/foot. |
| `tossing-salad` | Standard 12.5" salad bowl | Explicit dims/foot. |
| `dinner-plate-std` | Standard 10.5" dinner plate | Converted IN->mm. Explicit foot. |
| `salad-dessert-plate` | Heath Ceramics Coupe 8.25" | Converted IN->mm. Explicit foot. |
| `bread-appetizer` | Standard 6.5" bread plate | Converted IN->mm. Explicit foot. |
| `charger-underplate` | Standard 13" charger | Converted IN->mm. Explicit foot. |
| `coupe-plate` | Standard 9.5" coupe | Converted IN->mm. Explicit foot. |
| `flat-pizza-plate` | Standard 11.5" pizza plate | Converted IN->mm. Explicit foot. |
| `round-platter` | Standard 14" platter | Converted IN->mm. Explicit foot. |
| `cake-stand` | Standard 12" cake stand | Converted IN->mm. Foot 8->10mm. |
| `spoon-rest` | Standard 5" spoon rest | Converted IN->mm. Explicit foot. |
| `ramekin` | Le Creuset 7oz ramekin | Rim 89->94mm, H 51->56mm. Matches Le Creuset specs. |
| `souffle-dish` | Le Creuset 1qt soufflé | Rim 178->241mm, H 108mm. Matches Le Creuset proportions. |
| `cocotte` | Le Creuset 4.5qt Round Dutch Oven | Rim 254mm. H 127->171mm. Matches 6.75" actual height. |
| `pie-dish` | Standard 9.5" pie dish | Converted IN->mm. Explicit foot. |
| `tart-quiche` | Standard 10" tart dish | Converted IN->mm. Explicit foot. |
| `bean-pot` | Traditional bean pot | Converted IN->mm. Explicit foot. |
| `kitchen-canister` | Standard 5" canister | Converted IN->mm. Explicit foot. |
| `cookie-jar` | Standard cookie jar | Converted IN->mm. Explicit foot. |
| `butter-crock` | Standard butter keeper | Converted IN->mm. Explicit foot. |
| `salt-cellar` | Standard salt pig | Converted IN->mm. Explicit foot. |
| `honey-pot` | Standard honey pot | Converted IN->mm. Explicit foot. |
| `garlic-keeper` | Standard garlic keeper | Converted IN->mm. Explicit foot. |
| `bud-vase` | Standard bud vase | Converted IN->mm. Explicit foot. |
| `cylinder-vase` | Bauer Pottery 11" Ringware | Rim 127->152mm to match Bauer's 6" diameter. |
| `bottle-neck-vase` | Standard bottle vase | Converted IN->mm. Explicit foot. |
| `urn-amphora` | Standard amphora | Converted IN->mm. Explicit foot. |
| `wide-mouth-vase` | Standard wide-mouth vase | Converted IN->mm. Explicit foot. |
| `trumpet-flared-vase` | Standard trumpet vase | Converted IN->mm. Explicit foot. |
| `ikebana-vessel` | Standard ikebana vessel | Converted IN->mm. Explicit foot. |
| `water-pitcher` | LAIL Design / general | H 241->248mm. Matches taller standard proportions. |
| `cream-pitcher` | Standard creamer | Converted IN->mm. Explicit foot. |
| `gravy-boat` | Standard gravy boat | Converted IN->mm. Explicit foot. |
| `stoneware-jug` | Standard stoneware jug | Converted IN->mm. Explicit foot. |
| `oil-vinegar-cruet` | Standard cruet | Converted IN->mm. Explicit foot. |
| `syrup-pitcher` | Standard syrup pitcher | Converted IN->mm. Explicit foot. |
| `standard-tapered-pot` | Pennington 8" terracotta | Rim 203->222mm, H 171->184mm. Matches standard proportions. |
| `cylinder-planter` | Standard 7" cylinder | Converted IN->mm. Explicit foot. |
| `hanging-planter` | Standard hanging planter | Converted IN->mm. Explicit foot. |
| `succulent-pot` | Standard shallow pot | Converted IN->mm. Explicit foot. |
| `orchid-pot` | Standard orchid pot | Converted IN->mm. Explicit foot. |
| `floor-planter` | Standard 14" floor planter | Converted IN->mm. Explicit foot. |
| `v60-ceramic-01` | Hario V60-01 (W119xD100xH82mm) | Renamed. Rim 100->95mm, H 64->82mm. Matches Hario specs. |
| `kalita-dripper` | Kalita Wave 185 (H66xW115mm) | Renamed. Rim 121->115mm, H 76->66mm. Matches Kalita specs. |
| `pour-over-carafe` | Standard pour-over carafe | Converted IN->mm. Explicit foot. |
| `tea-strainer` | Standard tea strainer | Converted IN->mm. Explicit foot. |
| All remaining | Various standard references | Converted IN->mm. Added explicit foot geometry, interiorDepth. |

### Original Profiles (profiles.ts) — No Changes Needed

The 22 original profiles from throwform geometry.js use hand-tuned point arrays that were measured from actual products or carefully designed. All dimensions check out against their references:

- `fargklar-real`: Matches IKEA 6.5" Färgklar bowl (165mm rim)
- `fargklar-deep`: Matches IKEA 9" deep plate (230mm rim, ~60mm H with rim lip)
- `cereal` through `wine-tumbler`: All throwform originals with good proportions
- `mug` (82mm rim): Validated against Heath Ceramics Stack Mug (76mm) and East Fork (79mm) — current is within the standard range
- `espresso` (57mm rim): Matches standard demitasse proportions
