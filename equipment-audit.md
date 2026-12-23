# ApronSim ground equipment review

Baseline `03a5aae`. All dimensions are in metres. The ranking prioritizes what the operator sees and what affects a collision. The equipment is generic. The named products provide scale references, and other models can have different proportions.

I measured the unrotated meshes from `hazard-models.js` with Three.js `Box3.setFromObject`. All three touch the ground and match the horizontal rectangles in `hazards.js`. Heights include beacons or baggage. Scenery dimensions below are calculated from primitive sizes and placement in `airport.js`.

| Drill | Length × width × height | Wheelbase | Manufacturer comparison |
|---|---|---|---|
| Baggage tractor | 3.400 × 1.550 × 2.057 | 2.024 | [Textron TUG MA, p. 2](https://textrongse.txtsv.com/sites/default/files/2026-09/GSE-0926_MA_SS_82718-G3_DIGITAL.pdf#page=2) gives 3.200 with both hitches, 1.397 wide, 2.070 with cab and 1.499 between axles. |
| Loaded open cart | 2.200 × 1.250 × 1.068 | 1.460 | [FAST Open Cart, pp. 1–2](https://fastglobalsolutions.s3.us-east-2.amazonaws.com/FAST+Open+Cart+Data+Sheet.pdf#page=2) shows a 119 × 60 inch body (3.023 × 1.524), excluding hitch and towbar, and 81 inch axle spacing (2.057). |
| Stray cone | 0.420 × 0.420 × 0.669 | — | No specific product assumed. |

## Ranked gaps

1. **Clearance during removal.** `overlap` tests the steering carriage in plan only. In `advanceRamp`, the removal branch returns before testing overlap, including during the 1.4 second wait. Check the complete removal path against the stationary carriage and low bridge structure, especially with the E175 at minimum sill. Test a late request with steering held at an angle. A successful drill alone cannot establish vertical clearance. The crossing cart rolls at 1.8 m/s and leaves at 2.4 m/s with no visible mover or wheel rotation. Depict the incursion as a runaway and make the recovery action clear.

2. **Tractor proportions and description.** The MA wheelbase is 0.525 shorter than the model's. Bring the axles closer together and reshape the surrounding steps and wheel arches if targeting the MA. Keep the drill rectangle for a generic variant. The 1.25 height in `public/review.html` is obsolete. The roof is already 1.950 high and the beacons reach 2.057. Textron's cab measurement and the beacon tip have different datums.

3. **Cart connections and scale.** FAST shows towbar-actuated front brakes and a rear hitch. The standalone cart has neither visible. Add a raised drawbar for parking and a hinged drawbar to the steering axle on trains. In `airport.js`, the first gap is 0.30 and the next is 0.54, both bridged by identical 0.68 rods. Derive ends from the coupling pins. A FAST body at the existing 2.74 centre spacing would overlap its neighbour by 0.283. Retain a compact cart unless changing train spacing, drill bounds and crossing tests together.

4. **Belt loader proportions.** [Textron TUG 660, p. 2](https://textrongse.txtsv.com/sites/default/files/_images/content/GSE_TUG_660_Sell_Sheet.pdf#page=2) lists a 7.468 conveyor, 0.864 overall conveyor width, 0.610 moving belt and 2.794 wheelbase. The scenery has an 8.06 frame, 1.16 outer width, 0.99 black belt slab and 2.80 wheelbase. Narrow the belt and separate the rollers, fixed side rails and emergency stops. The current 16.9° pose puts the upper belt surface ends at approximately 0.81 and 3.13 above the apron. These are calculated pose estimates, not rated limits.

5. **Pushback tractor and stand layout.** The [TUG ALPHA 1, p. 2](https://textrongse.txtsv.com/sites/default/files/_images/content/GSE_TUG_ALPHA1_Sell_Sheet.pdf#page=2) length excluding hitches (4.862) and wheelbase (2.337) match the principal chassis and axle spacing. Its published width is 2.184. The model's outer hub faces span about 2.47, calculated from the wheel offsets. Check track and hub depth before adopting that product name. In `scene.js`, fixed stripes at z = ±14 and six fixed cones serve every airframe. Distinguish staged scenery from interactive hazards, and check equipment placement in top view against each airframe and bridge sweep. Use the [aircraft planning sources](AIRCRAFT.md#source-register) and the intended operator's stand plan before assigning safety meanings to the stripes.

The manufacturer figures above were checked directly against the linked specifications and drawings. Suggested edits are visual and simulation design recommendations. No physical clearance trial, site survey or operational approval is implied.
