import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { launchBrowser, openScene } from './browser.mjs'
import { devUrl } from './dev.mjs'

const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push('Request failed ' + r.url().slice(0, 80)))
  page.on('response', (r) => {
    if (!r.ok() && (r.status() < 300 || r.status() >= 400))
      errors.push(r.status() + ' ' + r.url().slice(0, 80))
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /^(Unable to load|WebGL: INVALID_)/.test(msg.text()))
      errors.push(msg.text().slice(0, 250))
  })
  function loseGraphics() {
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
  }
  function trackWork() {
    const stats = (window.work = {
      frames: 0,
      draws: 0,
      triangles: 0,
      reflected: 0,
      callbacks: 0,
      programs: 0,
      uploads: 0,
      buffers: 0,
      targets: 0,
      sceneTargets: 0,
      releasedTargets: 0,
      shadowColors: 0,
      releasedColors: 0,
      repeatedImages: 0,
      scenePixels: 0,
      smallestScene: Infinity,
      largestScene: 0,
      primary: 0,
      changedMeshes: 0,
    })
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) =>
      raf((t) => {
        stats.callbacks++
        f(t)
      })
    const gl = WebGL2RenderingContext.prototype
    const link = gl.linkProgram
    gl.linkProgram = function (program) {
      stats.programs++
      return link.call(this, program)
    }
    const images = new WeakMap()
    const textures = new WeakMap()
    const chains = (window.sceneMipmaps = [])
    const allocate = gl.texStorage2D
    gl.texStorage2D = function (target, levels, format, width, height) {
      if (target === this.TEXTURE_2D) {
        const texture = this.getParameter(this.TEXTURE_BINDING_2D)
        if (texture) textures.set(texture, { levels: Math.trunc(levels), width, height, rows: 0, builds: [] })
      }
      return allocate.apply(this, arguments)
    }
    const generate = gl.generateMipmap
    gl.generateMipmap = function (target) {
      if (target === this.TEXTURE_2D) {
        const chain = textures.get(this.getParameter(this.TEXTURE_BINDING_2D))
        if (chain) chain.builds.push(chain.rows)
      }
      return generate.call(this, target)
    }
    const upload = gl.texSubImage2D
    gl.texSubImage2D = function (...args) {
      stats.uploads++
      const pixels = args.at(-1)
      if (pixels instanceof ImageBitmap && args[1] === 0) {
        const texture = this.getParameter(this.TEXTURE_BINDING_2D)
        const chain = textures.get(texture)
        if (args[3] === 0 && texture) {
          if (images.get(texture) === pixels) stats.repeatedImages++
          images.set(texture, pixels)
          chains.push(chain)
        }
        if (chain) chain.rows += args[5]
      }
      return upload.apply(this, args)
    }
    // The shadow pass is the only user of empty, single-channel R8 targets.
    const colors = new WeakSet()
    const sceneTargets = new WeakSet()
    const image = gl.texImage2D
    gl.texImage2D = function (...args) {
      if (args[0] === this.TEXTURE_2D && args[8] === null) stats.targets++
      const fullSize = args[3] === this.drawingBufferWidth && args[4] === this.drawingBufferHeight
      if (args[0] === this.TEXTURE_2D && fullSize && args[8] === null) {
        sceneTargets.add(this.getParameter(this.TEXTURE_BINDING_2D))
        stats.sceneTargets++
      }
      if (args[0] === this.TEXTURE_2D && args[2] === this.R8 && args[8] === null) {
        colors.add(this.getParameter(this.TEXTURE_BINDING_2D))
        stats.shadowColors++
      }
      return image.apply(this, args)
    }
    const drop = gl.deleteTexture
    gl.deleteTexture = function (texture) {
      if (colors.delete(texture)) stats.releasedColors++
      if (sceneTargets.delete(texture)) stats.releasedTargets++
      return drop.call(this, texture)
    }
    const triangleCounts = new WeakMap()
    const bindArray = gl.bindVertexArray
    let vertexArray
    gl.bindVertexArray = function (array) {
      vertexArray = array
      return bindArray.call(this, array)
    }
    let pixels = 0
    const staging = (window.staging = { opening: [], indices: [], triangles: 0 })
    const buffer = gl.bufferData
    gl.bufferData = function (target, data, ...args) {
      stats.buffers++
      if (pixels === 1 && target === this.ELEMENT_ARRAY_BUFFER) {
        if (!window.ready) staging.opening.push(data.length)
        staging.indices.push(data.length)
      }
      return buffer.call(this, target, data, ...args)
    }
    const setViewport = gl.viewport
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
        const triangles = args[0] === this.TRIANGLES ? args[name === 'drawElements' ? 1 : 2] / 3 : 0
        stats.triangles += triangles
        if (pixels === 1 && name === 'drawElements') staging.triangles += triangles
        if (screen) {
          stats.frames++
          stats.smallestScene = Math.min(stats.smallestScene, stats.primary)
          stats.largestScene = Math.max(stats.largestScene, stats.primary)
          stats.primary = 0
        } else if (pixels === this.drawingBufferWidth * this.drawingBufferHeight) {
          if (vertexArray && name === 'drawElements') {
            if (!triangleCounts.has(vertexArray)) triangleCounts.set(vertexArray, triangles)
            else if (triangleCounts.get(vertexArray) !== triangles) stats.changedMeshes++
          }
          stats.primary += triangles
          stats.scenePixels = pixels
        } else if (pixels > 1) stats.reflected += triangles
        return draw.apply(this, args)
      }
    }
  }
  await page.addInitScript(trackWork)
  if (process.env.OFFLINE) {
    await page.context().setOffline(true)
    await openScene(page, new URL('../release/Mac-Cafe.html', import.meta.url).href, {
      navigationTimeout: 30000,
    })
  } else await openScene(page, process.env.URL || devUrl)
  const wait = (fn) => page.waitForFunction(fn, null, { polling: 70, timeout: 90000 })
  await wait(() => window.loaded)
  const room = readFileSync(new URL('../public/room.bin', import.meta.url))
  const { meshes } = JSON.parse(room.toString('utf8', 4, 4 + room.readUInt32LE(0)))
  const staged = await page.evaluate(() => window.staging)
  const counts = (batches) => batches.map((mesh) => mesh.indices).sort()
  assert.deepEqual(staged.opening.sort(), counts(meshes.filter((mesh) => mesh.zone === 'cafe')))
  assert.deepEqual(staged.indices.sort(), counts(meshes))
  assert.equal(staged.triangles, 0, 'mesh upload drew invisible triangles')
  const read = () =>
    page.evaluate(() => ({
      ...window.work,
      pixels: document.querySelector('canvas').width * document.querySelector('canvas').height,
      time: performance.now(),
    }))
  async function quiet(label) {
    const a = await read()
    await page.waitForTimeout(750)
    const b = await read()
    assert.equal(b.draws, a.draws, label + ' issued GPU draws')
    assert.equal(b.callbacks, a.callbacks, label + ' kept requesting animation frames')
  }
  async function checkImages() {
    assert.equal((await read()).repeatedImages, 0, 'uploaded the same image to one GPU texture twice')
    const chains = await page.evaluate(() => window.sceneMipmaps)
    assert(chains.length > 0, 'expected scene images')
    for (const { levels, width, height, builds, rows } of chains) {
      assert.equal(levels, 1 + Math.floor(Math.log2(Math.max(width, height))))
      assert.equal(rows, height)
      assert.deepEqual(builds, [height], 'build each mip chain once after uploading the image')
    }
  }
  await checkImages()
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
  assert.equal(await quality.inputValue(), 'fine')
  assert((await read()).frames > 0, 'the room must draw before it goes idle')
  await quiet('Starting view')
  const loaded = await read()
  assert(loaded.shadowColors > 0, 'expected sunlight capture')
  assert.equal(loaded.releasedColors, loaded.shadowColors, 'unused shadow colors stayed allocated')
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
  for (const [mode, rate] of [
    ['saver', 30],
    ['fine', 60],
    ['balanced', 60],
  ]) {
    if (mode !== (await quality.inputValue())) await quality.selectOption(mode)
    const start = await read()
    const expected = software
      ? 680000
      : mode === 'saver'
        ? compact
          ? 1280000
          : 1920000
        : compact && mode === 'balanced'
          ? 3200000
          : 1280 * 800 * 4
    assert(Math.abs(start.pixels - expected) < 6000, mode + ' resting resolution')
    await page.evaluate(() => {
      window.work.scenePixels = 0
      window.work.largestScene = 0
      window.work.smallestScene = Infinity
    })
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(1500)
    const turn = await read()
    await page.keyboard.up('ArrowRight')
    const frames = turn.frames - start.frames
    const seconds = (turn.time - start.time) * 0.001
    const triangles = Math.round((turn.triangles - start.triangles) / frames)
    assert(
      frames >= 2 && frames <= Math.ceil(seconds * (software ? 24 : rate)) + 1,
      mode + ' must wake and obey the frame budget',
    )
    assert.equal(turn.scenePixels, start.pixels, mode + ' must keep native scene pixels through a turn')
    assert.equal(turn.pixels, start.pixels, mode + ' must not resize while turning')
    assert.equal(turn.programs, start.programs, mode + ' linked new programs while turning')
    assert.equal(turn.uploads, start.uploads, mode + ' uploaded new textures while turning')
    assert(turn.smallestScene > 0, mode + ' omitted the room during a turn')
    assert.equal(turn.changedMeshes, 0, mode + ' changed mesh detail while turning')
    await wait(() => !document.body.classList.contains('moving'))
    await page.waitForTimeout(650)
    const stopped = await read()
    assert.equal(stopped.pixels, start.pixels, 'hold resolution after stopping')
    assert.equal(stopped.changedMeshes, 0, mode + ' changed mesh detail after stopping')
    await quiet(mode)
    console.log(mode, {
      stillPixels: start.pixels,
      scenePixels: turn.scenePixels,
      foreground: [turn.smallestScene, turn.largestScene],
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
  const beforeLoss = await page.evaluate(loseGraphics)
  await page.keyboard.up('ArrowLeft')
  await wait(() => window.work.restored)
  await page.waitForTimeout(1500)
  assert((await read()).frames > beforeLoss, 'the room must redraw after context restoration')
  await checkImages()
  await quiet('Restored graphics')
  const recovered = await read()
  assert.equal(recovered.shadowColors, 2 * loaded.shadowColors, 'expected sunlight capture after recovery')
  assert.equal(recovered.releasedColors, recovered.shadowColors, 'restoration leaked shadow colors')
  assert.equal(await page.evaluate(() => document.querySelector('canvas').getContext('webgl2').getError()), 0)
  const link = new URL(page.url())
  await page.close()

  const phone = await browser.newPage({
    viewport: { width: 932, height: 430 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  })
  link.searchParams.delete('quality')
  link.hash = 'cafe'
  phone.on('pageerror', (e) => errors.push(e.message))
  const work = () => phone.evaluate(() => window.work)
  const cdp = await phone.context().newCDPSession(phone)
  const finger = (type, x) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 190 }] : [] })
  if (process.env.OFFLINE) await phone.context().setOffline(true)
  await phone.addInitScript(trackWork)
  await openScene(phone, link.href)
  const opening = await phone.evaluate(() => window.staging.opening)
  assert.deepEqual(opening.sort(), counts(meshes), 'every room must be ready at entry on phones')
  async function firstTurn() {
    const before = await work()
    const center = phone.viewportSize().width / 2
    for (let swipe = 0; swipe < 4; swipe++) {
      await finger('touchStart', center - 168)
      const { targets } = await work()
      for (let x = center - 126; x <= center + 168; x += 42) {
        const { frames } = await work()
        await finger('touchMove', x)
        await phone.waitForFunction(
          (n) => window.work.frames > n && document.body.classList.contains('moving'),
          frames,
        )
      }
      await finger('touchEnd')
      await phone.waitForFunction(() => !document.body.classList.contains('moving'))
      assert.equal((await work()).targets, targets, 'allocated a render target during a swipe')
    }
    const after = await work()
    assert(after.smallestScene > 0, 'omitted the room during the first turn')
    assert.equal(after.uploads, before.uploads, 'uploaded textures during the first turn')
    assert.equal(after.buffers, before.buffers, 'uploaded geometry during the first turn')
    assert.equal(after.programs, before.programs, 'linked shaders during the first turn')
  }
  await firstTurn()
  await phone.waitForFunction(() => window.loaded, null, { timeout: 90000 })
  const mode = phone.getByLabel('Rendering quality')
  assert.notEqual(await mode.inputValue(), 'fine', 'touch screens should start with a lighter preset')
  await mode.selectOption('balanced')
  const start = await work()
  const scale = Math.sqrt((software ? 680000 : 1280000) / (932 * 430))
  assert.equal(start.scenePixels, Math.round(932 * scale) * Math.round(430 * scale))
  await phone.waitForFunction((n) => window.work.releasedTargets > n, start.releasedTargets)
  await finger('touchStart', 160)
  const pressed = await work()
  assert(pressed.sceneTargets > start.sceneTargets, 'reserve the released scene target on touch')
  await phone.waitForTimeout(1500)
  const held = await work()
  assert.equal(held.frames, start.frames, 'a stationary touch should not draw a frame')
  assert.equal(held.releasedTargets, pressed.releasedTargets, 'released the target under a stationary finger')
  for (let x = 200; x <= 840; x += 40) await finger('touchMove', x)
  await finger('touchEnd')
  await phone.waitForFunction(() => !document.body.classList.contains('moving'))
  const turned = await work()
  assert(turned.frames > start.frames, 'the swipe should draw a new view')
  assert.equal(turned.sceneTargets, pressed.sceneTargets, 'allocated the scene target during the turn')
  assert.equal(turned.reflected, start.reflected, 'a phone turn should render the room only once per frame')
  assert.equal(turned.scenePixels, start.scenePixels)
  await mode.selectOption('fine')
  if (!software) assert.equal((await work()).scenePixels, 932 * 430 * 9, 'honor High detail on phones')
  link.hash = 'hall'
  await phone.setViewportSize({ width: 393, height: 852 })
  link.searchParams.set('quality', 'balanced')
  await openScene(phone, link.href)
  await mode.selectOption('fine')
  await firstTurn()
  link.searchParams.set('quality', 'fine')
  await openScene(phone, link.href)
  assert.equal(await mode.inputValue(), 'fine')
  await firstTurn()
  await phone.evaluate(loseGraphics)
  await phone.waitForFunction(() => window.work.restored && !document.body.classList.contains('loading'))
  await firstTurn()
  await phone.close()

  if (!software && !process.env.OFFLINE) {
    for (const [query, picked] of [
      ['', 'saver'],
      ['?quality=fine', 'fine'],
    ]) {
      const slow = await browser.newPage({ viewport: { width: 640, height: 400 } })
      await slow.addInitScript(() => {
        const gl = WebGL2RenderingContext.prototype
        const { fenceSync, getSyncParameter } = gl
        const started = new WeakMap()
        gl.fenceSync = function (...args) {
          const fence = fenceSync.apply(this, args)
          started.set(fence, performance.now())
          return fence
        }
        gl.getSyncParameter = function (fence, name) {
          return performance.now() - started.get(fence) < 60
            ? this.UNSIGNALED
            : getSyncParameter.call(this, fence, name)
        }
      })
      await openScene(slow, new URL(query, process.env.URL || devUrl).href)
      assert.equal(await slow.getByLabel('Rendering quality').inputValue(), picked, 'slow graphics ' + query)
      await slow.close()
    }
    console.log('Slow graphics open in Power saver unless the link asks for more')
  }
  assert.deepEqual(errors, [])
  console.log(
    'Idle checks passed after loading, turning, hiding, returning, resizing, jumping and WebGL recovery',
  )
} finally {
  await browser.close()
}
