# Mac Café browser measurements

On the test Mac, the browser used **59% less memory** after a turn in Balanced mode. Median memory fell from 2,138 MiB to 877 MiB. Power saver used 824 MiB. Both modes stopped drawing when the camera came to rest.

## Results

Values are medians across five runs per mode. Parentheses show the minimum and maximum. [All 15 measurements](Measurements.csv) include the observation durations, frame counts, CPU time and file sizes.

| Measure | Earlier build | Balanced | Power saver |
| --- | ---: | ---: | ---: |
| Memory after resting, MiB | 2,138 (2,131–2,147) | 877 (865–881) | 824 (819–853) |
| Memory at the end of the turn, MiB | 2,124 (2,115–2,135) | 1,072 (1,058–1,094) | 997 (991–1,027) |
| Highest sampled memory, MiB | 2,155 (2,148–2,174) | 1,247 (1,235–1,251) | 1,055 (1,053–1,084) |
| Time to scene ready, ms | 1,594 (1,578–1,614) | 920 (916–928) | 951 (941–962) |
| Draw calls during 2.1 seconds at the opening view | 2,196 | 0 | 0 |
| Animation callbacks during 1.4 seconds at rest after turning | 84 | 0 | 0 |
| Frames per second during a turn | 59.74 (59.23–59.76) | 30.36 (30.35–30.37) | 24.18 (24.18–24.19) |
| Millions of triangles submitted per second during a turn | 142.63 (141.38–142.68) | 28.74 (28.73–28.74) | 16.37 |
| Process CPU seconds per second during a turn | 0.5309 (0.4810–0.5417) | 0.3728 (0.3615–0.3741) | 0.3117 (0.2954–0.3137) |
| Local files requested, decimal MB | 22.10 | 26.86 | 26.86 |

## What changed

The original window view kept animating the courtyard. Looking the other way stopped those draws but kept scheduling callbacks. The current renderer sleeps between inputs and drops its temporary image buffers after 1.25 seconds. The packed room shares vertex data between two levels of detail. The browser also shares texture sources and uses fewer channels for maps such as height and roughness.

The default frame target fell from display refresh to 30 fps. Power saver targets 24 fps. Turning is less fluid on a fast GPU, and both modes sharpen when movement stops. The opening view on the test display used 2,677 × 1,673 pixels in Balanced and 1,752 × 1,095 in Power saver. During a turn those sizes fell to 1,725 × 1,078 and 1,200 × 750 respectively. The frame counts include the first frame on input.

Packing the geometry adds about 4.76 MB to the files requested. Loading from local files was faster in this test. A slow connection could reverse that result. High detail is optional and uses more resources.

## How to interpret the measurements

- Compared production builds of the [earlier room](https://github.com/dyl-joseph/mac-cafe/commit/3ae5ba2056e6785c9059148e1f965a24935ff5b9) and [revised renderer](https://github.com/dyl-joseph/mac-cafe/commit/fbc78fbc22c41c1accd47814220dc9e977dfc4ce). The earlier room already includes the new layout and jump controls.
- Used one fresh, focused Chrome for Testing 159.0.8154.6 process tree at a time on Apple M5 Pro, macOS 27.2.1, with ANGLE Metal, a 1,440 × 900 viewport and scale factor 2. Repeated earlier build, Balanced, Power saver in that order five times. Each run loaded the normal entry point with local asset responses. No asset or browser errors occurred.
- Waited 1.95 seconds after the scene reported ready. Counted idle work for 2.1 seconds, held the right arrow for 2.1 seconds, allowed 2.35 seconds for settling, then measured 1.4 seconds at rest. The sound and overlay used their defaults.
- Sampled macOS physical footprints for the browser and child processes about every 75 ms. Each resting value averages the four most recent samples at the end of the rest period, before forced garbage collection. This includes browser overhead and the GPU process. Short peaks can fall between samples.
- Counted animation callbacks and WebGL submissions across all passes, including reflections. A submitted triangle may be hidden or clipped. Summed process CPU time over the turn. Measured requested file lengths before HTTP compression. The measurements do not establish wattage, temperature, battery life or fan speed on another laptop.

Run `npm run test:power` with the [development server](../README.md#run-locally) active to check the resolution limits, wake-up behavior, idle rendering and recovery from a forced graphics reset. Run `OFFLINE=1 npm run test:power` after building the portable file to check the same behavior offline. These checks need no macOS-specific memory sampler.
