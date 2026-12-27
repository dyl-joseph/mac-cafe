import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { launchBrowser, measurePhoto } from './browser.mjs'
import { devUrl } from './dev.mjs'
import { floorHeight, openZones } from '../src/floor.js'
import { viewLink } from '../src/views.js'

if (!openZones.includes('lobby')) {
  console.log('The hall is closed. Run tools/closed.mjs instead.')
  process.exit()
}
const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
const offline = process.env.OFFLINE
const file = process.env.FULL ? 'Mac-Cafe-Full.html' : 'Mac-Cafe.html'
const base = offline ? new URL('../release/' + file, import.meta.url).href : process.env.URL || devUrl
const shots = process.env.SHOTS
if (shots) mkdirSync(shots, { recursive: true })
const errors = []
const uhd = process.env.UHD
const desktopSize = uhd ? { width: 3840, height: 2160 } : { width: 1440, height: 900 }
const reception = '#view=1,9.15,25.4,0,-0.588,-0.037'
const links = {}
const location = '#location h1'

async function room(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : desktopSize,
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /Unable to load scene|WebGL: INVALID_/.test(msg.text()))
      errors.push(msg.text().slice(0, 260))
  })
  if (uhd && !mobile)
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype
      const draw = gl.drawElements,
        viewport = gl.viewport
      let fullFrame = false
      window.fullSizeDraws = 0
      gl.viewport = function (x, y, w, h) {
        fullFrame = w === 3840 && h === 2160
        return viewport.call(this, x, y, w, h)
      }
      gl.drawElements = function (mode, count, type, offset) {
        if (fullFrame && mode === this.TRIANGLES && count > 1200) window.fullSizeDraws++
        return draw.call(this, mode, count, type, offset)
      }
    })
  if (offline) await page.context().setOffline(true)
  await page.goto(base + '?quality=fine' + (mobile ? '#hall' : reception), { timeout: 120000 })
  await page.waitForFunction(() => window.loaded, null, { timeout: 120000 })
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#still')).opacity === '0')
  assert.equal(await page.locator('#quality').inputValue(), 'fine')
  assert.equal(await page.locator(location).textContent(), 'Lobby')
  return page
}

async function chooseLobby(page, touch) {
  const address = page.url()
  for (const name of ['Places', 'Open Lobby']) {
    const button = page.getByRole('button', { name, exact: true })
    if (touch) await button.tap()
    else await button.click()
  }
  assert.equal(await page.locator(location).textContent(), 'Lobby')
  assert.equal(page.url(), address)
  assert(await page.locator('#arrivals').isHidden())
}

async function openView(page, destination, fragment) {
  await page.evaluate(
    (hash) =>
      new Promise((resolve) => {
        if (window.location.hash === hash) return resolve()
        window.addEventListener(
          'hashchange',
          () => requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          { once: true },
        )
        window.location.hash = hash
      }),
    fragment,
  )
  assert.equal(await page.locator(location).textContent(), destination, fragment)
}

function go(page, destination, x, z, yaw, pitch = 0) {
  return openView(page, destination, viewLink({ x, z, feet: floorHeight(x, z) }, yaw, pitch))
}

async function walkTo(page, name) {
  const before = uhd && (await page.evaluate(() => window.fullSizeDraws))
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(
      (expected) => document.querySelector('#location h1').textContent === expected,
      name,
      { timeout: 8500 },
    )
  } finally {
    await page.keyboard.up('w')
  }
  if (uhd) {
    const { count, size } = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      return { count: window.fullSizeDraws, size: [canvas.width, canvas.height] }
    })
    assert.deepEqual(size, [3840, 2160])
    assert(count > before, 'Expected 4K mesh draws on approach to ' + name)
    console.log('3840 × 2160 scene and display buffers entering', name)
  }
}

