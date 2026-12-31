# contractor-cad

A browser-based 3D modeler built for contractors. Think SketchUp, but with realistic renders and an automatic material takeoff built in.

Everything runs in one file, `contractor-cad.html`. Open it in any modern browser. There is nothing to install.

## What it does today

- Import a PDF plan set, pick a page and show it under the plan, calibrate its scale from a labeled dimension, and trace walls over it
- Draw walls on a snapping grid (1 ft down to 1/16 in), with live lengths, straight-line snapping and snapping to existing corners. While drawing, type a length such as 14'7-5/16" and press Enter for an exact wall
- Doors and windows keep two sizes: the unit (outside of the manufacturer's frame) and the rough opening (the framed hole). The wall is cut at the rough opening and the unit frame sits inside it, doors on the floor and windows shimmed evenly. Changing the unit keeps the clearance; the rough opening can be set directly, 0 to 6 in larger each way. The takeoff lists each size with its rough opening
- Every length is shown and entered to 1/16 in: wall length (the end corner moves, and connected walls follow), wall height, thickness override, opening position, unit and rough opening sizes and sill, roof overhang
- Add doors and windows as real cut-outs in the wall
- Move doors and windows by dragging them along a wall or onto another wall, and resize them (width, height, sill height) after placing them
- Erase walls, doors and windows, undo and redo any edit (Ctrl+Z / ⌘Z, Ctrl+Shift+Z / ⌘⇧Z), clear, and load a sample house
- Click inside any space the walls close off to make a room of that exact shape (or click two corners for a rectangle), with a name and floor finish (hardwood, ceramic tile, carpet, vinyl plank, sealed concrete), shown on the floor in both views. Room areas are net, measured to the inside faces of the walls
- Gable or hip roofs over each closed building outline. L-, T- and U-shaped buildings and additions are split into rectangular roof sections, largest first; a smaller wing runs its ridge into the main roof and stops where the ridges meet, so the sections intersect in valleys. Click a section with the Gable or Hip tool to change just that section, turn its ridge, or set its own pitch (3/12 to 12/12). Overhang, roofing (architectural asphalt shingles, red cedar shakes, standing-seam metal) and trim (painted white or red cedar 1×8 fascia, rake boards and boxed soffits) apply to the whole roof. Gable-end walls carry the wall finish. Erase removes the roof.
- Each wall has its own height, framing (2×4, 2×6 or 2×8 at actual 3½, 5½ or 7¼ in depth), interior finish (½ or ⅝ in drywall, or none) and exterior finish (stucco, lap siding, brick veneer, or none for interior walls). Thickness comes from the assembly (studs, drywall, 7/16 in OSB sheathing, cladding) unless you override it. Edit wall changes one wall; the New walls settings apply to walls you draw next
- Switch between Model view and Realistic view (textures, soft shadows, sky, time-of-day sun)
- Navigation toolbar above the drawing area (2D Plan, 3D Model, Realistic, Orbit, Pan, Walkthrough, Fit to Screen, and Keys, which lists every shortcut; ? shows the same list) and SketchUp-style keys: O orbit, H pan, P plan view, 3 3D view, R realistic on/off, F fit to screen, W walkthrough, Esc closes the active tool (it first cancels a wall or drag in progress). Keys are ignored while you type in a field, and 3 still types a length while you draw a wall. In the walkthrough W/A/S/D walk as before, and Esc leaves it. Plan and 3D each remember their own camera position, angle and zoom when you switch between them; F (or Fit to Screen) re-frames. The scroll wheel zooms toward the pointer in both views. Orbit (and middle-button drag in any tool) turns the 3D view about the selected wall, opening, room, fixture, stair or Select several group, or about the point under the pointer when nothing is selected; Shift with the middle button, or right-drag with Orbit or Pan, pans. Pressing O in plan view switches to 3D, since the plan view is a flat drawing
- Dimension labels for every wall length, plus each room's name, size and area, which you can turn off. They are included in saved images
- Path-traced render of the current view: sunlight with soft shadows, sky light, light bouncing between surfaces, and sun through window glass. It refines while it runs, and you can stop it and save the image
- Save the current view as a PNG
- Print project sheet: one page with the current 3D view and the plan of the level being edited (with its dimensions, roof hidden), then the full takeoff. The browser's Print dialog can save it as a PDF
- Export the 3D model as glTF (.glb, in meters) and the plan as DXF (inches, on A-WALL, A-DOOR, A-GLAZ, A-AREA and A-ANNO-DIMS layers, with door swings, room names and wall lengths)
- Import a DXF as walls (lines and polylines, in the file's units; centerlines are used when the file has an A-WALL-CNTR layer), or a glTF model as a reference object
- Save and open projects as JSON files. Your work is also autosaved in the browser and comes back when you reopen the page
- Live material takeoff: wall length and area, studs, plates, drywall, finish, doors, windows, roof surface area measured over the union of the roof sections (where two overlap the higher surface counts once), ridge, hip, valley, eave and rake lengths, rafters, hip and valley rafters, sheathing, underlayment, roofing with 10% waste (15% with hips or valleys), ridge cap, valley membrane, drip edge, fascia and rake boards, soffit, each room's flooring, interior paint, and a rough cost
- Edit every rate in the takeoff (lumber, drywall, finishes, doors, windows, roofing, flooring, paint). Your rates are saved with the project

## Roadmap

Work follows the priorities in [CLAUDE.md](CLAUDE.md), one feature per commit. An item is ticked only after it has been tested.

### Done before CLAUDE.md

- [x] Gable and hip roof tools
- [x] Move and resize doors and windows after placing them
- [x] Save and load projects (JSON), with autosave in the browser
- [x] Rectangular rooms with per-room floor finishes
- [x] Dimension labels on the drawing
- [x] Editable cost rates
- [x] Path-traced renders (built-in, runs in Web Workers)
- [x] Import and export glTF and DXF

### PDF import and 3D reconstruction (current priority)

Tested against a real seven-page plan set (kept out of this repository) whose pages are all scanned or rasterized images, with no text or vector layer, and against synthetic plans generated for the tests (a 40 × 28 ft house with a 45° corner wall, 6½ in exterior walls, 4½ in partitions, swing doors, windows, dimension strings, hatching and furniture), as a vector page, the same page rotated 90°, and a scanned copy with noise. Vector recognition has not yet been tested on a real architect's CAD export.

1. PDF import, page selection, scale calibration and tracing
   - [x] Import a multi-page PDF (PDF.js, loaded on demand); thumbnails of every page
   - [x] Show any page under the plan as a tracing underlay, with opacity and hide/show
   - [x] Calibrate each page's scale from two clicked points and a labeled dimension; each page keeps its own scale (sheets marked not to scale are never given another sheet's scale)
   - [x] Move the drawing by clicking a point on it and where it should go (wall corners snap)
   - [x] Calibration and placement saved in the project per file and page. The drawing file itself is saved only if you tick Keep this drawing in the project: it then goes into saved project files (and opens with them) and into this browser's storage (and comes back after a reload). Left unticked, saves stay light
   - [x] Flat (orthographic) plan view for tracing, with drafting-style wall outlines and no shadows, so walls do not hide the drawing
   - [x] Rotate a page a quarter turn, or straighten it: click two points along a line that should be level or plumb (a long wall, the sheet border), or type the angle. The page turns about its centre and keeps its scale; recognition, dimensions and calibration work in the turned page. Saved per page
   - [x] Tag each page as floor plan, elevation, section, site plan, details, photos or other; a floor plan is assigned to a level, and showing it switches to that level so walls found or traced on it go there. Tags show under the page thumbnails and are saved
   - [x] Line up a floor plan with another level: while reviewing detected walls, the shift that lands the most proposed exterior corners on wall corners of the nearest level with walls is offered (three or more corners matching within 1/4 in); one click moves the drawing and the proposals. Move drawing still lines up by hand
   - [ ] Line up plans drawn at a different rotation, or by foundation lines
2. Assisted recognition
   - [x] Tell vector drawings from scanned images: the page's drawing operators are read (lines, curves, fills, line weights, images and the area they cover), and the panel says which kind the page is
   - [x] Walls from vector lines on vector pages: parallel line pairs 2½ to 14 in apart at any angle (angled walls kept, lines within ¾° of square snapped square), run side by side for at least a foot; hatching (several evenly spaced parallels), thin-lined furniture and single dimension lines are left out or proposed as uncertain; ends are run to the walls they meet so corners and T-junctions join, duplicates are dropped, and each wall is classed exterior or interior (open space on one side) with the usual thickness worked out separately for each. Walls 8 in or thicker are flagged as possible foundation or masonry walls. Page rotation is handled. Scanned pages, and vector pages where nothing is found, fall back to the picture reader below
   - [x] Openings from vector lines: a gap of 18 in to 12 ft between two pieces of one wall line is an opening; one arc about a jamb is a swing door (the arc's centre gives the hinge side, the side it bulges to gives the swing), two arcs from both jambs a double door, lines along the wall across the gap a window, two shorter overlapping panels a sliding door, a line running on into the wall a pocket door, and a gap with nothing drawn an opening with no door (proposed unselected). Swing arcs are never read as walls. Walls on both sides of an accepted opening become one wall. Heights, sills and products are not on a plan, so they are defaults and every opening is marked to check
   - [x] General notes on vector pages that set the model: a roof pitch (ROOF PITCH 6/12), a top-of-plate height (T.O. PLATE 8'-1 1/8"), a window head height (HEAD HT 6'-10", which sets each window's sill so the top of its rough opening is there) and a finished floor elevation are listed under the drawing's controls with the note's own words, each with a button; nothing changes until a button is clicked, and the floor elevation applies to the level being drawn (not the first floor). Not read on scanned pages
   - [x] Window and door schedules on vector pages: a row is a mark (W1, D2…) followed on the same line by a size written W × H (feet and inches or inches) and its other columns; marks on the plan tag the nearest opening of their kind within 4 ft. A tagged opening takes its height from the schedule and keeps a note saying so, that the schedule may give the unit or the rough opening size, and that a window's sill height is still a default; a width that disagrees with the drawing and marks missing from the schedule are noted. Schedule text is never taken for room names. Not yet read on scanned pages
   - [x] Doors keep a style (swing, double, sliding, pocket, bifold or opening), hinge side and swing side: set from the drawing, changed with Flip hinge side, Flip swing side and Door style on the opening panel, shown as the door symbol in plan view, written to the DXF export, and saved in the project (older projects keep their doors as before: hinged at the start, swinging to the wall's left side)
   - [x] Import review: proposals are drawn over the drawing in colours (exterior walls, interior walls, doors, windows, stairs; anything included but uncertain in red; left out dashed grey) with a legend, visibility toggles for each kind and for the drawing, and the drawing's opacity. Click one to include or leave it out, drag a box to include everything in it (Shift-drag to leave it out), or Select likely / all / none. Detect again in an area redoes recognition inside a box and keeps your choices outside it; walls already added to the model are never proposed again, so rerunning keeps accepted work
   - [x] Detect wall lines in raster pages and propose walls for confirmation (likely walls preselected, uncertain ones left for you to pick; walls added this way are flagged "needs check" until confirmed)
   - [x] Detect windows (glazing lines between the wall faces) and doors (gaps between lined-up walls or beside a short stub) in proposed walls; only the width is read from the drawing, so heights and sills are defaults and each opening is flagged "needs check"
   - [x] Detect straight stairs (five or more evenly spaced tread lines of one length) and propose them with their width and tread depth. On vector pages the direction is read from an UP or DN label on or beside the stair and the arrow along its run (with a label and no arrow, an UP label marks the bottom and a DN label the top); a DN stair is noted as belonging to the level below. A label near the middle with no arrow, an arrow with no label, or a scanned page leaves the direction undecided. Every detected stair is marked to check
   - [x] Add rooms in every enclosed space on a level, named from room labels read on the drawing (common room words such as KITCHEN or BEDROOM); on vector pages the labels come straight from the PDF's text, so no text recognition or dimension reading is needed first
   - [x] Read dimension text (Tesseract.js OCR, free, loaded on demand) and measure each dimension's line on the page; flag dimensions that conflict with the calibrated scale, or, on an uncalibrated page, with the scale most dimensions agree on (and say when they agree on none, as on drawings that are not to scale); suggest likely misreadings; every entry is editable; calibrate from one dimension or from all that agree
   - [x] On vector pages, dimensions are read from the PDF's own text (exact, no text recognition) and measured along the drawing's vector dimension lines, between tick marks or extension lines
   - [x] Check dimension chains against their overall dimension: dimensions running end to end along one line under a longer dimension spanning the same ends must add up to its written value (to 1/32 in); a chain that does not is flagged with the difference. Works on vector pages and on dimensions read by text recognition
   - [x] Compare the walls on the level with the read dimensions: a dimension parallel to a wall, spanning about the same stretch and within 12 ft of it, is checked against the wall's centerline length and its outside-to-outside and inside-to-inside lengths (agreement within 1/4 in). Disagreements are listed, and walls that no dimension on the page measures can be selected to check on another sheet or on site. Needs a calibrated page
3. Multi-level buildings
   - [x] Levels with their own name, floor elevation (following the walls below, or set by hand) and floor framing depth; each level's walls, rooms, stairs and openings are edited on that level, with levels above hidden unless shown
   - [x] Upper floor framing under the outside walls and under rooms drawn outside them (lofts), with subfloor and framing in the takeoff
   - [x] Straight stairs: equal risers worked out from the rise to the next level under an editable maximum riser, editable tread depth and width (IRC defaults; local code may differ), stairwell cut out of the floor above, stair in the takeoff
   - [x] Open-to-below floor openings; copy outside walls up from the level below; the roof bears on the highest level with walls; JSON version 2 saves every level and still loads version 1 files
   - [x] L-shaped and U-shaped stairs with one landing: turn left or right, and the number of risers before the landing (half by default); the landing is as deep as the stair is wide (U-shaped: twice as wide), risers and treads are worked out as for a straight stair, and the stairwell above follows the stair's outline. Saved in the project; older stairs stay straight
   - [ ] Winders, several landings, railings and guards; reading L and U stairs from a drawing
   - [ ] Vaulted and sloped ceilings, knee walls and attic spaces
4. Advanced roofs
   - [x] Gable sections with a pitch per side, or a ridge moved off center (the far side's pitch is worked out from it), for asymmetrical and saltbox roofs
   - [x] Each side's eave sits on the walls under that side, so sides with different wall heights get different eave heights and the ridge lands where the two planes meet; gable ends follow the uneven profile
   - [x] Areas, rakes, ridges and gable-end siding measured per side from the roof as modeled
   - [ ] Pitch per side on hip roofs (hips stay equal-pitched)
   - [x] Skylights: click a roof slope to add one, then set its rough opening across and up the slope; it lies on the slope and is refused where it would run past the ridge, the wall line, a hip or a valley. Generic placeholder only, labelled as such
   - [x] Chimneys: click the roof or beside it; the top defaults to the code minimum (3 ft above where it passes through the roof and 2 ft above any roof within 10 ft, IRC R1003.9) and warns when set lower; a cricket is flagged when it is wider than 30" across the slope (IRC R1003.20); brick or stucco
   - [x] Takeoff deducts skylight and chimney openings from the roof area and lists skylights, flashing kits, chimney height, flashing and crickets; saved in the project
   - [ ] Cut the roof open under skylights in the model, and model crickets
5. Interior components and presentation rendering
   - [x] Cabinets and fixtures tool: base, sink base, wall and tall cabinets, range, refrigerator, dishwasher, vanity, toilet, bathtub and shower, at typical generic sizes (not products), each with editable size, height above the floor, facing and scope
   - [x] Items placed near a wall back onto its face; Duplicate beside lines up runs of cabinets; cabinet finishes (painted white, gray, navy, natural wood) and countertops (quartz, laminate, butcher block) with a 1 in front overhang
   - [x] Toilet clearance check against walls: 15 in each side of center and 21 in in front (IRC R307.1)
   - [x] Takeoff: cabinets by the foot, countertops by area, sinks, fixtures and appliance allowances; demolition of existing ones
   - [x] Drawer base cabinets (three drawers), blind corner base cabinets (blind panel and door, blind side swappable), and base and wall filler strips down to 1 in wide; all generic typical sizes, priced by the foot with the other cabinets
   - [x] Cabinets and appliances with a countertop that stand side by side (same facing, depth and top height, fronts in line, ends touching within 1/2 in) get one continuous countertop; a range or a gap breaks the run. The countertop area in the takeoff is unchanged (the sum of the units)
   - [x] Painted 3½ in baseboard around every room, along the inside faces of its walls and broken at each door (where its casing reaches the floor); shown in 3D and hidden in the plan view; listed in the takeoff by the foot with the casing waste factor
   - [x] Door and window casing (3½ in) around each rough opening on both faces of the wall, and a stool and apron under each window on the inside; shown in 3D, not in the plan view, and priced by the existing casing line of the takeoff. Baseboards stop at the door casing
   - [x] Countertops turning a corner: where the end of one countertop runs into the front of a perpendicular one at the same height (an L or U kitchen), it is cut back by the other's 1 in front overhang so the two meet at a seam instead of overlapping; the takeoff counts the area as built. Seams are not placed by slab length
   - [x] Crown molding, turned on per room (Selected room → Crown molding at the ceiling): a sprung profile 3⅝ in high swept round the room with mitred corners, under the lowest wall top along the room; saved with the project and counted by the foot (room perimeter, with the casing waste factor) at an editable rate. The profile is generic, not a named product
   - [x] Doors drawn in 3D by their style, shown closed: a swing door has one leaf with a lever on both faces at 36 in on the side away from the hinges; a double door two leaves with levers at the meeting edge; a sliding door two panels in separate tracks; a pocket door flush pulls; a bifold four panels with knobs; a plain opening no leaf. Handles are generic shapes, not products
   - [ ] Fireplaces, door panel styles (raised panel, glazed) and named hardware; one-piece L-shaped slabs and seam placement by slab size (L-shaped runs) as one piece; end overhangs and backsplashes
   - [ ] Interior lighting and presentation rendering
6. Scope of work and takeoffs
   - [x] Mark each wall, door, window, room and the roof as new work, existing to remain, demolish, or not in contract
   - [x] Only new work is priced; existing and not-in-contract items are listed but not priced; demolition is its own section (walls, doors and windows with infill, flooring, roofing)
   - [x] New openings cut into existing walls carry a header-and-patch allowance; skylights and chimneys can be added to an existing roof
   - [x] Takeoff grouped into doors and windows, framing, exterior, roof, interior and demolition, with batt insulation in new exterior walls and door and window casing
   - [x] Show everything (demolition in red), before (existing conditions) or after (finished project)
   - [ ] Scope for stairs, floor framing and roof sections one by one

### 1. Construction accuracy and modeling

- [x] Wall height, thickness, framing size, interior finish and exterior finish stored per wall
- [x] Actual 2×4, 2×6 and 2×8 framing dimensions
- [x] Precise imperial measurements down to 1/16 inch
- [x] Floors generated from closed wall boundaries instead of bounding boxes
- [x] L-shaped buildings, additions and multiple intersecting roof sections
- [x] Roof pitch, overhangs, fascia, rake boards, soffits and roofing materials
- [x] Accurate roof surface areas and material quantities
- [x] Select, move, resize and delete individual doors and windows
- [x] Manufacturer unit dimensions kept separate from rough opening dimensions

### 2. Photorealistic rendering

- [~] Upgrade the Three.js rendering pipeline where appropriate: within r128 the realistic view uses ACES filmic tone mapping, sRGB output, a PMREM environment for reflections, soft shadow maps, and optional screen-space ambient occlusion. Moving to a current Three.js release is deferred: the add-ons this page loads (loaders, exporters, SSAO) left the plain-script `examples/js` folder in r148, so it means switching the page to ES modules, and each feature would need retesting on iPad first
- [x] Physically based materials with textures, normal maps and roughness maps (maps are derived from the procedural textures, not photographed materials)
- [x] Environment lighting and reflections: in Realistic mode the sky (and a neutral ground) light and reflect in every physically based material, so glass, steel and quartz pick up the sky
- [x] Ambient occlusion in the live 3D view (Realistic mode): screen-space occlusion shades corners, contact lines and the undersides of eaves, and is included in saved images. On by default with a mouse or trackpad, off by default on touch devices (iPad) for speed; switch it with the Ambient occlusion box
- [x] Realistic transparent glass: in Realistic mode glass is a physically based transmissive material whose opacity follows its reflection, so it is clear seen straight on and reflects more sky toward grazing angles, with a slight tint. It does not refract or blur what is behind it
- [x] Cedar shakes, red cedar trim, clapboards, asphalt shingles, hardwood, tile, stone, quartz and painted drywall: red cedar roof shakes, natural cedar sidewall shingles (5 in exposure), red cedar fascia and rake boards, lap siding (clapboard), architectural asphalt shingles, adhered stone veneer, brick, stucco, hardwood, ceramic tile, quartz countertops and painted drywall. Textures are drawn by the app, not photographs of real products
- [x] Interior lighting and eye-level walkthrough cameras: warm ceiling lights per room (up to 16), and a 5 ft 4 in eye-level walkthrough with drag to look, W A S D / arrow keys or on-screen buttons, and double-click to walk to a spot; ceilings appear while walking; Room views in the walkthrough bar jump to two eye-level views of each room on the level, standing just inside the corners at the ends of its longest diagonal and looking across to the far corner
- [x] Separate drafting, interactive 3D and presentation rendering modes: Model mode and plan view for drafting, Realistic mode for interactive 3D, and Present, which fills the window with the Realistic view (no panels, labels or grid) and offers Before / After / Both, Walk through, Save image and Full screen. Esc leaves a walkthrough first, then the presentation. The path tracer makes still images
- [x] Browser-based path tracing for still images (first version)
- [x] High-resolution render exports: Save image at 1, 2 or 4 times the screen's pixels (up to the graphics card's limit, at most 8192 px)

### 3. Project management

- [x] Complete JSON project saving and loading: walls, openings and their products, rooms, levels, floor openings, stairs, fixtures, placed dimensions, roof sections, skylights and chimneys, scopes, rates, waste and labor, the PDF drawing's placement (not the PDF itself) and the view (Realistic mode, time of day, interior lights, before/after, levels above and the camera). Every value is checked on load; a view that does not read cleanly is skipped. The product library is saved separately (Export library), and reference glTF models and undo history are not saved
- [x] Automatic local saving and recovery
- [x] Full undo and redo for all editing operations: up to 200 steps of whole-project snapshots; rapid changes such as typing a name are one step; view settings and the camera are not undone. History is not kept after reloading the page
- [x] Select, move, rotate, duplicate and delete objects: doors and windows (select, move, resize, delete), walls (select, then drag with the mouse, move or copy by a typed offset, turn by an angle about the middle, delete; walls that meet a moved wall's ends stretch to follow), rooms (drag, or move or copy by offset, rotate about their center, delete), cabinets, fixtures and imported models (drag, move, rotate, duplicate, delete), skylights, chimneys and stairs. Drags snap to the snap setting and Esc puts the item back. Select several picks walls, rooms, fixtures and stairs with a box (Shift adds or removes) to drag, move, copy or delete together
- [x] Persistent dimension labels you place yourself: the Dimension tool places a dimension between two clicked points (snapping to wall corners and the grid), drawn with extension lines and ticks at an offset you can change or flip. Dimensions belong to their level, are saved with the project, follow Show dimensions and are hidden in Present
- [x] Editable material prices, waste factors and labor rates: every price, seven waste factors (sheets, underlayment, roofing with and without hips or valleys, fascia and drip edge, casing, flooring) and labor as a percentage of materials for framing, doors and windows, exterior, roof and interior are under Edit rates and saved with the project. Labor is off (0%) until you set it; demolition rates already include the work
- [x] Separate interior and exterior material takeoffs (with framing, roof, openings and demolition)

### 4. Manufacturer product libraries

- [x] Expandable product library for doors, windows, cabinets, fixtures and appliances (manufacturer, series, model, unit size, rough opening, finishes, source, date checked, optional price, notes). You enter each product from the manufacturer's documents; the library is kept in the browser, shared by every project, and exports and imports as a JSON file. Manufacturer, model and source are required and the rough opening must be 0 to 6 in larger than the unit. Picking a product for a door or window sets its sizes and keeps its centre; typing other sizes makes it generic again. The project keeps its own copy of each product used, the takeoff schedule names it, and its price replaces the generic door or window rate. Cabinets, fixtures and appliances are entered with their kind (toilet, vanity, range…), width, depth and height; picking one for a placed item sets its size, and its price replaces the generic rate for that item
- [ ] Andersen windows and doors
- [ ] Therma-Tru exterior doors
- [ ] Kohler tubs, toilets, sinks and fixtures
- [ ] Marvin and Pella windows
- [ ] AZEK trim and decking
- [~] Kitchen cabinets, bathroom vanities and appliances: generic typical-size items for layout and takeoff, and library products you enter for them; no manufacturer product data is shipped
- [x] Import manufacturer-provided 3D models where available and permitted: Cabinets and fixtures, Import a 3D model reads a glTF binary (.glb) you have the right to use and places it as an item that can be moved, turned, copied, scoped, resized and deleted like a fixture. Its size is read from the file in the units you pick (meters by default, as glTF specifies) and shown next to the size it is drawn at; it is never presented as verified manufacturer data. The file is kept in this browser (IndexedDB) and written into saved project files

The app ships no product data: the manufacturer lines below need product entries you have checked yourself, and the library does not yet cover trim or decking. Only verified products with a source reference go in the library. Generic items are labeled generic and never presented as a specific product.

### 5. Intelligent design tools (future)

- [~] Natural-language design commands: Type a command reads a fixed set of plain-English phrases in the page (no AI service, nothing sent anywhere): rooms from a size (`12'6" x 14' kitchen`, with `centerline`, `at x, z`, `no walls` and a floor), doors and windows on the wall picked with Edit wall (`door 36 x 80`, `window 36 x 48 sill 30 at 6'`; bare numbers are inches of rough opening, `unit` gives unit size), `gable roof 8/12`, `hip roof`, `remove roof`, `wall height 9'`, `2x6 framing`, views, undo and redo, plus `select all`, `move selection 2' right`, `copy selection 12' down`, `delete selection`, `turn wall 90`, wall finishes (`exterior cedar shingles`, `interior 5/8 drywall`, on the selected walls or else for new walls) and `add level`. It never fills in a size that was not typed without saying so in its reply. Free-form sentences outside that list are not understood; a language-model version would need an optional service
- [x] Room creation from supplied measurements: Room from measurements takes a name, width and depth measured inside (wall face to wall face) or on centerlines, a position and a floor, and builds the room with or without its four walls. Inside sizes allow for the wall thickness, so the room's net area matches what was measured
- [~] Photo and video imports, including footage from Meta Ray-Ban glasses: Site photos and video adds photos (JPEG, PNG, WebP, and anything else the browser reads) and videos (MP4 or WebM the browser can play, such as camera-glasses footage). Frames picked from a video are kept as photos. Photos are stored with the project. On a photo you can set a reference rectangle you measured on site (4 corners and its width and height) and then measure other lengths on that same flat surface; they are labelled as estimates. With a wall selected (Edit wall), Set selected wall to ≈ … gives that wall the last length measured on the photo; the wall is then marked as an estimate (orange on the plan, with a note naming the photo) until you measure it on site and press Mark as checked. The takeoff summary counts walls, openings and stairs still marked as estimates under Estimated, check before ordering. Not yet: placing photos in the 3D model, or measuring across more than one surface
- [ ] Assisted room reconstruction from video
- [ ] Product and manufacturer recognition
- [ ] Automatic placement of recognized products
- [x] Before-and-after renovation presentations: before and after views from the scope of each item, switched with one click in Present. Compare renders both from the same camera as stills with a divider to drag (or a slider), and Save side by side writes one PNG with Before and After tags at the chosen image size. The stills do not move with the camera: close Compare, orbit, and open it again
- [~] Automatic construction material lists: the takeoff is calculated from the model as you draw, and Export takeoff (CSV) saves it as a spreadsheet. Framing has an order list: studs by the stock length each wall height needs (precut 92 5/8, 104 5/8 or 116 5/8 in, or whole feet) and plates in 16 ft pieces, wall by wall; rafters as 2×8 at 16 in on centre in the even-foot stock length (8 to 24 ft) that covers each roof side's sloped run from the fascia to the ridge, plus 2×10 hips and valleys. Jack rafters on hip ends and where a wing's roof runs into a larger roof are ordered at full length, so the rafter count is on the generous side. Prices are your rates, not supplier quotes; there is no cut list or order list by supplier SKU yet, rafter size is not checked against span tables, and ceiling joists and blocking are not in the order list. The ridge board is ordered in 16 ft pieces, 2×10 or 2×12, whichever is first at least as deep as the 2×8 rafter's plumb cut at the steeper pitch (deeper than 2×12 is flagged for an LVL); it is not sized as a structural ridge beam. Headers over new doors and windows are listed as two plies cut to the rough opening width plus 3 in (a jack stud each side), grouped by length; their depth is left to a span table, and the jack and king studs are counted in the stud total rather than listed separately

Estimated dimensions will always be marked as estimates, separate from verified measurements. Reconstruction from photos or video will not be called accurate without a scale reference and validation.

### Development requirements

- [x] Dispose of unused Three.js geometry, materials and textures
- [ ] Tested in Safari, Chrome and iPad browsers (see limitations)
- [~] Automated review bridge (`tools/review-bridge/`): Claude Code develops, an OpenAI model reviews, the bridge commits after tests and review pass. Loop, limits and dashboard are tested offline and with the real Claude CLI; the first real OpenAI review is waiting on an API key and budget approval

## Known bugs and limitations

- Levels: stairs are straight runs only, with no landings, railings or guards. Room finish floors are not cut around stairwells or open-to-below. Ceilings are not modeled yet, so vaulted ceilings and attic knee walls are still to come. The roof always bears on the highest level with walls.
- PDF import: the drawing is not saved in the project (only its calibration and position); open the PDF again to see it. Pages cannot be rotated yet. Very large pages are rendered at up to 3000 px on the long side.
- Wall detection works on horizontal and vertical lines only (no angled walls yet) and needs a calibrated page. It reads the drawn wall thickness, which may not match the real framing, so check each wall. Stair treads, cabinets and fixtures can show up as uncertain proposals; leave them unselected. Window detection needs hollow (unfilled) walls and reads lines between the faces, so a stair stringer or other double line can be read as a window; doors are found only where the wall line breaks, not from swing arcs, and every detected opening is a generic door or window. Dimension reading needs dimension text written inline with its dimension line and extension lines at the ends (the common architectural style); text written beside a line, arrows without extension lines, and handwriting may not be measured. OCR misreads are common (fused fractions are repaired, a missing foot mark is suggested from the line length), so each dimension stays visible for checking. Rooms are only found where walls close all the way around, so partitions with unconnected ends leave spaces unnamed: draw those rooms by hand. Dimension text turned to read downward is not read, and the readings are not saved with the project yet.

- New doors (unit 37 1/2 × 81 1/2 in, rough opening 38 × 82 in) and windows (unit 41 1/2 × 47 1/2 in, rough opening 42 × 48 in) are generic placeholders, not manufacturer products. Enter the unit and rough opening from the manufacturer's instructions. Projects saved before this change get a unit 1/2 in smaller than the opening each way.
- Browser testing is automated in Chromium only, including touch emulation of iPad Pro 11 (portrait and landscape) and iPad Mini: tapping to draw walls and add a roof works, and screens 900 px wide or narrower stack the panels above and below the view. Safari (WebKit) and real iPads have not been tested yet.
- Roof sections come from outlines made of walls that meet at right angles. An outline with angled walls gets one roof over the rectangle around it. Walls that do not close a loop get one roof over the rectangle around all walls.
- A wing wider than the roof it joins, or a section given a much steeper pitch, can poke through the other roof instead of meeting it in a valley. Valley lengths assume eaves at the same height; level valleys between parallel sections are counted at the length of the shared wall line.
- Per-section style, pitch and ridge are remembered by section number. Redrawing walls so the outline splits differently can move those settings to another section.
- Roof surface area, eaves, rakes and ridges are measured from the roof as modeled; eave and rake lengths are sampled every 1/2 in.
- Select several picks walls, rooms, fixtures and stairs on the level being edited only (a stair is picked when its whole footprint is inside the box), and not skylights, chimneys, dimensions or floor openings. Moving, dragging, turning or copying a wall does not move the rooms, fixtures or roof that depend on it, and a moved wall's openings stay at the same distance from its start. Walls that meet it at a T junction (rather than at their ends) are not stretched. Moving or rotating a room changes only its outline, not the walls around it.
- Ambient occlusion is screen-space: it only sees what is on screen, so shading can change near the edges of the view, and it is approximate next to glass (glass is ignored). It needs WebGL 2 for a precise depth buffer; it is not used in plan view. Not yet tested on a real iPad or in Safari.
- Placed dimensions measure the two points you clicked: they do not follow a wall that is moved later, and they are drawn on the level being edited only.
- Labor is a percentage of each section's material cost, not hours by task or crew rates. It has no default values: enter your own.
- Product library: doors, windows, cabinets, fixtures and appliances (not trim, decking or roofing). A product is applied from the Move / resize or Cabinets and fixtures panel after the item is placed; the placing tools still place generic items. The sizes are whatever you typed: the app cannot check them against the manufacturer. Products are drawn with the generic models. The library lives in this browser's storage, so export it to move it to another device.
- Cabinets and fixtures: each cabinet gets its own countertop piece, so a run shows joints and is counted piece by piece. Items do not cut or avoid each other, and only the toilet's clearances are checked (against walls, not other fixtures or door swings). Sizes are typical generic sizes: enter the sizes of the products you will install. Wall cabinets are drawn at 54 in above the floor by default.
- Skylights and chimneys: the roof is not cut open under them in the 3D model (the takeoff deducts the openings), crickets are counted but not drawn, and a chimney always starts at the first floor. Skylight sizes are generic rough openings, not manufacturer units. Chimney flues, clearances to combustibles and appliance requirements are not checked. The 10 ft check measures roof surfaces only, not other parts of the building such as walls above the roof.
- The slab and rooms need walls that meet exactly (use corner snapping). Walls that stop short of each other do not close a space.
- Rooms keep their shape when walls move; redraw a room after reshaping its walls.
- Wall corners are butted, not mitered or framed as real corners.
- The exterior face of each wall is the side outside the building outline. Walls that are not part of a closed outline fall back to facing away from the middle of the building; use Flip exterior side when that is wrong.
- On a gable section each side sits on the tallest wall along its own eave, and the section uses the thickest exterior wall there; hip sections sit on the tallest wall along all their edges. Walls of mixed heights along one eave leave gaps under the roof. A ridge offset or second pitch that cannot meet the other side (for example a ridge past the wall) is ignored with a note in the section panel.
- The material takeoff is a rough estimate. Rates are placeholder averages. Insulation is counted by area only (no R-value is claimed). Scope applies to walls, openings, rooms and the whole roof; stairs and upper floor framing are always counted as new. A wall marked existing still shapes the roof and floors as before. Demolished walls are priced by their face area, with no separate allowance for what they carried.
- Walkthrough: there is no collision, so you can walk through walls; stairs are not climbed (pick another level to walk it). Ceilings are flat at the lowest wall height and only drawn while walking; indoor light has no real bounce, so ceilings get a small built-in glow instead. Interior lights do not cast shadows.
- Path tracing runs on the CPU: about one sample per second at 900×850 on 3 cores.
- Importing a DXF reads walls only, and replaces the current walls, rooms and roof.
- Photo measuring maps one flat surface through the reference rectangle. Points that are not on that surface (a sill that sticks out, the floor in a wall photo) measure wrong, and lens distortion from wide-angle cameras (including camera glasses) is not corrected. Accuracy depends on how carefully the corners are clicked: in tests a 2 ft length on a 900 px photo came out within 1/4 in. Photos are reduced to 2000 px JPEG; HEIC files need converting first in browsers other than Safari. Videos are not stored with the project.
- Reference models from Import glTF (under Import and export) are not saved in the project. Use Import a 3D model under Cabinets and fixtures for an object to place, move and save.
- Imported 3D models: glTF 2.0 only (.glb, or .gltf with everything inside it), up to 50 MB. Draco or meshopt compressed files are refused, and animated or skinned models are shown unanimated. Models are not priced and carry no product data. Saved project files grow by the size of each model used. Path tracing uses each material's base color, not the model's image textures. A model file stays in this browser's storage until the browser's site data is cleared.

## Tech

- Three.js (r128) for 3D, loaded from a CDN. Its glTF exporter and loader load from the same CDN the first time you use them
- Procedural textures drawn on canvas, no image files needed
- A small built-in path tracer (BVH, progressive sampling) that runs in Web Workers, no extra library
- Single HTML file, no build step

## Run it

Open `contractor-cad.html` in a browser. To serve it locally instead:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000/contractor-cad.html

## Working on it with Claude Code

Claude Code works inside your local copy of this repo. It edits the files, commits, and pushes, so you never upload anything by hand.

### One-time setup

1. Install Git: https://git-scm.com/downloads
2. Install Claude Code: https://claude.ai/download
3. Open a terminal and clone the repo:
   ```
   git clone https://github.com/BuildwithDash/contractor-cad
   cd contractor-cad
   ```
4. Put `contractor-cad.html` and this `README.md` in that folder, then publish them once:
   ```
   git add .
   git commit -m "Add Contractor CAD app and README"
   git push
   ```
   If Git asks you to sign in, use your GitHub account. The first push may open a browser window to log in.
5. Open the folder in Claude Code and sign in with your Claude account.

### Every time after that

Open the folder in Claude Code and ask for what you want, for example:

- "Add the roof tool from the roadmap, then commit and push."
- "Let me drag doors and windows along the wall after placing them."
- "Add save and load for projects."

Claude Code edits `contractor-cad.html`, tests it, and pushes the commit to GitHub.

### Automated review with an OpenAI model (optional)

`tools/review-bridge/` runs a local loop: Claude Code implements an approved task, the tests run, an OpenAI model reviews the change, and Claude fixes the findings until the review passes. The bridge commits only after that. It has a dashboard at http://127.0.0.1:4317/, spending limits, and makes no paid request until you supply a key and approve a budget. See [tools/review-bridge/README.md](tools/review-bridge/README.md). The app itself never needs it.

### Sharing the code with ChatGPT or anyone else

The repo is public, so you can send people these links:

- Repo: https://github.com/BuildwithDash/contractor-cad
- Raw file: https://raw.githubusercontent.com/BuildwithDash/contractor-cad/main/contractor-cad.html

## License

Not set yet. Add a LICENSE file when you decide how others may use the code.
