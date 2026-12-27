import { strict as assert } from 'node:assert'
import { launchBrowser, openScene } from './browser.mjs'
import { devUrl } from './dev.mjs'

const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
try {
  for (const source of ['link', 'saved', 'automatic', 'switch']) {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } })
    await page.addInitScript((source) => {
      if (source === 'saved') localStorage.setItem('mac-cafe-quality', 'fine')
      const gl = WebGL2RenderingContext.prototype
      const { fenceSync, getSyncParameter } = gl
      const pending = new WeakMap()
      const completed = (window.completed = [])
      gl.fenceSync = function (...args) {
        const fence = fenceSync.apply(this, args)
        const select = document.getElementById('quality')
        pending.set(fence, { start: performance.now(), preset: select.value })
        if (source === 'switch' && select.value === 'fine') {
          setTimeout(() => {
            select.value = 'balanced'
            select.dispatchEvent(new Event('change'))
          })
        }
        return fence
      }
      gl.getSyncParameter = function (fence, name) {
        if (window.ready) return getSyncParameter.call(this, fence, name)
        const { start, preset } = pending.get(fence)
        if (performance.now() - start < 60) return this.UNSIGNALED
        const status = getSyncParameter.call(this, fence, name)
        if (status === this.SIGNALED) completed.push(preset)
        return status
      }
    }, source)
    await openScene(page, new URL(source === 'link' ? '?quality=fine' : '', process.env.URL || devUrl).href)
    const { completed, software } = await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      const software =
        !!info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
      return { completed: window.completed, software }
    })
    let expected = ['fine']
    if (source === 'switch') expected = ['fine', 'balanced']
    if (source === 'automatic' && !software)
      expected = ['fine', 'fine', 'fine', 'fine', 'balanced', 'balanced', 'balanced', 'balanced', 'saver']
    assert.deepEqual(completed, expected, source)
    assert.equal(await page.locator('#quality').inputValue(), expected.at(-1))
    await page.close()
  }
} finally {
  await browser.close()
}
