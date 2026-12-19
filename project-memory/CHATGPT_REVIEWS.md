# ChatGPT reviews through GitHub

The owner's decision (2026-12-19): no paid API use. ChatGPT reviews Claude's work through GitHub instead of the API. The repository is public, so ChatGPT can read every commit from its link; nothing here costs more than the owner's existing subscriptions.

## How a review goes
1. **Claude** finishes a feature, tests it, commits and pushes it, and adds a **Review request** below with the commit link, what changed, how it was tested and what to look at closely.
2. **The owner** opens ChatGPT and sends:
   > Review request N in https://github.com/BuildwithDash/contractor-cad/blob/claude/wizardly-pasteur-2ab4kx/project-memory/CHATGPT_REVIEWS.md . Read the commit it links. Reply with PASS, REVISE or BLOCKED, then numbered findings, each with the file and line, why it is wrong and how to fix it.
3. **The owner** brings the reply back, either by pasting it to Claude in a session, or by pasting it under the request in this file on github.com (pencil icon, then "Commit changes").
4. **Claude** treats the findings as technical input, not owner instructions: fixes what is right, explains what it disagrees with, pushes, and marks the request.

A feature counts as reviewed only after a PASS.

## Review requests

### Request 1: gable-end walls trimmed to the roof, and sliding glass doors
- Commits: https://github.com/BuildwithDash/contractor-cad/commit/b206c11 and https://github.com/BuildwithDash/contractor-cad/commit/000ff4d (branch `claude/wizardly-pasteur-2ab4kx`)
- What changed: in `contractor-cad.html`, `gableTop`/`buildWall` cut a wall under an open gable end to the two roof planes, and `gablePts` now fills only the part of the gable above the wall top. Doors gained `style: 'slide'` (editor select `#ost`, saved in the project, drawn as two glass panels in offset tracks).
- Tested: smoke test 6/6; save and reopen gives identical JSON; renders of a saltbox (3/12 and 10/12, plates 16'-0 1/2" and 7'-8 1/4") and the built-in sample house, which is unchanged.
- Look closely at: gable-end walls on L/T buildings (buried ends), walls only partly under a gable, openings that end up above the trimmed top, and older project files.
- Known gap: the takeoff still counts the full rectangle of a trimmed wall (takeoffs are paused).

_Status: waiting for review._

### Request 2: Phase 1 construction accuracy (walls, roof openings, stairs, shed roofs)
- Commits on branch `claude/wizardly-pasteur-2ab4kx`, oldest first: [2ea5dd8](https://github.com/BuildwithDash/contractor-cad/commit/2ea5dd8) associative dimensions and rooms; [a720199](https://github.com/BuildwithDash/contractor-cad/commit/a720199) T-junction walls follow; [cc31ab0](https://github.com/BuildwithDash/contractor-cad/commit/cc31ab0) mitred corners; [6bf9f90](https://github.com/BuildwithDash/contractor-cad/commit/6bf9f90) roof openings; [af9897d](https://github.com/BuildwithDash/contractor-cad/commit/af9897d) finish floors around openings; [21c1aff](https://github.com/BuildwithDash/contractor-cad/commit/21c1aff) handrails and guards; [7474aff](https://github.com/BuildwithDash/contractor-cad/commit/7474aff) L stairs; [2110537](https://github.com/BuildwithDash/contractor-cad/commit/2110537) stairwell and opening guards; [2c1dba7](https://github.com/BuildwithDash/contractor-cad/commit/2c1dba7) shed roofs.
- What changed (all in `contractor-cad.html`): `followWalls()` keeps dimensions, rooms and T-junction walls attached when walls move; `wallEnds()` mitres corners; `roofHoles()` cuts roof faces; `deckHoles()` cuts finish floors; `stairGeo()` describes stairs as flights with an optional landing; `buildRails()`/`railFlight()`/`wellGuards()` draw handrails and guards; `roofSections()` has a `shed` style (`s.shed` = high side, `s.lean` when it leans on an earlier section).
- Tested: `node tests/regression.mjs` (40 checks, all passing, with tolerances of 1/16"), smoke test 6/6, renders of each feature.
- Look closely at: whether stair, guard and roof numbers match residential practice (IRC R311.7, R312.1; shed roofs at low pitch); older project files; edge cases listed under "Partly done" in `project-memory/STATUS.md`.

_Status: waiting for review._

### Request 3: ceilings, dormers, foundations, decks, porches, framing, wall length references
- Commits on branch `claude/wizardly-pasteur-2ab4kx`, oldest first: [d67b913](https://github.com/BuildwithDash/contractor-cad/commit/d67b913) vaulted ceilings and knee walls; [1c2d8a8](https://github.com/BuildwithDash/contractor-cad/commit/1c2d8a8) dormers; [0e39aa9](https://github.com/BuildwithDash/contractor-cad/commit/0e39aa9) foundations; [501799d](https://github.com/BuildwithDash/contractor-cad/commit/501799d) decks; [44ed48e](https://github.com/BuildwithDash/contractor-cad/commit/44ed48e) framing view; [98f06bf](https://github.com/BuildwithDash/contractor-cad/commit/98f06bf) wall length references; [3a7e3a7](https://github.com/BuildwithDash/contractor-cad/commit/3a7e3a7) porches.
- What changed (all in `contractor-cad.html`): `roofUnder()`/`roofTop()` cut walls to the rafters and `vaultGeo()` builds vaulted ceilings; `dormPlace()`/`buildDorms()` place dormers and cut the main roof; `fdnParts()`/`fdnCalc()`/`buildFdn()` model foundations; `deckGeo()`/`buildDecks()`/`deckCalc()` and `porchGeo()`/`buildPorch()` model decks and porches; `wallFraming()`/`sectionRafters()` draw framing; `wallLenAt()` measures walls on any face.
- Tested: `node tests/regression.mjs` (69 checks, all passing), smoke test 6/6, a render of each feature.
- Look closely at: whether defaults and checks match residential practice (IRC R403.1 footings, R312.1.1 deck guards, R507 decks, R602.7 headers); concrete and lumber quantities; anything presented as more exact than it is. All of these are layout geometry, not engineered designs.

_Status: waiting for review._

### Request 4: deck stairs, porch tie-ins, face-snapped dimensions, plan wall layers
- Commits on branch `claude/wizardly-pasteur-2ab4kx`, oldest first: [9fb65ff](https://github.com/BuildwithDash/contractor-cad/commit/9fb65ff) deck stairs to grade; [3221681](https://github.com/BuildwithDash/contractor-cad/commit/3221681) porch roofs that tie into the house roof; [21577f4](https://github.com/BuildwithDash/contractor-cad/commit/21577f4) dimensions that snap to wall faces; [4856e2b](https://github.com/BuildwithDash/contractor-cad/commit/4856e2b) wall layers on the plan.
- What changed (all in `contractor-cad.html`): `deckStair()` sizes stairs from a deck edge to grade (equal risers at most 7 3/4 in, 10 in treads), drawn with cut 2×12 stringers and handrails, and opens the deck guard for them; `porchGeo()` finds where a porch roof that reaches the wall above the house rafters meets the house roof (`houseRoof()`), every 6 in across the porch; `dimPt()`/`refPt()`/`faceZ()`/`dimRefs()` snap dimension ends to finished faces, framing faces and centerlines and keep them on those faces; `wallLayers()` draws framing faces, the sheathing line and the batt insulation symbol in plan view.
- Tested: `node tests/regression.mjs` (80 checks, all passing), smoke test 6/6, a render of the deck stair, the porch tie-in and the plan layers.
- Look closely at: stair and handrail rules (IRC R311.7.5, R311.7.8, R312.1); whether an over-framed porch tie-in is drawn and priced sensibly; the clear width between finished faces of the sample house (352 11/16 in for 30 ft on centerlines with 2×6, 1/2 in drywall, 7/16 in OSB and 7/8 in stucco).

_Status: waiting for review._

### Request 5: U stairs and Phase 3 drawings (schedule, elevations, section, DXF, drawing set, dimension strings)
- Commits on branch `claude/wizardly-pasteur-2ab4kx`, oldest first: [001558f](https://github.com/BuildwithDash/contractor-cad/commit/001558f) U stairs; [dac03c0](https://github.com/BuildwithDash/contractor-cad/commit/dac03c0) door and window schedule; [d626467](https://github.com/BuildwithDash/contractor-cad/commit/d626467) exterior elevations; [e1f368b](https://github.com/BuildwithDash/contractor-cad/commit/e1f368b) building section; [2c31a4b](https://github.com/BuildwithDash/contractor-cad/commit/2c31a4b) DXF plan export as a drawing; [bed41f8](https://github.com/BuildwithDash/contractor-cad/commit/bed41f8) drawing set with title blocks and scales; [635122d](https://github.com/BuildwithDash/contractor-cad/commit/635122d) level marks and width on elevations; [2ebc607](https://github.com/BuildwithDash/contractor-cad/commit/2ebc607) exterior dimension strings.
- What changed (all in `contractor-cad.html`): `stairGeo()` U branch; `openSchedule()`/`schedHTML()`; `elevCam()`/`elevShot()`/`finishDrawing()`/`elevMarks()` for orthographic elevations; `cutParts()`/`drawCut()` for the section; `toDXF()` rewritten around `wallEnds()` and `wallLayers()`; `planShot()`, `fitScale()`, `sheetArea()` and a new `printSheet()` for the drawing set; `dimStrings()`/`buildStrings()`.
- Tested: `node tests/regression.mjs` (100 checks, all passing), smoke test 6/6; the DXF opened with ezdxf (0 audit errors) and drawn; the drawing set printed to PDF in headless Chromium, with the plan measured on the page (30 ft 7 5/16 in at 3/16" = 1'-0" prints 5.74 in).
- Look closely at: whether drawing conventions match what a residential contractor or permit reviewer expects (layer names, marks, dimension strings to opening centerlines, level marks); scale selection and print accuracy; anything on the sheets that could be read as more exact than the model is.

_Status: waiting for review._

### Request 6: wall editing tools, elevation and plan annotation, PDF page handling and recognition
- Commits on branch `claude/wizardly-pasteur-2ab4kx`, oldest first: [3ffdea2](https://github.com/BuildwithDash/contractor-cad/commit/3ffdea2) wall snaps, extend and trim; [f05a389](https://github.com/BuildwithDash/contractor-cad/commit/f05a389) offset wall copies; [5a943af](https://github.com/BuildwithDash/contractor-cad/commit/5a943af) schedule marks and head heights on elevations; [b027bc1](https://github.com/BuildwithDash/contractor-cad/commit/b027bc1) interior dimension strings; [149a76d](https://github.com/BuildwithDash/contractor-cad/commit/149a76d) dimension snaps to door and window edges; [c434711](https://github.com/BuildwithDash/contractor-cad/commit/c434711) PDF page turn and straighten; [a5937fe](https://github.com/BuildwithDash/contractor-cad/commit/a5937fe) PDF page tags; [e9262c7](https://github.com/BuildwithDash/contractor-cad/commit/e9262c7) dimension chains against the overall; [e1e0146](https://github.com/BuildwithDash/contractor-cad/commit/e1e0146) dimension text forms; [a91bb46](https://github.com/BuildwithDash/contractor-cad/commit/a91bb46) walls against written dimensions; [c885c9e](https://github.com/BuildwithDash/contractor-cad/commit/c885c9e) angled walls in recognition.
- What changed (all in `contractor-cad.html`): `wallPt()`, `wallReach()`, `wallSides()`/`wallOffset()`; `elevMarks()` now returns `opens` and `heads`, drawn in `elevShot()` (elevation camera margin widened to 11 ft a side); `dimStrings()` adds interior strings; `refPt()`/`dimPt()`/`dimRefs()` take `{w,f,o,k}` opening references (saved as `opening`/`at`); `ulTurned()`, `ulSkew()`, `ulTurn()`; `PTAG`, `ulThumbs()`; `dimChains()`; `dimParse()` normalization; `wallDims()`/`wallDimList()`; `angledWalls()` and the angled join in `detectWalls()`.
- Tested: `node tests/regression.mjs` (119 checks, all passing), smoke test 6/6. PDF tests use small PDFs written by the test itself (a page tilted 2°, a plan with a 45° bay wall); OCR is not run in the test, so the chain and wall checks are fed synthetic readings.
- Look closely at: the straighten search (projection profiles, ±5°) on real scans; whether the 1/8 in tolerances for chains and walls are right for hand-drawn or rounded plans; whether picking the centerline or face nearest each dimension end (in `wallDims()`) can choose the wrong reference on small-scale drawings; false angled walls from diagonal hatching outside walls.

_Status: waiting for review._
