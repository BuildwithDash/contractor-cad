# contractor-cad

A browser-based 3D modeler built for contractors. Think SketchUp, but with realistic renders and an automatic material takeoff built in.

Everything runs in one file, `contractor-cad.html`. Open it in any modern browser. There is nothing to install.

## What it does today

- Draw walls on a snapping grid, with live lengths and straight-line snapping
- Add doors and windows as real cut-outs in the wall
- Move doors and windows by dragging them along a wall or onto another wall, and resize them (width, height, sill height) after placing them
- Erase walls, doors and windows, undo, clear, and load a sample house
- Draw rectangular rooms with a name and floor finish (hardwood, ceramic tile, carpet, vinyl plank, sealed concrete), shown on the floor in both views
- Gable or hip roof over the building footprint, with pitch and overhang. Gable roofs let you pick the ridge direction (click the roof to turn it). Hip roofs keep the ridge on the long side. Erase removes the roof.
- Change wall height, wall thickness, and exterior finish (plaster, brick, lap siding)
- Switch between Model view and Realistic view (textures, soft shadows, sky, time-of-day sun)
- Dimension labels for every wall length, plus each room's name, size and area, which you can turn off. They are included in saved images
- Path-traced render of the current view: sunlight with soft shadows, sky light, light bouncing between surfaces, and sun through window glass. It refines while it runs, and you can stop it and save the image
- Save the current view as a PNG
- Export the 3D model as glTF (.glb, in meters) and the plan as DXF (inches, on A-WALL, A-DOOR, A-GLAZ, A-AREA and A-ANNO-DIMS layers, with door swings, room names and wall lengths)
- Import a DXF as walls (lines and polylines, in the file's units; centerlines are used when the file has an A-WALL-CNTR layer), or a glTF model as a reference object
- Save and open projects as JSON files. Your work is also autosaved in the browser and comes back when you reopen the page
- Live material takeoff: wall length and area, studs, plates, drywall, finish, doors, windows, roof area, rafters (plus hip rafters), sheathing, shingles, each room's flooring, interior paint, and a rough cost
- Edit every rate in the takeoff (lumber, drywall, finishes, doors, windows, roofing, flooring, paint). Your rates are saved with the project

## Roadmap

Built one feature at a time, each as its own commit.

- [x] Gable roof tool
- [x] Hip roof tool
- [x] Move and resize doors and windows after placing them
- [x] Save and load projects (JSON)
- [x] Floors and rooms with per-room finishes
- [x] Dimension labels on the drawing
- [x] Editable cost rates
- [x] Path-traced renders for photorealistic output
- [x] Import and export glTF and DXF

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

### Sharing the code with ChatGPT or anyone else

The repo is public, so you can send people these links:

- Repo: https://github.com/BuildwithDash/contractor-cad
- Raw file: https://raw.githubusercontent.com/BuildwithDash/contractor-cad/main/contractor-cad.html

## License

Not set yet. Add a LICENSE file when you decide how others may use the code.
