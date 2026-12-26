# Dorm development

Run `npm run dev` and open [Room 190 locally](http://localhost:5174/?room=190). The public site and both portable café builds omit this room. The first view faces the window. Turn around for the vanity and private bath. Use the [same controls](../README.md#controls) in both rooms. The hall door and cabinets stay closed.

![The two lofts, desks and chairs from the entry to Room 190](Room-190.jpg)

The [TAMS room lookup](https://tams.unt.edu/studentlife/mcconnell-hall/room_info_new.html) assigns 190 to [plan C1](https://tams.unt.edu/sites/default/files/studentlife/rooms/c1.gif). The bedroom measures 10′9″ × 13′11″. The plan labels a 5′5″ square bath, a 2′2″ × 5′9″ sink counter and two 4′8″ closets flanking a 3′11″ drawer bay.

The [TAMS loft guide](https://tams.unt.edu/studentlife/mcconnell-hall/beds.html) gives a 37½″ frame width and an approximately 80″ mattress length. Both lofts use the 58″ clearance in the guide’s high-bed example. The [TAMS loft tour](https://www.youtube.com/watch?v=wuUguXNL3NE) and [TAMS Cribs](https://www.youtube.com/watch?v=fLNmWJ-Hyps) informed the furniture and finishes. This is one possible layout. The model treats the 44″ × 6″ window label as the opening width and recess depth. Estimates include the 8′6″ ceiling, the 7′8″ window head, the 34″ passage, the closet inset, the bathroom fixture positions and most furniture sizes. The extra 30″ × 19″ table, decoration and view outside are illustrative.

## Reuse the dorm furniture

Run `npm run dorm` with [Chromium available](../README.md#browser-checks) to export the tour and models to `release/`. The command starts a temporary local server, loads the exported models, checks their dimensions and closes the server. Use `npm run dorm -- --check` to also walk the room’s routes, visit both scenes and test movement and reset offline.

| File | Contents |
| --- | --- |
| `Room-190.html` | Self-contained walkthrough. Open the file directly in a WebGL 2 browser. |
| `Room-190.glb` | Furnished room with an entry camera. Hide the bedroom and entry ceiling groups for an overhead view. |
| `Dorm-Furniture.glb` | Separate desk, chair, dresser and worktable groups, plus beds at 18½″, 35″ and 58″. The middle height is an example. |
| `furniture/*.glb` | Seven individual models with their origins on the floor. Each bed has a separate steel frame and mattress. |

One scene unit is one meter. The Y axis points up. The bedroom starts at the left corner by the entry and extends toward the window along negative Z.

The [bed builder](../src/dorm/bed.js) measures clearance from the floor to the bottom rail. Call `bed()` for a bare mattress or `bed(58 * inch, 0x96af9a, { linens: true })` for the dressed window loft. The [other furniture](../src/dorm/furniture.js), [C1 dimensions](../src/dorm/plan.js) and [placements](../src/dorm/room190.js) are independent. Move the desk and dresser before lowering a loft, then [rebuild the room lighting](../README.md#rebuilding-the-lighting).

The walkthrough shares the café’s sun color, elevation, sky and exposure. The 80° turn of the courtyard and sun is an artistic choice that brings light across the desks. The room uses three passes of bounced light and separate reflections for the bedroom and entry.

The GLBs include textured materials and normal maps for surface detail. Use your viewer’s lights for these files. Open the HTML walkthrough for the golden-hour light, moving foliage, live mirror and surface wear.

## Rebuild the lighting

Set up the [lighting tools](../README.md#rebuilding-the-lighting) and run `npm run bake:dorm`. The command starts a temporary local server and updates only `src/dorm/gi.bin` and `src/dorm/probe.bin`. It defaults to 1,536 samples per vertex per pass. Use `npm run bake:dorm -- 3072` for the quality of the checked-in lighting. Then run `npm run dorm -- --check` to refresh the offline tour and models.
