# Aircraft geometry and airport planning audit

Baseline commit `f861fb1` used a common door outline, fractional gear positions and a flat contact plane. This audit covers the four parked aircraft at L1. Source figures are linked below. All linear measurements are metres. A match means agreement with a specified planning dimension at the precision shown. The manufacturer's own rounding and configuration tolerances still apply.

## What changed in the simulator

| Aircraft | L1 centre from nose, before → now | L1 sill before → default | Selectable L1 heights | Previous error |
|---|---:|---:|---|---|
| 737 MAX 8 | 3.65 → 5.03 | 2.68 → 2.92 | 2.77, 2.92, 3.07 | 9 cm below the nominal lower value |
| E175 LR | 3.25 → 5.085¹ | 2.02 → 2.59 | 2.54, 2.59, 2.64 | 52 cm below the lowest LR case |
| 787-9 | 5.50 → 6.30 | 4.85 → 4.52 | 4.24, 4.52, 4.80 | 5 cm above the nominal upper value |
| A350-900 | 5.80 → 6.82 | 5.02 → 5.04 | 5.04, 5.08, 5.13, 5.36 | 2 cm below the lowest listed unjacked case |

¹ The E175 drawing dimensions the forward edge. The centre estimate adds half the lined opening width to 4.71. The extra digit records the arithmetic, not a precision claim.

In **Aircraft data**, choose a sill to restart the run with that vertical reference. The two Boeing defaults are the midpoints of published bounds. The E175 defaults to 34,000 kg and 27% MAC. The A350 defaults to maximum ramp weight with forward CG. Its four options represent MRW forward / aft CG, then 140,000 kg forward / aft CG. The separate jacked maintenance case is excluded. These are L1 height scenarios, not full weight-and-balance presets.

### Measurements of the 3D models

| Aircraft | Measured span before → now | Overall length before → now | Tail height before → now | Body width × depth now | L1 outline now |
|---|---:|---:|---:|---:|---:|
| 737 MAX 8 | 36.82 → 35.92 | 39.52 → 39.47 | 12.30 → 12.30 | 3.76 × 4.01 | 0.8636 × 1.8288 |
| E175 LR | 26.90 → 26.00 | 31.68 → 31.68 | 9.73 → 9.86 | 3.01 × 3.35 | 0.75 × 1.82 |
| 787-9 | 60.224 → 60.12 | 62.81 → 62.81 | 17.02 → 17.02 | 5.77 × 5.94 | 1.283 × ~2.10² |
| A350-900 | 64.853 → 64.75 | 66.80 → 66.80 | 17.05 → 17.26 | 5.96 × 6.09 | 1.26 × 2.16 |

² Boeing shows a longitudinal plan-view span for the 787 entry door. Its clear width and vertical opening height cannot be established from that figure. The simulated height is estimated. All aircraft previously used 0.92 × 1.92. The E175 dimensions describe a lined opening. Treat the drawn outlines as alignment references.

The original span entries in the data table were correct. The original meshes extended past those values with winglets or leading-edge beams. I measured the world-space vertex bounds in both builds with Three.js, omitting the text decal. Revised horizontal stabilizers extend to the overall length while the body ends at 39.12, 31.68, 62.00 and 65.26 respectively. The 737 tail remains a representative height within the published 11.86–12.45 interval. The E175 uses the 9.86 general arrangement dimension. Its loaded LR table gives 9.56 in the selected sill case. This distinction matters for tail clearance.

### Undercarriage and engines

| Aircraft | Nose gear station before → now | Wheelbase before → now | Main track before → now | Main axle spacing | Engine inlet station / lateral offset from centreline | Nominal nacelle clearance |
|---|---:|---:|---:|---:|---:|---:|
| 737 MAX 8 | 3.15 → 4.09 | 14.634 → 15.60 | 5.747 → 5.72 | Single | 13.00 / ±4.82 | 0.495 |
| E175 LR | 2.75 → 4.13 | 11.506 → 11.40 | 4.160 → 5.20 | Single | ~10.3 / ~±4.0 | 0.49 |
| 787-9 | 5.00 → 5.41 | 23.840 → 25.83 | 9.619 → 9.80 | 1.51 | 20.80 / ±9.91 | 0.725 GE |
| A350-900 | 5.30 → 4.63 | 25.335 → 28.665 | 10.360 → 10.60 | 2.04 | 21.97 / ±10.50 | 0.76 |

