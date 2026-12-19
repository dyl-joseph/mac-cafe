# Mac Café • McConnell Hall, UNT

Walk through the TAMS student lounge in McConnell Hall. The carpet and the wood aisle share one floor. Only the whiteboard and piano platform rises above it. You can walk up the two shallow steps or jump onto the platform.

This independent Three.js reconstruction combines [campus tours and event photos](#reference-photographs). The furniture placement, room dimensions, sunlight and view outside are estimates. The [separately published walkthrough](https://mac-cafe-tams.dyl-joseph.chatgpt.site) may show an earlier version.

[Run locally](#run-locally) · [Controls](#controls) · [Views of the room](#views-of-the-room) · [Rebuild lighting](#rebuilding-the-lighting)

## Run locally

Use Node.js 22.12 or newer, npm, and a current WebGL 2 browser with hardware acceleration. The textures, fonts, reflection probe, geometry indices and global illumination are checked in. Running the walkthrough requires no accounts, API keys, Python, server database or lighting bake.

Clone the repository with your GitHub account, then install from the lockfile. If you already have a checkout, start with `npm ci` in the directory containing `package.json`.

```sh
git clone https://github.com/dyl-joseph/mac-cafe.git
cd mac-cafe
npm ci
npm test
npm run dev
```

Open [localhost:5174](http://localhost:5174/). Keep that terminal running. Click in the room, use WASD to walk and press Space to jump. Refresh after editing a module. Hot reload is off to avoid interrupting lighting exports. The dev server requires port 5174 because the inspection and baking tools connect to it.

![Browser walkthrough of the lounge](docs/Walkthrough.jpg)

## Build and share

| Command | Result |
| --- | --- |
| `npm run build` | Builds the static files in `dist/`. Serve this directory at the root of a web origin. |
| `npm run portable` | Builds the site and a self-contained `release/Mac-Cafe.html` with code, textures, fonts and lighting embedded. Open this file directly or copy it to another computer. |
| `npm test` | Checks collisions, floor heights, footstep surfaces and baked file sizes. |

The development `index.html` needs Vite. Use the portable build to open the walkthrough from disk. Generated folders are ignored by Git. Pushing changes to this repository does not redeploy the separate ChatGPT Site.

## Controls

| Control | Action |
| --- | --- |
| W A S D | Walk forward, left, backward, right |
| Mouse | Click the scene for free look. Esc releases the pointer. Dragging also works. |
| Arrow keys | Turn or look up and down |
| Shift | Sprint |
| Space | Jump once per press, including while sprinting |
| R | Return to the starting position |
| M | Toggle synthesized ambience and footsteps |
| H | Hide or show the camera overlay |
| F | Toggle fullscreen if supported |
| Touch | Steer with the left thumbstick, drag to look and tap the up arrow on the right to jump |

REC is a visual effect. The walkthrough captures no audio or video. The system’s reduced-motion setting turns off walking sway, leaf motion and the opening fade. Reset cancels a jump. Furniture stays solid while you jump. The doors, ice dispenser, puzzle and piano are scenery.

## Views of the room

Turn around from the starting view to see the ice machine and the main entrance. The [comparison](docs/Changes.jpg) shows the earlier room on the left and the updated room on the right.

| View | What to look for |
| --- | --- |
| [Entrance](docs/Entrance.jpg) · [From the hall](docs/From-the-hall.jpg) | Three oak doors with square panes, glass above them and pulls on both sides |
| [Level aisle](docs/Aisle.jpg) · [Ice machine](docs/Ice-machine.jpg) | Stainless cabinet, dispenser chute, drip grate, water filter, rubber mat and the low vent beside the window |
| [AV corner](docs/AV-room.jpg) · [Displays](docs/Displays.jpg) | Sliding cover, equipment rack, speaker cables, cart storage and the two screens |
| [Stage](docs/Stage.jpg) · [Piano](docs/Piano.jpg) | Two shallow steps, a short rear divider, the whiteboard and lectern |
| [Columns and beams](docs/Columns.jpg) | Worn paint edges, scuffs on the lower wrap and uneven timber grain |
| [Jigsaw](docs/Puzzle.jpg) · [Study table](docs/Study-table.jpg) | 96 matching cardboard pieces, the puzzle tray, laptop, headphones and coffee cup |

## Debugging

Use the browser developer tools on the running dev server. The console prints the current vertex count, triangle count and material batch count. The included scene logs `interior 1716181 2043634 144`.

| Area | Source files under `src/` |
| --- | --- |
| Scene setup, render loop, resolution changes | `main.js`, `interior.js`, `kit.js` |
| Controls, player height, movement, collision and audio | `walk.js`, `floor.js`, `audio.js` |
| Room, finish carpentry, ceiling and landscape | `hall.js`, `millwork.js`, `ceiling.js`, `outside.js` |
| Aisle, entrance, AV room and dispenser | `aisle.js`, `booth.js`, `ice.js`, `fixtures.js` |
| Seating, desks and props | `lounge.js`, `tables.js`, `bag.js`, `piano.js` |
| Global illumination, materials, reflections and simplified geometry | `light.js`, `finishes.js`, `motion.js` |
| HDR metering, lens effects and dust | `meter.js`, `lens.js`, `motes.js` |

For a repeatable view, open [the stationary test mode](http://localhost:5174/?test). After `window.ready` becomes true, paste this into the browser console to check the screen wall. Coordinates are in meters and specify the eye position followed by a target.

```js
window.pose(-2.64, 1.56, -5.11, -4.60, 2.85, -10.12)
```

Use [full quality](http://localhost:5174/?test&full) to exercise the full mesh and material path even on software WebGL. Return to the root URL for normal controls.

### Browser checks

The optional browser tools use Playwright Core. They accept a `CHROMIUM_PATH` environment variable, detect Chromium in standard Linux locations, and otherwise use a Playwright installation. On a computer without system Chromium, install it once with `npx playwright-core install chromium`. Use Chromium 140 or newer for exporting geometry and probes.

Run these from a second terminal at the project root while `npm run dev` is active.

```sh
npm run test:paths
npm run test:browser
npm run capture -- -2.64,1.56,-5.11,-4.60,2.85,-10.12 7.53,1.56,6.5,10.95,1.395,6.53
```

The path test traces rays down to the rendered floor, compares them to the player’s height and footstep material, and checks access to the main destinations. It also checks that light panels clear the walls. The browser suite tests jumping, landing, key repeat, focus, touch, sound, movement, pointer lock and reset. The capture command saves the opening view and both supplied poses in `research/`.

Set `EXTENDED=1` to exercise all four movement keys. Set `OFFLINE=1` after `npm run portable` to load the standalone HTML with browser networking disabled.

If the loading screen stays up, check the first console error and the network requests for `gi.bin`, `motion.bin` and `probe.bin`. Serve the app from the site root to resolve absolute asset paths. A mesh mismatch generally means the geometry and baked files are from different revisions.

## Rebuilding the lighting

Only do this when changing static geometry, material batching or baked lighting. A new bake overwrites `public/gi.bin`, `public/motion.bin` and `public/probe.bin`. Save any uncommitted changes first. Geometry order controls the lighting lookup, so moving furniture can require a new bake even if the vertex count stays the same.

On Apple silicon, use the Xcode Command Line Tools and install the native dependencies with `brew install embree libomp`. The bake script reads their Homebrew prefixes. You can also set `EMBREE_ROOT` and `LIBOMP_ROOT` to installations with `include/` and `lib/` directories.

On Debian 13 or Debian 13 on WSL, run `sudo apt-get install g++ libembree-dev python3-venv chromium`. Check for Embree **4** headers. Some older distributions package Embree 3 as `libembree-dev`.

Create the Python environment on either platform.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r tools/requirements.txt
```

With the dev server active, run `npm run bake` in the terminal with the virtual environment activated. It runs the following steps in order. For a partial rebuild, run the individual commands you need.

```sh
node tools/export.mjs
bash tools/bake.sh 1536
node tools/corners.mjs
node tools/lod.mjs
node tools/look.mjs probe
```

The exporter writes geometry and light panel positions, sizes and strengths to `tools/input.bin`. It saves material offsets in `tools/stats.json`. The solver uses 1,536 directions per vertex per pass and four OpenMP threads by default. Set `OMP_NUM_THREADS` to change the thread count. For quick previews, pass a smaller sample count to `bash tools/bake.sh` in the sequence above.

The corner check looks for daylight leaking through ceiling joints. The last two steps rebuild the reduced mesh and reflection probe. After a topology change, update the expected vertex count in `tools/test.mjs`, run the tests and inspect the room. Individual light samples can differ across compilers and GPUs.

After changing the opening view, use `FULL=1 W=1520 H=950 npm run capture` and refresh `public/welcome.jpg` from `research/view0.jpg`. This is the still shown while the scene loads.

### Texture inputs

The optional generators run from the project root in the same Python environment.

- `python3 tools/textures.py` regenerates the oak veneer, paint and carpet textures using the included oak source.
- `python3 tools/patina.py` regenerates canopy transmission, vinyl weave, wear and varnish maps. Rebuild the lighting after changing the canopy mask.
- `python3 tools/wear.py` generates the blue paint, lower column wrap and timber maps from the oak source, the existing weave and a fixed random seed. Run it after changing the weave.
- `tools/assets/` contains the original CC0 oak and laminate floor maps. The processed floor and exterior textures are included as assets. Their original one-off processing scripts are unavailable. The runtime and lighting tools read the processed assets directly.

## Scale and modeling

The lounge uses the green modular seating from STEMpede and the newer ceiling and display wall from the fall 2026 newsletter. The modeled ceiling is 3.66 m high, the writing surfaces are 0.75 m high and the camera stands 1.56 m above the floor. Two 13.5 cm risers lead up to the stage. The [floor module](src/floor.js) defines both the visible step edges and the heights used for walking and landing.

The view from the hall shows the reverse side of the entrance for comparison. The playable area ends at the doors. Room photos do not establish the exact depth of the hall, the ice machine model, the wording of its labels or the arrangement of equipment behind the AV shutter.

The JavaScript generators build the interior in meters. The meshes include shaped and piped cushions, curved chair backs, separate slats, wall mouldings, sash lifts and glazing stops, beaded shade pulls, stage lighting, ceiling fixtures and piano keys. A few desks have study materials. The mesh batches group parts by material after placement so the room can be drawn with fewer state changes.

## Rendering and lighting

The split between offline lighting and moving-camera effects follows the approach discussed in [Building Afterlight with Astra](https://developers.openai.com/blog/building-afterlight-with-astra).

| Prepared in advance | Updated in the browser |
| --- | --- |
| The Embree 4 solver traces 1,536 diffuse directions per vertex per pass. It integrates sky visibility, light reflecting off sunlit surfaces, ceiling panel illumination and two further passes of color transfer. The result is packed in `gi.bin`. | A filtered shadow map resolves the window grid, furniture and direct low sun. The bake and materials use the same canopy mask. The lens integrates illuminated haze inside the six window shafts and reads scene depth for contact shadows. |
| A high dynamic range panorama of the lit room supplies indirect reflections. `motion.bin` stores a smaller index buffer for motion and reflections. It retains the original material coordinates and baked lighting. The wall surfaces keep their full mesh in every mode to keep the lighting smooth across flat areas. | A second camera mirrored below the floor updates the maple reflections as you walk. Surface roughness softens the reflection. Other glossy surfaces use the room panorama with a perspective correction for the surrounding walls. |
| Wear masks describe the floor finish, plaster and vinyl. The carpet material follows the main footpaths. | The camera meters the logarithmic average brightness of the view. Exposure adapts as you turn away from the windows. Highlight diffusion, lens distortion, sensor grain and gait follow the player view. |

The sunlight direction is fixed for late afternoon. Linear half-float HDR rendering is tone mapped for ordinary browser displays. This version does not require an HDR monitor or switch the monitor to native HDR output. On GPUs, motion resolution adapts to frame time while retaining the full room meshes. Software rendering uses simpler materials and reduced geometry during navigation.

## Reference photographs

- The [2025 tour at 1:32](https://www.youtube.com/watch?v=pph66VwiIQk&t=92s) shows the three doors from the hall. The [stage view at 2:46](https://www.youtube.com/watch?v=pph66VwiIQk&t=166s) shows the change in floor height and the column bases.
- The [2023 tour at 0:49](https://www.youtube.com/watch?v=t50fAzzJWYM&t=49s) shows the ice machine, hoses and mat. [Three seconds later](https://www.youtube.com/watch?v=t50fAzzJWYM&t=52s) the AV and amateur radio doors, chair carts and extinguisher come into view. A [Medical Society photo](https://tamsmedicalsociety.org/assets/images/atc-2026-03.jpg) shows the upper cabinet.
- The [Dinner with Doctors album](https://photos.app.goo.gl/mSACZC56nPwMvz47A) shows the inside faces of the entrance, the trim, alarm, covered AV opening and speaker wiring. Event decorations and seating vary.
- The [UNT tour at 2:06](https://www.youtube.com/watch?v=Njnt9HC3zho&t=126s) shows paired green chairs in front of the short divider at the back of the stage. The [summer 2026 panorama, page 5](https://tams.unt.edu/alumni/slice_of_pie/summer_2026_newsletter.pdf#page=5) shows the divider, the steps and the long, low housing beneath the windows.
- The [fall 2026 newsletter, page 6](https://tams.unt.edu/alumni/slice_of_pie/fall_2026_newsletter.pdf#page=6) shows the glass exit, twin displays, slim speakers and ceiling fixtures. The piano photo on that page shows the wooden lectern and the cable tray above the roller shades.
- The [October 2025 newsletter](https://tams.unt.edu/alumni/slice_of_pie/oct_2025_newsletter_2.pdf) shows the sofas, tables and carpet during STEMpede. The [December 2025 reunion photograph](https://tams.unt.edu/alumni/slice_of_pie/dec_2025_newsletter.pdf) guided the redrawn seal on the whiteboard.
- [UNT Housing](https://housing.unt.edu/residence-halls/mcconnell-hall.html) describes the multipurpose room and stage. The [TAMS handbook](https://tams.unt.edu/studentlife/forms/handbook.pdf) describes Mac Café as a student study space.

## Assets

The reference photographs are linked for comparison. All room geometry is modeled for this project. The oak and floor textures derive from Poly Haven's CC0 [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) and [Laminate Floor](https://polyhaven.com/a/laminate_floor). Additional CC0 asset credits and exterior references are in [public/outside/SOURCES.md](public/outside/SOURCES.md). DM Sans and Source Serif 4 are provided under the SIL Open Font License in public/font. Three.js and meshoptimizer licenses are in public.