async function shot(page, name) {
  if (!shots) return
  await page.waitForTimeout(520)
  await page.waitForFunction(() => document.getElementById('notice').hidden)
  if (name !== 'cafe' && !name.startsWith('touch-')) {
    links[name] = new URL(page.url()).hash
    assert(links[name].startsWith('#view='), name)
  }
  await page.screenshot({ path: shots + '/' + name + '.jpg', quality: 95 })
}

async function checkPlaster(page) {
  const { width, height } = desktopSize
  const clip = {
    x: Math.round(width * 0.12),
    y: Math.round(height * 0.22),
    width: Math.round(width * 0.2),
    height: Math.round(height * 0.54),
  }
  const { data } = PNG.sync.read(await page.screenshot({ clip }))
  const radius = Math.round(height * 0.048)
  const dx = radius * 4,
    dy = dx * clip.width
  let total = 0,
    samples = 0
  for (let y = radius; y < clip.height - radius; y++) {
    for (let x = radius; x < clip.width - radius; x++) {
      const i = (y * clip.width + x) * 4 + 1
      const neighbors = (data[i - dx] + data[i + dx] + data[i - dy] + data[i + dy]) / 4
      total += Math.abs(data[i] - neighbors)
      samples++
    }
  }
  const noise = total / samples
  console.log('Café ceiling variation left of the light panel', noise.toFixed(3))
  assert(noise < 1.5, 'Mottled café ceiling. Check the lighting bake sample count.')
}

async function checkDaylight(page) {
  const { width, height } = desktopSize
  const radius = Math.round(height * 0.053)
  const clip = { x: width / 2 - radius, y: height / 2 - radius, width: 2 * radius, height: 2 * radius }
  for (const [target, room, x, z, yaw, pitch, limit] of [
    ['roller shade', 'Smitty', -2.1, 29.3, -3.069, 0.045, 224],
    ['vestibule glass', 'Foyer', 9.16, 28.54, 3.002, 0.016, 190],
    ['garden glass', 'Mail Alcove', 5.59, 14.72, Math.PI / 2, -0.018, 190],
  ]) {
    await go(page, room, x, z, yaw, pitch)
    assert.notEqual(await page.locator('#notice').textContent(), 'This spot is unavailable.', target)
    const { data } = PNG.sync.read(await page.screenshot({ clip }))
    let sum = 0
    for (let i = 1; i < data.length; i += 4) sum += data[i]
    const mean = sum / (data.length / 4)
    console.log('Mean green channel at ' + target, mean.toFixed(1))
    assert(mean > 85 && mean < limit, 'Check transmitted light through the ' + target)
  }
}

async function checkDoorFinish(page) {
  const { width, height } = desktopSize
  const size = Math.round(height * 0.044)
  const clip = { x: (width - height) / 2, y: Math.round(height * 0.33), width: height, height: size }
  const strip = PNG.sync.read(await page.screenshot({ clip }))
  function luma(offset) {
    const left = Math.round(strip.width * (0.5 + offset) - size / 2)
    let total = 0
    for (let y = 0; y < size; y++) {
      for (let x = left; x < left + size; x++) {
        const i = 4 * (y * strip.width + x)
        total += 0.2126 * strip.data[i] + 0.7152 * strip.data[i + 1] + 0.0722 * strip.data[i + 2]
      }
    }
    return total / (size * size)
  }
  for (const side of [-1, 1]) {
    const door = luma(side * 0.445)
    const wall = luma(side * 0.216)
    const ratio = door / wall
    console.log('Restroom door relative to the adjacent wall', ratio.toFixed(3))
    assert(ratio > 0.5 && ratio < 0.775, 'Check the oak finish beside the lobby display')
  }
}

async function brightness(page) {
  const jpeg = await page.screenshot({ type: 'jpeg', quality: 90 })
  const src = 'data:image/jpeg;base64,' + jpeg.toString('base64')
  const { mean, range } = await page.evaluate(measurePhoto, { src })
  assert(range > 40, 'Expected the reception counter and lit walls')
  return mean
}

