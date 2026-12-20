# Development status

Kept current with every milestone so the owner and ChatGPT can review each update. Newest milestone first. The full feature list is the Roadmap in `README.md`; known bugs and limitations are listed there too.

## Tests
- `node tests/regression.mjs`: model regression checks in headless Chromium (Playwright). Last run: all passed.
- `node tools/review-bridge/smoke-test.mjs`: page loads, sample project, JSON round trip, 1/16" parsing. Last run: 6/6.
- Only Chromium is automated. Safari/WebKit and real iPads are untested (WebKit is not installed in the development container).

## Milestones
| Date | Milestone | State | Commit |
|---|---|---|---|
| 2026-12-19 | Covered and screened porches (porch roof over a deck) | Done, tested | 3a7e3a7 |
| 2026-12-19 | Deck stairs to grade (equal risers, cut stringers, handrails, guard opening, takeoff) | Done, tested | 9fb65ff |
| 2026-12-19 | Porch roofs that tie into the house roof (over-framed, side infill, valley takeoff) | Done, tested | 3221681 |
| 2026-12-19 | Placed dimensions that snap to wall faces (finished, framing, centerline) and follow them | Done, tested | 21577f4 |
| 2026-12-19 | Wall assemblies layer by layer on the plan (framing faces, sheathing line, batt insulation symbol) | Done, tested | 4856e2b |
| 2026-12-19 | U stairs (one landing as wide as both flights) | Done, tested | 001558f |
| 2026-12-19 | Door and window schedule with plan marks (Phase 3 start) | Done, tested | dac03c0 |
| 2026-12-19 | Exterior elevations on the project sheet (orthographic, edges, ground line, scale bar) | Done, tested | d626467 |
| 2026-12-19 | Building section on the project sheet (cut walls, floors and roof filled; A marks on the plan) | Done, tested | e1f368b |
| 2026-12-19 | DXF plan export as a drawing (mitred walls, layers, insulation, dimensions, marks, stairs, fixtures) | Done, tested | 2c31a4b |
| 2026-12-19 | Drawing set: sheets with title blocks, named scales, plans of every level | Done, tested | bed41f8 |
| 2026-12-19 | Level marks and overall width dimension on elevations and sections | Done, tested | 635122d |
| 2026-12-19 | Exterior dimension strings (corners and opening centerlines) on plan, print and DXF | Done, tested | 2ebc607 |
| 2026-12-19 | Wall tool snaps to midpoints and along walls; extend and trim wall ends | Done, tested | 3ffdea2 |
| 2026-12-19 | Offset wall copies by a distance, clear or on centers | Done, tested (106 checks) | f05a389 |
| 2026-12-19 | Elevations tag doors and windows with schedule marks and mark head heights; elevation margins widened so side labels are no longer clipped | Done, tested (108 checks) | 5a943af |
| 2026-12-19 | Interior dimension strings: room clear widths across each partition | Done, tested (109 checks) | b027bc1 |
| 2026-12-19 | Dimension tool snaps to rough opening edges and centerlines; snapped ends follow the opening | Done, tested (111 checks) | 149a76d |
| 2026-12-19 | PDF pages turn and straighten (auto deskew); fixed the saved drawing record's key order so a project with a drawing round-trips identically | Done, tested (113 checks) | c434711 |
| 2026-12-19 | PDF page tags (floor plan, elevation, section, photos, other) | Done, tested (114 checks) | a5937fe |
| 2026-12-19 | Dimension chains on PDF pages checked against their overall dimension | Done, tested (115 checks; chain logic and the list tested with synthetic readings, since OCR cannot run in the offline test) | e9262c7 |
| 2026-12-19 | Dimension text parser: single-character and slash fractions, dashes, hyphenated inch fractions, O for zero | Done, tested (116 checks) | e1e0146 |
| 2026-12-19 | Walls checked against written dimensions on the page; take the written length; walls with no dimension marked | Done, tested (117 checks, synthetic readings) | a91bb46 |
| 2026-12-19 | Angled walls in PDF recognition (22.5, 30, 45, 60, 67.5 degrees) | Done, tested (119 checks, synthetic PDF) | c885c9e |
| 2026-12-19 | Openings in angled walls; fixed accepted angled walls being flattened to vertical when added | Done, tested (120 checks) | e995ac6 |
| 2026-12-19 | Chimney crickets modeled at the roof pitch | Done, tested (121 checks) | e096255 |
| 2026-12-19 | Scope for stairs (new, existing, demolish, not in contract) | Done, tested (122 checks) | 2f209f8 |
| 2026-12-19 | Scope per roof section; fixed the roof section panel, which never opened because the building section's panel function had the same name (since e1f368b) | Done, tested (124 checks) | 69a723f |
| 2026-12-19 | Source guard test: no function declared twice, no regex lookbehind (older iPad Safari) | Done (125 checks) | 4bc43c8 |
| 2026-12-19 | Scope for floor framing per level | Done, tested (126 checks) | 9fd846a |
| 2026-12-19 | Rails and guards continue around L and U landings; stairwell guard balusters respaced (centers were up to 5.7", leaving more than 4" clear) | Done, tested (127 checks) | 476cfe4 |
| 2026-12-20 | Countertop runs: one continuous top across side-by-side cabinets and dishwashers; takeoff lists runs | Done, tested (128 checks) | 47b9f96 |
| 2026-12-20 | Corner base cabinets and base filler strips; countertop runs join only equally deep items | Done, tested (129 checks) | b4b3c2f |
| 2026-12-20 | Interior doors (in partitions, no product) priced separately as generic prehung doors; baseboard in the takeoff from new rooms' net perimeters less door widths (both sides of a partition door) | Done, tested (130 checks) | cf5fb70 |
| 2026-12-20 | Hip ends at their own pitch (`pitche` per section, saved in `sections`); level fascia, end overhang o·p/pe, ridge ends at B·p/pe; secH/secP/roofCalc/hip lengths updated. Verified on the Sample house, 6/12 sides and 12/12 ends: 6" end overhang for 12" side, area 836.75 vs hand 836.87 sq ft (sampling, 0.02%), hips 4·√(B²+L²+(Bp)²) exact | Done, tested (131 checks) | 19c1b95 |
| 2026-12-20 | Attic rooms: a vaulted room on the roof level reports floor area with 5 ft and 7 ft headroom to the rafter underside (1 1/2 in sampling, cached per rebuild) in its plan label and room panel, citing IRC R304.3/R305.1. Verified on the Sample house with 3 ft walls at 6/12: 5 ft area 221.2 vs hand 220.8 sq ft, 7 ft 81.0 vs 80.7 | Done, tested (132 checks) | 018db9f |
| 2026-12-20 | Generic masonry fireplace fixture: firebox opening (saved as openingWidth/openingHeight), hearth extension per IRC R1001.10 (16"/8", or 20"/12" at 6 sq ft and over) and R1001.9.2 (2" thick), drawn in 3D and plan; takeoff allowance `fireplace` ($9,000 demo) plus a hearth extension line. Verified: 36"×30" opening gives 5'-0" × 1'-8"; 30"×24" gives 3'-10" × 1'-4" | Done, tested (133 checks) | 39320a2 |
| 2026-12-20 | Ceiling drywall in the takeoff: each new room's area, or its sloped area to the rafter underside under a vault (flat where a ceiling height caps it). Verified on the Sample house: 563 sq ft flat, 20 sheets with 10% waste; Living vaulted at 6/12 with 3 ft walls 380 sq ft = 339.49 × 1.118 | Done, tested (134 checks) | 3f3df61 |
| 2026-12-20 | Ceiling insulation under the roof: new rooms on the roof level, by flat area or along the rafters under a vault; generic rate `insulceil` (the owner sets it for the required R-value). Review request 7 | Done, tested (134 checks) | ace9d68 |
| 2026-12-20 | Flooring and the ceiling below deduct openings to below (open areas, stairwells) that lie wholly inside a room, matching the 3D floor cut (`floorCut`). Verified: a 4×4 ft opening in a 570 sq ft upper room gives 554 sq ft of flooring and takes 16 sq ft off the ceiling below | Done, tested (134 checks) | 6d3dc21 |
| 2026-12-20 | Guards at floor openings in the takeoff: `wellEdges(i)` is shared by the 3D guards and the takeoff. Verified: a 4×4 opening and a straight stairwell give 40'-8" (16 ft + two flight runs + the 3 ft start end) | Done, tested (135 checks) | 09c4bdc |
| 2026-12-20 | Walls whose top follows the roof are counted by their real area (`wallGross`, integrated every 1/4 in under the rafters) for drywall, finish, insulation, sheathing, demolition and average stud length. Verified: an 18 ft partition under the 6/12 Sample roof is 196.24 sq ft by hand and in the app (drywall 48 sheets instead of 71) | Done, tested (136 checks) | 156b75d |
| 2026-12-20 | Overall dimension strings: one per side of the building, 6 ft outside the outermost face, in the plan, plan sheets and DXF. Verified on the Sample house: 30'-7 5/16" and 20'-7 5/16" (outside of 2×6 walls with 7 5/16" assemblies) | Done, tested (137 checks) | 25f738a |
| 2026-12-20 | Skylight shafts in the takeoff (`skyShaft`): plumb shaft from the flat ceiling of the room below to the rafter underside around the skylight's plan footprint, as drywall sheets. Verified: a 2×4 ft skylight on the 6/12 Sample roof, 21.1" to 42.6" deep, 29.59 sq ft by hand and in the app | Done, tested (138 checks) | 384ab45 |
| 2026-12-20 | Dormer front windows: rough opening width and height in the dormer panel (blank: none), centered, head 9 in below the plate; refused with a reason when the sill would be under 6 in above the roof or less than 6 in of wall is left each side; drawn with glass and casing, deducted from dormer wall area, counted and priced (`drwin`), saved as `window`. Verified: 30"×30" in a dormer with a 4'-6" front wall on a 12/12 roof, sill 7 3/4" above the roof | Done, tested (139 checks) | 3bcd384 |
| 2026-12-20 | Plan setting: dimension openings to their rough-opening edges instead of centerlines (`openingDimensions: 'edges'` in the saved settings); applies to the plan, plan sheets and DXF. Verified on the Sample house: the door reads its 38" RO and each string still adds up to the wall | Done, tested (140 checks) | 084ccfa |
| 2026-12-20 | Interior paint covers ceilings as well as walls (same ceiling areas as the ceiling drywall row, computed once as `CEIL`). Verified on the Sample house: 1,084 sq ft of walls at 8 ft plus 563 sq ft of ceilings = 1,647 sq ft | Done, tested (140 checks) | 1f68ae3 |
| 2026-12-20 | Joins where three or more walls share an end point: the straight-through pair runs through flush, other walls butt into its face; at a + junction the thicker (then exterior, then first-drawn) pair runs through. Verified on the Sample house with the south wall split at the partition: the partition stops 3 21/32" (half the 2×6 assembly) from the centerline | Done, tested (142 checks) | 72e5555 |
| 2026-12-20 | U stairs: a gap between the flights (stair panel, saved as `flightGap`): the second flight moves over by the gap, the landing and stairwell widen to include it, and with guards on the inner sides a guard crosses the gap at the landing edge. Verified: 3 ft flights with a 6 in gap, second flight 3'-6" over, landing 6'-6", stairwell 52 sq ft by hand and in the app | Done, tested (143 checks) | 8d283f3 |
| 2026-12-20 | Deck stairs rising more than 12'-7" (151 in, IRC R311.7.3) are flagged in the deck panel as needing a landing. Verified: 4 ft deck not flagged, 155" rise flagged | Done, tested (144 checks) | 4604bf0 |
| 2026-12-20 | Framing view on hip roofs: 2×10 hip rafters from each eave corner to the ridge end, a king common up each end, and jack rafters at 16 in on center from the side and end eaves up to the hips, each at its face's pitch (works with unequal hip end pitch). Verified on the Sample hip roof: hips 16.957 ft = √(B² + B² + (B·p)²), every jack top on a hip line | Done, tested (145 checks) | this commit |
| 2026-12-19 | Wall lengths on centerline, finished faces or framing faces | Done, tested | 98f06bf |
| 2026-12-19 | Framing view: plates, studs, kings, jacks, headers, sills, cripples, rafters, ridge board | Done, tested | 44ed48e |
| 2026-12-19 | Decks: ledger or freestanding, joists, beam, posts, decking, guards, takeoff | Done, tested | 501799d |
| 2026-12-19 | Foundations: slab on grade, crawlspace, full basement, with footings and a concrete takeoff | Done, tested | 0e39aa9 |
| 2026-12-19 | Gable and shed dormers, with the main roof cut under them | Done, tested | 1c2d8a8 |
| 2026-12-19 | Vaulted ceilings, ceiling heights per room, walls whose top follows the roof (knee walls) | Done, tested | d67b913 |
| 2026-12-19 | Shed roofs, including lean-tos on an addition | Done, tested | 2c1dba7 |
| 2026-12-19 | Guards around stairwells and open-to-below areas on an upper level | Done, tested | 2110537 |
| 2026-12-19 | L-shaped stairs turning left or right at a square landing | Done, tested | 7474aff |
| 2026-12-19 | Stair handrails and guards with IRC range checks | Done, tested | 21c1aff |
| 2026-12-19 | Finish floors cut around stairwells and open-to-below | Done, tested | af9897d |
| 2026-12-19 | Roof cut open under skylights and around chimneys | Done, tested | 6bf9f90 |
| 2026-12-19 | Mitred wall corners, flush runs, T walls stopping at the face | Done, tested | cc31ab0 |
| 2026-12-19 | Walls at T-junctions follow a moved wall | Done, tested | a720199 |
| 2026-12-19 | Associative dimensions and rooms (follow moved, stretched or turned walls) | Done, tested | 2ea5dd8 |
| 2026-12-19 | Sliding glass patio doors | Done, tested; ChatGPT review pending | 000ff4d |
| 2026-12-19 | Gable-end walls trimmed to the roof line | Done, tested; ChatGPT review pending | b206c11 |

