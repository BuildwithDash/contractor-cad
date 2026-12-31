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
- Path-traced render of the current view: sunlight with soft shadows, sky light, the room lights (Interior lights), light bouncing between surfaces, glossy and metal reflections (blurred by each material's roughness), glowing light fixtures, and sun through window glass. Three quality settings: Draft (half size, 3 bounces, 32 samples, for checking a view), Standard (the view's size up to 1280 px, 5 bounces, 512 samples) and Final (twice the view's size up to 3200 px, 8 bounces, 4096 samples, saved at full size). It refines while it runs, and you can stop it and save the image
- Save the current view as a PNG
- Print drawing set: landscape sheets (Letter, 11 × 17, ARCH C 18 × 24, ARCH D 24 × 36, A4, A3 or A1), at a scale you choose (a drawing that does not fit at it falls back to the largest that does, and the message says which) or the largest that fits, with the sheets you tick (floor plans, elevations, section, 3D view, door and window schedule, takeoff); drawings are rendered at about 200 dpi at the chosen scale. with a title block (project, address, client, preparer, sheet title, scale, date, sheet number): a plan of every level, the four exterior elevations, the building section if one is set, and the 3D view, each printed at the largest standard architectural scale that fits (1/2", 3/8", 1/4", 3/16", 1/8", 3/32" or 1/16" = 1'-0") with a scale bar; then the door and window schedule and the full takeoff. The browser's Print dialog can save it as a PDF; print at 100 % for the scales to hold
- Export the 3D model as glTF (.glb, in meters) and the plan of the level being edited as DXF (inches, AIA-style layers: walls with mitred corners broken at openings on A-WALL, centerlines on A-WALL-CNTR, framing and sheathing lines on A-WALL-PATT, insulation on A-WALL-INSL, door swings on A-DOOR, glazing on A-GLAZ, rooms on A-AREA and A-AREA-IDEN, placed dimensions and wall lengths on A-ANNO-DIMS, door and window marks on A-ANNO-SYMB, stairs on A-FLOR-STRS, cabinets and fixtures on A-FLOR-CASE)
- Import a DXF as walls (lines and polylines, in the file's units; centerlines are used when the file has an A-WALL-CNTR layer), or a glTF model as a reference object
- Save and open projects as JSON files. Your work is also autosaved in the browser and comes back when you reopen the page
- Live material takeoff: wall length and area, studs, plates, drywall, finish, doors, windows, roof surface area measured over the union of the roof sections (where two overlap the higher surface counts once), ridge, hip, valley, eave and rake lengths, rafters, hip and valley rafters, sheathing, underlayment, roofing with 10% waste (15% with hips or valleys), ridge cap, valley membrane, drip edge, fascia and rake boards, soffit, each room's flooring, interior paint, and a rough cost
- Edit every rate in the takeoff (lumber, drywall, finishes, doors, windows, roofing, flooring, paint). Your rates are saved with the project

## Roadmap

**Current focus (since 2026-12-19): realistic architectural renderings, benchmarked on a real client project (kept out of this repository).** In order: photorealistic rendering; 1/16 in accuracy; easy editing of walls, floors, roofs, windows and doors; Andersen 400 Series sizes and rough openings; realistic cedar shakes, clapboards, AZEK trim, hardwood, cabinetry and roofing; plans as scaled tracing backgrounds; save and reopen; high-resolution exports. Takeoffs, automatic PDF recognition, CAD documentation and the review bridge are paused: they keep working but are not being extended. See [CLAUDE.md](CLAUDE.md).

- [x] Walls under a gable end stop at the roof line, so a saltbox's tall front and back walls no longer stand through the low side of the roof, and windows high in those walls (lofts, upper floors) are cut and glazed
- [x] Covered and screened porches (tests/regression.mjs)
- [x] Deck stairs to grade (tests/regression.mjs)
- [x] Porch roofs that tie into the house roof (tests/regression.mjs)
- [x] Wall lengths on centerline, finished or framing faces (tests/regression.mjs)
- [x] Framing view (tests/regression.mjs)
- [x] Decks (tests/regression.mjs)
- [x] Foundations and footings (tests/regression.mjs)
- [x] Gable and shed dormers (tests/regression.mjs)
- [x] Vaulted ceilings and knee walls (tests/regression.mjs)
- [x] Shed roofs and lean-tos (tests/regression.mjs)
- [x] Guards around stairwells and floor openings (tests/regression.mjs)
- [x] L-shaped stairs with a landing (tests/regression.mjs)
- [x] U stairs (tests/regression.mjs)
- [x] Stair handrails and guards (tests/regression.mjs)
- [x] Finish floors cut around stairwells and open-to-below (tests/regression.mjs)
- [x] Real roof openings under skylights and around chimneys (tests/regression.mjs)
- [x] Real wall joins: mitred L corners (also between walls of different thickness), flush straight runs, T walls stopping at the face they meet (tests/regression.mjs)
- [x] Walls at T-junctions follow a moved wall, keeping their direction and their openings' positions (tests/regression.mjs)
- [x] Associative dimensions and rooms: placed dimensions and room corners follow the walls they were drawn on when a wall is moved, stretched or turned (tests/regression.mjs)
- [x] Dimensions that snap to wall faces: the Dimension tool snaps to the corners of finished faces and faces of framing at wall ends, and to points on those faces; a snapped end follows its face when the wall moves or its assembly changes, and the references are saved (tests/regression.mjs)
- [x] Dimensions that snap to doors and windows: the rough opening edges and centerline of each opening, on either face of its wall; a snapped end follows the opening when it moves or is resized, and the reference saves with the project (tests/regression.mjs)
- [x] Wall assemblies layer by layer on the plan: lines at both faces of the framing and between the exterior finish and the sheathing, and the batt insulation symbol in exterior wall cavities, stopping at mitred ends and breaking at openings; a setting turns them off (tests/regression.mjs)
- [x] Glass sliding patio doors: a door can be set to "Sliding glass door", drawn as a framed unit with two glass panels in offset tracks; saved with the project
- [x] Door and window schedule: marks D1… and W1… on the plan, and a schedule on the printed project sheet with type, level, unit and rough-opening sizes, sill and head heights, product and scope (tests/regression.mjs)
- [x] Exterior elevations (north, south, east, west) on the project sheet: orthographic, with drafting lines, a ground line and a scale bar true to the picture (tests/regression.mjs)
- [x] Building section on the project sheet: an east–west or north–south cut at a chosen line, with the walls it crosses (less their openings), each floor and the roof slab filled at their real profiles, and the cut marked A on the plan (tests/regression.mjs)
- [x] DXF plan export as a drawing: mitred wall corners, faces broken at openings, wall layers and insulation, placed dimensions, door and window marks, stairs and fixtures on their own layers; checked with ezdxf (tests/regression.mjs)
- [x] Drawing set with title blocks and named scales: one sheet per drawing (plans of every level, elevations, section, 3D view), at a chosen standard scale or the largest that fits the chosen paper (up to ARCH D, 24 × 36); sheets chosen one by one; title block fields, paper, scale and sheets saved with the project (tests/regression.mjs)
- [x] Level marks and an overall width dimension on elevations and the section: each level's floor and top of plate and the ridge, and the outside width of the building from that side (tests/regression.mjs)
- [x] Doors and windows on elevations: each outside opening tagged with its schedule mark, and each distinct rough-opening head height marked once at the left (above its level's floor) (tests/regression.mjs)
- [x] Exterior dimension strings on the plan, printed plan and DXF: corner to corner through every door and window centerline, 3 ft outside each exterior wall; a setting turns them off (tests/regression.mjs)
- [x] Opening dimensions to rough-opening edges (a plan setting) instead of centerlines
- [x] Overall dimension strings: one per side of the building, 6 ft outside the outermost face, giving the outside size corner to corner (plan, printed plan and DXF)
- [x] Interior dimension strings: across each partition, finished face of the nearest wall to the partition's faces and on to the next wall, so room clear widths and the partition's location read together; same setting (tests/regression.mjs)
- [x] Wall tool snaps to wall midpoints and to points along walls (1/16 in), so a new wall meets an existing one at a T; the hint names the snap (tests/regression.mjs)
- [x] Extend and trim: a free wall end runs out to the next wall ahead or back to the wall it crosses (tests/regression.mjs)
- [x] Offset copy: a selected wall copied parallel at a typed distance, clear (finished face to finished face) or on centers, to the side named by compass direction (tests/regression.mjs)
- [ ] Andersen 400 Series unit and rough-opening sizes
- [ ] Photographic CC0 materials and HDRI sky lighting

The lists below record earlier work. An item is ticked only after it has been tested.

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
   - [x] Turn a page a quarter turn, or straighten it: Straighten first squares a tilted scan automatically (the tilt is found to 0.02° within ±5°); on a page already square, or on a second click, click two points along a line that should be level or plumb (a long wall, the sheet border), or type the angle. The page turns about its centre and keeps its scale; recognition, dimensions and calibration work in the turned page. Saved per page (tests/regression.mjs)
   - [x] Flatten a photographed sheet: click the four corners of a rectangle whose real size is written on the drawing (where the extension lines of two overall dimensions meet), going round it either way, and type its two sides. The page is warped flat (a perspective correction) and calibrated from the same rectangle; Undo flatten shows the photo again. Saved per page. It corrects the camera's angle, not a curled or folded sheet: on a real phone photo of a curled blueprint, the best flat fit to eight dimensioned corners still missed by 5 to 18 in, so use a flattened photo to find your way and trace from written dimensions (tests/regression.mjs)
   - [x] Vector pages: dashed lines (footings, beams and work above) are not taken as wall faces, and a thin extension line lying along a heavy wall face no longer bridges the openings in it or pairs with it as a wall. Pieces of one wall line broken by windows share the wall's exterior or interior class, and walls as thick as the sheet's usual exterior or interior walls are preselected. The short pieces of wall between closely spaced windows (mullions under a foot) are found when they line up with a wall of the same thickness, so a run of windows becomes one wall with each window in it. Dimension lines (a pair of lines carrying a written dimension such as 12'-4 1/2") are recognized and never preselected. A sliding door is two offset panels inside the wall; a thin line along a wall face that runs past the opening is an extension line, not a pocket door. A path pdf.js hands over in pieces (a lone moveTo, then its lines) is read as one path
   - [x] Tag each page as floor plan, elevation, section, site plan, details, photos or other; a floor plan is assigned to a level, and showing it switches to that level so walls found or traced on it go there. Tags show under the page thumbnails and are saved, and wall recognition is refused on pages tagged other than floor plan (tests/regression.mjs)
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
   - [x] Angled walls: walls at 22.5°, 30°, 45°, 60° and 67.5° either way (bays, clipped corners), and at any other angle the page's long edges run at (up to six more, read from a histogram of edge directions and refined to about 0.02°), are found by turning the page to each angle and searching there; their ends run to where they meet the square walls. Selected only when 4 ft or longer and of the usual thickness; windows and doors in them are read on the page turned to their angle, and accepted angled walls keep their angle (tests/regression.mjs)
   - [x] Detect windows (glazing lines between the wall faces) and doors (gaps between lined-up walls or beside a short stub) in proposed walls; only the width is read from the drawing, so heights and sills are defaults and each opening is flagged "needs check"
   - [x] Detect straight stairs (five or more evenly spaced tread lines of one length) and propose them with their width and tread depth. On vector pages the direction is read from an UP or DN label on or beside the stair and the arrow along its run (with a label and no arrow, an UP label marks the bottom and a DN label the top); a DN stair is noted as belonging to the level below. A label near the middle with no arrow, an arrow with no label, or a scanned page leaves the direction undecided. Every detected stair is marked to check
   - [x] Add rooms in every enclosed space on a level, named from room labels read on the drawing (common room words such as KITCHEN or BEDROOM); on vector pages the labels come straight from the PDF's text, so no text recognition or dimension reading is needed first
   - [x] Read dimension text (Tesseract.js OCR, free, loaded on demand) and measure each dimension's line on the page; flag dimensions that conflict with the calibrated scale, or, on an uncalibrated page, with the scale most dimensions agree on (and say when they agree on none, as on drawings that are not to scale); suggest likely misreadings; every entry is editable; calibrate from one dimension or from all that agree
   - [x] On vector pages, dimensions are read from the PDF's own text (exact, no text recognition) and measured along the drawing's vector dimension lines, between tick marks or extension lines
   - [x] Check dimension chains against their overall dimension: written dimensions running end to end along one line are added up and compared with the overall dimension spanning the same ends; a chain off by more than 1/8 in is marked on the page and in the list (tests/regression.mjs)
   - [x] Dimension text read in the forms drawings and the text reader produce: typographic quotes and primes, dashes of any width, single-character fractions (½, ⅝), the fraction slash, inch fractions joined by a hyphen (6-1/2"), and O read for a zero (tests/regression.mjs)
   - [x] Walls checked against the written dimensions read on the page: a dimension parallel to a wall whose ends sit at the wall's ends (centerline or a face) is compared with the modeled length between the same points; walls that differ by more than 1/8 in are flagged with a button to take the written length, and walls with no dimension are listed and marked (tests/regression.mjs)
   - [x] Compare the walls on the level with the read dimensions (summary panel): a dimension parallel to a wall, spanning about the same stretch and within 12 ft of it, is checked against the wall's centerline length and its outside-to-outside and inside-to-inside lengths (agreement within 1/4 in). Disagreements are listed, and walls that no dimension on the page measures can be selected to check on another sheet or on site. Needs a calibrated page
3. Multi-level buildings
   - [x] Levels with their own name, floor elevation (following the walls below, or set by hand) and floor framing depth; each level's walls, rooms, stairs and openings are edited on that level, with levels above hidden unless shown
   - [x] Upper floor framing under the outside walls and under rooms drawn outside them (lofts), with subfloor and framing in the takeoff
   - [x] Straight stairs: equal risers worked out from the rise to the next level under an editable maximum riser, editable tread depth and width (IRC defaults; local code may differ), stairwell cut out of the floor above, stair in the takeoff
   - [x] Wall lengths measured on the centerline, the outside or inside finished face, or the outside or inside of the framing (View panel); the wall panel shows all five. Mitred, square and T ends are measured as built
   - [x] Framing view (View panel): each wall as actual-size lumber (bottom plate, double top plate, studs at 16 in on center, king and jack studs, headers sized by span, rough sills and cripples) and the roof as common rafters at 16 in with a ridge board. A picture of the layout, not an engineered design. Hip roofs show 2×10 hip rafters, a king common at each end and jack rafters at 16 in on center up to the hips; ceiling joists (2×8 at 16 in) sit on the plates parallel to the rafters, except over vaulted rooms (spans not checked); upper floors show their joists at 16 in across the shorter span, with rim joists, and openings framed with doubled trimmers and headers; gable ends show studs from the plate up to the end rafter; a wing's roof shows a valley rafter each side where it ties into the main roof
   - [x] Porches: a deck can carry a shed porch roof on 6×6 posts (at most 8 ft apart) and a two-ply header, rising toward the house at its pitch with a 1 ft overhang, with screen panels between the posts if asked. When first added the posts are set so it fits under the house's rafters if it can. A porch roof that reaches the wall above the house's rafters carries on over the house roof and stops where its top meets the house roof (an over-framed tie-in), found every 6 in across the porch, with the side triangles closed and a takeoff row for the valley; one that would pass over the ridge first is flagged instead. Takeoff rows for the porch roof, posts and header, and screens
   - [x] Deck stairs: stairs from any open deck edge down to grade, with equal risers no taller than 7 3/4 in, 10 in treads (IRC R311.7.5), at least 3 ft wide, cut 2×12 stringers at 16 in or less, handrails on both sides at 4 or more risers (34–38 in), a gap in the deck guard for the stair, and a takeoff row. Width and position along the edge can be edited.
   - [x] Decks (Deck tool): click two corners on the first level. An edge along the house becomes the ledger and the joists run away from it to a dropped two-ply beam on 6×6 posts (at most 8 ft apart) on pier footings; a deck away from the house gets a beam at each end. Actual-size 2×8, 2×10 or 2×12 joists at 12, 16 or 24 in, rim joists, 5 1/2 in boards with 1/8 in gaps (pressure-treated or generic composite), and a 36 in guard where it is more than 30 in above grade (IRC R312.1.1). The takeoff lists boards, joists, beam, posts and piers, hangers and guard. Spans are not checked against IRC R507: the panel says to
   - [x] Foundations (Foundation panel): slab on grade over a stem wall and footing, crawlspace or full basement, with footing width and thickness, wall thickness, height above grade, frost depth, first floor framing depth, basement wall height and slab thickness; grade drops to show the foundation; the takeoff lists concrete by part, rebar, anchor bolts, sill plate and gravel, with IRC minimum checks (R403.1.1, R317.1)
   - [x] Open-to-below floor openings; copy outside walls up from the level below; the roof bears on the highest level with walls; JSON version 2 saves every level and still loads version 1 files
   - [x] Handrails and guards on either side of a stair: a 1 1/2" handrail on brackets or a guard with newels, rail and balusters under 4" clear, at an editable height above the nosings, with IRC range checks (R311.7.8, R312.1). Layout geometry, not an engineered design
   - [x] L-shaped stairs: a stair can turn left or right at a square landing as wide as the stair, after a set number of risers (half by default); risers stay equal, the landing sits at the height of the risers below it, and the stairwell above is cut to the L footprint
   - [x] U stairs: a stair can turn back to the left or right at one landing as wide as both flights (twice the stair width, as deep as the stair); the second flight runs back beside the first with no gap, risers stay equal, and the stairwell covers both lanes and the landing. A gap between the flights can be set: the landing and stairwell widen to take it in, and a guard crosses it at the landing when the inner sides have guards
   - [x] Guards around stairwells and open-to-below areas on an upper level (a level setting): 36" high (IRC R312.1.2 minimum), posts, rail and balusters under 4" clear, leaving open the edge a stair arrives at and edges along a wall
   - [x] Rails continuous around a landing: the rail or guard on the outside of an L or U turn runs around the landing at its rail height (newels at the corners, balusters under 4" clear) and steps up one riser to the next flight (tests/regression.mjs)
   - [ ] Winders and several landings (deferred: see project-memory/STATUS.md); reading L and U stairs from a drawing (a stair's direction is read from its UP/DN arrow and label)
   - [~] Attic spaces (a room under the rafters as its own level): a top level of short (knee) walls carries the roof, and a vaulted room there shows its floor area with 5 ft and 7 ft headroom to the rafter underside in its label and room panel (IRC R304.3 / R305.1 figures; check local code). Collar ties and attic floor framing loads are not modeled
4. Advanced roofs
   - [x] Gable sections with a pitch per side, or a ridge moved off center (the far side's pitch is worked out from it), for asymmetrical and saltbox roofs
   - [x] Each side's eave sits on the walls under that side, so sides with different wall heights get different eave heights and the ridge lands where the two planes meet; gable ends follow the uneven profile
   - [x] Areas, rakes, ridges and gable-end siding measured per side from the roof as modeled
   - [x] Shed roofs, for the whole roof or one section: one plane rising to a high side (set by hand, else the side leaning on the building, else the taller walls). With walls of two heights and no pitch of its own, the pitch is the one that bears on both; a high wall that is too short is filled in up to the rafters. A shed on an addition leans on the house: no overhang or fascia on that side, flashing counted against the wall, and a warning when its rafters would run into the house's eave. The takeoff counts one eave, the high edge (drip edge and fascia) and no ridge
   - [x] Ceilings per room: a flat ceiling height (blank: the lowest wall), or vaulted to follow the rafter underside on the top level, optionally capped flat at the ceiling height. Walls can have their top follow the roof (knee walls, partitions under a vault): the top is cut to the rafter underside exactly at ridges, hips and valleys. Ceiling drywall is in the takeoff: each new room's area, or the sloped area under a vault (tests/regression.mjs)
   - [x] Dormers (Dormer tool): gable or shed, by the middle of the front wall, its width, the top of its walls and its pitch. A gable dormer's ridge runs back until it meets the main roof in two valleys; a shed dormer's flatter roof runs back until it meets it. The main roof is cut open under it. Refused with a reason when it would reach the main ridge, run off its slope, or (shed) be steeper than the main roof. The takeoff adds the dormer roofing, deducts the main roof it replaces, and lists its wall area. A dormer can have one centered front window by rough opening (head 9 in below the plate, sill kept 6 in or more above the roof), drawn with glass and casing, priced as a generic window, listed in the door and window schedule and marked on the elevation it faces
   - [x] Hip ends at their own pitch (roof section panel, "Pitch, hip ends"): the fascia stays level, so a steeper end gets a shorter overhang (side overhang × side pitch ÷ end pitch) and its hips run off 45° in plan; roof area, hip lengths and the 3D roof follow. The two long sides of a hip still share one pitch
   - [x] Skylights: click a roof slope to add one, then set its rough opening across and up the slope; it lies on the slope and is refused where it would run past the ridge, the wall line, a hip or a valley. Generic placeholder only, labelled as such
   - [x] Chimneys: click the roof or beside it; the top defaults to the code minimum (3 ft above where it passes through the roof and 2 ft above any roof within 10 ft, IRC R1003.9) and warns when set lower; a cricket is flagged when it is wider than 30" across the slope (IRC R1003.20); brick or stucco
   - [x] Takeoff deducts skylight and chimney openings from the roof area and lists skylights, flashing kits, chimney height, flashing and crickets; saved in the project
   - [x] The roof is cut open under skylights and around chimneys in the model (roof surface and soffit), so a skylight shows the room below
   - [x] Model crickets: a chimney wider than 30" across the slope gets a cricket on its upslope side at the roof's pitch (level ridge half the chimney's width long, rising half the width times the pitch), shown in the model and sized in the chimney panel; not modeled where it would run past the ridge, a hip or a valley (tests/regression.mjs)
5. Interior components and presentation rendering
   - [x] Cabinets and fixtures tool: base, sink base, wall and tall cabinets, range, refrigerator, dishwasher, vanity, toilet, bathtub and shower, at typical generic sizes (not products), each with editable size, height above the floor, facing and scope
   - [x] Items placed near a wall back onto its face; Duplicate beside lines up runs of cabinets; cabinet finishes (painted white, gray, navy, natural wood) and countertops (quartz, laminate, butcher block) with a 1 in front overhang
   - [x] Toilet clearance check against walls: 15 in each side of center and 21 in in front (IRC R307.1)
   - [x] Takeoff: cabinets by the foot, countertops by area, sinks, fixtures and appliance allowances; demolition of existing ones
   - [x] Cabinet runs that join into one countertop: items with a top that face the same way, share a back line, height and countertop and stand side by side get one continuous top; the takeoff lists each material's runs. Runs do not turn corners (an L counter is two runs) (tests/regression.mjs)
   - [x] Corner base cabinets (lazy susan, 3 × 3 ft, priced each) and base filler strips (no doors, priced with base cabinets by the foot); generic sizes, not products (tests/regression.mjs)
   - [x] Fireplaces, interior doors and trim — interior doors are priced separately from exterior doors; casing is counted around both faces of each door and window. A generic masonry fireplace (Cabinets and fixtures, Living) has an editable firebox opening and draws its hearth extension to IRC R1001.10 (16" in front and 8" beyond each side, or 20" and 12" at 6 sq ft of opening and over, 2" thick); it is priced as one allowance. Its firebox, damper, flue and clearances are not designed
   - [x] Drawer base cabinets (three drawers), blind corner base cabinets (blind panel and door, blind side swappable), and base and wall filler strips down to 1 in wide; all generic typical sizes, priced by the foot with the other cabinets
   - [x] Painted 3½ in baseboard around every room, along the inside faces of its walls and broken at each door (where its casing reaches the floor); shown in 3D and hidden in the plan view; listed in the takeoff by the foot with the casing waste factor
   - [x] Door and window casing (3½ in) around each rough opening on both faces of the wall, and a stool and apron under each window on the inside; shown in 3D, not in the plan view, and priced by the existing casing line of the takeoff. Baseboards stop at the door casing
   - [x] Countertops turning a corner: where the end of one countertop runs into the front of a perpendicular one at the same height (an L or U kitchen), it is cut back by the other's 1 in front overhang so the two meet at a seam instead of overlapping; the takeoff counts the area as built. Seams are not placed by slab length
   - [x] Crown molding, turned on per room (Selected room → Crown molding at the ceiling): a sprung profile 3⅝ in high swept round the room with mitred corners, under the lowest wall top along the room; saved with the project and counted by the foot (room perimeter, with the casing waste factor) at an editable rate. The profile is generic, not a named product
   - [x] Doors drawn in 3D by their style, shown closed: a swing door has one leaf with a lever on both faces at 36 in on the side away from the hinges; a double door two leaves with levers at the meeting edge; a bypass sliding door two panels in separate tracks (a sliding glass door keeps its framed glass panels, and both are in the same Door style list); a pocket door flush pulls; a bifold four panels with knobs; a plain opening no leaf. Handles are generic shapes, not products
   - [ ] Fireplaces, door panel styles (raised panel, glazed) and named hardware; one-piece L-shaped slabs and seam placement by slab size (L-shaped runs) as one piece; end overhangs and backsplashes
   - [ ] Interior lighting and presentation rendering
6. Scope of work and takeoffs
   - [x] Mark each wall, door, window, room and the roof as new work, existing to remain, demolish, or not in contract
   - [x] Only new work is priced; existing and not-in-contract items are listed but not priced; demolition is its own section (walls, doors and windows with infill, flooring, roofing)
   - [x] New openings cut into existing walls carry a header-and-patch allowance; skylights and chimneys can be added to an existing roof
   - [x] Takeoff grouped into doors and windows, framing, exterior, roof, interior and demolition, with batt insulation in new exterior walls and door and window casing
   - [x] Show everything (demolition in red), before (existing conditions) or after (finished project)
   - [x] Scope for stairs: new stairs are priced; existing and not-in-contract stairs are listed but not priced; a demolished stair is priced as a removal allowance and hidden in the after view (tests/regression.mjs)
   - [x] Scope for roof sections one by one: a section marked existing, demolish or not in contract is left out of the new roofing (each section counted where it is the top surface, with its own edges and valleys, so the parts add up to the whole roof); skylights and chimneys reduce the new roofing only on new sections (tests/regression.mjs)
   - [x] Scope for floor framing level by level: an upper level's floor framing and subfloor can be marked existing or not in contract (listed, not priced) (tests/regression.mjs)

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
- [x] Browser-based path tracing for still images: Draft, Standard and Final quality; room lights, glossy and metal reflections, glowing fixtures (tests/regression.mjs)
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

- Levels: stairs are straight, L-shaped or U-shaped with one landing (no winders; a U stair may have a gap between its flights but no center wall), and nothing checks that a turned flight stays inside the walls. The rail on the outside of a turn runs around the landing; the inside of the turn gets none. Guards around stairwells and openings on a level are turned on for the whole level, not per opening; they are priced by length and share a post at each corner. Room finish floors are cut around stairwells and open-to-below areas, including ones that cross the room's edge; flooring and the ceiling below deduct the part of every opening inside each room, but room labels show the full area. Ceilings (flat or vaulted) show only while walking through; their drywall and insulation are in the takeoff. The roof always bears on the highest level with walls.
- PDF import: the drawing is not saved in the project (only its calibration and position); open the PDF again to see it. Pages cannot be rotated yet. Very large pages are rendered at up to 3000 px on the long side.
- Wall detection needs a calibrated page; angled walls are found at the common angles and at up to six other angles read from the page (curved walls are not found). It reads the drawn wall thickness, which may not match the real framing, so check each wall. Stair treads, cabinets and fixtures can show up as uncertain proposals; leave them unselected. Window detection needs hollow (unfilled) walls and reads lines between the faces, so a stair stringer or other double line can be read as a window; doors are found only where the wall line breaks, not from swing arcs, and every detected opening is a generic door or window. Dimension reading needs dimension text written inline with its dimension line and extension lines at the ends (the common architectural style); text written beside a line, arrows without extension lines, and handwriting may not be measured. OCR misreads are common (fused fractions are repaired, a missing foot mark is suggested from the line length), so each dimension stays visible for checking. Rooms are only found where walls close all the way around, so partitions with unconnected ends leave spaces unnamed: draw those rooms by hand. Dimension text turned to read downward is not read, and the readings are not saved with the project yet.

- New doors (unit 37 1/2 × 81 1/2 in, rough opening 38 × 82 in) and windows (unit 41 1/2 × 47 1/2 in, rough opening 42 × 48 in) are generic placeholders, not manufacturer products. Enter the unit and rough opening from the manufacturer's instructions. Projects saved before this change get a unit 1/2 in smaller than the opening each way.
- Browser testing is automated in Chromium only, including touch emulation of iPad Pro 11 (portrait and landscape) and iPad Mini: tapping to draw walls and add a roof works, and screens 900 px wide or narrower stack the panels above and below the view. Safari (WebKit) and real iPads have not been tested yet.
- Roof sections come from outlines made of walls that meet at right angles. An outline with angled walls gets one roof over the rectangle around it. Walls that do not close a loop get one roof over the rectangle around all walls.
- A wing wider than the roof it joins, or a section given a much steeper pitch, can poke through the other roof instead of meeting it in a valley. Valley lengths assume eaves at the same height; level valleys between parallel sections are counted at the length of the shared wall line.
- Per-section style, pitch and ridge are remembered by section number. Redrawing walls so the outline splits differently can move those settings to another section.
- Framing view: walls, common rafters, gable-end studs, floor and ceiling joists, valley rafters and hip-end framing (hips, king commons, jacks) only (no joist hangers, valley jacks or blocking); headers are sized by a rule of thumb; the takeoff counts studs, corner and T backing, and headers from this layout (no blocking).
- Decks: rectangles on the first level only, with stairs only straight down to grade (a rise over 12'-7" gets 3 ft landings on posts, straight on, never turning; no stair guards beyond the handrails, no footing pad at the bottom), no cantilevers, multi-level or angled decks, ledger flashing or lateral connectors; joist, beam and post sizes are not checked against IRC R507. Porch roofs are sheds only; a tie-in is over-framed on top of the house roof (no valley rafters, no cricket shape, and the house roofing under it is not deducted).
- Foundations: one type for the whole building, under the closed outlines of the first level; footing, wall and slab sizes are typical defaults you can change, not an engineered design (IRC R403.1 sizes footings by load and soil; the frost depth comes from your building department). No interior footings or piers, basement openings, waterproofing or drainage yet. The sample house and new projects start without a foundation.
- A dormer window is a generic rough opening (no manufacturer unit). Dormer walls are single faces with no interior finish. Framing (headers, doubled rafters), flashing and the dormer's walls are not priced. A dormer must stand on one plain roof slope.
- Shed roofs: a lean-to meets the house wall at its plate height; it is not tucked under the house's eave, and the house's fascia is not trimmed over it. A high wall taller than the rafters is not trimmed down.
- Roof surface area, eaves, rakes and ridges are measured from the roof as modeled; eave and rake lengths are sampled every 1/2 in.
- Select several picks walls, rooms, fixtures and stairs on the level being edited only (a stair is picked when its whole footprint is inside the box), and not skylights, chimneys, dimensions or floor openings. Moving, dragging, turning or copying a wall does not move the fixtures that depend on it (rooms, placed dimensions and the roof follow), and a moved wall's openings stay at the same distance from its start. Walls that meet it at a T junction keep their direction and stretch or shorten to meet its new position, and their doors and windows stay where they were in the building. Moving or rotating a room changes only its outline, not the walls around it.
- Ambient occlusion is screen-space: it only sees what is on screen, so shading can change near the edges of the view, and it is approximate next to glass (glass is ignored). It needs WebGL 2 for a precise depth buffer; it is not used in plan view. Not yet tested on a real iPad or in Safari.
- Placed dimensions follow the walls they touch: an end at a wall corner (centerline) moves with that corner, and an end along a wall keeps its distance from the wall end that stayed put (or its place along the wall when the whole wall moves). An end on a wall face, at a window or in open floor does not follow anything. Dimensions are drawn on the level being edited only.
- Labor is a percentage of each section's material cost, not hours by task or crew rates. It has no default values: enter your own.
- Product library: doors, windows, cabinets, fixtures and appliances (not trim, decking or roofing). A product is applied from the Move / resize or Cabinets and fixtures panel after the item is placed; the placing tools still place generic items. The sizes are whatever you typed: the app cannot check them against the manufacturer. Products are drawn with the generic models. The library lives in this browser's storage, so export it to move it to another device.
- Cabinets and fixtures: each cabinet gets its own countertop piece, so a run shows joints and is counted piece by piece. Items do not cut or avoid each other, and only the toilet's clearances are checked (against walls, not other fixtures or door swings). Sizes are typical generic sizes: enter the sizes of the products you will install. Wall cabinets are drawn at 54 in above the floor by default.
- Skylights and chimneys: the roof is cut open under them only when the whole skylight or chimney lies on one roof face (a chimney through the ridge or past the eave leaves the roof whole there); no curb or shaft is drawn below a skylight; a plumb shaft over a flat ceiling is counted as drywall, and its ceiling opening is deducted from ceiling drywall, paint and insulation. Crickets are counted but not drawn, and a chimney always starts at the first floor. Skylight sizes are generic rough openings, not manufacturer units. Chimney flues, clearances to combustibles and appliance requirements are not checked. The 10 ft check measures roof surfaces only, not other parts of the building such as walls above the roof.
- The slab and rooms need walls that meet exactly (use corner snapping). Walls that stop short of each other do not close a space.
- Room corners at wall corners, or along walls, follow the walls when they move or change length. A room corner that is not on a wall (for example a rectangle drawn inside the walls) stays where it was.
- Wall corners are drawn as mitred joints (each face runs to the matching face of the other wall, so walls of different thickness meet face to face), straight runs meet flush and a wall ending at a T stops at the face it meets. Where three or more walls meet at one point the ends stay square. Corners are not framed (no corner studs or blocking are modeled), and siding courses do not line up across a corner yet.
- The exterior face of each wall is the side outside the building outline. Walls that are not part of a closed outline fall back to facing away from the middle of the building; use Flip exterior side when that is wrong.
- On a gable section each side sits on the tallest wall along its own eave, and the section uses the thickest exterior wall there; hip sections sit on the tallest wall along all their edges. Walls of mixed heights along one eave leave gaps under the roof. A ridge offset or second pitch that cannot meet the other side (for example a ridge past the wall) is ignored with a note in the section panel.
- The material takeoff is a rough estimate. Rates are placeholder averages. Insulation is counted by area only (no R-value is claimed). Scope applies to walls, openings, rooms and the whole roof; stairs and upper floor framing are always counted as new. A wall marked existing still shapes the roof and floors as before. Demolished walls are priced by their face area, with no separate allowance for what they carried.
- Walkthrough: there is no collision, so you can walk through walls; stairs are not climbed (pick another level to walk it). Ceilings are only drawn while walking, flat at the room's ceiling height (else the lowest wall) or vaulted; indoor light has no real bounce, so ceilings get a small built-in glow instead. Interior lights do not cast shadows.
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

### Automated review with an OpenAI model (inactive)

**Inactive by the owner's decision: no paid API use.** ChatGPT reviews pushed commits through GitHub instead; see [project-memory/CHATGPT_REVIEWS.md](project-memory/CHATGPT_REVIEWS.md). The bridge code is kept for later.

`tools/review-bridge/` runs a local loop: Claude Code implements an approved task, the tests run, an OpenAI model reviews the change, and Claude fixes the findings until the review passes. The bridge commits only after that. It has a dashboard at http://127.0.0.1:4317/, spending limits, and makes no paid request until you supply a key and approve a budget. See [tools/review-bridge/README.md](tools/review-bridge/README.md). The app itself never needs it.

### Sharing the code with ChatGPT or anyone else

The repo is public, so you can send people these links:

- Repo: https://github.com/BuildwithDash/contractor-cad
- Raw file: https://raw.githubusercontent.com/BuildwithDash/contractor-cad/main/contractor-cad.html

## License

Not set yet. Add a LICENSE file when you decide how others may use the code.
