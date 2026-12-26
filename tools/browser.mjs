// Use CHROMIUM_PATH if set, a system Chromium on Linux, or the browser
// installed with "npx playwright-core install chromium".
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

export function launchBrowser(args = []) {
  const executablePath =
    process.env.CHROMIUM_PATH || ['/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync)
  return chromium.launch({ executablePath, args: ['--disable-dev-shm-usage', ...args] })
}

export async function measurePhoto({ href, src }) {
  const image = new Image()
  image.src = href || src
  await image.decode()
  const ctx = document.createElement('canvas').getContext('2d')
  const { width, height } = image
  ctx.drawImage(image, width * 0.2, height * 0.23, width * 0.6, height * 0.32, 0, 0, 32, 32)
  const pixels = ctx.getImageData(0, 0, 32, 32).data.filter((_, i) => i % 4 === 1)
  const mean = pixels.reduce((sum, value) => sum + value, 0) / pixels.length
  return { width, height, mean, range: Math.max(...pixels) - Math.min(...pixels) }
}