## Partly done
- Wall length references: apply to wall labels and the wall panel; placed dimensions measure between their two ends, which can snap to a wall's finished face, framing face or centerline (and then follow that face); there is no snap to openings, stairs or room corners yet.
- Plan wall layers: drawn on the level being edited only, for walls without a thickness override; no layer lines in sections or in 3D, no hatch for masonry or stone veneer, and the insulation symbol does not turn the corner or wrap around openings' framing.
- Door and window schedule: marks are renumbered from the model each time (they are not stored), so adding an opening can shift later marks; no hardware, glazing or fire rating columns; marks are not shown on the 3D view.
- Elevations: pictures, not vector drawings: shaded model with every crease over 30 degrees drawn as a line, so hidden-line removal comes from the renderer and minor creases show; level marks (floor, plate, ridge) and the overall width, but no opening dimensions or material notes yet; scale is a bar, not a named scale such as 1/4" = 1'-0"; the elevation looks straight along the plan axes, so angled walls are foreshortened.
- Building section: one section, straight along a plan axis; foundations, stairs, decks, cabinets and dormers are not filled where cut (they are drawn clipped but hollow); wall cuts are solid, not drawn layer by layer; the floor fill is the framing depth (or a 0.3 ft slab), not joists; no section line drawn across the plan, only an A at each end.
- DXF export: the level being edited only, all as LINE, ARC and TEXT entities (R12, no blocks, no true DIMENSION entities, no hatches); door swings always open toward the wall's +n side from the first jamb; a wall face continues straight through a T junction. Checked with ezdxf 1.x (0 audit errors), not yet opened in AutoCAD itself.
- Drawing set: the scale holds only when printed at 100 % (browsers may default to fit-to-page; the scale bar is there to check); elevations go two to a sheet only when both fit at the shared scale; the 3D view sheet is not to scale; the schedule and takeoff pages have no title block. Verified by printing to PDF in headless Chromium and measuring the plan (30 ft 7 5/16 in at 3/16" = 5.74 in); Safari's print engine not yet checked.
- Exterior dimension strings: one string per exterior wall plus an overall string per side (exterior walls facing the same way, 6 ft out, corner to outermost corner); no separate string for jogs between the two; openings are dimensioned to centerlines, or to rough-opening edges with the plan setting (not both at once); door and window marks can sit on an extension line.
- Snaps and extend/trim: midpoint and along-wall snaps are for the wall tool only (the dimension tool has its own face snaps); extend and trim move a free end only (a shared corner is refused) and land on the other wall's centerline, not its face. Interior strings: one per partition, placed a third of the way along it; they need a wall on both sides within the ray (a partition that ends in open space gets none) and can overlap room labels in small rooms. An offset copy keeps the wall's assembly and height but no openings, and is not joined to the walls around it: extend or trim its ends.
- Framing view: walls, common rafters, and hip, king and jack rafters at hip ends (centerlines, no seat cuts or backing). No floor joists, ceiling joists, valley rafters or valley jacks, gable-end studs above the wall plate, dormer or skylight framing, blocking, corner or T-junction backing studs; studs on a raked wall top are not cut to the slope (the top plate steps). Header depth is a rule of thumb by span. The stud count in the takeoff still uses its own estimate, not this layout.
- Porches: a shed roof over a deck only (no gable or hip porch roofs, a porch roof that rises above the house's rafters is over-framed onto the house roof and stops at the line where the two roof tops meet; the house roofing under it is not deducted, valley rafters are not drawn, and a porch too high to meet the roof below its ridge is flagged); posts are plain 6×6 boxes; screens are generic panels; the porch roof is not in the main roof's quantities (it has its own takeoff row).
- Decks: rectangles on the first level only; deck stairs run straight to grade only (a rise over 12'-7" is flagged as needing a landing under IRC R311.7.3, but no landing is drawn; no bottom pads; stair guards are 36 in handrails, not a full baluster guard), no multi-level or angled decks, cantilevers, blocking, or ledger flashing and lateral load connectors; spans are not checked against IRC R507 tables (the panel says to check them); composite boards are generic. Porches (a deck with a roof) and screened porches are not done yet.
- Foundations: one type for the whole building, under closed outlines on the first level only; no interior footings, piers, girders, steps in the footing, garage slabs, frost-protected shallow foundations, waterproofing, drainage or insulation; basement walls have no windows or doors; the basement is not a level you can draw on. Rates are placeholders.
- Dormers: one optional front window (centered, rough opening only, head 9 in below the plate; priced at the generic window rate; not in the door and window schedule or elevation marks); walls drawn as single faces (no thickness, no interior finish); headers, doubled rafters, flashing and the dormer's own framing are not modeled; walls are listed by area in the takeoff but not priced; vaulted ceilings and roof-following walls ignore dormers. A dormer must sit on one plain slope.
- Ceilings: drawn only while walking through (so views from above are not blocked); ceiling drywall is in the takeoff (½ in, by area, sloped area under vaults) and so is ceiling insulation over the rooms of the roof level (generic, by area; no R-value or depth), but ceiling framing is not; a vault follows the rafter underside with no allowance for insulation depth or a ceiling joist/collar tie, except a flat cap at the room's ceiling height. Walls that follow the roof are counted by the area under their cut top (drywall, finish, insulation, sheathing; stud length by their average height, stud stock still by the full wall height).
- Shed roofs: a lean-to's high side meets the house wall at its plate; nothing tucks it under the house's eave or trims the house fascia over it. The high-side infill and a too-tall high wall are not trimmed to the rafters. A shed whose end butts into a larger roof uses the gable valley approximation.
- Opening guards: a per-level on/off setting (off for older files), not per opening; posts at a corner are doubled rather than shared; an edge partly along a wall gets a full guard. Priced by length (`iguard`, generic installed rate) from the same edges that are drawn.
- L and U stairs: a U stair's flights touch unless a gap is set (no center wall option) and its landing has no rails; the L landing is a square as wide as the stair; rails and guards run along each flight but not around the landing's open edges, and do not turn the corner as one rail. U stairs (two landings or one wide landing) and winders are not done. Nothing checks that the second flight stays inside the walls.
- Finish floor openings: flooring and the ceiling drywall of the room below deduct openings wholly inside a room; room labels still show the full net area, and openings crossing a room edge are neither cut nor deducted.
- Roof openings: only items wholly on one roof face are cut. Skylight shafts are counted (plumb, drywall area from the flat ceiling to the rafter underside; none under a vault) but not drawn, splayed shafts are not offered, and the ceiling opening is not deducted from the ceiling drywall.
- Wall joins: where three or more walls meet at one point, a straight-through pair runs through and the others butt into it; three walls at angles with no straight pair (a Y) keep square ends; siding courses do not line up across corners.
- Associative dimensions: ends snapped to a wall face, a centerline or a door or window edge follow it; ends at a fixture or stair do not. Room corners need no snap of their own: rooms are bounded by finished faces, whose corners the tool already snaps to.

## Blocked
- Manufacturer data (Andersen and others), CC0 textures and HDRIs: the development session's network cannot reach andersenwindows.com, polyhaven.com or ambientcg.com. A cloud environment named `contractor-cad` that allows them exists; work on these needs a session started on it. No product data will be entered from memory.

## Next, in order (Phase 1)
Phase 1 remaining (lower priority): drawing a landing on deck stairs (rises over 12'-7" are flagged since this update). Attic rooms report headroom areas (no attic-specific framing such as collar ties or dormer-only access yet). (Hip ends at their own pitch done in 19c1b95; the two long sides of a hip still share one pitch.)

Deferred, needs an owner decision: winders. In an L stair with no well, winder treads that radiate from the inside corner are only about 6 1/4" deep at the 12" walkline (three 30-degree treads), short of IRC R311.7.5.2.1 (10" at the walkline, 6" at any point). A compliant layout needs the treads to radiate from a point outside the stair, a newel or a wider stair; which one to model is a design choice, so winders are not added until it is made.

Phase 4, in order:
1. Walls at other angles (only the common angles are searched).
2. Then Phase 5 (rendering), blocked in part on texture downloads (see Blocked).