try {
  const desktop = await room(false)
  await shot(desktop, 'desk')
  const first = await brightness(desktop)
  await go(desktop, 'Vestibule', 8.93, 33.78, Math.PI)
  await openView(desktop, 'Lobby', reception)
  const again = await brightness(desktop)
  assert(Math.abs(first - again) < 1, `Reception brightness changed from ${first} to ${again}`)
  console.log('Reception brightness on first load and after the vestibule', first, again)
  await desktop.keyboard.press('r')
  assert.equal(await desktop.locator(location).textContent(), 'Mac Café')
  links.cafe = '#cafe'
  await shot(desktop, 'cafe')
  await chooseLobby(desktop, false)
  async function visit(name, room, ...pose) {
    await go(desktop, room, ...pose)
    assert.notEqual(await desktop.locator('#notice').textContent(), 'This spot is unavailable.', name)
    await shot(desktop, name)
  }
  async function sit(name, room, id, yaw, pitch) {
    await openView(desktop, room, viewLink({ seat: { id } }, yaw, pitch))
    assert(await desktop.locator('#stand').isVisible(), 'Could not sit at ' + name)
    await shot(desktop, name)
    await desktop.keyboard.press('Space')
    assert(await desktop.locator('#stand').isHidden(), 'Could not stand at ' + name)
    assert.equal(await desktop.locator(location).textContent(), room)
  }
  await visit('ceiling', 'Mac Café', -1.21, -2.66, 0.1, 1.403)
  await checkPlaster(desktop)
  await checkDaylight(desktop)
  await visit('windows', 'Mac Café', -3.8, 2.19, 1.49, 0.11)
  await visit('doors', 'Mac Café', 9.15, 6.3, Math.PI, -0.05)
  await go(desktop, 'Mac Café', 9.15, 9.76, Math.PI)
  await walkTo(desktop, 'Lobby')
  await visit('hall', 'Lobby', 9.15, 12.3, Math.PI, -0.019)
  await go(desktop, 'Lobby', 9.15, 15.08, Math.PI / 2)
  await walkTo(desktop, 'Mail Alcove')
  await visit('mail', 'Mail Alcove', 7.23, 15.12, 1.526, -0.045)
  await visit('cubbies', 'Mail Alcove', 4.22, 15.72, -0.489, -0.157)
  await visit('fountains', 'Mail Alcove', 4.67, 14.56, -2.776, -0.213)
  await visit('main-stairs', 'Lobby', 8.61, 16.31, -2.075, -0.134)
  await visit('trophies', 'Lobby', 10.21, 17.65, 1.511, -0.114)
  await visit('restrooms', 'Lobby', 9.22, 24.31, 0.418, -0.046)
  await visit('kiosk', 'Lobby', 10.38, 20.3, 1.563, -0.083)
  await checkDoorFinish(desktop)
  await visit('counter', 'Lobby', 12.26, 23.54, -0.29, -0.165)
  await visit('map', 'Lobby', 7.12, 23.13, 2.555, 0.166)
  await visit('ramp', 'Lobby', 9.25, 23.876, 1.587, -0.026)
  await visit('landing', 'Lobby', 1.53, 23.73, -Math.PI / 2, -0.092)
  await visit('stairs', 'Lobby', 10.47, 23.39, -1.545, -0.06)
  await visit('foyer', 'Lobby', 9.06, 23.02, 2.966, -0.025)
  await go(desktop, 'Lobby', 9.15, 25.85, Math.PI)
  await walkTo(desktop, 'Foyer')
  await visit('foyer-wall', 'Foyer', 10.15, 26.59, 2.065, -0.015)
  await go(desktop, 'Foyer', 9.15, 31.45, Math.PI)
  await walkTo(desktop, 'Vestibule')
  await visit('vestibule', 'Vestibule', 8.93, 33.78, -0.019, -0.019)
  await sit('bench', 'Foyer', 'lobby1', 1.88, -0.045)
  await visit('smitty-doors', 'Foyer', 8.8, 30.75, Math.PI / 2, -0.03)
  await walkTo(desktop, 'Smitty')
  await visit('smitty', 'Smitty', 6.1, 30.75, 1.65, -0.081)
  await visit('pool', 'Smitty', 2.58, 30.75, 2.03, -0.25)
  await visit('table-tennis', 'Smitty', -2.1, 29.3, -2.698, -0.135)
  await visit('machines', 'Smitty', -0.08, 30.87, 1.683, -0.077)
  await visit('drinks', 'Smitty', -2.34, 32.146, 1.57, -0.521)
  await visit('piano', 'Smitty', 1.964, 29.44, 1.5435, -0.098)
  await sit('sofa', 'Smitty', 's41', 2.51, -0.03)
  await openView(desktop, 'Smitty', viewLink({ seat: { id: 'park00' } }, 0, 0))
  assert.equal(await desktop.locator('#notice').textContent(), 'This spot is unavailable.')
  if (shots) writeFileSync(shots + '/views.json', JSON.stringify(links, null, 2))
  for (const [x, z] of [
    [8.66, 42],
    [-10, 15.9],
    [-10, -32],
    [11.51, 17.36],
    [15.39, 15.93],
    [13.45, 28],
    [15.43, 25.27],
    [-10, 22],
    [-4.7, 34.1],
    [0, 20],
    [24, 12],
    [13.2, 20.35],
    [10.49, 32.52],
    [0.57, 23.73],
    [4.31, 25.25],
    [21.4, 24.55],
  ]) {
    await go(desktop, 'Smitty', x, z, 0)
    assert(await desktop.locator('#notice').isVisible(), 'Expected a warning for ' + [x, z])
    assert.equal(await desktop.locator('#notice').textContent(), 'This spot is unavailable.')
  }
  await desktop.locator('#reset').click()
  assert.equal(await desktop.locator(location).textContent(), 'Mac Café')
  await desktop.close()
  console.log(
    'High detail, saved views, five indoor transitions, location changes, excluded rooms and reset passed',
  )

  const touch = await room(true)
  await touch.locator('#reset').tap()
  await go(touch, 'Mac Café', 11.51, 17.36, 0)
  const warning = touch.getByText('This spot is unavailable.', { exact: true })
  assert(await warning.isVisible())
  await chooseLobby(touch, true)
  assert(await warning.isHidden(), 'The old stair warning still covers reception')
  await go(touch, 'Mail Alcove', 7.23, 15.12, 1.526, -0.045)
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [568, 320],
  ]) {
    await touch.setViewportSize({ width, height })
    await touch.waitForTimeout(250)
    const title = touch.locator(location)
    const heading = await title.boundingBox()
    assert(
      await title.evaluate((el) => el.clientHeight < 1.4 * parseFloat(getComputedStyle(el).lineHeight)),
      'Wrapped title at ' + width,
    )
    assert(
      heading &&
        heading.x >= 0 &&
        heading.y >= 0 &&
        heading.x + heading.width <= width &&
        heading.y + heading.height <= height,
      'Mail Alcove heading at ' + width,
    )
    await shot(touch, 'touch-' + width)
  }
  await touch.setViewportSize({ width: 390, height: 844 })
  await go(touch, 'Mac Café', 9.15, 9.76, Math.PI)
  const pad = await touch.locator('#pad').boundingBox()
  const cdp = await touch.context().newCDPSession(touch)
  const point = { x: Math.round(pad.x + pad.width / 2), y: Math.round(pad.y + pad.height / 2) - 39 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  await touch.waitForFunction(() => document.querySelector('#location h1').textContent === 'Lobby', null, {
    timeout: 8500,
  })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await touch.waitForFunction(() => !document.body.classList.contains('moving'))
  await shot(touch, 'touch-lobby')
  await touch.close()
  assert.deepEqual(errors, [])
  console.log('Touch walk from the café into the lobby and narrow screens passed')
} finally {
  await browser.close()
}
