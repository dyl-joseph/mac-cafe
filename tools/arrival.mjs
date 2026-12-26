import assert from 'node:assert/strict'
import { launchBrowser } from './browser.mjs'

const origin = process.env.URL
const rooms = ['Mac Café', 'Lobby', 'Smitty', 'Mail Alcove', 'Foyer']
const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })

async function checkRow(page) {
  const row = await page.locator('#arrivals [aria-label^="Open "]').evaluateAll((buttons) =>
    buttons.map((button) => {
      const { left, right, top, bottom, width, height } = button.getBoundingClientRect()
      return {
        name: button.getAttribute('aria-label'),
        top,
        left,
        right,
        fits: width >= 44 && height > width && top >= 0 && right <= innerWidth && bottom <= innerHeight,
        upright:
          button.querySelector('svg').getBoundingClientRect().bottom <=
          button.querySelector('span').getBoundingClientRect().top,
      }
    }),
  )
  assert.deepEqual(
    row.map((item) => item.name),
    rooms.map((room) => 'Open ' + room),
  )
  for (const [index, item] of row.entries()) {
    assert(item.fits && item.upright, JSON.stringify(item))
    assert.equal(item.top, row[0].top)
    assert(item.left >= (row[index - 1]?.right ?? 0))
  }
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
  assert(await page.getByRole('button', { name: 'Choose location' }).isVisible())
  assert(!(await page.getByText('This spot is unavailable.').isVisible()))
}

try {
  // Choose a room before either the packed or the single-file model has arrived.
  const early = await browser.newPage()
  const { promise: released, resolve: release } = Promise.withResolvers()
  await early.route(/\/(room\.bin|assets\/room-.*\.dat)/, async (route) => {
    await released
    await route.continue()
  })
  await early.goto(origin, { waitUntil: 'domcontentloaded' })
  await early.getByRole('button', { name: 'Open Smitty' }).press('Enter')
  assert.equal(await early.evaluate(() => !!window.ready), false)
  release()
  await arrived(early, 'Smitty')
  await early.close()
  console.log('Keyboard selection during the initial download opened Smitty')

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
      await click('Choose location')
      await checkRow(page)
    }
    await page.keyboard.press('Escape')
    await arrived(page, 'Foyer')
    await page.goto(origin + '#smitty')
    await arrived(page, 'Smitty')
    await click('Choose location')
    await page.goto(origin + '#hall')
    await arrived(page, 'Lobby')
    await page.goto(origin + '#cafe')
    await arrived(page, 'Mac Café')
    await click('Choose location')
    await click('TAMS Yearbooks')
    await page.locator('.yearbooks[open] .covers').waitFor()
    assert.equal(await page.locator('dialog[open]').count(), 1)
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
