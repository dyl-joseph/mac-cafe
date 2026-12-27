import assert from 'node:assert/strict'
import { enterCafe, launchBrowser } from './browser.mjs'

const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
try {
  const first = await browser.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })
  await first.clock.install()
  let packed = false
  first.on('request', (request) => {
    if (request.url().endsWith('.dat')) packed = true
  })
  const scripts = Promise.withResolvers()
  const fonts = Promise.withResolvers()
  await first.route('**/*.js', async (route) => {
    await scripts.promise
    await route.continue()
  })
  await first.route('**/font/*.ttf', async (route) => {
    await fonts.promise
    await route.continue()
  })
  await first.goto(process.env.URL, { waitUntil: 'commit' })
  const smitty = first.getByRole('button', { name: 'Open Smitty' })
  await smitty.waitFor({ timeout: 5000 })
  const reload = first.getByRole('button', { name: 'Reload page' })
  assert(await reload.isHidden())
  await first.clock.fastForward(15000)
  assert(await reload.isVisible())
  await smitty.tap()
  await reload.waitFor({ timeout: 2000 })
  assert.equal(await first.locator('canvas').count(), 0)
  scripts.resolve()
  await first.waitForFunction(() => window.ready && !document.body.classList.contains('loading'), null, {
    timeout: 20000,
  })
  assert.equal(await first.locator('#location h1').innerText(), 'Smitty')
  assert(await reload.isHidden())
  fonts.resolve()
  await first.evaluate(() => document.fonts.ready)
  assert(await first.evaluate(() => document.fonts.check('bold 16px "Rethink Sans"')))
  await first.close()
  console.log('Selected Smitty before JavaScript, entered before fonts, and recovered without reloading')

  const table = await browser.newPage({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
  })
  await table.addInitScript(() => {
    const send = Worker.prototype.postMessage
    Worker.prototype.postMessage = function () {
      Worker.prototype.postMessage = send
      window.failedTransfer = true
      queueMicrotask(() => this.dispatchEvent(new MessageEvent('messageerror')))
    }
    const gl = WebGL2RenderingContext.prototype
    const upload = gl.texSubImage2D
    window.coversAtEntry = []
    gl.texSubImage2D = function (...args) {
      const image = args.at(-1)
      if (!window.ready && image instanceof HTMLImageElement && image.src.includes('/covers/'))
        window.coversAtEntry.push(image.src.split('/').at(-1))
      return upload.apply(this, args)
    }
  })
  const heldCover = Promise.withResolvers()
  let stalledCovers = 0
  await table.route('**/covers/1993.jpg', async (route) => {
    stalledCovers++
    await heldCover.promise
    await route.continue()
  })
  try {
    await table.goto(new URL('/#view=1,8.75,8.58,0,-1.5708,-0.14', process.env.URL).href, {
      waitUntil: 'domcontentloaded',
    })
    await table.waitForFunction(() => window.ready, null, { timeout: 20000 })
    assert(await table.evaluate(() => window.failedTransfer))
    assert.equal(stalledCovers, 1)
    assert.deepEqual(await table.evaluate(() => window.coversAtEntry.sort()), ['2023.jpg', '2025.jpg'])
  } finally {
    heldCover.resolve()
    await table.close()
  }
  console.log('Opened a saved view after a failed image transfer and a stalled yearbook cover')

  if (process.argv.includes('vercel')) assert(packed, 'Expected the deployed room files')
  if (packed) {
    const stalled = await browser.newPage()
    const held = Promise.withResolvers()
    const attempts = new Map()
    await stalled.route(/\.(js|dat|webp|ttf|jpg)$/, async (route) => {
      const url = route.request().url()
      const attempt = (attempts.get(url) ?? 0) + 1
      attempts.set(url, attempt)
      if (attempt !== 2) await held.promise
      await route.continue()
    })
    try {
      await stalled.goto(process.env.URL, { waitUntil: 'commit' })
      await stalled.getByRole('button', { name: 'Open Mac Café' }).click()
      await stalled.waitForFunction(() => window.ready && !document.body.classList.contains('loading'), null, {
        timeout: 12000,
      })
      assert.equal(await stalled.locator('#location h1').innerText(), 'Mac Café')
      await stalled.keyboard.down('ArrowRight')
      await stalled.locator('body.moving > canvas').waitFor({ timeout: 3000 })
      await stalled.keyboard.up('ArrowRight')
      assert.equal(await stalled.locator('body > canvas').count(), 1)
      await stalled.waitForFunction(
        () =>
          getComputedStyle(document.querySelector('#still')).backgroundImage !== 'none' &&
          ['Instrument Sans', 'Rethink Sans'].every((family) =>
            [...document.fonts].some(
              (font) => font.family === family && font.style === 'normal' && font.status === 'loaded',
            ),
          ),
        null,
        { timeout: 7000 },
      )
      assert(![...attempts.keys()].some((url) => url.endsWith('-italic.ttf')))
    } finally {
      held.resolve()
      await stalled.close()
    }
    console.log('Entered and turned in the café with only one successful download per file')
  }

  for (const path of ['/?quality=fine', '/yearbooks#book=2025.1']) {
    const url = new URL(path, process.env.URL)
    const visitor = await browser.newPage()
    const resources = new Set()
    await visitor.route('**/*', (route) => {
      const request = route.request()
      if (/\/assets\/.*\.(js|css)$/.test(request.url())) resources.add(request.url())
      return request.isNavigationRequest() ? route.continue() : route.abort()
    })
    await visitor.goto(url.href)
    await visitor.getByRole('button', { name: 'Reload page' }).waitFor()
    assert([...resources].some((url) => url.endsWith('.js')))
    assert([...resources].some((url) => url.includes('yearbookReader-')))
    await visitor.close()
    for (const resource of resources) {
      const page = await browser.newPage({
        viewport: { width: 360, height: 740 },
        hasTouch: true,
        isMobile: true,
      })
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      let blocked = resource
      let drops = 0
      let navigations = 0
      await page.route('**/*', (route) => {
        const request = route.request()
        if (new URL(request.url()).origin !== url.origin) {
          errors.push(request.url())
          return route.abort()
        }
        if (request.isNavigationRequest()) navigations++
        if (
          blocked &&
          /\/(room\.bin|probe\.bin|assets\/room-[^/]+\.dat)$/.test(new URL(request.url()).pathname)
        )
          errors.push('Loaded the room behind the retry button')
        if (request.url() === blocked) {
          drops++
          return route.abort('internetdisconnected')
        }
        return route.continue()
      })
      const retry = page.getByRole('button', { name: 'Reload page' })
      await page.goto(url.href)
      await retry.waitFor()
      assert(drops > 0, resource)
      assert.equal(navigations, 1)
      assert.equal(await page.locator('canvas, dialog[open]').count(), 0, resource)
      assert.equal(await retry.count(), 1, resource)
      assert(await retry.evaluate((button) => button === document.activeElement))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

      blocked = null
      await Promise.all([page.waitForEvent('load'), url.hash ? page.keyboard.press('Enter') : retry.tap()])
      assert.equal(navigations, 2)
      assert.equal(page.url(), url.href)
      await retry.waitFor({ state: 'hidden' })
      assert.equal(await retry.count(), 0)
      if (url.hash) await page.locator('.sheet[data-state="ready"] img').first().waitFor()
      else {
        await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
        await enterCafe(page)
        await page.getByRole('button', { name: 'Yearbooks' }).tap()
        await page.locator('.yearbooks .covers').waitFor()
      }
      assert.deepEqual(errors, [])
      console.log('Recovered', path, resource)
      await page.close()
    }
  }

  // The timer can finish a retry without a reconnect event.
  const page = await browser.newPage()
  const cdp = await page.context().newCDPSession(page)
  const online = []
  await page.route('**/hall-map.webp', async (route) => {
    const { result } = await cdp.send('Runtime.evaluate', { expression: 'window' })
    const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId })
    online.push(listeners.filter((listener) => listener.type === 'online').length)
    if (online.length === 1) return route.fulfill({ status: 503 })
    await route.continue()
  })
  await page.goto(new URL('/?quality=fine', process.env.URL).href)
  await page.waitForFunction(() => window.loaded, null, { timeout: 90000 })
  assert.equal(online.length, 2)
  assert.equal(online[1], online[0], 'Background retry left an online listener behind')
  console.log('Recovered a background image and released its reconnect listener')
} finally {
  await browser.close()
}
