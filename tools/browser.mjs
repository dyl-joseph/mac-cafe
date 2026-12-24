import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

export function launchBrowser(args = []) {
  const executablePath =
    process.env.CHROMIUM_PATH ||
    [
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ].find(existsSync)
  return chromium.launch({ executablePath, args: ['--disable-dev-shm-usage', ...args] })
}
