# Choose display quality

A quality choice controls the image dimensions. Moving and stopping should not change the selected level of detail.

## Sub-features

- `quality` selects Power saver, Balanced or High detail.
- `persist` restores a saved choice.
- `resize` covers rotation, fractional scaling and high-density displays.

## How to get to it (user POV)

Open Rendering quality at the top right. Choose a setting, reload, resize or follow a link with `?quality=fine` or `?quality=saver`.

## Driving it with Playwright

Use a fresh browser profile. Hardware checks need graphics acceleration.

- Run `npm run test:ui`. Inspect the combobox in `desktop.aria.txt`. Confirm High detail opens at the requested resolution. The test selects Balanced and High detail and verifies each on another visit.
- Run `npm run verify`. Check the power report for all three modes. Look for stable drawing sizes during motion, a covered viewport after fractional scaling and no idle frames.
- Run `npm run test:bombadil` to mix keyboard preset changes with turns, focus and resizes. Check `mode`, `selectedSize` and `canvasSize` in the room trace. After a switch the menu must release focus and the drawing buffer must match the option. A random run can miss a preset. The power test covers all three every time.
- Run `npm run verify -- hdr` on WebGPU hardware. Require highlights above reference white and correct fallback after losing the HDR path.

## Gotchas

The image check compares second differences in luminance with first differences along both axes. Five reference views measured 1.31 to 1.41. Nearest-neighbor pixel blocks measured 2 and half-resolution blur fell below 0.95. A new scene or renderer needs visual review before changing these limits. Software WebGL has a lower pixel budget. Do not count a software run as a 4K hardware pass. The HDR check reads back floating-point values. It cannot verify the physical panel.
