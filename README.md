# Mac Café • McConnell Hall, UNT

Choose a starting point in [McConnell Hall](https://mac-cafe.vercel.app/). The camera turns slowly across Mac Café while you choose. Enable reduced motion on your device for a still view. Select **Places** to choose another location or press **Esc** in the picker to return to your previous spot.

[Mac Café](https://mac-cafe.vercel.app/#cafe) · [Lobby](https://mac-cafe.vercel.app/#hall) · [Smitty](https://mac-cafe.vercel.app/#smitty) · [Mail Alcove](https://mac-cafe.vercel.app/#mail) · [Foyer](https://mac-cafe.vercel.app/#foyer) · [TAMS yearbooks](https://mac-cafe.vercel.app/yearbooks) · [Interior guide and reference footage](docs/McConnell.md)

This independent Three.js reconstruction combines [campus tours and event photos](#reference-photographs). The furniture placement, room dimensions, sunlight and view outside are estimates. The grounds remain provisional.

[Run locally](#run-locally) · [Controls](#controls) · [Photos](#photos) · [Yearbooks](#tams-yearbooks) · [Views of the room](#views-of-the-room) · [Rebuild lighting](#rebuilding-the-lighting)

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

Open [localhost:5174](http://localhost:5174/) and choose a room. Keep that terminal running. Click in the room, use WASD to walk and press Space to jump. Refresh after editing a module. Hot reload is off to avoid interrupting lighting exports.

When agents work in parallel, give each worktree its own dev server and port. Run `export MAC_CAFE_PORT=5293` in both terminals for that worktree before starting Vite and the tools. Use the address Vite prints. Vite stops if the port is busy.

Reuse the checked-in lighting for changes to controls or menus. For [lighting changes](#rebuilding-the-lighting), run one bake per revision. With six or more CPU cores, the solver leaves two free. Use `OMP_NUM_THREADS=2 npm run bake` to limit it to two OpenMP threads on a busy machine.

![Browser walkthrough of the lounge](docs/Walkthrough.jpg)

See [dorm development](docs/Dorm-development.md) for the local preview, furniture exports and lighting.

## Build and share

| Command | Result |
| --- | --- |
| `npm run build` | Builds the static files in `dist/`. Serve this directory at the site root and map `/yearbooks` to `/yearbooks.html`. |
| `npm run portable` | Builds a self-contained `release/Mac-Cafe.html` with code, textures, fonts and lighting embedded. Open this file directly or copy it to another computer. |
| `npm run portable -- --full` | Builds `release/Mac-Cafe-Full.html` for inspecting the original meshes and unscaled texture sources offline. |
| `npm test` | Checks collisions, floor heights, baked file sizes and the yearbook index. |
| [Build the indoor guide](#build-the-indoor-guide) | Packages the portable walkthrough with 30 linked 4K views in `release/McConnell-Interiors.zip`. |

The development `src/index.html` needs Vite. Use the portable build to open the walkthrough from disk. Generated folders are ignored by Git. Pushing changes to this repository does not redeploy the separate ChatGPT Site.

## Deploy on Vercel

Use the repository root as the Vercel project root. [vercel.json](vercel.json) defines two public services.

- `app` serves the walkthrough at `/` and the standalone reader at `/yearbooks`. Both use the same yearbook code.
- `scene` serves the files in `public/` at their existing paths, including `/room.bin`, `/covers/`, `/compact/` and `/font/`.

The Vercel build splits `public/room.bin` into individually compressed, content-hashed files under `/assets/` on `app`. After a disconnect, the browser can reuse complete files on reload. Serve these `.dat` files as binary data and keep the contents intact. The browser verifies and decompresses each part. Local builds still load `/room.bin` and portable builds still embed the room.

Neither service needs a binding. The Python scripts generate assets offline.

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
| Sliders at the top right | Choose Power saver, Balanced or High detail |
| H | Hide or show the camera overlay |
| F | Toggle fullscreen if supported |
| Touch | Steer with the left thumbstick, drag to look and tap the up arrow on the right to jump. The view stops turning when your finger stops. |

The system’s reduced-motion setting turns off walking sway, leaf motion, the opening fade, shutter flash and page turns. Press Space near an object and steer over its top. The jump adjusts for nearby height and the camera ducks under low ceilings. You can land on seats, desk tops, props, the piano and the ice machine. Step off to drop back down. Reset cancels a jump. Walls and posts stay solid. The courtyard door opens as you approach. The equipment is decorative.

## Photos

After 30 seconds of exploring, a hint points out the camera. The timer pauses while a dialog or another notice is visible. Press **C** or tap the camera anytime. The photo develops on screen and slips into the album beside the camera. Tap a print to add a caption and class year, revisit the spot or remove the photo.

- Choose **Print** for a framed photo or **Post on social media** for a 1080 × 1920 image with a question for friends.
- **Copy image** puts the selected photo on the clipboard as a PNG. If your browser blocks it, use **Save image** to download a JPEG. On devices that support sharing files, **Share** opens the system share sheet. The available apps depend on your device.
- **Copy link to spot** carries just the seat or coordinates and viewing angles in the URL fragment. A friend opening it gets that view. Send the image separately if you want them to see your print or caption. Open the hosted walkthrough to share links. A portable file path only works on your computer.
- The album uses IndexedDB in this browser on this site. Photos and captions stay local. A different device, browser or site has its own album. Clearing site data, storage pressure or ending a private session can erase photos. If storage is blocked or full, the album warns you. Save any image you want to keep.

## TAMS yearbooks

Send classmates [the class picker](https://mac-cafe.vercel.app/yearbooks). It opens directly, even on devices without WebGL. To test it locally, open [localhost:5174/yearbooks](http://localhost:5174/yearbooks).

In Mac Café, look for the **Check out your yearbook!!** sign and the table of books along the wood aisle near the stage. Click the sign or books, or press **B** anywhere. Choose a class, turn pages with the arrows or swipe, and zoom to read. **Contents** searches section headings, printed pages and scan numbers. Try `Mac Cafe`, `page 48` or `scan 52` in the 1993 book. For names or events, follow the full-text search link to UNT. Scan numbers count covers and inserts, so they can differ from printed page numbers.

Use **Bookmark** to save a scan in this browser. **Copy page link** gives a friend a direct link to the same scan, such as [Mac Café in 1993](https://mac-cafe.vercel.app/yearbooks#book=1993.52). In the reader, **C** opens Contents and **B** toggles a bookmark. Press **Esc** to return to the class picker on the standalone page or to the room in the walkthrough.

The [UNT Digital Library’s TAMS collection](https://digital.library.unt.edu/explore/collections/TXAMS/) includes 32 yearbooks from 1993 through 2020 and 2022 through 2025. The classes of 2021 and 2026 have blank covers labeled **Junior pages only**. They open the junior sections of the 2020 and 2025 books. We found no standalone books for 1990–1992, 2021 or 2026 in this collection.

The [32 cover photos](public/covers/SOURCES.md) come from each book’s first scan. The table, class picker and cover pages use local copies. The portable editions include these photos, the class list and all 549 section links.

A loading ring appears while the reader fetches inside pages from UNT. On a high-resolution display it also requests the full scan so you can start reading as soon as either image arrives. Zooming requests full detail. When the connection allows, it loads one spread ahead. If a preview is still pending after seven seconds and no full scan was requested, the reader tries a second source while the first request continues. If both fail, choose **Try again** or follow the link to UNT.

Each scan links to the original and UNT’s [terms of use](https://digital.library.unt.edu/ark:/67531/metadc2476437/citation/).

After changing `src/editions.js`, run `node tools/yearbook-scans.mjs` to refresh page numbers, credits and spread layouts from UNT’s IIIF manifests.

### Check for exact copies

In the [2013 yearbook](https://mac-cafe.vercel.app/yearbooks#book=2013.32), scans 32 and 33 show printed pages 22 and 23 separately. Scan 34 shows both pages together. The files differ, so the reader keeps all three.

Run `node tools/yearbook-duplicates.mjs --year 2013 --download` to check one book. Omit `--year 2013` to check all books. The first full run takes several hours. It uses local covers and saves the other full-size JPEGs in `yearbook-scans/` under Git’s common directory, shared by all worktrees of this clone. Outside Git it uses `research/yearbook-scans/`. Append a directory to use an existing cache.

Only one downloader can use a cache at a time. Repeat the command to resume an interrupted download. If a crash leaves `download.lock` behind, check that the process ID inside has stopped before removing the lock. Omit `--download` to recheck the cache offline.

Each reported pair lists the original scan number first. The checker compares file bytes within each book. Only an exact byte match triggers the pixel check in Chromium. The dimensions must match and the sum of absolute differences across every pixel channel must be zero.

### Then and now (idea)

Start with [page 48 of the 1993 yearbook](https://digital.library.unt.edu/ark:/67531/metadc179651/m1/52/). Two students are sitting in Mac Café. A future **Stand here** button could take you to the closest matching angle in the walkthrough. Take your own photo and send a classmate the spot with the question “What changed?” The original scan stays at UNT.

## Display quality

On touch-first devices the walkthrough prepares the entire building and the views through the windows before you can turn. A first visit on a slow connection can take longer to open. On desktop, the starting room opens while the other areas load.

The walkthrough starts in **Balanced** on touch-first devices and **High detail** on other devices. Before the scene opens, it times the first frames and picks a lighter mode if they run late. A saved or linked choice always wins. Each mode keeps the same shapes and drawing resolution throughout a turn, jump and stop. The browser saves menu selections when local storage is available. On a laptop, [open directly in Power saver](https://mac-cafe.vercel.app/?quality=saver) to limit work from the first frame. The link leaves your saved choice intact.

| Mode | Pixel budget | Frame limit | Use it for |
| --- | ---: | ---: | --- |
| Power saver | 1.92 MP | 30 fps | Lower laptop load. Skips multisampling, light shafts and the two floor mirrors. |
| Balanced | 3840 × 2160 | 60 fps | Desktop viewing at the display’s physical resolution up to 4K, with two samples per pixel where available. |
| High detail | 3840 × 2160 | 60 fps | Four samples where available. Supersamples lower-density displays when the budget allows. |

These are limits. The window size, display density, graphics driver and available GPU time determine the result. The menu shows the actual width and height. On touch-first devices, Balanced draws the room once per frame at up to 1.28 MP. Power saver lowers the limit to 0.68 MP. Both cap the rendering scale at 2× and skip multisampling, light shafts and live reflections. Choose High detail to restore those effects and the 4K limit.

On other devices reporting 4 GB of memory or less, Power saver allows 1.28 MP and Balanced allows 3.2 MP. In the packed walkthrough, detected software rendering limits every mode to 0.68 MP and 24 fps.

All modes stop drawing when the camera rests or the tab is hidden. The renderer releases temporary image buffers after 1.25 seconds at rest. For the original café’s rendering costs, see [browser measurements](docs/Performance.md).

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

The browser console prints the vertex, triangle and material batch counts. Open [the source scene](http://localhost:5174/?full) to check the room generators before repacking. Rebuild lighting after any geometry change.

| Area | Source files under `src/` |
| --- | --- |
| Scene setup, render loop, resolution and HDR output | `main.js`, `quality.js`, `display.js` |
| Packed meshes, scene generators and textures | `room.js`, `interior.js`, `kit.js`, `textureSizes.js` |
| Controls, player height, movement and collision | `walk.js`, `floor.js`, `support.js` |
| Café walls, trim and ceiling | `hall.js`, `millwork.js`, `ceiling.js` |
| Lobby, main stairwell, mail alcove and entrance | `lobby.js`, `mainStairs.js`, `lobbyMail.js`, `lobbyEntry.js`, `lobbyFixtures.js` |
| Front desk and supplies | `lobbyDesk.js`, `lobbyPost.js` |
| Smitty, games, seating and vending machines | `smitty.js`, `smittyGames.js`, `smittySeats.js`, `smittyMachines.js`, `drinks.js` |
| Views through the windows | `outside.js`, `campus.js`, `facade.js`, `landscape.js` |
| Sign that closes the hall | `closure.js` |
| Aisle, entrance, AV room and dispenser | `aisle.js`, `booth.js`, `ice.js`, `fixtures.js` |
| Seats, view links and yearbook table | `furniture.js`, `places.js`, `views.js`, `bookTable.js`, `visits.js` |
| Photo storage, prints and yearbook reader | `film.js`, `prints.js`, `album.js`, `editions.js`, `yearbookPages.js`, `yearbookReader.js`, `shelf.js`, `links.js` |
| Seating, desks and props | `lounge.js`, `tables.js`, `bag.js`, `piano.js` |
| Global illumination, materials, reflections and contact shadows | `light.js`, `finishes.js`, `probes.js`, `motion.js`, `contact.js` |
| HDR metering, lens effects and dust | `meter.js`, `lens.js`, `motes.js` |

For a repeatable view, open [the stationary test mode](http://localhost:5174/?test). After `window.ready` becomes true, paste this into the browser console to check the screen wall. Coordinates are in meters and specify the eye position followed by a target.

```js
window.pose(-2.64, 1.56, -5.11, -4.60, 2.85, -10.12)
```

Use [full quality](http://localhost:5174/?test&full) to exercise the full mesh and material path even on software WebGL. Return to the root URL for normal controls.

### Automated play checks

Run `npm run verify` to check the packed geometry, routes, movement, controls, saved photos, yearbooks, graphics and Bombadil exploration of the café and the standalone yearbook reader. It builds the game and opens a private local server. Independent checks run up to three at a time, depending on CPU and memory. Use `VERIFY_JOBS=1 npm run verify` to run them serially. Use `npm run test:geometry`, `npm run test:ui` or `npm run test:bombadil` for one part. Run `npm run verify -- shelf` to explore just the reader with local scan fixtures. Each browser run prints its evidence directory under `research/verify/`. See the [verification guide](.agents/skills/verify-mac-cafe/SKILL.md) for setup, replay and the feature map.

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
npm run test:hall
npm run test:browser
npm run test:visits
npm run test:power
npm run capture -- -2.64,1.56,-5.11,-4.60,2.85,-10.12 7.4,1.49,6.18,10.4,1.33,10.95
```

The path test traces rays down to the rendered floor, compares them to the player’s height, and checks access to the main destinations. It also checks that light panels clear the walls and that the packed and editable rooms agree on support heights and contact shadows. The browser suite tests jumping, landing, key repeat, focus, touch, movement, pointer lock and reset. The capture command saves the opening view and both supplied poses in `research/`.

The walkthrough opens all five public zones. To temporarily close the hall, list only `'cafe'` in `openZones` in `src/floor.js`. In that configuration, `npm run test:hall` checks the doorway sign and verifies that walking, jumping, touch and saved links keep visitors in the café.

The hall check walks through the café door, mail alcove, foyer, vestibule and Smitty. It opens standing and seated views, checks touch controls, rejects links into closed areas and compares reception brightness before and after a visit to the vestibule. It samples the café ceiling for mottling, compares the restroom doors with the plaster beside them, and checks the door glass and Smitty shades for glare. Set `UHD=1` on hardware WebGL to require 3840 × 2160 draws while walking. Set `SHOTS=research/hall` to save images. Set `OFFLINE=1` to test the portable file or `OFFLINE=1 FULL=1` for the full edition.

The visits test takes a photo from a seat, copies and downloads both image formats, reloads the album, checks a shared link in a fresh browser and tries blocked storage. It checks the yearbook table and its lighting, search, progress rings, page turns during loading, slow previews, high-resolution scans, retries and bookmarks across tabs. The test also opens the standalone reader without any scene downloads and checks that the covers work with UNT blocked. By default a local image stands in for inside pages. Set `LIVE_UNT=1` to request the real scans or `OFFLINE=1` to check the portable file and the reader’s offline message. Use `OFFLINE=full` for the full-size build. The test intercepts sharing and clipboard calls so it never posts or overwrites your clipboard.

The UI test checks saved quality settings across visits. The display test checks a Power saver link, both 4K scaling arrangements, a scale change at constant window size and the screen edges after a fractional resize. The power test checks the High detail default, frame limits, geometry, shader compilation, texture uploads, idle behavior and graphics recovery. Set `EXTENDED=1` for all four movement keys in the browser test. Set `OFFLINE=1` after `npm run portable` to run either test against the standalone HTML with networking disabled.

In a hardware-accelerated Chromium browser with WebGPU, run `npm run test:hdr`. It emulates the display capability and reads back the actual floating-point output. It checks High detail and Balanced output sizes, highlights above reference white, resizing, WebGL recovery and fallback to standard output if HDR or WebGPU becomes unavailable. Checking physical brightness and color still requires an HDR display.

If the loading screen stays up, check the first console error. The café loads `room.bin` and `probe.bin`, with `gi.bin` in place of the packed room in source mode. Serve the app from the site root to resolve absolute asset paths. A mesh mismatch generally means the geometry and baked files are from different revisions.

### Build the indoor guide

Use hardware WebGL, the running dev server and the [lighting tools](#rebuilding-the-lighting) Python environment.

```sh
npm run portable
UHD=1 SHOTS=release/views npm run test:hall
python3 tools/guide.py
node tools/check-guide.mjs
```

Extract `release/McConnell-Interiors.zip` and open `views/index.html`. Choose a view in the strip or use the arrow keys. **Walk from here** opens the portable walkthrough at that spot. The rendered views, thumbnails and walkthrough work offline. Yearbook scans need an internet connection.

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

For **Mac Café**, start the dev server and run `npm run bake` with the environment active. This replaces `public/gi.bin`, `public/probe.bin` and `public/room.bin`. For a partial rebuild, run the individual commands you need.

```sh
node tools/export.mjs
bash tools/bake.sh 1536
node tools/corners.mjs
node tools/look.mjs probe
npm run pack
```

The exporter writes geometry and light panel positions, sizes and strengths to `tools/input.bin`. It saves material offsets in `tools/stats.json`. The solver uses 1,536 directions per vertex per pass. By default it runs one OpenMP thread per CPU core minus two, with a minimum of four. Set `OMP_NUM_THREADS` to change the thread count. The lighting is byte-identical at any thread count. For quick previews, pass a smaller sample count to `bash tools/bake.sh` in the sequence above. Use the full 1,536 directions for release images. Quick previews show visible noise across the painted ceiling.

For repeated runs in the same checkout, use `BAKE_CACHE=1 npm run bake` or `BAKE_CACHE=1 bash tools/bake.sh 32` for a preview. The first run saves a local fingerprint. Later runs still compile the solver. They reuse `tools/gi.bin` only when its bytes, the exported scene, the decoded canopy mask, the solver binary and the arguments match. The full command still exports the scene, checks corners, rebuilds the probe and packs the room.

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

The main stair door stays closed beside the front desk. Across the hall, the mail alcove occupies one bay. Two restroom doors flank a recessed display opposite reception. In the cross hall, a ramp rises on the Smitty side and three shallow steps rise on the other side. Both residential entrances stay closed. See the [reference notes](docs/McConnell.md#photographs-footage-and-estimates) for which parts of the layout were inferred.

The three café doors span the end of the aisle and the middle one stands open. At the opposite end, the amateur radio wall projects about 76 cm beyond the AV door. The projection, ice machine, labels and equipment behind the AV shutter are estimates from oblique views.

The JavaScript generators build the interior in meters. The meshes include shaped and piped cushions, curved chair backs, separate slats, wall mouldings, sash lifts and glazing stops, beaded shade pulls, stage lighting, ceiling fixtures and piano keys. A few desks have study materials. The mesh batches group parts by material after placement so the room can be drawn with fewer state changes.

## Rendering and lighting

The split between offline lighting and moving-camera effects follows the approach discussed in [Building Afterlight with Astra](https://developers.openai.com/blog/building-afterlight-with-astra).

- **Bounced light** comes from an Embree 4 bake with 1,536 diffuse directions per vertex per pass. It combines sky visibility, light from sunlit surfaces and ceiling panels, followed by two more passes of color transfer. The exporter stores the result in `gi.bin`. Indoor rays sample sky through the openings without hitting the provisional outdoor geometry. The woven shades block the covered portion of each window. The entrance glass transmits the view and reflects the room.
- **Sunlight** uses a fixed late-afternoon direction and a filtered depth map. The bake, direct sun and six shafts of haze use the same canopy mask. A single mesh adds contact shadows tied to the furniture, bags and small props.
- **Reflections** use mirrored views for the wood floors, stage and lobby display. Local reflection maps capture the café, mail alcove, display cabinet, counter, lobby, foyer and Smitty at different roughness levels. Wood varnish picks up nearby windows, and fabric sheen depends on the viewing angle.
- **Geometry** uses one index stream per material batch. The first frame submits the whole room to prepare textures and shaders for turning. Later frames skip batches outside the view. The browser keeps the packed bytes for recovery and releases decoded vertex arrays after GPU upload. The independent 2 cm support grid records the tops of reachable objects and overhead clearance.
- **HDR** lighting is metered in linear space. On displays reporting high dynamic range, compatible browsers present floating-point highlights through a WebGPU canvas with [extended tone mapping](https://developer.mozilla.org/en-US/docs/Web/API/GPUCanvasContext/configure). Standard displays use the WebGL tone-mapped output. The renderer also falls back to it if HDR presentation becomes unavailable.

## Reference photographs

The [interior guide](docs/McConnell.md#photographs-footage-and-estimates) pairs the hall and Smitty with photographs and time-stamped tour footage. The framed map uses [Natural Earth country boundaries](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/).

- The [2025 tour at 1:32](https://www.youtube.com/watch?v=pph66VwiIQk&t=92s) shows the three doors from the hall. The [stage view at 2:46](https://www.youtube.com/watch?v=pph66VwiIQk&t=166s) shows the change in floor height and the column bases.
- The [2023 tour at 0:49](https://www.youtube.com/watch?v=t50fAzzJWYM&t=49s) shows the ice machine, hoses and mat. [Three seconds later](https://www.youtube.com/watch?v=t50fAzzJWYM&t=52s) the AV and amateur radio doors, chair carts and extinguisher come into view. A [Medical Society photo](https://tamsmedicalsociety.org/assets/images/atc-2026-03.jpg) shows the upper cabinet.
- The [Dinner with Doctors album](https://photos.app.goo.gl/mSACZC56nPwMvz47A) shows the inside faces of the entrance, the trim, alarm, covered AV opening and speaker wiring. Event decorations and seating vary.
- The [UNT tour at 2:06](https://www.youtube.com/watch?v=Njnt9HC3zho&t=126s) shows paired green chairs in front of the short divider at the back of the stage. The [summer 2026 panorama, page 5](https://tams.unt.edu/alumni/slice_of_pie/summer_2026_newsletter.pdf#page=5) shows the divider, the steps and the long, low housing beneath the windows.
- The [fall 2026 newsletter, page 6](https://tams.unt.edu/alumni/slice_of_pie/fall_2026_newsletter.pdf#page=6) shows the glass exit, twin displays, slim speakers and ceiling fixtures. The piano photo on that page shows the wooden lectern and the cable tray above the roller shades.
- The [October 2025 newsletter](https://tams.unt.edu/alumni/slice_of_pie/oct_2025_newsletter_2.pdf) shows the sofas, tables and carpet during STEMpede. The [December 2025 reunion photograph](https://tams.unt.edu/alumni/slice_of_pie/dec_2025_newsletter.pdf) guided the redrawn seal on the whiteboard.
- [UNT Housing](https://housing.unt.edu/residence-halls/mcconnell-hall.html) describes the multipurpose room and stage. The [TAMS handbook](https://tams.unt.edu/studentlife/forms/handbook.pdf) describes Mac Café as a student study space.

## Assets

The reference photographs are linked for comparison. All room geometry is modeled for this project. The oak and floor textures derive from Poly Haven's CC0 [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) and [Laminate Floor](https://polyhaven.com/a/laminate_floor). Additional CC0 asset credits and exterior references are in [public/outside/SOURCES.md](public/outside/SOURCES.md). [Instrument Sans](public/font/instrumentsans.txt), [Rethink Sans](public/font/rethinksans.txt) and [Caveat](public/font/caveat.txt) are bundled under the SIL Open Font License. Three.js and meshoptimizer licenses are in public.
