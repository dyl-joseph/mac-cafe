---
name: verify-mac-cafe
description: Verify Mac Café's WebGL walkthrough in Chromium. Use after changes to movement, the room, rendering, sound, touch controls, startup or yearbooks, and to reproduce a Bombadil failure.
---

# Verify Mac Café

Read the [feature map](features/README.md) and choose the affected entry points. Run commands at the checkout root. Record `git rev-parse HEAD` and `git status --short` alongside the evidence.

## Launch

Use Node 22.12 or newer, npm and Chromium with WebGL 2. Install the locked dependencies and browser once per checkout.

```sh
npm ci
npx playwright-core install chromium
export CHROMIUM_PATH="$(node --input-type=module -e "import { chromium } from 'playwright-core'; console.log(chromium.executablePath())")"
npm run verify -- doctor
```

The runner starts a fresh build on a loopback port chosen by the OS. Each browser uses a disposable profile. No accounts, migrations, server database or bake are needed. Use separate checkouts for concurrent installs. Leave the user's browser and port 5174 alone.

## Doctor

`npm run verify -- doctor` opens its own production build read-only. It checks the Mac Café heading, loaded High detail menu, drawing buffer, screenshot detail and page errors. Expect a GPU name, dimensions, a nonblank room and exit code 0. A listening port or the welcome image alone cannot establish readiness. The launch command selects Playwright's full Chromium. Use a compatible local Chromium binary instead by setting `CHROMIUM_PATH`. Record software rasterization separately.

## Drive

- Run `npm run verify` for unit, geometry, route, UI, jump, photo, seat, yearbook, display, power, recovery and Bombadil checks. Route checks compare the source and packed models on a dedicated port. Player journeys use the production build.
- Run `npm run test:ui` for real keyboard, mouse and touch input including a network loss after startup. Run `npm run verify -- visits` for the local photo album, sharing and yearbooks. Run `npm run test:geometry` for surface contacts, floating objects and invisible obstacles. Run `npm run verify -- hdr` on WebGPU hardware.
- Run `BOMBADIL_TIME=2m npm run test:bombadil` for longer exploration of the room and the direct yearbook reader. The pinned CLI supports Apple silicon and Linux on x64 or ARM64. It manages a separate Chrome instance. Use the trace path printed on failure. Replay `play.bin` with `BOMBADIL_REPLAY="$trace" npm run test:bombadil` or `shelf.bin` with `BOMBADIL_REPLAY="$trace" npm run verify -- shelf`. Replay is best effort. Keep the original trace if the run diverges.
- For the [portable edition](features/startup.md), test the standalone file offline. Run `npm run verify -- paths` to isolate the [source route checks](features/movement.md). Do not use `?test`, `window.pose` or `?full` to prove ordinary play.

## Evidence

Every browser run through the verification runner prints a unique directory in `research/verify/`. Set `SHOTS` to change its parent. Keep the command, build revision, exit status, logged errors and screenshots with the action trace. Open a Playwright ZIP using `npx playwright-core show-trace "$zip"`. Inspect Bombadil locally with `npx bombadil trace "$trace" --json` or `npx bombadil browser inspect "$trace"`. Check the trace includes actual input after load.

Confirm changes through the UI and a second observation, such as reopening the room to read the saved quality. Mock only external boundaries. Check the network log for actual traffic during offline claims. Label untested entry points, simulated devices and missing prerequisites. A finite run cannot rule out every bug.

## Cleanup

The runner closes its browser and private server and removes the temporary build on exit. The trace directory survives a failure. Confirm the printed port has closed and the evidence still opens. If interrupted, inspect only the processes and paths started by your run. Never kill all Chrome or Vite processes. Keep evidence outside any scratch checkout you intend to remove.

## Helpers

`npm run verify` invokes [the runner](../../../tools/verify.mjs). [Playwright](../../../tools/ui.mjs) records the paired interactions. [Bombadil](../../../tools/bombadil.ts) checks general properties over generated input. Use the commands above so both receive the isolated URL and output path.
