# Browse the yearbooks

The reader opens from its table, toolbar or shortcut. It saves bookmarks locally and requests scans from the UNT Digital Library.

## Sub-features

- `shelf` shows the cover of each class book on the shelf.
- `read` turns pages, searches contents and displays the scan source.
- `bookmark` saves a page and revisits its link across tabs.

## How to get to it (user POV)

Choose Yearbooks, press B or click the sign near the table. Choose a class. Use the arrows, search for a page or topic, bookmark the result and reopen it from the shelf.

## Driving it with Playwright

Run `npm run verify -- visits`. Check that the shelf uses the first scan for the 2025 cover and shows all 32 class books. The 2025 book must load the right source, accept search and produce a link ending in `#book=2025.11`. The test opens another tab to verify bookmarks, exercises a junior section, then checks a small touch screen. Look for a readable preview while a slow scan loads. The next spread must reuse in-flight requests. During a dropped zoom request, Try again must remain above the footer and restore full detail. Check exposure after leaving and returning to the display. Run `npm test` for links, contents and page turns across the catalog.

## Gotchas

The local run intercepts UNT image requests with a fixture. It establishes reader behavior and requested URLs. Live availability and scan content remain separate. A page number can differ from a scan number. Check both the visible page label and source link.
