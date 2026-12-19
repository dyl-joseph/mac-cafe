# Mac Café • McConnell Hall, UNT

This Three.js walkthrough reconstructs the TAMS student lounge from published photographs. The room is empty so you can explore the furniture, stage, upright piano, window tables and raised side area on foot. It is an independent visualization. The floor plan, dimensions, sun direction, exterior view and smaller study props are estimates. The photos establish the 2025 appearance. I could not confirm a renovation date.

[Open the published walkthrough](https://mac-cafe-tams.dyl-joseph.chatgpt.site) · [Local debugging](#debugging) · [Rebuild lighting](#rebuilding-the-lighting)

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

Open [localhost:5174](http://localhost:5174/). Keep that terminal running. Click in the room and use WASD to walk. Refresh after editing a module. Hot reload is off to avoid interrupting lighting exports. The dev server requires port 5174 because the inspection and baking tools connect to it.

![Browser walkthrough of the lounge](docs/Walkthrough.jpg)

## Build and share

| Command | Result |
| --- | --- |
| `npm run build` | Builds the static files in `dist/`. Serve this directory at the root of a web origin. |
| `npm run portable` | Builds the site and a self-contained `release/Mac-Cafe.html` with code, textures, fonts and lighting embedded. Open this file directly or copy it to another computer. |
| `npm test` | Checks obstacle sliding, room boundaries and the sizes of the baked lighting and reflection files. |

The development `index.html` needs Vite. Use the portable build to open the walkthrough from disk. Generated folders are ignored by Git. Pushing changes to this repository does not redeploy the separate ChatGPT Site.

## Controls

| Control | Action |
| --- | --- |
| W A S D | Walk forward, left, backward, right |
| Mouse | Click the scene for free look. Esc releases the pointer. Dragging also works. |
| Arrow keys | Turn or look up and down |
| Shift | Sprint |
| R | Return to the starting position |
| M | Toggle synthesized ambience and footsteps |
| H | Hide or show the camera overlay |
| F | Toggle fullscreen if supported |
| Touch | Use the left thumbstick to walk and drag elsewhere to look around |

The REC timer is a visual effect. No audio, video or camera data is captured. The browser's reduced-motion setting disables walking sway. The stairs are walkable. The doors, exterior and piano are scenery.

## Debugging

Use the browser developer tools on the running dev server. The console prints the current vertex count, triangle count and material batch count. The included scene logs `interior 1583812 1904290 137`.

| Area | Source files under `src/` |
| --- | --- |
| Scene setup, render loop, resolution changes | `main.js`, `interior.js`, `kit.js` |
| Controls, player height, movement, collision and audio | `walk.js`, `audio.js` |
| Room, window profiles, raised wing, fixtures and landscape | `hall.js`, `millwork.js`, `gallery.js`, `ceiling.js`, `outside.js` |
| Seating, desks and props | `lounge.js`, `tables.js`, `bag.js`, `piano.js` |
| Global illumination, materials, reflections and simplified geometry | `light.js`, `finishes.js`, `motion.js` |
| HDR metering, lens effects and dust | `meter.js`, `lens.js`, `motes.js` |

For a repeatable view, open [the stationary test mode](http://localhost:5174/?test). After `window.ready` becomes true, paste this into the browser console to check the screen wall. Coordinates are in meters and specify the eye position followed by a target.

```js
window.pose(-2.64, 1.56, -5.11, -4.60, 2.85, -10.12)
```

The [screen corner](docs/Screen-corner.jpg), [lighting comparison](docs/Corner-comparison.jpg), [stage](docs/Stage.jpg), [piano](docs/Piano.jpg), [desk](docs/Study-table.jpg) and [gallery](docs/Gallery.jpg) are reference renders for visual checks. Use [full quality](http://localhost:5174/?test&full) to exercise the GPU rendering path even on software WebGL. Return to the root URL for normal controls.

### Browser checks

The optional browser tools use Playwright Core. They accept a `CHROMIUM_PATH` environment variable, detect Chromium in standard Linux locations, and otherwise use a Playwright installation. On a computer without system Chromium, install it once with `npx playwright-core install chromium`. Use Chromium 140 or newer for exporting geometry and probes.

Run these from a second terminal at the project root while `npm run dev` is active.

```sh
npm run test:paths
npm run test:browser
npm run capture -- -2.64,1.56,-5.11,-4.60,2.85,-10.12
```

The first test checks that the player can reach both ends of the room, the piano, the gallery and the window tables. The second exercises sound, movement, turning, reset, pointer lock and a mobile viewport. The capture command saves the starting view and the supplied camera pose into `research/`. Set `EXTENDED=1` to check all four movement keys or `OFFLINE=1` to test the standalone HTML after `npm run portable`. The offline check loads the file contents with browser networking disabled.

If the loading screen stays up, check the first console error and the network requests for `gi.bin`, `motion.bin` and `probe.bin`. Serve the app from the site root to resolve absolute asset paths. A mesh mismatch generally means the geometry and baked files are from different revisions.

## Rebuilding the lighting

Only do this when changing static geometry, material batching or baked lighting. The checked-in files reproduce the published version. A new bake overwrites `public/gi.bin`, `public/motion.bin` and `public/probe.bin`. Save any uncommitted changes first. Geometry order controls the lighting lookup, so moving furniture can require a new bake even if the vertex count stays the same.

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
bash tools/bake.sh 192
node tools/corners.mjs
node tools/lod.mjs
node tools/look.mjs probe
```

The exporter writes the full mesh and material offsets to `tools/input.bin` and `tools/stats.json`. The C++ solver uses four OpenMP threads by default. Set `OMP_NUM_THREADS` to change it. The corner test checks for daylight leaking through ceiling joints. The last two steps regenerate the reduced triangle indices and the reflection probe. Update the expected vertex count in `tools/test.mjs` after a deliberate topology change, run the tests again and inspect the room. For the exact published visuals, use the three checked-in binary files and run `npm run build`. The public build uses lighting calculated before the final wall joint and trim adjustments. A fresh `npm run bake` uses the current geometry, so all three binary files can change. Browser, compiler and GPU differences may also affect individual light samples. During validation the published buffers produced a byte-for-byte match to the hosted files. A full rebuild of the lighting also passed the ceiling leak checks.

After changing the opening view, use `FULL=1 W=1520 H=950 npm run capture` and refresh `public/welcome.jpg` from `research/view0.jpg`. This is the still shown while the scene loads.

### Texture inputs

The optional generators run from the project root in the same Python environment.

- `python3 tools/textures.py` regenerates the oak veneer, paint and carpet textures using the included oak source.
- `python3 tools/patina.py` regenerates canopy transmission, vinyl weave, wear and varnish maps. Rebuild the lighting after changing the canopy mask.
- `tools/assets/` contains the original CC0 oak and laminate floor maps. The processed floor and exterior textures are included as assets. Their original one-off processing scripts are unavailable. The runtime and lighting tools read the processed assets directly.

## Scale and modeling

The event photographs show several seating plans. The room uses the green modular lounge seating in the STEMpede photograph and the raised wing and door layout visible in the dinner album. The window bays, acoustic tile grid and chair heights serve as scale references. The reconstruction uses a 3.66 m ceiling, a 0.75 m writing surface, a 0.46 m rise to the side gallery, and a 1.56 m camera height. These are working dimensions for this model.

The JavaScript generators build the interior in meters. The meshes include shaped and piped cushions, curved chair backs, separate slats, wall mouldings, sash lifts and glazing stops, beaded shade pulls, stage lighting, ceiling fixtures and piano keys. A few desks have study materials. The mesh batches group parts by material after placement so the room can be drawn with fewer state changes.

## Rendering and lighting

The split between offline lighting and moving-camera effects follows the approach discussed in [Building Afterlight with Astra](https://developers.openai.com/blog/building-afterlight-with-astra).

| Prepared in advance | Updated in the browser |
| --- | --- |
| The Embree 4 solver traces 192 diffuse directions per vertex per pass. It integrates sky visibility, light reflecting off sunlit surfaces, ceiling panel illumination and two further passes of color transfer. The result is packed in `gi.bin`. | A filtered shadow map resolves the window grid, furniture and direct low sun. The bake and materials use the same canopy mask. The lens integrates illuminated haze inside the six window shafts and reads scene depth for contact shadows. |
| A high dynamic range panorama of the lit room supplies indirect reflections. `motion.bin` stores a smaller index buffer with 273,070 triangles. It retains the original material coordinates and baked lighting. The wall surfaces keep their full mesh in every mode to keep the lighting smooth across flat areas. | A second camera mirrored below the floor updates the maple reflections as you walk. Surface roughness softens the reflection. Other glossy surfaces use the room panorama with a perspective correction for the surrounding walls. |
| Wear masks describe the floor finish, plaster and vinyl. The carpet material follows the main footpaths. | The camera meters the logarithmic average brightness of the view. Exposure adapts as you turn away from the windows. Highlight diffusion, lens distortion, sensor grain and gait follow the player view. |

The sunlight direction is fixed for late afternoon. Linear half-float HDR rendering is tone mapped for ordinary browser displays. This version does not require an HDR monitor or switch the monitor to native HDR output. On GPUs, motion resolution adapts to frame time while retaining the full room meshes. Software rendering uses simpler materials and reduced geometry during navigation.

## Reference photographs

- [TAMS, October 2025 newsletter, pp. 3–4](https://tams.unt.edu/alumni/slice_of_pie/oct_2025_newsletter_2.pdf) identifies Mac Café at STEMpede. The photograph guided the sofa fabric, grouping, carpet, wood perimeter, window treatments, ceiling fans, chairs and stage equipment.
- [Dinner with Doctors, linked from the October newsletter](https://photos.app.goo.gl/mSACZC56nPwMvz47A) shows the side steps, railing, speakers, blinds, glass doors, screen and serving area. The dinner layout differs from the everyday seating.
- [TAMS, December 2025 newsletter](https://tams.unt.edu/alumni/slice_of_pie/dec_2025_newsletter.pdf) shows the framed seal and star at the stage end in a class reunion photograph. The board was redrawn for this scene.
- [UNT Housing, McConnell Hall](https://housing.unt.edu/residence-halls/mcconnell-hall.html) describes the multipurpose room and stage. The [TAMS handbook](https://tams.unt.edu/studentlife/forms/handbook.pdf) describes Mac Café as a student study space.

## Assets

The reference photographs are linked for comparison. All room geometry is modeled for this project. The oak and floor textures derive from Poly Haven's CC0 [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) and [Laminate Floor](https://polyhaven.com/a/laminate_floor). Additional CC0 asset credits and exterior references are in [public/outside/SOURCES.md](public/outside/SOURCES.md). DM Sans and Source Serif 4 are provided under the SIL Open Font License in public/font. Three.js and meshoptimizer licenses are in public.
