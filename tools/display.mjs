import { strict as assert } from 'node:assert'
import { launchBrowser } from './browser.mjs'

const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
const page = await browser.newPage({ viewport: { width: 1141, height: 755 }, deviceScaleFactor: 1.25 })
const failures = []
page.on('pageerror', (e) => failures.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') failures.push(m.text().slice(0, 300))
})
const wait = (fn) => page.waitForFunction(fn, null, { timeout: 90000, polling: 80 })
const dimensions = () =>
  page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const bounds = canvas.getBoundingClientRect()
    return [canvas.width, canvas.height, bounds.width, bounds.height]
  })

// Only a screenshot of the composited page can see a gap outside the drawing buffer.
async function edges(png) {
  const exposed = await page.evaluate(async (src) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + src
    await image.decode()
    const surface = document.createElement('canvas')
    const w = (surface.width = image.width),
      h = (surface.height = image.height)
    const ctx = surface.getContext('2d')
    ctx.drawImage(image, 0, 0)
    const border = (x, y, width, height) => {
      const { data } = ctx.getImageData(x, y, width, height)
      let n = 0
      for (let i = 0; i < data.length; i += 4)
        if (data[i] > 245 && data[i + 1] < 12 && data[i + 2] > 237) n++
      return n
    }
    return [border(0, 0, 1, h), border(w - 1, 0, 1, h), border(0, 0, w, 1), border(0, h - 1, w, 1)]
  }, png)
  assert.deepEqual(exposed, [0, 0, 0, 0], 'page background visible through the viewport edge')
}

try {
  const link = process.env.OFFLINE
    ? new URL('../release/Mac-Cafe.html', import.meta.url)
    : new URL(process.env.URL || 'http://localhost:5174/')
  if (process.env.OFFLINE) await page.context().setOffline(true)
  link.searchParams.set('quality', 'saver')
  await page.goto(link.href, { timeout: 90000 })
  await wait(() => window.ready)
  const quality = page.getByLabel('Rendering quality')
  assert.equal(await quality.inputValue(), 'saver', 'power-saving link')
  await page.evaluate(() => {
    document.body.style.background = '#ff00fc'
    document.getElementById('hud').style.display = 'none'
  })
  const cdp = await page.context().newCDPSession(page)
  const { software, compact } = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      software:
        info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)),
      compact: matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4,
    }
  })
  await page.setViewportSize({ width: 1102, height: 742 })
  await page.waitForTimeout(600)
  await edges((await page.screenshot()).toString('base64'))
  await page.keyboard.down('ArrowRight')
  await wait(() => document.body.classList.contains('moving'))
  await edges((await cdp.send('Page.captureScreenshot', { format: 'png' })).data)
  await page.keyboard.up('ArrowRight')
  await wait(() => !document.body.classList.contains('moving'))
  await edges((await page.screenshot()).toString('base64'))
  console.log('No uncovered pixels after fractional resize, right turn and stop')
  if (!software) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 2,
      mobile: false,
    })
    await page.evaluate(() => document.getElementById('hud').style.removeProperty('display'))
    const mode = compact ? 'fine' : 'balanced'
    if ((await page.locator('#quality').inputValue()) !== mode) await page.selectOption('#quality', mode)
    await page.waitForTimeout(350)
    const native = [3840, 2160, 1920, 1080]
    assert.deepEqual(await dimensions(), native, 'retina 4K canvas')
    await page.keyboard.down('ArrowRight')
    await wait(() => document.body.classList.contains('moving'))
    await page.waitForTimeout(450)
    assert.deepEqual(await dimensions(), native, '4K through motion')
    await page.keyboard.up('ArrowRight')
    await wait(() => !document.body.classList.contains('moving'))
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 3840,
      height: 2160,
      deviceScaleFactor: 1,
      mobile: false,
    })
    await page.waitForTimeout(350)
    assert.deepEqual(await dimensions(), [3840, 2160, 3840, 2160], 'unscaled 4K canvas')
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1600,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false,
    })
    await wait(() => document.querySelector('canvas').width === 3200)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1600,
      height: 900,
      deviceScaleFactor: 1.5,
      mobile: false,
    })
    await page.keyboard.press('r')
    await wait(() => document.querySelector('canvas').width === 2400)
    console.log(
      mode,
      'maintained 3840 × 2160 at both 4K display densities and followed a scale-only change',
    )
  }
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
