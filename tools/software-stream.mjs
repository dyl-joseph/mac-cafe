import { strict as assert } from 'node:assert'
import { launchBrowser, openScene } from './browser.mjs'
import { devUrl } from './dev.mjs'

const browser = await launchBrowser(['--disable-gpu', '--enable-unsafe-swiftshader'], { graphics: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /^(Unable to load|WebGL: INVALID_)/.test(msg.text())) errors.push(msg.text())
  })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const bind = gl.bindFramebuffer
    const viewport = gl.viewport
    const frames = []
    window.framesReady = frames
    let screen = true,
      fullSize = false,
      drewScene = false,
      done
    gl.viewport = function (x, y, width, height) {
      fullSize = width === this.drawingBufferWidth && height === this.drawingBufferHeight
      return viewport.call(this, x, y, width, height)
    }
    gl.bindFramebuffer = function (target, frame) {
      if (target !== this.READ_FRAMEBUFFER) {
        // Use our own fence at the end of the full-size scene, independent of the game's scheduling.
        if (drewScene) {
          if (done) this.deleteSync(done)
          done = this.fenceSync(this.SYNC_GPU_COMMANDS_COMPLETE, 0)
          drewScene = false
        }
        screen = !frame
      }
      return bind.call(this, target, frame)
    }
    for (const name of ['drawElements', 'drawArrays']) {
      const draw = gl[name]
      gl[name] = function (...args) {
        if (window.ready && screen) {
          frames.push(!!done && this.getSyncParameter(done, this.SYNC_STATUS) === this.SIGNALED)
          if (done) this.deleteSync(done)
          done = null
        } else if (window.ready && fullSize) drewScene = true
        return draw.apply(this, args)
      }
    }
  })
  await openScene(page, new URL('?quality=fine&room=cafe', process.env.URL || devUrl).href)
  await page.waitForFunction(() => window.loaded, null, { timeout: 90000 })
  const { renderer, frames } = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return { renderer: gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), frames: window.framesReady }
  })
  assert.equal(await page.getByLabel('Rendering quality').inputValue(), 'fine')
  assert.match(renderer, /swiftshader|llvmpipe|software/i)
  assert.deepEqual(errors, [])
  assert(frames.length > 0, 'no streamed refresh reached the screen')
  assert(frames.every(Boolean), 'screen pass ran while the software renderer was still drawing the room')
  console.log(frames.length, 'streamed frames on', renderer)
} finally {
  await browser.close()
}
