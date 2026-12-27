import assert from 'node:assert/strict'
import { terrain } from '../src/support.js'
import { travel } from '../src/walk.js'

async function routes(page) {
  const { walls, support, start } = await page.evaluate(async () => {
    const { loadDorm } = await import('/dorm/room190.js')
    const { walls, support, navigation, room, count, giUrl } = loadDorm()
    const data = await (await fetch(giUrl)).arrayBuffer()
    if (data.byteLength !== count * 3) throw Error('Run npm run bake:dorm for the current geometry')
    for (const mesh of room.children) {
      const { position, normal, uv } = mesh.geometry.attributes
      if (![position, normal, uv].every((a) => a.array.every(Number.isFinite)))
        throw Error('Non-finite mesh data')
      for (let i = 0; i < normal.count; i++) {
        const len = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))
        if (Math.abs(len - 1) > 0.001)
          throw Error('Invalid surface normal at vertex ' + (mesh.userData.start + i))
      }
    }
    return { walls, support, start: navigation.start }
  })
  const field = terrain(support)
  const state = { x: start[0], z: start[2], feet: 0, vy: null }
  function walkTo(x, z) {
    for (let i = 0; i < 240; i++) {
      const dx = x - state.x,
        dz = z - state.z
      const steps = Math.max(1, Math.hypot(dx, dz) / 0.016)
      const surface = travel(state, walls, dx / steps, dz / steps, field, start[1] + 0.16)
      assert(surface && surface.ground === 0 && surface.roof > 1.72)
      if (Math.hypot(x - state.x, z - state.z) < 0.01) return true
    }
    return false
  }
  for (const [label, x, z] of [
    ['hall door', 2.39, 1.54],
    ['vanity', 2.39, 0.63],
    ['bath doorway', 1.88, 0.63],
    ['inside bath', 1.33, 0.55],
    ['shower', 1.33, 1.34],
    ['return to bath doorway', 1.33, 0.55],
    ['return to hall', 2.39, 0.63],
    ['bedroom threshold', 2.37, -0.26],
    ['left desk', 1.62, -1.36],
    ['window desk', 1.56, -2.64],
    ['table', 0.89, -2.62],
    ['backpack', 1.99, -2.75],
    ['drawers', 2.48, -2.11],
    ['far closet', 2.637, -3.8],
    ['return past the window bed', 2.54, -2.59],
    ['window aisle', 2.54, -3.8],
  ])
    assert(walkTo(x, z), label + ' is unreachable at ' + [state.x, state.z].join(', '))
  assert(!walkTo(2.54, -4.65), 'walked through the window wall')
  assert(!walkTo(2.06, -3.79), 'walked through a bed frame')
  console.log('Room 190 paths and collisions passed')
}

export async function checkDorm(page, origin) {
  await routes(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 140))
  })
  const ready = () => page.waitForFunction(() => window.ready)
  await page.goto(origin + '#cafe')
  await ready()
  for (const [width, height] of [
    [1280, 720],
    [568, 320],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    const crowded = await page.evaluate(() => {
      const album = document.getElementById('album')
      const { hidden } = album
      album.hidden = false
      const items = [...document.querySelectorAll('nav :is(a, button), nav .quality, #location')]
      const boxes = items.map((el) => [el.id || el.className, el.getBoundingClientRect()])
      album.hidden = hidden
      return boxes.flatMap(([name, a], i) => [
        ...(a.left < 0 || a.top < 0 || a.right > innerWidth ? [name + ' leaves the screen'] : []),
        ...boxes
          .slice(i + 1)
          .filter(([, b]) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
          .map(([other]) => name + ' overlaps ' + other),
      ])
    })
    assert.deepEqual(crowded, [], `toolbar at ${width} × ${height}`)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  assert.equal(await page.getByRole('link', { name: 'Room 190' }).count(), 0)
  const quality = page.getByLabel('Rendering quality')
  await quality.selectOption('fine')
  await page.goto(origin + '?room=190')
  await ready()
  assert.equal(await page.locator('h1').textContent(), 'Room 190')
  assert.equal(await quality.inputValue(), 'fine')
  assert(await page.locator('#actions').isHidden(), 'café photos and yearbooks do not open in Room 190')
  await page.keyboard.press('b')
  await page.keyboard.press('c')
  assert.equal(await page.locator('dialog[open], .album-card').count(), 0)
  const bedroom = await sample()
  await page.keyboard.down('ArrowRight')
  await page.locator('body.moving').waitFor({ state: 'attached' })
  await page.waitForTimeout(300)
  await page.keyboard.up('ArrowRight')
  await page.locator('body.moving').waitFor({ state: 'detached' })
  assert(difference(bedroom, await sample()) > 4, 'Room 190 did not turn')
  await page.getByRole('link', { name: 'Mac Café' }).click()
  await ready()
  assert.equal(await page.locator('h1').textContent(), 'Mac Café')
  assert.equal(await quality.inputValue(), 'fine')
  await page.getByRole('button', { name: 'Take a photo' }).click({ trial: true })

  await page.context().setOffline(true)
  const file = new URL('../release/Room-190.html', import.meta.url).href
  page.on('request', (r) => {
    if (/^(https?|file):/.test(r.url()) && r.url() !== file) errors.push(r.url())
  })
  await page.goto(file)
  await ready()
  assert.equal(await page.locator('h1').textContent(), 'Room 190')
  assert(await page.locator('#destination').isHidden(), 'offline file links to an unavailable room')
  async function sample() {
    const clip = await page.screenshot({ clip: { x: 370, y: 240, width: 320, height: 220 } })
    return page.evaluate(async (png) => {
      const data = new Blob([Uint8Array.fromBase64(png)], { type: 'image/png' })
      const image = await createImageBitmap(data)
      const ctx = new OffscreenCanvas(32, 22).getContext('2d')
      ctx.drawImage(image, 0, 0, 32, 22)
      return Array.from(ctx.getImageData(0, 0, 32, 22).data)
    }, clip.toString('base64'))
  }
  function difference(frame, next) {
    return next.reduce((sum, v, i) => sum + Math.abs(v - frame[i]), 0) / frame.length
  }
  const frame = await sample()
  await page.keyboard.down('w')
  await page.waitForFunction(() => document.body.classList.contains('moving'))
  await page.waitForTimeout(450)
  await page.keyboard.up('w')
  const moved = difference(frame, await sample())
  assert(moved > 5, 'walking did not change the view')
  await page.keyboard.press('r')
  await page.waitForFunction(() => !document.body.classList.contains('moving'))
  await page.waitForTimeout(150)
  const reset = difference(frame, await sample())
  console.log({ moved, reset })
  assert(reset < moved / 5, 'reset did not return to the entry')
  assert.deepEqual(errors, [])
  console.log('Room switching, offline movement and reset passed')
}
