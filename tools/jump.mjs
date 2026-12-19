import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { floorHeight } from '../src/floor.js'
import { launchBrowser } from './browser.mjs'

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(
  /<script type="module".*?<\/script>/,
  '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>',
)
const browser = await launchBrowser()
try {
  const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' })
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html })
    if (path.startsWith('/three.'))
      return route.fulfill({ path: fileURLToPath(new URL('.' + path, import.meta.resolve('three'))) })
    if (path.startsWith('/src/'))
      return route.fulfill({ path: fileURLToPath(new URL('..' + path, import.meta.url)) })
    return route.fulfill({ status: 204 })
  })
  await page.goto('http://walk.localhost')
  await page.evaluate(async () => {
    const { PerspectiveCamera } = await import('three')
    const { walk } = await import('/src/walk.js')
    const camera = new PerspectiveCamera()
    const canvas = document.createElement('canvas')
    document.body.prepend(canvas)
    document.body.classList.remove('loading')
    let drawing = true
    const controls = walk(camera, canvas, [[-0.5, -2, -0.3, 2]], () => {
      drawing = true
    })
    const play = AudioBufferSourceNode.prototype.start
    let steps = 0
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer.duration < 1) steps++
      return play.apply(this, args)
    }
    window.draw = (frames) => {
      for (let i = 0; drawing && i < frames; i++) drawing = controls.update(1 / 60)
      const { x, y, z } = camera.position
      return { x, y, z, steps, drawing }
    }
  })
  const draw = (frames = 1) => page.evaluate((n) => window.draw(n), frames)
  const { keyboard } = page
  async function keys(action, ...names) {
    for (const name of names) await keyboard[action](name)
  }
  const start = await draw()
  assert.equal((await draw()).drawing, false, 'the controller sleeps at rest')
  await keyboard.down('ArrowUp')
  assert((await draw()).drawing, 'looking up wakes the controller')
  assert.equal((await draw(120)).drawing, false, 'holding against the pitch limit lets it sleep')
  await keyboard.up('ArrowUp')
  await keys('down', 'Shift', 'w')
  const corner = await draw(600)
  assert.deepEqual([corner.x, corner.z, corner.drawing], [-5.79, -10.58, false], 'sleep at a solid corner')
  await keys('down', 's')
  await keyboard.up('w')
  const reverse = await draw(30)
  assert(reverse.x > corner.x && reverse.z > corner.z, 'reversing away from a wall wakes the controller')
  await keys('up', 'Shift', 's')
  await keyboard.press('r')
  await draw(2)
  const audio = page.locator('#audio')
  await keyboard.press('Tab')
  assert(await audio.evaluate((button) => document.activeElement === button))
  await keyboard.press('Space')
  assert.equal(await audio.getAttribute('aria-pressed'), 'true')
  assert.equal((await draw(6)).y, start.y)
  await audio.click()
  assert.equal(await audio.getAttribute('aria-pressed'), 'false')

  await keyboard.down('Space')
  assert((await draw(12)).y > start.y + 0.2)
  await keyboard.up('Space')
  await keyboard.down('Space')
  assert((await draw(11)).y > start.y)
  assert.equal((await draw(13)).y, start.y, 'no second jump in the air')
  await keyboard.down('Space')
  assert.equal((await draw()).drawing, false, 'holding Space stays grounded')
  await keyboard.up('Space')
  assert.equal(await audio.getAttribute('aria-pressed'), 'false', 'Space jumps after clicking sound')
  await audio.click()
  await keyboard.press('Space')
  await draw(6)
  await keyboard.press('r')
  const reset = await draw(12)
  assert.deepEqual([reset.x, reset.y, reset.z], [start.x, start.y, start.z], 'reset cancels flight')

  await keys('down', 'Shift', 's', 'a')
  const approach = await draw(72)
  assert.equal(floorHeight(approach.x, approach.z), 0)
  assert(approach.steps > 1)
  await keyboard.press('Space')
  const crossing = await draw(24)
  assert(floorHeight(crossing.x, crossing.z) > 0 && crossing.y > start.y + 0.2)
  assert.equal(crossing.steps, approach.steps, 'no footsteps in flight')
  const stage = await draw(12)
  assert.equal(stage.y, start.y + floorHeight(stage.x, stage.z))
  assert.equal(stage.steps, approach.steps + 1, 'one landing sound')
  await keys('up', 's', 'a')
  await draw(60)
  await keys('down', 'w', 'd')
  await keyboard.press('Space')
  const carpet = await draw(42)
  assert(floorHeight(carpet.x, carpet.z) === 0 && carpet.y === start.y)
  await keyboard.up('d')
  await keys('press', 'r', 'Space')
  const wall = await draw(24)
  assert(wall.x > -0.08 && wall.x < 0 && wall.y > start.y, 'solid wall in flight')
  await keys('up', 'w', 'Shift')
  await keyboard.press('r')
  await draw()
  await audio.focus()
  await keys('down', 'Shift', 's', 'a')
  await draw(52)
  await keyboard.press('Space')
  let prev = await draw(26)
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
  await draw(40)
  await keyboard.down('Enter')
  assert.equal((await draw(10)).y, start.y, 'holding Enter on Jump cannot launch again')
  await keyboard.up('Enter')
  const pad = await page.locator('#pad').boundingBox()
  const button = await jump.boundingBox()
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const tap = { id: 2, x: button.x + button.width / 2, y: button.y + button.height / 2 }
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
    const arrival = await draw(30)
    await touch('touchEnd')
    assert.equal(arrival.y, to)
    assert.equal(start.y + floorHeight(arrival.x, arrival.z), to)
  }
  await touchJump(1, 146, start.y, stage.y)
  await draw(60)
  await touchJump(-1, 25, stage.y, start.y)
  console.log(
    'Standing, sprinting, collision, audio, focus, reset and two-finger jumps up and down the stage passed',
  )
} finally {
  await browser.close()
}
