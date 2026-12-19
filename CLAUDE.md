# Contractor CAD — Development Instructions

## Current direction (owner decision, 2026-12-19, second update) — overrides everything below

Goal: a professional construction modeling, estimating and rendering application that can eventually replace SketchUp for residential contractors. Build on what exists; never restart, redesign or remove working features.

Work through these phases in order, one milestone at a time: inspect, implement the smallest complete improvement, run `node tests/regression.mjs` and `node tools/review-bridge/smoke-test.mjs` and add regression tests, verify against known construction measurements, update `README.md` and `project-memory/STATUS.md`, then commit and push.

1. Construction accuracy (associative dimensions, wall joins, dependent rooms/floors/roofs, framing vs finished vs centerline vs rough opening, real assemblies, roof intersections, shed roofs, dormers, vaults, knee walls, real roof openings, stairwell openings, landings, railings, foundations, decks, porches, framing view; modeled geometry is not an engineered design).
2. Manufacturer product libraries from official documentation only (Andersen 400 first, then 200/A/E, AZEK, Therma-Tru, Kohler, Marvin, Pella, cabinets), with source URL and verification date; mulled units; pick a product before placing.
3. Professional CAD: plans, elevations, sections, framing plans, dimension strings, schedules, scales, sheets, title blocks, snapping and editing tools, measurement tools, layers, DXF/glTF.
4. PDF plan reconstruction: angled walls, better recognition and fractional OCR, written dimensions over pixels, conflicts flagged, overlays, user confirmation.
5. Photorealistic rendering.
6. Estimating and takeoffs.
7. Site measurement and intelligent modeling.
8. Performance, reliability and code quality.

Ask the owner only before spending money, adding a paid service, changing the architecture or using unverified manufacturer information. When a task is blocked, record why in `project-memory/STATUS.md` and move on. The Vanderlin (Wellfleet) plan set remains a real-world benchmark; it and its project file are customer documents and stay out of the repository.

## Earlier brief

Following an independent code review by ChatGPT, implement the following improvements in priority order.

## 1. Construction Accuracy and Modeling

* Store wall height, thickness, framing size, interior finish and exterior finish independently for each wall.
* Support actual 2×4, 2×6 and 2×8 framing dimensions.
* Allow precise imperial measurements down to 1/16 inch.
* Generate floors from closed wall boundaries rather than rectangular bounding boxes.
* Support L-shaped buildings, additions and multiple intersecting roof sections.
* Add adjustable roof pitch, overhangs, fascia, rake boards, soffits and roofing materials.
* Calculate accurate roof surface areas and material quantities.
* Allow individual doors and windows to be selected, moved, resized and deleted.
* Distinguish manufacturer unit dimensions from rough opening dimensions.

## 2. Photorealistic Rendering

The rendering quality must be suitable for professional homeowner presentations, not just schematic 3D drawings.

* Upgrade the Three.js rendering pipeline where appropriate.
* Implement physically based materials with realistic textures, normal maps and roughness maps.
* Add environmental lighting, ambient occlusion, realistic reflections and improved shadows.
* Implement realistic transparent glass.
* Include natural cedar shakes, red cedar trim, clapboards, asphalt shingles, hardwood flooring, tile, stone, quartz and painted drywall.
* Add realistic interior lighting and eye-level walkthrough cameras.
* Provide separate drafting, interactive 3D and high-quality presentation rendering modes.
* Investigate browser-based path tracing for photorealistic still images.
* Allow high-resolution rendering exports.

## 3. Project Management

* Implement complete JSON project saving and loading.
* Add automatic local saving and recovery.
* Implement full undo and redo for all editing operations.
* Add object selection, movement, rotation, duplication and deletion.
* Add persistent dimension labels.
* Allow editable material prices, waste factors and labor rates.
* Separate interior and exterior material takeoffs.

## 4. Manufacturer Product Libraries

Develop an expandable product library supporting:

* Andersen windows and doors.
* Therma-Tru exterior doors.
* Kohler tubs, toilets, sinks and fixtures.
* Marvin and Pella windows.
* AZEK trim and decking.
* Kitchen cabinets, bathroom vanities and appliances.

Each verified product should include its manufacturer, model number, actual dimensions, rough opening where applicable, available finishes and source reference.

Support importing manufacturer-provided 3D models where available and permitted. Never invent manufacturer specifications or represent generic models as exact products.

## 5. Intelligent Design Tools

Add a roadmap for the following advanced capabilities:

* Natural-language design commands.
* Room creation from supplied measurements.
* Photo and video imports, including footage from Meta Ray-Ban glasses.
* Assisted room reconstruction from video.
* Product and manufacturer recognition.
* Automatic placement of recognized products.
* Before-and-after renovation presentations.
* Automatic construction material lists.

Clearly distinguish estimated dimensions from verified measurements. Do not claim accurate reconstruction from photographs or videos without appropriate scale references and validation.

## Spending rules (owner decision, 2026-12-19)

These override anything else in this repository, including the review bridge's documentation.

* No paid API requests of any kind. Development uses only the owner's Claude Pro subscription.
* The review bridge (`tools/review-bridge/`) stays inactive. Do not start it, install it at login, set or ask for API keys, set `BUDGET_APPROVED=true`, or make any OpenAI or Anthropic API call, unless the owner re-enables it in writing.
* Never turn on or rely on Claude extra usage or pay-as-you-go credits. When the subscription's usage limit is reached, stop and leave the work in a committed, pushed state; continue only after the limit resets.
* ChatGPT reviews happen through GitHub, at no extra cost: see `project-memory/CHATGPT_REVIEWS.md`.

## Development Requirements

* Preserve the single HTML file architecture.
* Keep the application free to operate without mandatory paid services.
* Do not remove existing working functionality.
* Implement improvements incrementally.
* Test each feature before marking it complete.
* Test compatibility with Safari, Chrome and iPad browsers.
* Commit and push each completed feature to GitHub.
* Maintain an accurate README roadmap.
* Document known bugs, limitations and incomplete features.
* Dispose of unused Three.js geometry, materials and textures to prevent memory leaks.

ChatGPT will independently review published changes for bugs, construction accuracy, rendering quality and performance.

The ultimate goal is to combine the precision of AutoCAD, the usability of SketchUp and the presentation quality of professional architectural rendering software into one contractor-focused application.