Earlier wheelbases are computed from the actual mesh stations, including the old 0.575 offset to the centre of the two-axle main trucks. The current wheelbase runs from the nose axle to main truck centre. Tires now use published nominal dimensions and wheel pair spacing. They stay grounded during the simulated 50 mm service movement. E175 engine positions were estimated from the drawing. Engine nacelles, fan details and mounting geometry are simplified.

## Turning data

Aircraft steering angles and swept paths belong to aircraft movement. They do not set the bridge wheel limit. The aircraft stays parked. **Aircraft data** shows a selection of manufacturer rows, with separate gear and airframe radii. The following examples illustrate why one radius per aircraft would be misleading.

| Aircraft and condition | Nose gear | Wingtip | Nose | Tail |
|---|---:|---:|---:|---:|
| 737-8, 78° no slip | 16.5 | 22.3 | 20.1 | 22.6 |
| E175 conventional winglets, 76° no slip, Fig. 4.1 | 12.12 | 16.58 | 15.80 | 17.45 |
| 787-9, 70° no slip | 28.3 | 41.5 | 32.9 | 37.2 |
| A350-900, 72° Type 1, 69.2° effective | 30.9 | 45.3 | 35.0 | 39.2 |
| A350-900, 72° Type 2, 66.1° effective | 31.6 | 47.0 | 35.6 | 40.2 |

- Boeing lists a signed −0.3 inner gear value for the 737 at 78°. The 73° effective case with 5° slip increases wingtip radius to 23.5.
- Embraer's separate continuous minimum-turn diagram Fig. 4.3 gives 12.07 at the nose gear and 5.97 at the outer gear. The interactive comparison uses the consistent Fig. 4.1 sweep table. The 18.04 minimum pavement width on Fig. 4.3 is not a radius.
- Boeing's 787-9 example at 65° effective steering gives a 43.9 wingtip radius and 47.2 pavement width.
- Airbus Type 1 uses asymmetric thrust with differential braking only to initiate the turn. Type 2 uses symmetric thrust without differential braking. Minimum widths are 48.5 and 51.1 respectively.

Real operating paths depend on procedure, tire slip and ground conditions. These are reference values, not measured paths in the game.

## Source register

