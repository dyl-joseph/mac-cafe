import { strict as assert } from 'node:assert'
import { launchBrowser } from './browser.mjs'

const browser = await launchBrowser(['--enable-unsafe-swiftshader'])
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push('Request failed ' + r.url().slice(0, 80)))
  page.on('response', (r) => {
    if (!r.ok()) errors.push(r.status() + ' ' + r.url().slice(0, 80))
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /^(Unable to load|WebGL: INVALID_)/.test(msg.text()))
      errors.push(msg.text().slice(0, 250))
  })
  await page.addInitScript(() => {
    const stats = (window.work = { frames: 0, draws: 0, triangles: 0, callbacks: 0, scenePixels: 0 })
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) =>
      raf((t) => {
        stats.callbacks++
        f(t)
      })
    const gl = WebGL2RenderingContext.prototype
    const setViewport = gl.viewport
    let pixels = 0
    gl.viewport = function (x, y, w, h) {
      pixels = w * h
      return setViewport.call(this, x, y, w, h)
    }
    const bind = gl.bindFramebuffer
    let screen = true
    gl.bindFramebuffer = function (target, frame) {
      if (target !== this.READ_FRAMEBUFFER) screen = !frame
      return bind.call(this, target, frame)
    }
    for (const name of ['drawElements', 'drawArrays']) {
      const draw = gl[name]
      gl[name] = function (...args) {
        stats.draws++
        if (screen) stats.frames++
        else stats.scenePixels = Math.max(stats.scenePixels, pixels)
        if (args[0] === this.TRIANGLES) stats.triangles += args[name === 'drawElements' ? 1 : 2] / 3
        return draw.apply(this, args)
      }
    }
  })
  if (process.env.OFFLINE) {
    await page.context().setOffline(true)
    await page.goto(new URL('../release/Mac-Cafe.html', import.meta.url).href)
  } else await page.goto(process.env.URL || 'http://localhost:5174/')
  const wait = (fn) => page.waitForFunction(fn, null, { polling: 70, timeout: 90000 })
  const read = () =>
    page.evaluate(() => ({
      ...window.work,
      pixels: document.querySelector('canvas').width * document.querySelector('canvas').height,
      time: performance.now(),
      clock: document.querySelector('#time').textContent,
    }))
  async function quiet(label) {
    const a = await read()
    await page.waitForTimeout(750)
    const b = await read()
    assert.equal(b.clock, a.clock, label + ' kept the timer ticking')
    assert.equal(b.draws, a.draws, label + ' issued GPU draws')
    assert.equal(b.callbacks, a.callbacks, label + ' kept requesting animation frames')
  }
  await wait(() => window.ready)
  await page.waitForTimeout(450)
  const { software, compact } = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      software: ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)),
      compact: matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4,
    }
  })
  const quality = page.getByLabel('Rendering quality')
  assert.equal(await quality.inputValue(), software || compact ? 'saver' : 'balanced')
  assert((await read()).frames > 0, 'the room must draw before it goes idle')
  await quiet('Starting view')
  await page.keyboard.press('h')
  assert(
    await quality.evaluate((el) => {
      const box = el.getBoundingClientRect()
      el.focus()
      return (
        document.activeElement !== el &&
        document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.tagName === 'CANVAS'
      )
    }),
    'hidden controls must leave focus and clicks to the room',
  )
  await page.keyboard.press('h')
  await quality.focus()
  assert(await quality.evaluate((el) => document.activeElement === el), 'quality menu must be reachable')
  await quality.blur()
  for (const [mode, still, moving, rate] of [
    ['saver', 1920000, 900000, 24],
    ['fine', 8400000, 3960000, 30],
    ['balanced', 4480000, 1860000, 30],
  ]) {
    if (mode !== (await quality.inputValue())) await quality.selectOption(mode)
    const start = await read()
    const limit = mode !== 'fine' && compact
    const expected = Math.min(limit ? still * 0.65 : still, 1280 * 800 * 4)
    assert(Math.abs(start.pixels - expected) < 6000, mode + ' resting resolution')
    await page.evaluate(() => {
      window.work.scenePixels = 0
    })
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(1500)
    const turn = await read()
    await page.keyboard.up('ArrowRight')
    const frames = turn.frames - start.frames
    const seconds = (turn.time - start.time) * 0.001
    const budget = software ? 390000 : limit ? moving * 0.66 : moving
    const triangles = Math.round((turn.triangles - start.triangles) / frames)
    assert(
      frames >= 2 && frames <= Math.ceil(seconds * (software ? 24 : rate)) + 1,
      mode + ' must wake and obey the frame budget',
    )
    assert(Math.abs(turn.scenePixels - budget) < 6000, mode + ' moving resolution ' + turn.scenePixels)
    assert.equal(turn.pixels, turn.scenePixels, 'full-screen effects must share the motion budget')
    if (software || mode === 'saver') assert(triangles > 500000 && triangles < 850000)
    else if (mode === 'fine') assert(triangles > 1200000 && triangles < 2250000)
    else assert(triangles > 650000 && triangles < 1480000)
    await wait(() => !document.body.classList.contains('moving'))
    await page.waitForTimeout(650)
    assert.equal((await read()).pixels, start.pixels, 'restore full resolution')
    await quiet(mode)
    console.log(mode, {
      stillPixels: start.pixels,
      scenePixels: turn.scenePixels,
      frames,
      seconds,
      triangles,
    })
  }
  await page.keyboard.down('w')
  await wait(() => document.body.classList.contains('moving'))
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await quiet('Hidden tab')
  const hidden = await read()
  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(600)
  assert.equal((await read()).frames - hidden.frames, 1, 'returning should redraw the room once')
  await quiet('Returned tab')
  await page.keyboard.up('w')
  const returned = await read()
  await page.setViewportSize({ width: 880, height: 530 })
  await page.waitForFunction((n) => window.work.frames > n, returned.frames, { polling: 80 })
  await page.waitForTimeout(450)
  await quiet('Resized window')
  await page.keyboard.press('Space')
  await wait(() => document.body.classList.contains('moving'))
  await wait(() => !document.body.classList.contains('moving'))
  await page.waitForTimeout(450)
  await quiet('Landing')
  await page.keyboard.down('ArrowLeft')
  await wait(() => document.body.classList.contains('moving'))
  const beforeLoss = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const context = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    canvas.addEventListener('webglcontextlost', () => setTimeout(() => context.restoreContext(), 100), {
      once: true,
    })
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        window.work.restored = true
      },
      { once: true },
    )
    context.loseContext()
    return window.work.frames
  })
  await page.keyboard.up('ArrowLeft')
  await wait(() => window.work.restored)
  await page.waitForTimeout(1500)
  assert((await read()).frames > beforeLoss, 'the room must redraw after context restoration')
  await quiet('Restored graphics')
  assert.equal(
    await page.evaluate(() => document.querySelector('canvas').getContext('webgl2').getError()),
    0,
  )
  assert.deepEqual(errors, [])
  console.log(
    'Idle checks passed after loading, turning, hiding, returning, resizing, jumping and WebGL recovery',
  )
} finally {
  await browser.close()
}
