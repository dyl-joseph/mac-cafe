# Check public and development routes

The homepage shows the location picker over Mac Café. The same site opens the café directly at `/#cafe` and reception at `/#hall`. The bedroom is available during local development and in its own exported file.

## Sub-features

- `arrival` opens Mac Café, Lobby, Smitty, Mail Alcove or Foyer from a single row of buttons.
- `hall` reaches reception through the café doorway, the **Enter McConnell Hall** button or a direct link.
- `legacy-link` keeps public visits to `/?room=190` in the café.
- `room-link` opens the bedroom on the development server.
- `portable-room` allows an offline visit.

## How to get to it (user POV)

Look for a slow turn across Mac Café and back from a fixed spot. With reduced motion enabled, the view stays still. Choose **Smitty**, then the grid icon. Press **Esc** to return to Smitty.

Choose **Mac Café**, then **Enter McConnell Hall** above the café name. Check that the location changes to Lobby without changing the address. Press **R** to return, then walk through the middle door. The stair door beside the front desk stays closed. Continue past reception and the two mirrors to Smitty.

Select High detail and open `/?room=190`. On the built site the café stays visible and the toolbar has no room switch. On the local Vite development server, turn in the bedroom and choose Mac Café to return.

## Driving it with Playwright

Run `npm run verify` for a fresh build or `URL=https://mac-cafe.vercel.app/ npm run test:hall` to check the public walkthrough. Confirm the direct link, desktop and touch controls, and rejection of saved views behind the stair door.

Run `npm test` to check the production bundle, then `npm run test:ui`. Compare `desktop-legacy-link.png` and `desktop-legacy-link-turn.png`. The café camera should turn, High detail should persist and the photo button should remain usable.

In an isolated checkout, run `npm run dorm -- --check` for the development route, furniture collisions and offline file. The bedroom hides the café tools and preserves High detail. Check that turning changes the view and returning restores the photo button. Keep the movement, reset and network logs.

## Gotchas

The exporter writes furniture and room files under `release/`. Keep it away from existing release artifacts. The offline bedroom intentionally has no link back to a separate file. The packed café geometry test does not evaluate bedroom furniture.
