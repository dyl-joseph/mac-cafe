import { existsSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

export function launchBrowser(args = [], { graphics = false } = {}) {
  const candidates = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ]
  if (graphics && process.platform === 'darwin') candidates.unshift(chromium.executablePath())
  const executablePath = process.env.CHROMIUM_PATH || candidates.find(existsSync)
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

export async function enterCafe(page) {
  if (await page.locator('#arrivals[open]').count())
    await page.getByRole('button', { name: 'Open Mac Café', exact: true }).click()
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
  await enterCafe(page)
}

export async function downloadScene(page, url, target, stats) {
  await page.addInitScript(() => {
    window.download = (blob) => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'scene.bin'
      link.click()
    }
  })
  const folder = mkdtempSync(target + '.tmp-')
  const scene = folder + '/scene.bin'
  try {
    if (stats) await page.exposeFunction('stats', (rows) => writeFileSync(folder + '/stats.json', JSON.stringify(rows)))
    const [download] = await Promise.race([
      new Promise((_, reject) => page.once('pageerror', reject)),
      Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.goto(url)]),
    ])
    await download.saveAs(scene)
    renameSync(scene, target)
    if (stats) renameSync(folder + '/stats.json', stats)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}
