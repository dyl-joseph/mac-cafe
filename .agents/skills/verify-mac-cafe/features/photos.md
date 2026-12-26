# Take photos and revisit seats

A visitor can keep a view in the browser and send someone the location without including their photo or caption.

## Sub-features

- `seat` selects, leaves and revisits a seat.
- `photo` captures an image, edits the caption and class year, then saves a print or a vertical image.
- `album` keeps photos across visits and allows removal.

## How to get to it (user POV)

Select a seat and press C or tap the camera. Open Photo album and choose the image. Edit the fields and choose Print or Post on social media under Image format. Use Save image or Copy image. Use Go to this spot to return. Press E or tap Stand up.

## Driving it with Playwright

Start with an empty disposable Chromium profile. Run `npm run verify -- visits`. Keep the terminal output. Check JPEG downloads and intercepted PNG copies at 1408 × 1712 and 1080 × 1920. Verify room contrast, caption and year after reopening, the seat link and the removal confirmation. The shared URL should contain only the view in the fragment. Check that the first movement key works after closing the album. Run `npm run verify` to check every seat's restoration and exit.

The touch journey denies storage and checks the warning and file handed to the share API. The test intercepts sharing and clipboard operations. No message should be sent and the photo should never be uploaded.

Run `npm run test:bombadil` to mix the album with movement, resizes and keyboard input. In the play trace, inspect the `album` snapshot. The grid and the photo should never appear together. The selected format should match the preview, and an open photo should decode and enable Save image. Replay any failing trace with the same build. Use the deterministic visits check for coverage of editing, downloads and sharing on every run.

## Gotchas

A downloaded photo can look blank if the graphics buffer has gone idle. Verify its content alongside its dimensions. A missing album on a fresh visit is expected. Use a fresh profile for deletion tests.
