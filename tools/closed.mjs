import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { PNG } from 'pngjs'
import { launchBrowser } from './browser.mjs'
import { devUrl } from './dev.mjs'
import { floorHeight, openZones } from '../src/floor.js'
import { viewLink } from '../src/views.js'

if (openZones.includes('lobby')) {
  console.log('The hall is open. Run tools/hall.mjs instead.')
  process.exit()
}
const base = process.env.OFFLINE
  ? new URL('../release/Mac-Cafe.html', import.meta.url).href
  : process.env.URL || devUrl
const shots = process.env.SHOTS
if (shots) mkdirSync(shots, { recursive: true })
const at = (x, z, yaw, pitch = 0) => viewLink({ x, z, feet: floorHeight(x, z) }, yaw, pitch)
const south = Math.PI
const browser = await launchBrowser([], { graphics: true })
const errors = []

async function open(hash, options = { viewport: { width: 1280, height: 800 } }) {
  const page = await browser.newPage(options)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(base + hash)
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  return page
}
const place = (page) => page.locator('#location h1').textContent()

async function go(page, hash) {
  await page.evaluate((hash) => (location.hash = hash), hash)
  await page.waitForTimeout(150)
}

try {
  // Links to every closed part of the building, standing and seated.
  for (const [name, hash] of [
    ['front desk', '#hall'],
    ['lobby', at(9.15, 15, south)],
    ['doorway', at(9.15, 10.95, south)],
    ['mail alcove', at(4.67, 14.56, 0)],
    ['stairs', at(15.39, 15.93, 0)],
    ['foyer', at(9.15, 30, 0)],
    ['Smitty', at(2.58, 30.75, 0)],
    ['front', at(8.66, 42, 0)],
    ['park', at(-10, 2, 0)],
    ['foyer bench', viewLink({ seat: { id: 'lobby1' } }, 1.88, 0)],
    ['Smitty sofa', viewLink({ seat: { id: 's41' } }, 2.51, 0)],
    ['picnic table', viewLink({ seat: { id: 'park00' } }, 0, 0)],
  ]) {
    const page = await open(hash)
    assert.equal(await place(page), 'Mac Café', name)
    assert.equal(await page.locator('#notice').textContent(), 'This spot is unavailable.', name)
    assert(await page.locator('#stand').isHidden(), name)
    assert(await page.getByRole('button', { name: 'Enter McConnell Hall' }).isHidden(), name)
    await page.close()
  }
  console.log('Links to the hall, Smitty, the front and the park stay in the café')

  const page = await open(at(9.15, 7.6, south, -0.05))
  await page.waitForTimeout(900)
  const picture = PNG.sync.read(await page.screenshot(shots && { path: shots + '/closed.png' }))
  let yellow = 0
  for (let i = 0; i < picture.data.length; i += 4) {
    const [r, g, b] = picture.data.subarray(i, i + 3)
    if (r > 150 && g > 110 && b < 0.45 * g) yellow++
  }
  const share = yellow / (picture.width * picture.height)
  console.log('Share of the view covered by the yellow sign', share.toFixed(4))
  assert(share > 0.03, 'The sign is missing from the doorway')

  // Push at the doorway from the front and both sides, walking, sprinting and jumping.
  for (const [x, z, yaw] of [
    [9.15, 9.4, south],
    [8.1, 9.4, south - 0.9],
    [10.2, 9.4, south + 0.9],
    [8.2, 10.5, -south / 2],
    [10.15, 10.5, south / 2],
  ])
    for (const keys of [['w'], ['Shift', 'w']])
      for (const side of ['', 'a', 'd']) {
        await go(page, at(x, z, yaw))
        const held = [...keys, side].filter(Boolean)
        for (const key of held) await page.keyboard.down(key)
        for (let i = 0; i < 3; i++) {
          await page.keyboard.press('Space')
          await page.waitForTimeout(260)
        }
        for (const key of held) await page.keyboard.up(key)
        assert.equal(await place(page), 'Mac Café', 'Walked out from ' + [x, z, keys, side])
      }
  await page.close()

  const phone = await open(at(9.15, 7, south, -0.05), {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  await phone.waitForTimeout(700)
  if (shots) await phone.screenshot({ path: shots + '/closed-phone.png' })
  const pad = await phone.locator('#pad').boundingBox()
  const cdp = await phone.context().newCDPSession(phone)
  const point = { x: Math.round(pad.x + pad.width / 2), y: Math.round(pad.y + pad.height / 2) - 39 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  await phone.waitForTimeout(3500)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.equal(await place(phone), 'Mac Café', 'Touch walk through the sign')
  assert.deepEqual(errors, [])
  console.log('Walking, sprinting, jumping and touch cannot pass the sign')
} finally {
  await browser.close()
}
