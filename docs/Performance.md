# Mac Café browser measurements

On the test Mac, the browser used **59% less memory** after a turn in Balanced mode. Median memory fell from 2,143 MiB to 872 MiB. Power saver used 820 MiB. Both modes stopped drawing when the camera came to rest.

## Results

Values are medians across five runs per mode. Parentheses show the minimum and maximum. [All 15 measurements](Measurements.csv) include the observation durations, frame counts, CPU time and file sizes.

| Measure | Earlier build | Balanced | Power saver |
| --- | ---: | ---: | ---: |
| Memory after resting, MiB | 2,143 (2,129–2,148) | 872 (866–878) | 820 (814–824) |
| Memory at the end of the turn, MiB | 2,127 (2,116–2,139) | 1,064 (1,060–1,088) | 989 (988–997) |
| Highest sampled memory, MiB | 2,152 (2,144–2,158) | 1,248 (1,240–1,277) | 1,053 (1,046–1,069) |
| Time to scene ready, ms | 1,623 (1,596–1,629) | 927 (918–942) | 960 (928–974) |
| Draw calls during 2.1 seconds at the opening view | 2,196 | 0 | 0 |
| Animation callbacks during 1.4 seconds at rest after turning | 84 (84–85) | 0 | 0 |
| Frames per second during a turn | 59.32 (58.83–59.72) | 30.37 (30.33–30.40) | 24.18 (24.17–24.20) |
| Millions of triangles submitted per second during a turn | 141.63 (140.44–142.58) | 28.75 (28.71–28.77) | 16.37 (16.36–16.38) |
| Process CPU seconds per second during a turn | 0.465 (0.446–0.497) | 0.339 (0.317–0.350) | 0.287 (0.263–0.293) |
| Local files requested, decimal MB | 22.10 | 26.86 | 26.86 |

## What changed

The original window view kept animating the courtyard. Looking the other way stopped those draws but kept scheduling callbacks. The current renderer sleeps between inputs and drops its temporary image buffers after 1.25 seconds. The packed room shares vertex data between two levels of detail. The browser also shares texture sources and uses fewer channels for maps such as height and roughness.

The default frame target fell from display refresh to 30 fps. Power saver targets 24 fps. Turning is less fluid on a fast GPU, and both modes sharpen when movement stops. The opening view on the test display used 2,677 × 1,673 pixels in Balanced and 1,752 × 1,095 in Power saver. During a turn those sizes fell to 1,725 × 1,078 and 1,200 × 750 respectively. The frame counts include the first frame on input.

Packing the geometry adds about 4.76 MB to the files requested. Loading from local files was faster in this test. A slow connection could reverse that result. High detail is optional and uses more resources.

## How to interpret the measurements

- Compared production builds of the [earlier room](https://github.com/dyl-joseph/mac-cafe/commit/3ae5ba2056e6785c9059148e1f965a24935ff5b9) and [revised renderer](https://github.com/dyl-joseph/mac-cafe/commit/29eef9fa10195b65b2e9aac0b65e1b1f42d27a3f). The earlier room already includes the new layout and jump controls.
- Used one fresh, focused Chrome for Testing 159.0.8154.6 process tree at a time on Apple M5 Pro, macOS 27.2.1, with ANGLE Metal, a 1,440 × 900 viewport and scale factor 2. Repeated earlier build, Balanced, Power saver in that order five times. Each run loaded the normal entry point with local asset responses. No asset or browser errors occurred.
- Waited 1.95 seconds after the scene reported ready. Counted idle work for 2.1 seconds, held the right arrow for 2.1 seconds, allowed 2.35 seconds for settling, then measured 1.4 seconds at rest. The sound and overlay used their defaults.
- Sampled macOS physical footprints for the browser and child processes about every 75 ms. Each resting value averages the four most recent samples at the end of the rest period, before forced garbage collection. This includes browser overhead and the GPU process. Short peaks can fall between samples.
- Counted animation callbacks and WebGL submissions across all passes, including reflections. A submitted triangle may be hidden or clipped. Summed process CPU time over the turn. Measured requested file lengths before HTTP compression. The measurements do not establish wattage, temperature, battery life or fan speed on another laptop.

Run `npm run test:power` with the [development server](../README.md#run-locally) active to check the resolution limits, wake-up behavior and idle rendering. Run `OFFLINE=1 npm run test:power` after building the portable file to check the same behavior offline. These checks need no macOS-specific memory sampler.
