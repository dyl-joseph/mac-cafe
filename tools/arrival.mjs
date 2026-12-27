import assert from 'node:assert/strict'
import { launchBrowser } from './browser.mjs'

const origin = process.env.URL
const rooms = ['Mac Café', 'Lobby', 'Smitty', 'Mail Alcove', 'Foyer']
const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
const model = /\/(room\.bin|assets\/room-.*\.dat)/
const reflections = /\/probe\.bin(?:\?|$)/

async function hold(page, resource) {
  const { promise, resolve } = Promise.withResolvers()
  await page.route(resource, async (route) => {
    await promise
    await route.continue()
  })
  return resolve
}

async function checkRow(page) {
  assert.equal(await page.locator('#arrivals svg, #arrivals img, #enterHall').count(), 0)
  assert.equal(await page.getByText('Denton, Texas', { exact: true }).count(), 0)
  const row = await page.locator('#arrivals [aria-label^="Open "]').evaluateAll((buttons) =>
    buttons.map((button) => {
      const { left, right, top, bottom, width, height } = button.getBoundingClientRect()
      return {
        name: button.getAttribute('aria-label'),
        label: button.textContent.trim(),
        top,
        bottom,
        left,
        right,
        fits: width >= 44 && height > width && top >= 0 && right <= innerWidth && bottom <= innerHeight,
        readable: button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight,
      }
    }),
  )
  assert.deepEqual(
    row.map((item) => item.name),
    rooms.map((room) => 'Open ' + room),
  )
  for (const [index, item] of row.entries()) {
    assert.equal(item.label, rooms[index])
    assert(item.fits && item.readable, JSON.stringify(item))
    assert.equal(item.top, row[0].top)
    assert(item.left >= (row[index - 1]?.right ?? 0))
  }
  const books = page.getByRole('button', { name: 'TAMS Yearbooks', exact: true })
  const box = await books.evaluate((button) => {
    const { top, right, bottom, left, height, width } = button.getBoundingClientRect()
    const style = getComputedStyle(button)
    return {
      top,
      fits: height >= 44 && width > height && left >= 0 && right <= innerWidth && bottom <= innerHeight,
      framed: parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderRadius) < height / 2,
    }
  })
  assert(box.fits && box.framed && box.top > row[0].bottom, JSON.stringify(box))
  assert(!(await page.locator('#hud').isVisible()))
  assert.equal(await page.locator('#location h1').textContent(), 'Mac Café')
}
async function arrived(page, room) {
  await page.waitForFunction(
    (name) =>
      window.ready &&
      !document.body.classList.contains('loading') &&
      !document.querySelector('dialog[open]') &&
      document.querySelector('#location h1').textContent === name,
    room,
    { timeout: 90000 },
  )
  assert(await page.getByRole('button', { name: 'Places' }).isVisible())
  assert.equal(await page.getByRole('button', { name: 'Enter McConnell Hall' }).count(), 0)
  assert(!(await page.getByText('This spot is unavailable.').isVisible()))
}

async function backFromStairs(page, room) {
  const from = page.url()
  await page.goto(origin + '#view=1,15.39,15.93,1.59,1.5708,0.182')
  await page.getByText('This spot is unavailable.').waitFor()
  await page.goBack()
  await page.waitForURL(from)
  await arrived(page, room)
}

