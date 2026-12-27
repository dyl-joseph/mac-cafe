import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { floorHeight } from '../src/floor.js'
import { launchBrowser } from './browser.mjs'

const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8').replace(
  /<script type="module".*?<\/script>/,
  '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>',
)
const browser = await launchBrowser(['--disable-gpu'])
try {
  const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' })
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html })
    if (path.startsWith('/three.'))
      return route.fulfill({ path: fileURLToPath(new URL('.' + path, import.meta.resolve('three'))) })
    if (path.endsWith('.js') || path === '/style.css')
      return route.fulfill({ path: fileURLToPath(new URL('../src' + path, import.meta.url)) })
    return route.fulfill({ status: 204 })
  })
  await page.goto('http://walk.localhost')
  await page.evaluate(async () => {
    const { PerspectiveCamera } = await import('three')
    const { walk } = await import('/walk.js')
    const camera = new PerspectiveCamera()
    const canvas = document.createElement('canvas')
    document.body.prepend(canvas)
    document.body.classList.remove('loading')
    let drawing = true
    const controls = walk(camera, canvas, [[-0.5, -2, -0.3, 2]], () => {
      drawing = true
    })
    window.draw = (frames) => {
      for (let i = 0; drawing && i < frames; i++) drawing = controls.update(1 / 60)
      const { x, y, z } = camera.position
      return { x, y, z, yaw: camera.rotation.y, pitch: camera.rotation.x, drawing }
    }
  })
  const draw = (frames = 1) => page.evaluate((n) => window.draw(n), frames)
  const { keyboard } = page
  async function keys(action, ...names) {
    for (const name of names) await keyboard[action](name)
  }
  const start = await draw()
  assert.equal((await draw()).drawing, false, 'the controller sleeps at rest')
  await page.mouse.move(500, 350)
  await page.mouse.down()
  await page.mouse.move(200, 350, { steps: 4 })
  await page.mouse.up()
  assert((await draw(60)).yaw > start.yaw + 0.8, 'a 300 px drag to the left turns the camera left')
  await keyboard.press('r')
  await draw(2)
  await keyboard.down('ArrowUp')
  assert((await draw()).drawing, 'looking up wakes the controller')
  assert.equal((await draw(120)).drawing, false, 'holding against the pitch limit lets it sleep')
  await keyboard.up('ArrowUp')
  await keys('down', 'Shift', 'w')
  const corner = await draw(2400)
  assert.deepEqual([corner.x, corner.z, corner.drawing], [-28, -51, false], 'sleep at a solid corner')
  await keys('down', 's')
  await keyboard.up('w')
  const reverse = await draw(30)
  assert(reverse.x > corner.x && reverse.z > corner.z, 'reversing away from a wall wakes the controller')
  await keys('up', 'Shift', 's')
  await keyboard.press('r')
  await draw(2)
  const button = page.locator('#reset')
  assert.equal(await page.getByRole('link', { name: 'Room 190' }).count(), 0)
  await keyboard.press('Tab')
  assert(await button.evaluate((el) => document.activeElement === el))
  await keyboard.press('Space')
  assert.equal((await draw(6)).y, start.y, 'Space presses a focused button without jumping')
  await button.click()

  await keyboard.down('Space')
  assert((await draw(12)).y > start.y + 0.2)
  await keyboard.up('Space')
  await keyboard.down('Space')
  assert((await draw(11)).y > start.y)
  assert.equal((await draw(36)).y, start.y, 'no second jump in the air')
  await keyboard.down('Space')
  assert.equal((await draw()).drawing, false, 'holding Space stays grounded')
  await keyboard.up('Space')
  await keyboard.press('Space')
  await draw(6)
  await keyboard.press('r')
  const reset = await draw(12)
  assert.deepEqual([reset.x, reset.y, reset.z], [start.x, start.y, start.z], 'reset cancels flight')

  await keys('down', 'Shift', 's', 'a')
  const approach = await draw(72)
  assert.equal(floorHeight(approach.x, approach.z), 0)
  await keyboard.press('Space')
  const crossing = await draw(24)
  assert(floorHeight(crossing.x, crossing.z) > 0 && crossing.y > start.y + 0.2)
  const stage = await draw(34)
  assert.equal(stage.y, start.y + floorHeight(stage.x, stage.z))
  await keys('up', 's', 'a')
  await draw(60)
  await keys('down', 'w', 'd')
  await keyboard.press('Space')
  const carpet = await draw(67)
  assert(floorHeight(carpet.x, carpet.z) === 0 && carpet.y === start.y)
  await keyboard.up('d')
  await keys('press', 'r', 'Space')
  const wall = await draw(24)
  assert(wall.x > -0.08 && wall.x < 0 && wall.y > start.y, 'solid wall in flight')
  await keys('up', 'w', 'Shift')
  await keyboard.press('r')
  await draw()
  await button.focus()
  await keys('down', 'Shift', 's', 'a')
  await draw(28)
  await keyboard.press('Space')
  let prev = await draw(48)
  assert(prev.y > start.y + 0.2, 'jump while moving away from the toolbar')
  let landedLow = false
  for (let i = 0; i < 20; i++) {
    const now = await draw()
    const surface = floorHeight(now.x, now.z)
    if (surface > 0 && !floorHeight(prev.x, prev.z) && prev.y < start.y + surface) landedLow = true
    assert(now.y - prev.y < 0.05, 'crossing a step late in the fall must not snap the camera')
    prev = now
  }
  assert(landedLow, 'exercise a descending approach below the first step')
  await keys('up', 'Shift', 's', 'a')
  await keyboard.press('r')
  await draw()
  await page.setViewportSize({ width: 390, height: 844 })
  const jump = page.getByRole('button', { name: 'Jump' })
  await jump.focus()
  await keyboard.down('Enter')
  assert((await draw(10)).y > start.y)
  await draw(56)
  await keyboard.down('Enter')
  assert.equal((await draw(10)).y, start.y, 'holding Enter on Jump cannot launch again')
  await keyboard.up('Enter')
  const pad = await page.locator('#pad').boundingBox()
  const box = await jump.boundingBox()
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const tap = { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 }
  async function touchJump(direction, approachFrames, from, to) {
    const steer = {
      id: 1,
      x: pad.x + pad.width / 2 - 28 * direction,
      y: pad.y + pad.height / 2 + 28 * direction,
    }
    await touch('touchStart', steer)
    const takeoff = await draw(approachFrames)
    assert.equal(takeoff.y, from)
    await touch('touchStart', steer, tap)
    await touch('touchEnd', tap)
    const peak = await draw(17)
    assert(peak.y > from + 0.37, 'jump while steering')
    assert((peak.z - takeoff.z) * direction > 0.4, 'steering continues when the jump finger lifts')
    const arrival = await draw(50)
    await touch('touchEnd')
    assert.equal(arrival.y, to)
    assert.equal(start.y + floorHeight(arrival.x, arrival.z), to)
  }
  await touchJump(1, 146, start.y, stage.y)
  await draw(60)
  await touchJump(-1, 25, stage.y, start.y)
  console.log(
    'Standing, sprinting, collision, focus, reset and two-finger jumps up and down the stage passed',
  )
  await keyboard.press('r')
  const { yaw: initial, ...origin } = await draw()
  await draw()
  const arrivals = page.locator('#arrivals')
  await arrivals.evaluate((menu) => menu.showModal())
  assert.equal((await draw(60)).drawing, false, 'reduced motion keeps the café still')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForFunction(() => window.draw(0).drawing, null, { timeout: 3000 })
  const turn = []
  for (let i = 0; i < 4; i++) {
    const { yaw, ...pose } = await draw(8 * 60)
    assert.deepEqual(pose, origin, 'only the heading should change behind the menu')
    turn.push(yaw - initial)
  }
  assert(turn[0] < 0 && turn[1] < turn[0] && turn[2] > turn[1] && Math.abs(turn[3]) < 0.0001)
  const angle = (await draw(300)).yaw
  await arrivals.evaluate((menu) => menu.close())
  assert.equal((await draw()).yaw, angle, 'entering Mac Café preserves the current angle')
  assert.equal((await draw()).drawing, false, 'leaving the menu stops the sweep')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  console.log('The opening camera turns right and back in place, respects reduced motion and stops on entry')
  const packed = readFileSync(new URL('../public/room.bin', import.meta.url))
  const { walls, support } = JSON.parse(packed.toString('utf8', 4, 4 + packed.readUInt32LE(0)))
  assert(support, 'pack the room with object heights before testing')
  await page.reload()
  await page.evaluate(
    async ({ walls, support }) => {
      const { PerspectiveCamera } = await import('three')
      const { walk, spawn } = await import('/walk.js')
      const camera = new PerspectiveCamera()
      const canvas = document.createElement('canvas')
      document.body.prepend(canvas)
      document.body.classList.remove('loading')
      const controls = walk(camera, canvas, walls, undefined, support)
      const down = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code }))
      const up = (code) => window.dispatchEvent(new KeyboardEvent('keyup', { code }))
      const press = (code) => {
        down(code)
        up(code)
      }
      const eye = camera.position
      const near = (actual, expected, tolerance, name) => {
        if (!(Math.abs(actual - expected) <= tolerance))
          throw Error(name + ' expected ' + expected + ', got ' + actual)
      }
      function startAt(x, z, tx, tz) {
        controls.suspend()
        spawn.splice(0, 6, x, 1.56, z, tx, 1.56, tz)
        press('KeyR')
        controls.update(0)
      }
      for (const cadence of [[1 / 60], [1 / 144, 1 / 24, 1 / 45, 1 / 90]]) {
        press('KeyR')
        down('ArrowRight')
        for (let i = 0; i < 130; i++) controls.update(1 / 60)
        up('ArrowRight')
        for (let i = 0; i < 40; i++) controls.update(1 / 60)
        down('KeyW')
        down('KeyD')
        for (let i = 0; i < 480; i++) controls.update(cadence[i % cadence.length])
        near(eye.z, 10.56, 0.01, 'reach the stage wall')
        const stopped = eye.clone()
        for (let i = 0; i < 120; i++) {
          if (controls.update(cadence[i % cadence.length])) throw Error('still drawing at stage wall')
          near(eye.distanceTo(stopped), 0, 0.000001, 'steady against stage wall')
        }
        up('KeyW')
        up('KeyD')
        down('KeyS')
        down('KeyA')
        for (let i = 0; i < 30; i++) controls.update(1 / 60)
        if (eye.z > 10.1) throw Error('cannot back away from stage wall')
        up('KeyS')
        up('KeyA')
      }
      controls.restore({ x: 7.44125, z: 4.73915, feet: 0, yaw: 1.43973, pitch: 0 })
      down('KeyW')
      for (let i = 0; i < 360; i++) controls.update(1 / 60)
      near(eye.x, 3.02, 0.03, 'reach the gap beside the sofa')
      near(eye.z, 4.02, 0.03, 'slide into the corner')
      if (controls.update(1 / 60)) throw Error('still drawing beside the sofa')
      down('ArrowLeft')
      for (let i = 0; i < 60; i++) controls.update(1 / 60)
      if (eye.z < 4.5) throw Error('cannot walk away while turning')
      up('ArrowLeft')
      up('KeyW')
      const turns = []
      for (const cadence of [[1 / 60], [1 / 24], [0.008, 0.032, 0.12, 0.04]]) {
        startAt(0.35, 1.12, 0.35, -2)
        down('ArrowRight')
        let yaw = camera.rotation.y
        let elapsed = 0
        for (let i = 0; elapsed < 1 - 1e-9; i++) {
          const dt = Math.min(1 - elapsed, cadence[i % cadence.length])
          controls.update(dt)
          elapsed += dt
          const delta = yaw - camera.rotation.y
          if (!(delta > 0 && delta < 2 * dt)) throw Error('turn reversed, froze or snapped at ' + elapsed)
          near(eye.y, 1.56, 0.0001, 'turn on level ground')
          yaw = camera.rotation.y
        }
        up('ArrowRight')
        for (let i = 0; i < 90; i++) controls.update(1 / 60)
        turns.push(camera.rotation.y)
      }
      for (const angle of turns) near(angle, turns[0], 0.0002, 'turn across uneven frames')

      const { places } = await import('/places.js')
      const { readView } = await import('/views.js')
      const { seats, pick } = places(walls)
      for (const [x, z, tx, y, tz, id] of [
        [0.35, 1.12, -0.66, 0.65, -1.47, 'c'],
        [-3.4, 1.35, -4.3, 0.55, 1.35, 'd'],
        [-4.42, 8, -5.07, 0.72, 8, 'piano'],
        [8.2, 8.58, 10.56, 1.76, 8.58, 'books'],
        [8.9, 7.5, 10.44, 0.95, 8.5, 'books'],
        [8.9, 9.35, 10.46, 0.84, 8.99, 'books'],
      ]) {
        startAt(x, z, tx, tz)
        camera.lookAt(tx, y, tz)
        camera.updateMatrixWorld()
        const target = pick(camera, 0, 0)
        if (!(target?.id ?? target)?.startsWith(id)) throw Error('Failed to pick ' + id)
      }
      for (const seat of seats.values()) {
        controls.restore({ seat, yaw: seat.yaw, pitch: 0.02 }, true)
        controls.update(1 / 60)
        const position = eye.clone()
        const saved = controls.view()
        press('KeyR')
        if (!controls.restore(readView(saved, seats))) throw Error('Cannot restore ' + seat.id)
        controls.update(1 / 60)
        near(eye.distanceTo(position), 0, 0.001, 'restore ' + seat.id)
        if (controls.update(1 / 60)) throw Error('still drawing at ' + seat.id)
        down('KeyW')
        controls.update(1 / 60)
        up('KeyW')
        if (controls.state.seat || eye.distanceTo(position) > 2.6 || eye.distanceTo(position) < 0.4)
          throw Error('No nearby exit for ' + seat.id)
        const link = controls.view()
        if (!controls.restore(readView(link, seats))) throw Error('Cannot revisit exit at ' + link)
      }
      if (!controls.restore({ x: -1.52, z: -7.31, feet: 0.46, yaw: Math.PI, pitch: 0 }))
        throw Error('Cannot start on the sofa')
      press('Space')
      down('KeyW')
      for (let i = 0; i < 16; i++) controls.update(1 / 60)
      up('KeyW')
      for (let i = 0; i < 120; i++) controls.update(1 / 60)
      near(controls.state.feet, 0, 0.001, 'land next to the sofa')
      const landing = eye.clone()
      const link = controls.view()
      press('KeyR')
      if (!controls.restore(readView(link, seats))) throw Error('Cannot revisit landing ' + link)
      near(eye.distanceTo(landing), 0, 0.001, 'restore landing')
      const pianoCorner = readView('#view=1,-5.79,8.96628,0.27,2.52784,-0.09815', seats)
      if (!controls.restore(pianoCorner)) throw Error('Cannot restore the corner beside the piano')
      controls.update(1 / 60)
      near(eye.z, pianoCorner.z, 0.02, 'restore beside piano')
      for (const hash of [
        '#view=1,c999,1,1',
        '#view=1,0,0,,0,0',
        '#view=1,NaN,0,0,0,0',
        '#view=1,0,0,0,1,8',
        '#view=1,6.1,0.635,0,0,0',
        '#view=1,-1.52,-7.31,0,0,0',
        '#view=1,900,0,0,0,0',
      ]) {
        const view = readView(hash, seats)
        if (view && controls.restore(view)) throw Error('Accepted unsafe link ' + hash)
      }
      const objects = [
        ['desk', -3.53, 1.35, -4.91, 1.35, 0.75],
        ['chair seat', -3.53, 1.35, -4.3, 1.35, 0.445],
        ['chair back', -3.53, 1.35, -4.06, 1.35, 0.85],
        ['sofa cushion', -1.52, -8.25, -1.52, -7.31, 0.46],
        ['sofa back', -1.52, -8.25, -1.52, -7.68, 0.9],
        ['backpack', -0.28, -2.65, -0.685, -2.481, 0.487],
        ['backpack on desk', -3.72, -2.35, -4.92, -2.37, 1.225],
        ['piano bench', -4.42, 8, -5.07, 8, 0.782],
        ['piano lid', -4.42, 8, -5.79, 8, 1.514],
        ['lectern', -4.7, 9.53, -5.54, 9.53, 1.51],
        ['divider rail', 3.23, 8.81, 3.23, 9.69, 1.098],
        ['heater', -4.83, 0.31, -5.79, 0.31, 0.365],
        ['ice ledge', 9.66, -0.49, 10.15, -0.49, 1.35],
        ['ice unit', 9.66, -0.49, 10.48, -0.49, 2.1],
        ['dispenser', 10.13, -2.72, 10.67, -2.72, 1.656],
        ['recycling bin', 7.24, 9.83, 7.24, 10.57, 0.83],
        ['vent', 9.96, 1.68, 10.65, 1.68, 0.93],
        ['empty cart', 7.9, -7.33, 7.9, -8.01, 0.167],
        ['chair stack', 8.52, -7.34, 8.52, -8.07, 1.639],
        ['cart handle', 7.9, -7.33, 7.9, -7.87, 1.878],
        ['bottle', -0.01, 2.18, -0.564, 2.16, 0.693],
      ]
      for (const hz of [24, 30, 60]) {
        const step = () => {
          const drawing = controls.update(1 / hz)
          if (!(eye.y <= 3.501)) throw Error('camera crossed ceiling clearance')
          return drawing
        }
        const advance = (n) => {
          for (let i = 0; i < n; i++) step()
        }
        for (const [name, x, z, tx, tz, height] of objects) {
          startAt(x, z, tx, tz)
          press('Space')
          down('KeyW')
          for (let i = 0; i < hz * 1.2 && Math.hypot(tx - eye.x, tz - eye.z) > 0.12; i++) step()
          up('KeyW')
          advance(2 * hz)
          near(controls.state.feet, height, 0.014, name + ' at ' + hz + ' Hz')
          if (height < 1.7) near(eye.y, 1.56 + height, 0.014, name + ' eye height')
          else if (!(eye.y > height + 1.2)) throw Error(name + ' crouch went too low')
          if (step()) throw Error(name + ' failed to settle')
          const y = eye.y
          controls.suspend()
          near(eye.y, y, 0.001, name + ' on suspend')
          if (name !== 'bottle') continue
          down('KeyS')
          advance(Math.round(hz * 0.115))
          up('KeyS')
          advance(hz)
          near(eye.y, 1.991, 0.001, 'side table')
          down('KeyS')
          let falling = false
          for (let i = 0; i < hz; i++) {
            const before = eye.y
            step()
            if (eye.y > before + 0.001) throw Error('jump during a fall')
            if (!falling && eye.y < 1.95 && eye.y > 1.6) {
              falling = true
              press('Space')
            }
          }
          up('KeyS')
          if (!falling) throw Error('no free fall from table')
          near(eye.y, 1.56, 0.001, 'carpet')
        }
      }

      startAt(-3.53, 1.35, -4.91, 1.35)
      down('KeyW')
      for (let i = 0; i < 10; i++) controls.update(0.21)
      up('KeyW')
      if (!(eye.x > -4 && eye.y === 1.56)) throw Error('walked through chair on floor')
      startAt(5.25, 0.635, 6.1, 0.635)
      down('ShiftLeft')
      down('KeyW')
      press('Space')
      for (let i = 0; i < 10; i++) {
        controls.update(0.21)
        if (!(eye.x <= 5.589)) throw Error('jumped through a column')
      }
      up('KeyW')
      up('ShiftLeft')
      startAt(9.66, -0.49, 10.5, -0.49)
      window.draw = (n) => {
        for (let i = 0; i < n; i++) controls.update(1 / 60)
        return { x: eye.x, y: eye.y, feet: controls.state.feet }
      }
    },
    { walls, support },
  )
  const steer = { id: 1, x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 - 35 }
  await touch('touchStart', steer)
  await touch('touchStart', steer, tap)
  await touch('touchEnd', tap)
  const ice = await draw(120)
  await touch('touchEnd')
  assert(ice.x > 10.3 && ice.feet === 2.1 && ice.y < 3.51, 'two-finger jump to top of ice unit')
  console.log('Room objects, stacked props, falls, ceilings, solid columns and touch landings passed')
} finally {
  await browser.close()
}
