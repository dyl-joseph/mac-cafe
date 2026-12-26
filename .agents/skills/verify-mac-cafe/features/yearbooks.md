# Browse the yearbooks

The reader opens at `/yearbooks` or from the table, toolbar or keyboard shortcut. It uses local covers and requests inside pages from the UNT Digital Library.

## Sub-features

- `shelf` shows 32 cover photos. The blank cards for 2021 and 2026 say **Junior pages only** below the cover.
- `read` turns pages, searches contents and displays the scan source.
- `bookmark` saves a page and revisits its link across tabs.

## How to get to it (user POV)

Open `/yearbooks` directly or choose Yearbooks, press B or click the sign near the table. Choose a class. Use the arrows, search for a page or topic, bookmark the result and reopen it from the shelf.

## Driving it with Playwright

Run `npm run verify -- visits`. Check that the direct link skips the 3D scene and that the table, shelf and first scan make no requests to UNT. Reload a cover and use Back to return to the shelf. The 2025 book must load the right source, accept search and produce a link ending in `/yearbooks#book=2025.11`.

The test opens another tab to verify bookmarks, exercises a junior section, then checks a small touch screen. Look for a readable preview while a slow scan loads. The next spread must reuse in-flight requests. During a dropped zoom request, Try again must remain above the footer and restore full detail. Check exposure after leaving and returning to the display. Run `npm test` for links, contents and page turns across the catalog.

## Exploring the direct reader

Run `npm run verify -- shelf` for generated clicks, keyboard shortcuts, scrolling and rotation. Check that Bombadil reached a readable page, the scan matches the address and source, and the contents panel matches its button. It also checks the class list, blocked controls and accidental loads of the 3D room. Set `BOMBADIL_TIME=2m` for a longer run. Replay with `BOMBADIL_REPLAY="$trace" npm run verify -- shelf` using the printed `shelf.bin` path.

Only this temporary build redirects archive URLs to the local 2025 cover. It blocks remote images and connections. Run the Playwright visits check for the original links and failure handling.

## Gotchas

The local run intercepts UNT image requests with a fixture. It establishes reader behavior and requested URLs. Live availability and scan content remain separate. A page number can differ from a scan number. Check both the visible page label and source link.