try {
  const cold = await browser.newPage()
  const start = await hold(cold, '**/*.js')
  await cold.goto(origin + '#smitty', { waitUntil: 'commit' })
  await cold.waitForFunction(() => document.readyState === 'interactive')
  assert(await cold.locator('#status').isVisible())
  assert(await cold.locator('#location').isHidden())
  assert(await cold.locator('#hud header').isHidden())
  start()
  await arrived(cold, 'Smitty')
  await cold.close()

  const saved = await browser.newPage()
  const loadSeat = await hold(saved, model)
  const loadRoom = await hold(saved, reflections)
  await saved.goto(origin + '#view=1,s41,2.51,-0.03', { waitUntil: 'domcontentloaded' })
  assert(await saved.locator('#status').isVisible())
  assert.notEqual(await saved.locator('#location h1').innerText(), 'Mac Café')
  loadSeat()
  await saved.locator('body.seated').waitFor({ state: 'attached' })
  const standUp = saved.getByRole('button', { name: 'Stand up' })
  assert(await standUp.isHidden())
  assert(await saved.locator('#hud header').isHidden())
  await saved.keyboard.press('r')
  assert.equal(await saved.locator('#location h1').textContent(), 'Smitty')
  loadRoom()
  await arrived(saved, 'Smitty')
  await standUp.click()
  assert(await standUp.isHidden())
  await saved.close()
  console.log('Cold links show the loading indicator without an incorrect room or inactive controls')

  // Choose a room before either the packed or the single-file model has arrived.
  const early = await browser.newPage()
  const release = await hold(early, model)
  await early.goto(origin, { waitUntil: 'domcontentloaded' })
  await checkRow(early)
  for (const room of rooms.slice(0, 3)) {
    await early.keyboard.press('Tab')
    assert(
      await early
        .getByRole('button', { name: 'Open ' + room })
        .evaluate((el) => el === document.activeElement),
    )
  }
  await early.keyboard.press('Enter')
  assert.equal(await early.evaluate(() => !!window.ready), false)
  assert.equal(await early.locator('#location h1').innerText(), 'Smitty')
  release()
  await arrived(early, 'Smitty')
  await early.close()
  console.log('Keyboard selection during the initial download opened Smitty')

  const late = await browser.newPage()
  const loadReflections = await hold(late, reflections)
  const started = late.waitForRequest(reflections)
  await late.goto(origin, { waitUntil: 'domcontentloaded' })
  await started
  await late.getByRole('button', { name: 'Open Smitty' }).click()
  await late.evaluate(() => {
    const heading = document.querySelector('#location h1')
    const reset = document.getElementById('reset')
    window.framesBeforeArrival = []
    function sample() {
      const loading = document.body.classList.contains('loading')
      const visible = getComputedStyle(reset).visibility === 'visible' && reset.getClientRects().length > 0
      window.framesBeforeArrival.push([heading.textContent, !!window.ready, loading, visible])
      if (!window.ready || loading) requestAnimationFrame(sample)
    }
    sample()
  })
  loadReflections()
  await arrived(late, 'Smitty')
  const frames = await late.evaluate(() => window.framesBeforeArrival)
  assert.deepEqual(frames[0], ['Smitty', false, true, false])
  for (const [name, ready, loading, resetVisible] of frames) {
    assert.equal(name, 'Smitty')
    assert(ready || loading)
    assert(ready || !resetVisible, 'Reset appeared before startup could honor the first click')
  }
  await late.getByRole('button', { name: 'Reset view' }).click()
  await arrived(late, 'Mac Café')
  await late.close()
  console.log('Selecting Smitty mid-load kept the right heading and hid the controls until arrival')

  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 320, height: 568 } : { width: 1280, height: 760 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: touch ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const click = (name) => {
      const button = page.getByRole('button', { name, exact: true })
      return touch ? button.tap() : button.click()
    }
    await page.goto(origin, { timeout: 90000 })
    await page.waitForFunction(() => window.loaded, null, { timeout: 90000 })
    await checkRow(page)
    if (touch) {
      await page.setViewportSize({ width: 568, height: 320 })
      await checkRow(page)
      await page.setViewportSize({ width: 320, height: 568 })
    }
    for (const room of rooms) {
      await click('Open ' + room)
      await arrived(page, room)
      assert.equal(page.url(), origin)
      await click('Places')
      await checkRow(page)
    }
    await page.keyboard.press('Escape')
    await arrived(page, 'Foyer')
    await backFromStairs(page, 'Foyer')
    await page.goto(origin + '#smitty')
    await arrived(page, 'Smitty')
    await click('Places')
    await page.goto(origin + '#hall')
    await arrived(page, 'Lobby')
    await page.goto(origin + '#cafe')
    await arrived(page, 'Mac Café')
    await backFromStairs(page, 'Mac Café')
    await page.goto(origin + '#view=1,s41,2.51,-0.03')
    await arrived(page, 'Smitty')
    const stand = page.getByRole('button', { name: 'Stand up' })
    assert(await stand.isVisible())
    await click('Places')
    await click('TAMS Yearbooks')
    await page.locator('.yearbooks[open] .covers').waitFor()
    assert.equal(await page.locator('dialog[open]').count(), 1)
    await page.keyboard.press('Escape')
    await page.locator('.yearbooks[open]').waitFor({ state: 'detached' })
    assert.equal(await page.locator('#location h1').innerText(), 'Smitty')
    assert(await stand.isVisible())
    assert.deepEqual(errors, [])
    console.log(
      'Five destinations, menu return, cancel and direct links passed on',
      touch ? 'touch' : 'desktop',
    )
    await page.close()
  }
} finally {
  await browser.close()
}
