# Check public and development routes

The public walkthrough always opens Mac Café. The bedroom is available during local development and in its own exported file.

## Sub-features

- `legacy-link` keeps public visits to `/?room=190` in the café.
- `room-link` opens the bedroom on the development server.
- `portable-room` allows an offline visit.

## How to get to it (user POV)

Select High detail and open `/?room=190`. On the built site the café stays visible and the toolbar has no room switch. On the local Vite development server, turn in the bedroom and choose Mac Café to return.

## Driving it with Playwright

Run `npm test` to check the production bundle, then `npm run test:ui`. Compare `desktop-legacy-link.png` and `desktop-legacy-link-turn.png`. The café camera should turn, High detail should persist and the photo button should remain usable.

In an isolated checkout, run `npm run dorm -- --check` for the development route, furniture collisions and offline file. The bedroom hides the café tools and preserves High detail. Check that turning changes the view and returning restores the photo button. Keep the movement, reset and network logs.

## Gotchas

The exporter writes furniture and room files under `release/`. Keep it away from existing release artifacts. The offline bedroom intentionally has no link back to a separate file. The packed café geometry test does not evaluate bedroom furniture.
