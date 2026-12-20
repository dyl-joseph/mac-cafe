# Mac Café browser measurements

Balanced held **3840 × 2160** while turning on the test Mac. The previous release drew 1818 × 1022 during a turn and sharpened the image after stopping. Median throughput rose from 30.4 to 60.3 frames per second. The 95th percentile gap between frame submissions fell from 46.5 to 17.8 ms.

Full-resolution motion costs memory. In the 4K test the browser used 1,356 MiB at the end of a turn in Balanced, up from 1,088 MiB. [Power saver](https://mac-cafe-tams.dyl-joseph.chatgpt.site/?quality=saver) used 985 MiB and held 30.3 fps at the lower resolution. It skips the two floor mirrors, light shafts and multisampling. All three configurations stopped drawing and requesting animation callbacks at rest.

The tables give the median of five runs, with the minimum and maximum in parentheses. [All 30 runs](Measurements.csv) include durations, frame counts, CPU time and file sizes.

## 4K desktop at 3840 × 2160

| Measure | Prior Balanced | Balanced | Power saver |
| --- | ---: | ---: | ---: |
| Opening and resting resolution | 2822 × 1587 | 3840 × 2160 | 1848 × 1039 |
| Turning resolution | 1818 × 1022 | 3840 × 2160 | 1848 × 1039 |
| Frames per second while turning | 30.37 (30.36–30.39) | 60.26 (60.21–60.29) | 30.34 (30.32–30.38) |
| 95th percentile frame interval, ms | 46.5 (41.6–48.5) | 17.8 (17.5–18.0) | 34.1 (34.0–34.4) |
| Longest frame interval, ms | 63.3 (56.1–65.7) | 19.4 (18.3–20.2) | 34.7 (34.6–35.0) |
| From pre-input sample to first frame, ms | 42.2 (27.3–46.4) | 8.5 (8.1–9.5) | 8.7 (8.6–9.1) |
| Process CPU seconds per second | 0.303 (0.260–0.350) | 0.468 (0.429–0.521) | 0.281 (0.234–0.281) |
| Millions of triangles per second | 28.8 | 141.4 (141.3–141.4) | 37.7 (37.6–37.7) |
| Memory at the end of the turn, MiB | 1,088 (1,078–1,121) | 1,356 (1,337–1,375) | 985 (982–987) |
| Memory after resting, MiB | 891 (885–913) | 966 (947–985) | 797 (796–799) |
| Highest sampled memory, MiB | 1,290 (1,259–1,318) | 1,397 (1,378–1,416) | 1,026 (1,025–1,028) |
| Time to scene ready, ms | 949 (911–995) | 1,047 (1,004–1,064) | 1,053 (1,033–1,096) |

## Laptop at 2880 × 1800

| Measure | Prior Balanced | Balanced | Power saver |
| --- | ---: | ---: | ---: |
| Opening and resting resolution | 2677 × 1673 | 2880 × 1800 | 1753 × 1095 |
| Turning resolution | 1725 × 1078 | 2880 × 1800 | 1753 × 1095 |
| Frames per second while turning | 30.37 (30.35–30.39) | 60.26 (60.24–60.65) | 30.35 (30.35–30.40) |
| 95th percentile frame interval, ms | 44.0 (40.4–47.1) | 17.6 (17.5–18.0) | 34.1 (34.0–34.8) |
| Longest frame interval, ms | 52.2 (50.3–53.1) | 18.5 (18.1–19.8) | 35.1 (34.5–35.2) |
| From pre-input sample to first frame, ms | 45.2 (38.6–46.7) | 8.1 (7.2–9.3) | 8.8 (3.8–9.3) |
| Process CPU seconds per second | 0.319 (0.306–0.367) | 0.405 (0.386–0.530) | 0.268 (0.210–0.277) |
| Millions of triangles per second | 28.7 (28.7–28.8) | 140.7 (140.6–142.1) | 37.6 (37.6–37.7) |
| Memory at the end of the turn, MiB | 1,070 (1,052–1,092) | 1,211 (1,195–1,226) | 974 (973–977) |
| Memory after resting, MiB | 873 (860–881) | 887 (871–902) | 777 (776–781) |
| Highest sampled memory, MiB | 1,248 (1,229–1,287) | 1,242 (1,227–1,266) | 1,010 (1,005–1,012) |
| Time to scene ready, ms | 946 (919–1,021) | 1,034 (1,017–1,046) | 1,052 (1,011–1,069) |


## What the measurements cover

- Compared the [prior production build](https://github.com/dyl-joseph/mac-cafe/commit/7bc01d9fd648e978585c558ae5beaa6bb4b2ad8d) with the [new renderer](https://github.com/dyl-joseph/mac-cafe/commit/57421558cfe3b70b22c6c2b306b058f4caa637b7) at its default setting and at `?quality=saver`. Used one fresh, focused Chrome for Testing 159.0.8154.6 process tree at a time on Apple M5 Pro, macOS 27.2.1 and ANGLE Metal. Used 1920 × 1080 and 1440 × 900 CSS viewports at device scale factor 2. The browser reported standard dynamic range. These tests do not include the cost of presenting HDR through WebGPU.
- Rotated the order of builds and viewports across five rounds. Loaded the normal entry point with local asset responses. The previous release requested 26.86 MB and this build requested 23.74 MB before HTTP compression. The ready time includes local loading and scene setup. Network speed can change the result.
- Waited 1.95 seconds after the scene reported ready. Counted idle work for 2.1 seconds, held the right arrow for 2.1 seconds, allowed 2.35 seconds to settle, then measured 1.4 seconds at rest. Left sound and overlay at their defaults. All runs retained focus and finished without asset or browser errors.
- Timed the last WebGL draw for each frame. The first interval starts at the sample just before dispatching the key. Interval percentiles use gaps between successive frame submissions during the turn. They exclude the first interval. The frame count includes the first frame on input, so a short sample can slightly exceed the configured rate. These timings do not measure when pixels reach the panel.
- Summed process CPU time over the turn. Counted submitted triangles across all passes, including floor reflections. The GPU can clip or hide those triangles. The renderer uses the same scene geometry while moving and at rest and prepares the room textures and shaders on the first frame.
- Sampled macOS physical footprints across the browser and its child processes about every 75 ms. Turn and rest values average the last four samples of their respective phases before forced garbage collection. These values include the GPU process and browser overhead. Brief peaks can fall between samples. Temporary render targets are released after 1.25 seconds at rest.
- This is one computer. The measurements do not establish wattage, temperature, battery life or fan speed. A separate check with CPU-only SwiftShader at 1043 × 652 achieved about 8 fps while turning and occupied about 12 CPU cores. Use a hardware-accelerated browser. The [older comparison](https://github.com/dyl-joseph/mac-cafe/blob/7bc01d9fd648e978585c558ae5beaa6bb4b2ad8d/docs/Performance.md) used a different baseline.

Run `npm run test:power` with the [development server](../README.md#run-locally) active to check frame limits, drawing resolution, mesh stability, idle behavior and recovery. Run `OFFLINE=1 npm run test:power` after building the portable file to check the same behavior offline. The [browser checks](../README.md#browser-checks) also cover fractional display scaling and HDR output.
