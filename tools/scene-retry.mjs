import assert from 'node:assert/strict'
import { launchBrowser } from './browser.mjs'

const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
const url = new URL('/?room=190&quality=fine#book=2025.1', process.env.URL)
try {
  for (const [file, fault] of [
    ['room.bin', 'drop'],
    ['room.bin', 'packed image'],
    ['compact/carpet.webp', '503'],
    ['probe.bin', 'truncated'],
    ['room.bin', 'context loss'],
    ['probe.bin', 'context loss'],
    ['room.bin', 'context loss in picker'],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    let requests = 0
    const picker = fault === 'context loss in picker'
    const lost = picker || fault === 'context loss'
    const destination = picker ? new URL('/?quality=fine', url).href : url.href
    await page.route(
      (request) => request.pathname === '/' + file,
      async (route) => {
        if (++requests > 1) return route.continue()
        if (lost) {
          await page.evaluate(() => {
            const canvas = document.querySelector('canvas')
            window.loss = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
            window.loss.loseContext()
            return new Promise((resolve) => canvas.addEventListener('webglcontextlost', () => resolve()))
          })
          return route.continue()
        }
        if (fault === 'drop') return route.abort('internetdisconnected')
        if (fault === '503') return route.fulfill({ status: 503, body: 'Unavailable' })
        if (fault === 'truncated') return route.fulfill({ body: 'bad data' })
        const response = await route.fetch()
        const body = await response.body()
        const start = 4 + body.readUInt32LE()
        body.fill(0, start, start + 32)
        await route.fulfill({ response, body })
      },
    )
    await page.goto(destination, { waitUntil: 'domcontentloaded' })
    const retry = page.getByRole('button', { name: 'Reload page' })
    await retry.waitFor()
    assert.equal(requests, 1)
    assert(await retry.evaluate((button) => button === document.activeElement))
    assert.equal(await page.evaluate(() => !!window.ready), false)
    const message = await page.getByRole('alert').innerText()
    assert.match(message, lost ? /graphics/i : /connection/i)
    if (lost) await page.evaluate(() => window.loss.restoreContext())
    else await Promise.all([page.waitForEvent('domcontentloaded'), retry.tap()])
    await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
    if (picker) {
      const smitty = page.getByRole('button', { name: 'Open Smitty' })
      assert(await smitty.isVisible())
      await smitty.tap()
      await page.waitForFunction(() => !document.body.classList.contains('loading'))
      assert.equal(await page.locator('#location h1').innerText(), 'Smitty')
    } else await page.locator('.sheet[data-state="ready"] img').first().waitFor()
    assert.equal(page.url(), destination)
    assert.equal(await page.locator('#quality').inputValue(), 'fine')
    assert.equal(await retry.count(), 0)
    assert.equal(requests, lost ? 1 : 2)
    assert.deepEqual(errors, [])
    console.log('Recovered', file, fault)
    await page.close()
  }
  const page = await browser.newPage()
  await page.goto(new URL('/#hall', process.env.URL).href)
  await page.waitForFunction(() => window.loaded, null, { timeout: 90000 })
  const place = page.locator('#location h1')
  const start = await place.innerText()
  for (const delay of [0, 60, 300]) {
    await page.evaluate(async (delay) => {
      const canvas = document.querySelector('canvas')
      const loss = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      const event = (name) => new Promise((resolve) => canvas.addEventListener(name, resolve, { once: true }))
      for (let i = 0; i < 2; i++) {
        const lost = event('webglcontextlost')
        loss.loseContext()
        await lost
        if (!document.querySelector('#status').getClientRects().length)
          throw Error('Show the loading screen while the room cannot draw')
        await wait(50)
        const restored = event('webglcontextrestored')
        loss.restoreContext()
        await restored
        if (!i) await wait(delay)
      }
      await wait(1000)
    }, delay)
    await page.locator('#status').waitFor({ state: 'hidden', timeout: 20000 })
    assert.equal(await place.innerText(), start)
  }
  await page.close()
  console.log('Recovered from a second context loss during the first recovery')
} finally {
  await browser.close()
}
