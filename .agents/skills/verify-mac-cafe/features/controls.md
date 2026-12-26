# Sound, fullscreen and overlay

The toolbar and shortcuts let players change sound and screen mode without trapping the keyboard.

## Sub-features

- `sound` toggles ambient sound and steps.
- `fullscreen` enters and exits fullscreen when supported.
- `overlay` hides and restores controls.

## How to get to it (user POV)

Choose Enable sound or M, Fullscreen or F, and H to hide or restore the overlay. Escape restores the overlay. Use Tab and Space for a focused button.

## Driving it with Playwright

Start outside a menu in the loaded room.

- Run `npm run test:ui`. Press M and click Mute sound. The button must return to Enable sound and report that it is unpressed. On supported browsers, enter fullscreen with the button and exit with F.
- Run `npm run verify`. Focus the sound button and press Space. The player stays grounded. After a pointer click Space jumps. H must remove hidden controls from focus and hit testing.
- Run `npm run test:bombadil`. Check the trace for generated H and M presses, sound label changes and repeated viewport shifts. No hidden control should retain input.

## Gotchas

Headless playback cannot establish speaker quality. Fullscreen depends on a user gesture and browser support. Record an unsupported control as untested.
