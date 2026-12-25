// Use CHROMIUM_PATH if set, a system Chromium on Linux, or the browser
// installed with "npx playwright-core install chromium".
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

export function launchBrowser(args = []) {
  const executablePath =
    process.env.CHROMIUM_PATH || ['/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync)
  return chromium.launch({ executablePath, args: ['--disable-dev-shm-usage', ...args] })
}

export async function openScene(page, url, { navigationTimeout = 90000, readyTimeout = 90000 } = {}) {
  await page.addInitScript(() => {
    window.addEventListener(
      'error',
      ({ target }) => {
        if (target instanceof HTMLScriptElement && target.type === 'module') window.failedModule = target.src
      },
      true,
    )
  })
  await page.goto(url, { timeout: navigationTimeout })
  await page.waitForFunction(
    () => {
      if (window.failedModule) throw Error('Failed to load scene module ' + window.failedModule)
      return window.ready
    },
    null,
    { timeout: readyTimeout },
  )
}
