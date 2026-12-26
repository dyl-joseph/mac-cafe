# Mac Café • McConnell Hall, UNT

Walk through the TAMS student lounge in McConnell Hall. The carpet and the wood aisle share one floor. Only the whiteboard and piano platform rises above it. Walk up the two shallow steps, or jump from a seat to a tabletop for a higher view.

[Open the walkthrough](https://mac-cafe-tams.dyl-joseph.chatgpt.site). This independent Three.js reconstruction combines [campus tours and event photos](#reference-photographs). The furniture placement, room dimensions, sunlight and view outside are estimates.

[Run locally](#run-locally) · [Room 190](#room-190) · [Controls](#controls) · [Photos](#photos-and-seat-links) · [Yearbooks](#tams-yearbooks) · [Views of the room](#views-of-the-room) · [Rebuild lighting](#rebuilding-the-lighting)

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

Open [localhost:5174](http://localhost:5174/). Keep that terminal running. Click in the room, use WASD to walk and press Space to jump. Refresh after editing a module. Hot reload is off to avoid interrupting lighting exports.

When agents work in parallel, give each worktree its own dev server and port. Run `export MAC_CAFE_PORT=5293` in both terminals for that worktree before starting Vite and the tools. Use the address Vite prints. Vite stops if the port is busy.

Reuse the checked-in lighting for changes to controls or menus. For [lighting changes](#rebuilding-the-lighting), run one bake per revision. Use `OMP_NUM_THREADS=2 npm run bake` to limit the solver to two OpenMP threads on a busy machine.

![Browser walkthrough of the lounge](docs/Walkthrough.jpg)

## Room 190

Choose **Room 190** in the café toolbar or open [the dorm](http://localhost:5174/?room=190). The first view faces the window. Turn around for the vanity and private bath. Use the [same controls](#controls) in both rooms. The hall door and cabinets stay closed.

![The two lofts, desks and chairs from the entry to Room 190](docs/Room-190.jpg)

The [TAMS room lookup](https://tams.unt.edu/studentlife/mcconnell-hall/room_info_new.html) assigns 190 to [plan C1](https://tams.unt.edu/sites/default/files/studentlife/rooms/c1.gif). The bedroom measures 10′9″ × 13′11″. The plan labels a 5′5″ square bath, a 2′2″ × 5′9″ sink counter and two 4′8″ closets flanking a 3′11″ drawer bay.

The [TAMS loft guide](https://tams.unt.edu/studentlife/mcconnell-hall/beds.html) gives a 37½″ frame width and an approximately 80″ mattress length. Both lofts use the 58″ clearance in the guide’s high-bed example. The [TAMS loft tour](https://www.youtube.com/watch?v=wuUguXNL3NE) and [TAMS Cribs](https://www.youtube.com/watch?v=fLNmWJ-Hyps) informed the furniture and finishes. This is one possible layout. The model treats the 44″ × 6″ window label as the opening width and recess depth. Estimates include the 8′6″ ceiling, the 7′8″ window head, the 34″ passage, the closet inset, the bathroom fixture positions and most furniture sizes. The extra 30″ × 19″ table, decoration and view outside are illustrative.

### Reuse the dorm furniture

Run `npm run dorm` with [Chromium available](#browser-checks) to export the tour and models to `release/`. The command starts a temporary local server, loads the exported models, checks their dimensions and closes the server. Use `npm run dorm -- --check` to also walk the room’s routes, visit both scenes and test movement and reset offline.

| File | Contents |
| --- | --- |
| `Room-190.html` | Self-contained walkthrough. Open the file directly in a WebGL 2 browser. |
| `Room-190.glb` | Furnished room with an entry camera. Hide the bedroom and entry ceiling groups for an overhead view. |
| `Dorm-Furniture.glb` | Separate desk, chair, dresser and worktable groups, plus beds at 18½″, 35″ and 58″. The middle height is an example. |
| `furniture/*.glb` | Seven individual models with their origins on the floor. Each bed has a separate steel frame and mattress. |

One scene unit is one meter. The Y axis points up. The bedroom starts at the left corner by the entry and extends toward the window along negative Z.

The [bed builder](src/dorm/bed.js) measures clearance from the floor to the bottom rail. Call `bed()` for a bare mattress or `bed(58 * inch, 0x96af9a, { linens: true })` for the dressed window loft. The [other furniture](src/dorm/furniture.js), [C1 dimensions](src/dorm/plan.js) and [placements](src/dorm/room190.js) are independent. Move the desk and dresser before lowering a loft, then [rebuild the room lighting](#rebuilding-the-lighting).

The walkthrough shares the café’s sun color, elevation, sky and exposure. The 80° turn of the courtyard and sun is an artistic choice that brings light across the desks. The room uses three passes of bounced light and separate reflections for the bedroom and entry.

The GLBs include textured materials and normal maps for surface detail. Use your viewer’s lights for these files. Open the HTML walkthrough for the golden-hour light, moving foliage, live mirror and surface wear.

## Build and share

| Command | Result |
| --- | --- |
| `npm run build` | Builds the static files in `dist/`. Serve this directory at the root of a web origin. |
| `npm run portable` | Builds the site and a self-contained `release/Mac-Cafe.html` with code, textures, fonts and lighting embedded. Open this file directly or copy it to another computer. |
| `npm run portable -- --full` | Builds `release/Mac-Cafe-Full.html` for inspecting the original meshes and unscaled texture sources offline. |
| `npm test` | Checks collisions, floor heights, footstep surfaces, baked file sizes and the yearbook index. |

The development `src/index.html` needs Vite. Use the portable build to open the walkthrough from disk. Generated folders are ignored by Git. Pushing changes to this repository does not redeploy the separate ChatGPT Site.

## Deploy on Vercel

Use the repository root as the Vercel project root. [vercel.json](vercel.json) defines two public services.

- `app` builds the Vite walkthrough from `src/index.html` and serves `/` and the bundled JavaScript and CSS.
- `scene` serves the files in `public/` at their existing paths, including `/room.bin`, `/compact/`, and `/font/`.

The browser requests those files directly. Neither service needs a binding. The Python scripts generate assets offline.

Run `npx vercel dev --local` after `npm ci` to test both services without a linked project. Open the URL the CLI prints. For a linked project, use `npx vercel dev`.

Enable [Web Analytics](https://vercel.com/docs/analytics/quickstart) in the project before deployment. Visit the deployed site and check **Analytics** for a page view. Only the Vercel build loads analytics. Local development and portable builds send no page views.

## Controls

| Control | Action |
| --- | --- |
| W A S D | Walk forward, left, backward, right |
| Mouse | Click an empty part of the room for free look. Esc releases the pointer. Dragging also works. |
| Arrow keys | Turn or look up and down |
| Shift | Sprint |
| Space | Jump onto a surface, including while sprinting |
| Click or tap a seat | Sit down and look around. Press **E** or tap **Stand up** to leave. Space, the movement keys and the thumbstick also work. |
| E | Sit down or open the yearbooks in front of you. While seated, **E** always stands you up. |
| C or the camera | Take a photo. Tap the print to caption, save or share it. |
| B or the book | Choose a class and open a TAMS yearbook |
| R | Return to the starting position |
| M | Toggle synthesized ambience and footsteps |
| Sliders beside the sound button | Choose Power saver, Balanced or High detail |
| H | Hide or show the camera overlay |
| F | Toggle fullscreen if supported |
| Touch | Steer with the left thumbstick, drag to look and tap the up arrow on the right to jump |

The system’s reduced-motion setting turns off walking sway, leaf motion, the opening fade, shutter flash and page turns. Press Space near an object and steer over its top. The jump adjusts for nearby height and the camera ducks under low ceilings. You can land on seats, desk tops, props, the piano and the ice machine. Step off to drop back down. Reset cancels a jump. Walls and posts stay solid. Doors and equipment have no open or use action.

## Photos and seat links

Pick a couch, study chair or the piano bench. Use **Share seat** to invite a friend to that seat facing the same way. They can look around or stand up and walk away. No sign-in is required.

After 30 seconds of exploring, a hint points out the camera. Press **C** or tap the camera anytime. The photo develops on screen and slips into the album beside the camera. Tap a print to add a caption and class year, revisit the spot or remove the photo.

- Choose **Print** for a framed photo or **Post on social media** for a 1080 × 1920 image with a question for friends.
- **Copy image** puts the selected photo on the clipboard as a PNG. If your browser blocks it, use **Save image** to download a JPEG. On devices that support sharing files, **Share** opens the system share sheet. The available apps depend on your device.
- **Copy link to spot** carries just the seat or coordinates and viewing angles in the URL fragment. A friend opening it gets that view. Send the image separately if you want them to see your print or caption. Open the hosted walkthrough to share links. A portable file path only works on your computer.
- The album uses IndexedDB in this browser on this site. Photos and captions stay local. A different device, browser or site has its own album. Clearing site data, storage pressure or ending a private session can erase photos. If storage is blocked or full, the album warns you. Save any image you want to keep.

## TAMS yearbooks

Look for the **Check out your yearbook!!** sign and the table of books along the wood aisle near the stage. Click the sign or books, or press **B** anywhere. Choose a class, turn pages with the arrows or swipe, and zoom to read. **Contents** searches section headings, printed pages and scan numbers. Try `Mac Cafe`, `page 48` or `scan 52` in the 1993 book. For names or events, follow the full-text search link to UNT. Scan numbers count covers and inserts, so they can differ from printed page numbers.

Use **Bookmark** to save a scan in this browser. **Copy page link** opens the same scan for a friend. In the reader, **C** opens Contents and **B** toggles a bookmark. Press **Esc** to return to the room.

The [UNT Digital Library’s TAMS collection](https://digital.library.unt.edu/explore/collections/TXAMS/) includes 32 yearbooks from 1993 through 2020 and 2022 through 2025. The class picker also points 2021 and 2026 to their junior pages in the preceding books. We found no standalone books for 1990–1992, 2021 or 2026 in this collection.

The shelf uses each book’s first scan as the cover. Choose a class even while covers are loading. A ring marks each scan that is loading. The reader requests a preview for each page. On a high-resolution display it also requests the full scan so you can start reading as soon as either image arrives. Zooming requests full detail. When the connection allows, it loads one spread ahead. If a preview is still pending after seven seconds and no full scan was requested, the reader tries a second source while the first request continues. If both fail, choose **Try again** or follow the link to UNT.

The class list and 549 section links work offline. The scans come directly from UNT, including in the portable edition. When you approach the table, the three exposed covers load the first scans of the 1993, 2023 and 2025 yearbooks. Offline, they show their class years. The bindings and stacked volumes are modeled for the scene. Each scan links to the original and UNT’s [terms of use](https://digital.library.unt.edu/ark:/67531/metadc2476437/citation/).

After changing `src/editions.js`, run `node tools/yearbook-scans.mjs` to refresh page numbers, credits and spread layouts from UNT’s IIIF manifests.

### Then and now (idea)

Start with [page 48 of the 1993 yearbook](https://digital.library.unt.edu/ark:/67531/metadc179651/m1/52/). Two students are sitting in Mac Café. A future **Stand here** button could take you to the closest matching angle in the walkthrough. Take your own photo and send a classmate the spot with the question “What changed?” The original scan stays at UNT.

## Display quality

Each mode keeps the same shapes and drawing resolution throughout a turn, jump and stop. The browser saves menu selections when local storage is available. On a laptop, [open directly in Power saver](https://mac-cafe-tams.dyl-joseph.chatgpt.site/?quality=saver) to limit work from the first frame. The link leaves your saved choice intact.

| Mode | Pixel budget | Frame limit | Use it for |
| --- | ---: | ---: | --- |
| Power saver | 1.92 MP | 30 fps | Lower laptop load. Skips multisampling, light shafts and the two floor mirrors. |
| Balanced | 3840 × 2160 | 60 fps | Desktop viewing at the display’s physical resolution up to 4K, with two samples per pixel where available. |
| High detail | 3840 × 2160 | 60 fps | Four samples where available. Supersamples lower-density displays when the budget allows. |

These are limits. The window size, display density, graphics driver and available GPU time determine the result. The menu shows the actual width and height. A coarse primary pointer or a browser reporting 4 GB of memory or less starts in Power saver with 1.28 MP available. On those devices Balanced allows 3.2 MP and High detail retains the 4K option. Detected software rendering starts in Power saver and limits all modes to 0.68 MP and 24 fps.

All modes stop drawing when the camera rests or the tab is hidden. The renderer releases temporary image buffers after 1.25 seconds at rest. For the measured cost of rendering more pixels, see [browser measurements](docs/Performance.md).

## Views of the room

Follow the wood aisle toward the stage steps to see the main entrance. The ice machine stands along the long wall across from the blue columns. The [comparison](docs/Changes.jpg) shows the earlier room on the left and the updated room on the right. Each row uses the same camera position and the default desktop settings for that release.

| View | What to look for |
| --- | --- |
| [Entrance](docs/Entrance.jpg) · [From the hall](docs/From-the-hall.jpg) | Three square-glazed wooden doors with glass above them. The adjacent single door uses the same veneer. |
| [Level aisle](docs/Aisle.jpg) · [Ice machine](docs/Ice-machine.jpg) | Stainless cabinet, dispenser chute, drip grate, water filter, rubber mat and the low vent beside the window |
| [AV corner](docs/AV-room.jpg) · [Displays](docs/Displays.jpg) | Recessed AV door, stacked chairs, projecting radio room wall, speaker cables and two screens |
| [Stage](docs/Stage.jpg) · [Piano](docs/Piano.jpg) | Two shallow steps, a short rear divider, the whiteboard and lectern |
| [Columns and beams](docs/Columns.jpg) | Worn paint edges, scuffs on the lower wrap and uneven timber grain |
| [Jigsaw](docs/Puzzle.jpg) · [Study table](docs/Study-table.jpg) | 96 matching cardboard pieces, the puzzle tray, laptop, headphones and coffee cup |

## Debugging

Use the browser developer tools on the running dev server. The console prints the vertex count, triangle count and material batch count. The default scene logs `interior 1349385 1366599 146`. Open [the source scene](http://localhost:5174/?full) to see edits to the room generators before repacking. It logs `interior 1761487 2108488 146`. Rebuild lighting after a geometry change.

| Area | Source files under `src/` |
| --- | --- |
| Scene setup, render loop, resolution and HDR output | `main.js`, `quality.js`, `display.js` |
| Packed meshes, scene generators and textures | `room.js`, `interior.js`, `kit.js`, `textureSizes.js` |
| Controls, player height, movement, collision and audio | `walk.js`, `floor.js`, `support.js`, `audio.js` |
| Room, finish carpentry, ceiling and landscape | `hall.js`, `millwork.js`, `ceiling.js`, `outside.js` |
| Aisle, entrance, AV room and dispenser | `aisle.js`, `booth.js`, `ice.js`, `fixtures.js` |
| Seats, view links and yearbook table | `furniture.js`, `places.js`, `views.js`, `bookTable.js`, `visits.js` |
| Photo storage, prints and yearbook reader | `film.js`, `prints.js`, `album.js`, `editions.js`, `yearbookPages.js`, `yearbookReader.js` |
| Seating, desks and props | `lounge.js`, `tables.js`, `bag.js`, `piano.js` |
| Global illumination, materials, reflections and contact shadows | `light.js`, `finishes.js`, `motion.js`, `contact.js` |
| HDR metering, lens effects and dust | `meter.js`, `lens.js`, `motes.js` |

For a repeatable view, open [the stationary test mode](http://localhost:5174/?test). After `window.ready` becomes true, paste this into the browser console to check the screen wall. Coordinates are in meters and specify the eye position followed by a target.

```js
window.pose(-2.64, 1.56, -5.11, -4.60, 2.85, -10.12)
```

Use [full quality](http://localhost:5174/?test&full) to exercise the full mesh and material path even on software WebGL. Return to the root URL for normal controls.

### Automated play checks

Run `npm run verify` to check the packed geometry, routes, movement, controls, saved photos, yearbooks, graphics and a minute of Bombadil exploration. It builds the game and opens a private local server. Use `npm run test:geometry`, `npm run test:ui` or `npm run test:bombadil` for one part. Each browser run prints its evidence directory under `research/verify/`. See the [verification guide](.agents/skills/verify-mac-cafe/SKILL.md) for setup, replay and the feature map.

### Browser checks

The optional browser tools use Playwright Core. They accept a `CHROMIUM_PATH` environment variable, detect system Chromium on Linux or Google Chrome on macOS, and otherwise use a Playwright installation. On a computer without system Chromium, install it once with `npx playwright-core install chromium`. Use Chromium 140 or newer for exporting geometry and probes.

On macOS, captures and graphics checks prefer Playwright's full Chromium when installed. This lets Chrome use Metal on supported Macs. The headless shell can use CPU rendering and trigger the lower resolution limit. Reflection probes keep the default browser because the renderer affects the generated bytes. Set `CHROMIUM_PATH` to use a specific browser for comparisons.

If other projects replace your installed browsers during checks, share a separate cache across the Mac Café worktrees. Set `PLAYWRIGHT_BROWSERS_PATH` before installing and in every terminal that runs browser tools.

```sh
export PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/mac-cafe-playwright"
npx playwright-core install chromium
```

Run these from a second terminal at the project root while `npm run dev` is active.

```sh
npm run test:paths
npm run test:browser
npm run test:visits
npm run test:power
npm run capture -- -2.64,1.56,-5.11,-4.60,2.85,-10.12 7.4,1.49,6.18,10.4,1.33,10.95
```

The path test traces rays down to the rendered floor, compares them to the player’s height and footstep material, and checks access to the main destinations. It also checks that light panels clear the walls and that the packed and editable rooms agree on support heights and contact shadows. The browser suite tests jumping, landing, key repeat, focus, touch, sound, movement, pointer lock and reset. The capture command saves the opening view and both supplied poses in `research/`.

The visits test takes a photo from a seat, copies and downloads both image formats, reloads the album, checks a shared link in a fresh browser and tries blocked storage. It checks the yearbook table and its lighting, search, progress rings, page turns during loading, slow previews, high-resolution scans, retries and bookmarks across tabs. By default a local image stands in for UNT scans. Set `LIVE_UNT=1` to request the real scans or `OFFLINE=1` to check the portable file and the reader’s offline message. Use `OFFLINE=full` for the full-size build. The test intercepts sharing and clipboard calls so it never posts or overwrites your clipboard.

The display test checks both 4K scaling arrangements, a scale change at constant window size and the screen edges after a fractional resize. The power test checks frame limits, geometry, shader compilation, texture uploads, idle behavior and graphics recovery. Set `EXTENDED=1` for all four movement keys in the browser test. Set `OFFLINE=1` after `npm run portable` to run either test against the standalone HTML with networking disabled.

In a hardware-accelerated Chromium browser with WebGPU, run `npm run test:hdr`. It emulates the display capability and reads back the actual floating-point output. It checks that highlights exceed reference white, survive resizing and WebGL recovery, and fall back to standard output when HDR or WebGPU becomes unavailable. Checking physical brightness and color still requires an HDR display.

If the loading screen stays up, check the first console error. Room 190 loads `room190-gi.bin` and `room190-probe.bin`. The café loads `room.bin` and `probe.bin`, with `gi.bin` in place of the packed room in source mode. Serve the app from the site root to resolve absolute asset paths. A mesh mismatch generally means the geometry and baked files are from different revisions.

## Rebuilding the lighting

Rebuild the affected scene after moving furniture or changing geometry, material batches or baked lighting. Geometry order controls the lighting lookup, so moving a piece can require a fresh bake even when the vertex count stays the same.

On Apple silicon, use the Xcode Command Line Tools and install the native dependencies with `brew install embree libomp`. The bake script reads their Homebrew prefixes. You can also set `EMBREE_ROOT` and `LIBOMP_ROOT` to installations with `include/` and `lib/` directories.

On Debian 13 or Debian 13 on WSL, run `sudo apt-get install g++ libembree-dev python3-venv chromium`. Check for Embree **4** headers. Some older distributions package Embree 3 as `libembree-dev`.

Create the Python environment on either platform.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r tools/requirements.txt
```

For **Room 190**, run `npm run bake:dorm` with the environment active. The command starts a temporary local server and updates only `public/room190-gi.bin` and `public/room190-probe.bin` in the public directory. It defaults to 1,536 samples per vertex per pass. Use `npm run bake:dorm -- 3072` for the quality of the checked-in lighting. Then run `npm run dorm -- --check` to refresh the offline tour and models.

For **Mac Café**, start the dev server and run `npm run bake` with the environment active. This replaces `public/gi.bin`, `public/probe.bin` and `public/room.bin`. For a partial rebuild, run the individual commands you need.

```sh
node tools/export.mjs
bash tools/bake.sh 1536
node tools/corners.mjs
node tools/look.mjs probe
npm run pack
```

The exporter writes geometry and light panel positions, sizes and strengths to `tools/input.bin`. It saves material offsets in `tools/stats.json`. The solver uses 1,536 directions per vertex per pass and four OpenMP threads by default. Set `OMP_NUM_THREADS` to change the thread count. For quick previews, pass a smaller sample count to `bash tools/bake.sh` in the sequence above.

For repeated runs in the same checkout, use `BAKE_CACHE=1 npm run bake` or `BAKE_CACHE=1 bash tools/bake.sh 32` for a preview. The first run saves a local fingerprint. Later runs still compile the solver. They reuse `tools/gi.bin` only when its bytes, the exported scene, the decoded canopy mask, the solver binary, the arguments and the thread count match. The full command still exports the scene, checks corners, rebuilds the probe and packs the room.

With caching enabled, the solver also saves its progress after each of the first two passes. If the bake stops, repeat the same command in the same checkout. A matching checkpoint skips the completed passes. A successful solve removes the checkpoint. Allow up to 36 bytes per vertex in temporary disk space while the solver replaces the previous checkpoint.

Omit `BAKE_CACHE` to force a fresh solve. After changing native runtime libraries, remove `tools/gi.bin.sha256` and `tools/bake.checkpoint` before enabling reuse again. Run one bake at a time per checkout. To check reuse and invalidation in a temporary directory, run `python3 tools/test-bake.py` with the native dependencies and Python environment above.

The corner check looks for daylight leaking through ceiling joints. The last two steps filter the HDR room probe and pack geometry, landing heights, contact shadows and materials. After a topology change, run the tests and inspect the room. The test suite compares the source vertex count in the packed header with the length of the lighting file. Individual light samples can differ across compilers and GPUs.

After changing the opening view, run `W=1520 H=950 npm run capture` in a hardware-accelerated browser and refresh `public/welcome.jpg` from `research/view0.jpg`. This is the still shown while the scene loads.

### Texture inputs

The optional generators run from the project root in the same Python environment.

- `python3 tools/textures.py` regenerates the oak veneer, paint and carpet textures using the included oak source.
- `python3 tools/patina.py` regenerates canopy transmission, vinyl weave, wear and varnish maps. Rebuild the lighting after changing the canopy mask.
- `python3 tools/wear.py` generates the blue paint, lower column wrap and timber maps from the oak source, the existing weave and a fixed random seed. Run it after changing the weave.
- `tools/assets/` contains the original CC0 oak and laminate floor maps. The processed floor and exterior textures are included as assets. Their original one-off processing scripts are unavailable. The runtime and lighting tools read the processed assets directly.

To rebuild only the textures you edited, pass their names from [textureSizes.js](src/textureSizes.js) relative to `public/`. For example, run `npm run textures:compact -- oak.jpg outside/lawn.jpg`. Run `npm run textures:compact` without names to rebuild all compact textures. Both commands require `cwebp`. Version 1.6.0 generated the checked-in files.

For changes to material parameters, UVs or canvas artwork, rebuild the probe and run `npm run pack` with the dev server active.

## Scale and modeling

The lounge uses the green modular seating from STEMpede and the newer ceiling and display wall from the fall 2026 newsletter. The modeled ceiling is 3.66 m high, the writing surfaces are 0.75 m high and the camera stands 1.56 m above the floor. Two 13.5 cm risers lead up to the stage. The [floor module](src/floor.js) defines both the visible step edges and the heights used for walking and landing.

The three entrance leaves span the short wall by the stairs. The single door is on the adjoining wall. At the opposite end of the aisle the amateur radio wall projects about 76 cm beyond the AV door. The projection is an estimate from oblique views. The hall view shows the other side of the entrance. The playable area ends at the doors. Room photos do not establish the exact depth of the hall, the ice machine model, the wording of its labels or the arrangement of equipment behind the AV shutter.

The JavaScript generators build the interior in meters. The meshes include shaped and piped cushions, curved chair backs, separate slats, wall mouldings, sash lifts and glazing stops, beaded shade pulls, stage lighting, ceiling fixtures and piano keys. A few desks have study materials. The mesh batches group parts by material after placement so the room can be drawn with fewer state changes.

## Rendering and lighting

The split between offline lighting and moving-camera effects follows the approach discussed in [Building Afterlight with Astra](https://developers.openai.com/blog/building-afterlight-with-astra).

- **Bounced light** comes from an Embree 4 bake with 1,536 diffuse directions per vertex per pass. It combines sky visibility, light from sunlit surfaces and ceiling panels, followed by two more passes of color transfer. The exporter stores the result in `gi.bin`.
- **Sunlight** uses a fixed late-afternoon direction and a filtered depth map. The bake, direct sun and six shafts of haze use the same canopy mask. A single mesh adds contact shadows tied to the furniture, bags and small props.
- **Reflections** use separate mirrored views for the aisle and the raised wood floor. Each visible surface updates with the camera. The room probe stores prefiltered radiance for different roughnesses. Wood varnish picks up nearby window shapes, and the fabric sheen depends on the viewing angle.
- **Geometry** uses one index stream per material batch. The first frame submits the whole room to prepare textures and shaders for turning. Later frames skip batches outside the view. The browser keeps the packed bytes for recovery and releases decoded vertex arrays after GPU upload. The independent 2 cm support grid records the tops of reachable objects and overhead clearance.
- **HDR** lighting is metered in linear space. On displays reporting high dynamic range, compatible browsers present floating-point highlights through a WebGPU canvas with [extended tone mapping](https://developer.mozilla.org/en-US/docs/Web/API/GPUCanvasContext/configure). Standard displays use the WebGL tone-mapped output. The renderer also falls back to it if HDR presentation becomes unavailable.

## Reference photographs

- The [2025 tour at 1:32](https://www.youtube.com/watch?v=pph66VwiIQk&t=92s) shows the three doors from the hall. The [stage view at 2:46](https://www.youtube.com/watch?v=pph66VwiIQk&t=166s) shows the change in floor height and the column bases.
- The [2023 tour at 0:49](https://www.youtube.com/watch?v=t50fAzzJWYM&t=49s) shows the ice machine, hoses and mat. [Three seconds later](https://www.youtube.com/watch?v=t50fAzzJWYM&t=52s) the AV and amateur radio doors, chair carts and extinguisher come into view. A [Medical Society photo](https://tamsmedicalsociety.org/assets/images/atc-2026-03.jpg) shows the upper cabinet.
- The [Dinner with Doctors album](https://photos.app.goo.gl/mSACZC56nPwMvz47A) shows the inside faces of the entrance, the trim, alarm, covered AV opening and speaker wiring. Event decorations and seating vary.
- The [UNT tour at 2:06](https://www.youtube.com/watch?v=Njnt9HC3zho&t=126s) shows paired green chairs in front of the short divider at the back of the stage. The [summer 2026 panorama, page 5](https://tams.unt.edu/alumni/slice_of_pie/summer_2026_newsletter.pdf#page=5) shows the divider, the steps and the long, low housing beneath the windows.
- The [fall 2026 newsletter, page 6](https://tams.unt.edu/alumni/slice_of_pie/fall_2026_newsletter.pdf#page=6) shows the glass exit, twin displays, slim speakers and ceiling fixtures. The piano photo on that page shows the wooden lectern and the cable tray above the roller shades.
- The [October 2025 newsletter](https://tams.unt.edu/alumni/slice_of_pie/oct_2025_newsletter_2.pdf) shows the sofas, tables and carpet during STEMpede. The [December 2025 reunion photograph](https://tams.unt.edu/alumni/slice_of_pie/dec_2025_newsletter.pdf) guided the redrawn seal on the whiteboard.
- [UNT Housing](https://housing.unt.edu/residence-halls/mcconnell-hall.html) describes the multipurpose room and stage. The [TAMS handbook](https://tams.unt.edu/studentlife/forms/handbook.pdf) describes Mac Café as a student study space.

## Assets

The reference photographs are linked for comparison. All room geometry is modeled for this project. The oak and floor textures derive from Poly Haven's CC0 [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) and [Laminate Floor](https://polyhaven.com/a/laminate_floor). Additional CC0 asset credits and exterior references are in [public/outside/SOURCES.md](public/outside/SOURCES.md). [Instrument Sans](public/font/instrumentsans.txt) and [Caveat](public/font/caveat.txt) are bundled under the SIL Open Font License. Three.js and meshoptimizer licenses are in public.
