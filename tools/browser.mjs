import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

export function launchBrowser(args = [], { graphics = false } = {}) {
  const candidates = ['/usr/bin/chromium', '/usr/bin/chromium-browser']
  if (graphics && process.platform === 'darwin') candidates.unshift(chromium.executablePath())
  const executablePath = process.env.CHROMIUM_PATH || candidates.find(existsSync)
  return chromium.launch({ executablePath, args: ['--disable-dev-shm-usage', ...args] })
}
