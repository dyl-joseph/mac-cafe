# Open the room and recover

The welcome image gives way to a playable room. Graphics recovery restores the view and controls.

## Sub-features

- `launch` opens the hosted build.
- `retry` recovers the current room or yearbook link after a critical download fails.
- `restore` redraws after a graphics interruption.
- `offline` opens the standalone HTML without network access.

## How to get to it (user POV)

Open the site, bring its tab back to the foreground or open the downloaded Mac-Cafe.html file.

## Driving it with Playwright

Use Chromium with WebGL 2. The standalone check requires a writable release directory in an isolated checkout.

- Run `npm run verify -- doctor`. Check the desktop image, Mac Café heading and selected High detail option.
- Run `npm run verify`. The entry and scene retry checks interrupt the app during startup. Check that Reload page gets focus, keeps the original link and restores a working view. A missing stylesheet must prevent the room from starting.
- The power test hides and returns the tab and forces a graphics interruption during a turn. Require a restored image, quiet rendering after recovery and no graphics errors.
- Run `npm run portable`, then `OFFLINE=1 npm run test:browser`, `OFFLINE=1 npm run test:power` and `OFFLINE=1 npm run test:visits`. The standalone room must accept movement without HTTP requests. Keep the log and the images under `research/`.

## Gotchas

A welcome image can hide failed WebGL setup. Check that a turn changes the image. The hosted site needs its initial assets. Going offline after loading tests a different case from opening the portable file offline.
