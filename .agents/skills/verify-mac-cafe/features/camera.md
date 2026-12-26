# Look around and reset

Turning should move the scene in the intended direction. An idle view should stay still.

## Sub-features

- `look` turns the camera.
- `idle` holds the last view.
- `reset` returns to the starting position.

## How to get to it (user POV)

Drag the room with a mouse or finger, use the arrow keys or click to request pointer lock. Press Escape to release it. Choose Reset view or press R.

## Driving it with Playwright

Start in the loaded room with the overlay visible.

- Run `npm run test:ui`. Compare `desktop-start.png`, the three equal drags, `desktop-idle.png` and `desktop-reset.png`. The measured offsets should have the same sign and agree within four pixels. The settled view should stay fixed. Check that `touch-look.png` also changes after a finger drag.
- Run `npm run verify`. Check the keyboard turn, mouse drag and reset shortcut. The browser check waits for the canvas to acquire pointer lock. Record any denial.
- Run `npm run test:bombadil` for repeated drags, arrows and resets across viewport changes. Inspect the trace for the events exercised.

## Gotchas

The high-contrast window can change exposure. Compare positions across different poses. The equal-drag check uses reduced motion. A mouse drag on a narrow screen does not prove finger input.
