import { strict as assert } from 'node:assert'
import { launchBrowser, measurePhoto, openScene } from './browser.mjs'
import { devUrl } from './dev.mjs'

const browser = await launchBrowser([], { graphics: true })
try {
  const initial = { width: 1152, height: 720 }
  const resized = { width: 1320, height: 848 }
  const page = await browser.newPage({ viewport: initial })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.addInitScript(() => {
    const native = window.matchMedia.bind(window)
    const range = Object.assign(new EventTarget(), { matches: true })
    window.matchMedia = (query) => (query.includes('dynamic-range') ? range : native(query))
    window.setHDR = (value) => {
      range.matches = value
      range.dispatchEvent(new Event('change'))
    }
    if (!navigator.gpu) throw Error('Use Chromium with hardware WebGPU and a secure origin')
    const configure = GPUCanvasContext.prototype.configure
    GPUCanvasContext.prototype.configure = function (options) {
      window.testDevice = options.device
      return configure.call(this, { ...options, usage: options.usage | GPUTextureUsage.COPY_SRC })
    }

    const copy = GPUQueue.prototype.copyExternalImageToTexture
    window.readNext = true
    window.highlights = []
    GPUQueue.prototype.copyExternalImageToTexture = function (source, dest, size) {
      copy.call(this, source, dest, size)
      if (!window.readNext) return
      window.readNext = false
      const device = window.testDevice
      const { width, height } = dest.texture
      const bytesPerRow = Math.ceil((width * 8) / 256) * 256
      const buffer = device.createBuffer({
        size: bytesPerRow * height,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })
      const encoder = device.createCommandEncoder()
      encoder.copyTextureToBuffer({ texture: dest.texture }, { buffer, bytesPerRow }, size)
      this.submit([encoder.finish()])
      buffer.mapAsync(GPUMapMode.READ).then(() => {
        const data = new Float16Array(buffer.getMappedRange())
        let peak = 0
        for (let y = 0; y < height; y++) {
          for (let x = 0, i = (y * bytesPerRow) / 2; x < width; x++, i += 4) {
            peak = Math.max(peak, data[i], data[i + 1], data[i + 2])
            if (data[i + 3] !== 1) throw Error('Transparent output pixel')
          }
        }
        buffer.unmap()
        buffer.destroy()
        window.highlights.push({ width, height, peak })
      })
    }
  })
  const wait = (fn) => page.waitForFunction(fn, null, { polling: 100, timeout: 30000 })
  const checkSDR = async () => {
    await wait(() => document.querySelectorAll('canvas').length === 1)
    assert.equal(
      await page.evaluate(() => {
        const gl = document.querySelector('canvas').getContext('webgl2')
        return gl.getParameter(gl.RED_BITS)
      }),
      8,
    )
  }
  if (process.env.OFFLINE) {
    await page.context().setOffline(true)
    await openScene(page, new URL('../release/Mac-Cafe.html', import.meta.url).href)
  } else await openScene(page, process.env.URL || devUrl)
  assert.deepEqual(errors, [])
  const quality = page.getByLabel('Rendering quality')
  assert.equal(await quality.inputValue(), 'fine')
  await wait(() => window.loaded && window.highlights.length === 1)
  await page.evaluate(() => {
    window.readNext = true
  })
  await page.setViewportSize(resized)
  await wait(() => window.highlights.length === 2)
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const ext = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    canvas.addEventListener(
      'webglcontextlost',
      () => {
        window.readNext = true
        setTimeout(() => ext.restoreContext(), 100)
      },
      { once: true },
    )
    ext.loseContext()
  })
  await wait(() => window.highlights.length === 3)
  await page.evaluate(() => window.setHDR(false))
  await checkSDR()
  await page.evaluate(() => {
    window.readNext = true
    window.setHDR(true)
  })
  await wait(() => window.highlights.length === 4)
  await page.evaluate(() => {
    window.readNext = true
  })
  await page.keyboard.press('c')
  await page.locator('.album-card').click()
  const { range } = await page.locator('.album-stage .print-photo').evaluate(measurePhoto)
  assert(range > 50, 'Expected a visible photo while HDR is active')
  await page.keyboard.press('Escape')
  await wait(() => window.highlights.length === 5)
  await page.evaluate(() => {
    window.readNext = true
  })
  await quality.selectOption('balanced')
  await wait(() => window.highlights.length === 6)
  const samples = await page.evaluate(() => window.highlights)
  for (const { peak } of samples) assert(Number.isFinite(peak) && peak > 1, 'expected HDR whites')
  const fine = ({ width, height }) => [width * 1.5, height * 1.5]
  assert.deepEqual(
    samples.map(({ width, height }) => [width, height]),
    [
      fine(initial),
      fine(resized),
      fine(resized),
      fine(resized),
      fine(resized),
      [resized.width, resized.height],
    ],
  )
  await page.evaluate(() => window.testDevice.destroy())
  await checkSDR()
  assert.deepEqual(errors, [])
  console.log(
    'HDR output with emulated display capability, photos, resize and device recovery passed',
    samples,
  )
} finally {
  await browser.close()
}
