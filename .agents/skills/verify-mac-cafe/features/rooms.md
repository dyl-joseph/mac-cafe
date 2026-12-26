# Switch to Room 190

The café and bedroom have different objects and controls. A visitor can move between them without losing a saved rendering preference.

## Sub-features

- `switch` changes rooms and returns to the café.
- `room-link` opens the bedroom directly.
- `portable-room` allows an offline visit.

## How to get to it (user POV)

Select High detail. Follow Room 190 in the toolbar, look around, then choose Mac Café. A link ending in `?room=190` also opens the bedroom directly.

## Driving it with Playwright

Run `npm run test:ui`. Compare `desktop-room190.png` and `desktop-room190-turn.png`. The heading and link should switch places. The camera responds, High detail persists and café-only tools disappear. On return the photo button must be clickable again.

For the direct route, furniture collisions and offline file, use an isolated checkout. Run `npm run build`, `node tools/portable.mjs --dorm` and `node tools/dorm.mjs --check`. Keep the movement, reset and network logs.

## Gotchas

The exporter writes furniture and room files under `release/`. Keep it away from existing release artifacts. The offline bedroom intentionally has no link back to a separate file. The packed café geometry test does not evaluate bedroom furniture.
