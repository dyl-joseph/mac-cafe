# Walk, jump and explore

Players can move through the café, climb objects and return to the floor without falling through scenery.

## Sub-features

- `walk` covers ordinary movement and sprinting.
- `land` covers jumps, steps, clearance and falls.
- `routes` checks access around solid objects.

## How to get to it (user POV)

Use WASD with Shift to sprint. Press Space or use Jump on the right. On touch screens, steer with the left thumbstick and jump with a second finger.

## Driving it with Playwright

Use the checked-in scene and matching lighting.

- Run `npm run verify`. Check W, sprint, Space, held keys and simultaneous touches. The player lands once, stays above each surface and clears the ceiling.
- Run `EXTENDED=1 npm run verify` to capture movement in every keyboard direction. Check the movement and reset images as well as the collision report.
- Run `npm run test:ui`. Check `touch-walking.png` and `touch-landscape.png`. The thumbstick must release after an interruption. Jump must still work after rotation.
- Run `npm run test:geometry`. Check the contact and collider counts. The packed café mesh is sampled on a 2 cm grid. Contact shadows should meet both the support and the object within 3 mm. A furniture collider must have geometry within 8 cm of each side.
- Run `npm run verify -- paths` to check named destinations, surfaces and spawn clearance. It allocates and closes its own source server. Check that the printed port has closed.

## Gotchas

The controller tests use fixed time steps. Pair them with the production browser journey. The grid covers the café interior up to the walls. It can miss narrow gaps and objects in recesses. Compare changed props with the reference photographs before judging their appearance.
