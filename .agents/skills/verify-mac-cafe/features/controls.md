# Fullscreen and overlay

The toolbar and shortcuts let players change screen mode without trapping the keyboard.

## Sub-features

- `fullscreen` enters and exits fullscreen when supported.
- `overlay` hides and restores controls.

## How to get to it (user POV)

Choose Fullscreen or F, and H to hide or restore the overlay. Escape restores the overlay. Use Tab and Space for a focused button.

## Driving it with Playwright

Start outside a menu in the loaded room.

- Run `npm run test:ui`. On supported browsers, enter fullscreen with the button and exit with F.
- Run `npm run verify`. Focus Reset view and press Space. The player stays grounded. After a pointer click Space jumps. H must remove hidden controls from focus and hit testing.
- Run `npm run test:bombadil`. Check the trace for generated H presses and repeated viewport shifts. No hidden control should retain input.

## Gotchas

Fullscreen depends on a user gesture and browser support. Record an unsupported control as untested.