1. [Boeing 737 MAX, D6-38A004 Rev K, July 2025](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/737MAX_RevK.pdf). Printed pp. 2-10, 2-14, 2-26–27, 2-31, 4-3, 4-6 and 7-4. Standard 737-8, excluding the -8-200 mid exit. Boeing states ±6 in on the arrangement drawing and ±3 in additional nominal ground-clearance variation. L1 and aft entry centres are 5.03 and 31.88.
2. [Embraer 175, APM-2259 Rev 13, 25 May 2018, archived FlyEmbraer PDF](https://web.archive.org/web/20190306043428id_/https://www.flyembraer.com/irj/go/km/docs/download_center/Anonymous/Ergonomia/Home%20Page/Documents/APM_175.pdf). Printed pp. 2-4–6, 2-8, 2-13, 2-16, 4-2, 4-4 and 7-2. The live document was unavailable. This is the original conventional winglet LR configuration, distinct from the 28.65 enhanced wingtip and E175-E2. Used metric values where units disagree.
3. [Boeing 787, D6-58333 Rev Q, October 2025](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/787_ACAP_Rev_Q.pdf). Printed pp. 2-6, 2-9, 2-16–17, 4-3, 4-5 and 7-4. L1 through L4 at 6.30, 18.36, 35.43 and 49.66. The -9 GE engine reference is used. The Rolls-Royce clearance range differs.
4. [Airbus A350 Aircraft Characteristics, July 2026](https://mediaassets.airbus.com/pm_38_916_916746-gxtwm2qvq4.pdf?fileName=a350-aircraft-characteristics-airport-and-maintenance-planning.pdf). PDF pp. 50–51, 57, 110, 115–119, 187, 244–245, 251 and 472. Standard -900, Trent XWB-84. Overall plan dimension 66.80 is used rather than the 66.61 side projection. L1 through L4 at 6.82, 18.86, 37.93 and 52.55.

## Verification and boundaries

Run `npm test`. The suite drives all 13 L1 heights through four bridge profiles, then tests faults, machine limits and actual mesh dimensions. Geometry checks measure vertex bounds, gear and door centres, painted door edges, tire grounding and canopy reach. The bumper samples 17 points along the near edge against the same elliptical sections used for drawing. The flexible seal follows the analytical surface. The manufacturer's full surface coordinates are unavailable.

Only the selected L1 height drives initial vertical displacement. This simplified displacement does not reproduce correlated pitch, gear strut compression, wing flex or all tail and engine clearances at each loading condition. Other door heights, nose taper, cockpit glazing, aerodynamic surfaces and ground vehicles are illustrative. The game does not model aircraft taxi, jet blast, pushback, door swing collisions, emergency exits, pavement classification or full stand safety envelopes. Use the linked manuals and local requirements for real airport operations.

## Visual models

The four procedural airframes share the collision solver's cross sections, with separate nose curves, cockpit glazing, window sizes and door paint. Wings, engine nacelles, gear, fan blades, fins and pylons are modeled in 3D. The close-up skin uses painted panel seams, glazing, latches and placards. The Northstar paint scheme and gear numbers are fictional. Profiles between known dimensions, surface details, window counts, equipment markings and lighting are illustrative. Manufacturer planning diagrams establish dimensions and access points, not production surface geometry.

### Nose and cockpit revision

The forward loft now interpolates independent crown, keel and half-width measurements. Section heights are registered to the simulated nominal loading condition. Side and plan drawings provide the silhouettes. Elliptical sections between those contours, glazing depth and rounded transitions remain estimates. The actual section shape around the windshield is more complex.

| Model | Drawing used | Source file with stations |
|---|---|---|
| 737 MAX 8 | Boeing D6-38A004 Rev K, PDF pp. 26, 30 and 43 | fleet.js |
| E175 | Embraer airport planning manual, Fig. 2.7 | emb-profile.js |
| 787-9 | Boeing D6-58333 Rev Q, §§2.2.2 and 2.3.2 | wide-profile.js |
| A350-900 | Airbus aircraft characteristics, general arrangement and ground clearances | wide-profile.js |

The 737 front windshield starts at the break in slope approximately 1.47 m aft of the nose. Regression tests check intermediate samples against the drawing and verify that the forward sections on all aircraft widen without reversing direction.

The game now calculates the target cab angle from a 2.78 m chord across the hull at bumper height. The guidance panel shows the difference from this target. The instrument display retains actual cab rotation. These targets depend on the simulated hull and bumper and are not manufacturer operating instructions.

### Cockpit and cabin glazing

The windshield and side panes now have independent 3D meshes located by three-view measurements. The interpolated fairing joins the window perimeter to the fuselage shell. The contact solver still uses the original measured sections around the door. The shape adjustments are forward of the working bumper area. Window curvature, trim, reflections and mask paint are artistic approximations. The passenger windows use model-specific surface textures.

We also checked publicly available simulator renders for details that are hard to see on dimensioned planning drawings.

| Aircraft | Visual reference | Compared features |
|---|---|---|
| 737 MAX 8 | [iFly 737 MAX 8 for MSFS](https://www.flight1.com/products.asp?vid=flt1sf&pid=iflymax8) · [exterior](https://www.flight1.com/vendors/flt1sf/iflymax8/12.jpg) | Rear pane fillets, frame proportions, nose seam |
| E175 | [X-Crafts E-Jets](https://www.xcrafts.com/ejets-family) | Dark glass edges, slim center post, parked wipers and probes |
| 787-9 | [QualityWings 787-9](https://www.qualitywingssim.com/images/v.2.0.1.8/screenshots-787-8-9/787-28.jpg) and [787-8 nose detail](https://www.qualitywingssim.com/images/v.2.0.1.8/screenshots-787-8-9/787-2.jpg) | Four-pane wrap, wipers, swept aft corners and radome clearance |
| A350-900 | [iniBuilds A350](https://inibuilds.com/cdn/shop/files/FlightSimulator2024_cpVHkz3KzX.png?v=1741540528) | Rounded aft edge and width of black window surround |

The 3D geometry and surface textures are generated by ApronSim. Vendor screenshots are linked for comparison only.
