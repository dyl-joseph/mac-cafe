// Use CHROMIUM_PATH if set, a system Chromium on Linux, or the browser
// installed with "npx playwright-core install chromium".
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

export function launchBrowser(args = []) {
  const executablePath =
    process.env.CHROMIUM_PATH || ['/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync)
  return chromium.launch({ executablePath, args: ['--disable-dev-shm-usage', ...args] })
}
