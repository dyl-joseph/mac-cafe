# Mac Café • McConnell Hall, UNT

This Three.js walkthrough reconstructs the TAMS student lounge from published photographs. The room is empty so you can explore the furniture, stage, upright piano, window tables and raised side area on foot. It is an independent visualization. The floor plan, dimensions, sun direction, exterior view and smaller study props are estimates. The photos establish the 2025 appearance. I could not confirm a renovation date.

## Walkthrough

Open the standalone `Mac-Cafe.html` in a current WebGL 2 browser, or serve the production build over HTTP. For the smoothest results, use hardware acceleration. Allow a few seconds for shaders and textures to load. On software WebGL, detail drops during movement and returns once you stop.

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

## Build

Use Node.js 22 or newer. All runtime assets are included.

```sh
npm ci
npm run dev -- --port 5174 --strictPort
```

Run `npm test` to check motion constraints and lighting data. Run `npm run build` to produce the static site in `dist`, which should be served from the site root. Run `npm run portable` to additionally produce `release/Mac-Cafe.html` with scripts, fonts, textures and lighting inlined. No server is required for that file.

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

## Rebuilding generated data

The lighting files in `public` are ready to use. After a geometry change, keep the development server running on port 5174 and run the following commands from a second terminal. These optional tools use Linux, Chromium at `/usr/bin/chromium`, Python 3 with Pillow, g++, OpenMP and the Embree 4 development package with libembree4.so.4. To change the leaf mask or finish maps, run `python3 tools/patina.py` with NumPy and Pillow before baking.

```sh
node tools/export.mjs
bash tools/bake.sh 192
node tools/corners.mjs
node tools/lod.mjs
node tools/look.mjs probe
FULL=1 W=1520 H=950 node tools/look.mjs
```

The corner check looks for leaked daylight along wall and ceiling joints. It reads the exported room geometry and the matching lighting file. Refresh `public/welcome.jpg` from `research/view0.jpg` after changing the start view. Update the expected vertex count in `tools/test.mjs` if the topology changes. Run `node tools/path.mjs` with the dev server active to check the first few steps and paths to the piano, raised gallery, window tables and both ends of the room. Run `node tools/check.mjs` for browser interaction checks, or `OFFLINE=1 node tools/check.mjs` after building the portable file. Screenshots go to `research/`.

## Reference photographs

- [TAMS, October 2025 newsletter, pp. 3–4](https://tams.unt.edu/alumni/slice_of_pie/oct_2025_newsletter_2.pdf) identifies Mac Café at STEMpede. The photograph guided the sofa fabric, grouping, carpet, wood perimeter, window treatments, ceiling fans, chairs and stage equipment.
- [Dinner with Doctors, linked from the October newsletter](https://photos.app.goo.gl/mSACZC56nPwMvz47A) shows the side steps, railing, speakers, blinds, glass doors, screen and serving area. The dinner layout differs from the everyday seating.
- [TAMS, December 2025 newsletter](https://tams.unt.edu/alumni/slice_of_pie/dec_2025_newsletter.pdf) shows the framed seal and star at the stage end in a class reunion photograph. The board was redrawn for this scene.
- [UNT Housing, McConnell Hall](https://housing.unt.edu/residence-halls/mcconnell-hall.html) describes the multipurpose room and stage. The [TAMS handbook](https://tams.unt.edu/studentlife/forms/handbook.pdf) describes Mac Café as a student study space.

## Assets

The reference photographs are linked for comparison. All room geometry is modeled for this project. The oak and floor textures derive from Poly Haven's CC0 [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) and [Laminate Floor](https://polyhaven.com/a/laminate_floor). Additional CC0 asset credits and exterior references are in [public/outside/SOURCES.md](public/outside/SOURCES.md). DM Sans and Source Serif 4 are provided under the SIL Open Font License in public/font. Three.js and meshoptimizer licenses are in public.
