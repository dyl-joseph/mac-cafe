import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { launchBrowser, measurePhoto } from './browser.mjs'
import { devUrl } from './dev.mjs'

const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
const offline = process.env.OFFLINE
const url = offline
  ? new URL(
      offline === 'full' ? '../release/Mac-Cafe-Full.html' : '../release/Mac-Cafe.html',
      import.meta.url,
    ).href
  : process.env.URL || devUrl
const errors = []
const archive = 'https://digital.library.unt.edu/'
const sample = fileURLToPath(new URL('../public/welcome.jpg', import.meta.url))
const table = '#view=1,8.75,8.58,0,-1.5708,-0.14'

async function room({ mobile = false, storage = true, link = url } = {}) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 760 },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: storage ? 'no-preference' : 'reduce',
  })
  const page = await context.newPage()
  context.on('weberror', (error) => errors.push(error.error().message))
  context.on('request', (request) => {
    if (!['GET', 'HEAD'].includes(request.method())) errors.push('Unexpected upload to ' + request.url())
    if (
      offline &&
      request.resourceType() !== 'document' &&
      /^(file|https?):/.test(request.url()) &&
      !request.url().startsWith(archive)
    )
      errors.push('Missing embedded asset ' + request.url())
  })
  await page.addInitScript(
    ({ storage, mobile }) => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: (text) => (window.copied = text) },
      })
      Object.defineProperty(navigator, 'canShare', {
        value: ({ files }) => mobile && files?.length === 1 && files[0] instanceof File,
      })
      Object.defineProperty(navigator, 'share', {
        value: mobile
          ? ({ files, url }) => {
              if (!navigator.userActivation.isActive) throw Error('Missing user gesture')
              window.shared = url || [files[0].type, files[0].name, files[0].size]
            }
          : undefined,
      })
      if (!storage)
        Object.defineProperty(window, 'indexedDB', {
          get() {
            throw new DOMException('Denied', 'SecurityError')
          },
        })
    },
    { storage, mobile },
  )
  if (offline) await context.setOffline(true)
  else if (!process.env.LIVE_UNT)
    await context.route(archive + '**', (route) => route.fulfill({ path: sample }))
  await page.clock.install()
  await page.goto(link, { timeout: 90000 })
  await ready(page)
  return page
}

async function ready(page) {
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
}

async function saveImage(page, format) {
  const save = page.locator('.album a[download][href]')
  const { width, height, range } = await save.evaluate(measurePhoto)
  assert.deepEqual([width, height], format === 'story' ? [1080, 1920] : [1408, 1712])
  assert(range > 50, 'The photo should show the room even after rendering goes idle')
  const download = page.waitForEvent('download')
  await save.click()
  const file = await download
  assert.match(file.suggestedFilename(), format === 'story' ? /-story\.jpg$/ : /\d\.jpg$/)
  assert.equal(await file.failure(), null)
}

async function photos() {
  const page = await room()
  const at = (selector) => page.locator(selector)
  const photo = (name) => at('.album [data-do="' + name + '"]:visible')
  await page.keyboard.press('b')
  await at('.yearbooks[open]').waitFor()
  await page.clock.fastForward(31000)
  assert(await at('#notice').isHidden(), 'The camera reminder should wait until you leave the reader')
  await at('.yearbooks').evaluate(
    (reader) =>
      new Promise((resolve) => {
        reader.addEventListener('close', () => resolve(), { once: true })
        reader.querySelector('[data-do=close]').click()
      }),
  )
  await page.clock.fastForward(30000)
  assert(await at('#notice').isVisible())
  assert.match(await at('#notice').innerText(), /Press C/)
  await page.mouse.move(570, 465)
  await at('#aim').waitFor()
  await page.mouse.click(570, 465)
  await at('#stand').waitFor()
  await page.mouse.move(3, 3)
  await page.waitForTimeout(2100)
  await page.keyboard.press('c')
  await at('.album-card').waitFor()
  await at('.album-card').waitFor({ state: 'detached', timeout: 12000 })
  await at('#album').click()
  await at('.album [data-id]').click()
  await saveImage(page, 'print')
  assert((await photo('share').count()) === 0)
  await at('[name="caption"]').pressSequentially('WASD club & <friends>')
  await at('[name="year"]').fill('2024')
  await at('.album-format label').last().click()
  await saveImage(page, 'story')
  assert.match(await at('.album-story').getAttribute('alt'), /Who sat next to you/)
  await photo('copy').click()
  const link = await page.evaluate(() => window.copied)
  if (offline) assert.equal(link, undefined)
  else {
    assert.match(new URL(link).hash, /^#view=1,c\d+,-?[.\d]+,-?[.\d]+$/)
    assert.equal(new URL(link).search, '')
  }
  await photo('close').click()
  await at('#stand').click()
  await page.reload({ timeout: 90000 })
  await ready(page)
  await at('#album').click()
  await at('.album [data-id]').click()
  assert.equal(await at('[name="caption"]').inputValue(), 'WASD club & <friends>')
  assert.equal(await at('[name="year"]').inputValue(), '2024')
  await photo('visit').click()
  await at('#stand').waitFor()
  await page.keyboard.down('w')
  await at('body:not(.seated)').waitFor({ state: 'attached' })
  await page.keyboard.up('w')
  await at('body:not(.moving)').waitFor({ state: 'attached' })
  await at('#album').click()
  await at('.album [data-id]').click()
  await photo('ask').click()
  await photo('remove').click()
  await at('.album-empty').waitFor()
  await photo('close').click()
  await page.reload({ timeout: 90000 })
  await ready(page)
  assert(await at('#album').isHidden())
  await page.evaluate(() => {
    document.getElementById('camera').click()
    document.querySelector('.album-card').click()
  })
  await at('.album[open] [name=caption]').waitFor()
  await photo('close').click()
  console.log('Captured a seated view, downloaded both formats, restored edits and handled an early tap')
  return { page, link }
}

async function books(page) {
  const at = (selector) => page.locator('.yearbooks ' + selector)
  const control = (name) => at('[data-do="' + name + '"]')
  const images = []
  page.on('request', (r) => {
    if (r.url().startsWith(archive)) images.push(r.url())
  })
  await page.evaluate(
    (hash) =>
      new Promise((resolve) => {
        addEventListener('hashchange', () => requestAnimationFrame(resolve), { once: true })
        location.hash = hash
      }),
    table,
  )
  await page.mouse.move(615, 279)
  await page.waitForFunction(() => document.getElementById('aim').textContent.includes('yearbook'))
  await page.mouse.click(615, 279)
  await at('[data-year="2025"]').waitFor()
  assert.equal(await at('.cover:not(.junior)').count(), 32)
  assert.equal(images.length, 0, 'Choosing a class must not fetch scans')
  await at('[data-year="2025"]').click()
  if (offline) {
    await at('.sheet button:visible').waitFor()
    assert.match(await at('.source').getAttribute('href'), /metadc2476437\/m1\/1\//)
  } else {
    await at('.sheet img').first().waitFor()
    assert(images[0].includes('/metadc2476437/m1/1/'))
  }
  await page.keyboard.press('ArrowRight')
  await at('.source[href$="/m1/2/"]').waitFor()
  await page.keyboard.press('c')
  const search = at('input[type=search]')
  await search.fill('junior')
  await search.press('Enter')
  await at('.source[href$="/m1/11/"]').waitFor()
  if (!(await search.isVisible())) await control('panel').click()
  await search.fill('11')
  await search.press('Enter')
  await at('.source[href$="/m1/11/"]').waitFor()
  let other
  if (!offline) {
    other = await page.context().newPage()
    await other.goto(new URL('#book=1993.52', url).href, { timeout: 90000 })
    await ready(other)
  }
  await control('bookmark').click()
  if (other) await other.locator('.yearbooks [data-do=bookmark]').click()
  await control('copy').click()
  const link = await page.evaluate(() => window.copied)
  if (!offline) assert.equal(new URL(link).hash, '#book=2025.11')
  await control('close').click()
  await page.reload({ timeout: 90000 })
  await ready(page)
  await page.keyboard.press('b')
  if (other) {
    const second = at('.saved .row').nth(1)
    await second.waitFor()
    assert.match(await second.innerText(), /1993, scan 52/)
    await other.locator('.yearbooks [data-do=bookmark]').click()
    await second.waitFor({ state: 'hidden' })
    await other.close()
  }
  await at('.saved .row').first().click()
  await at('.source[href$="/m1/11/"]').waitFor()
  await control('shelf').click()
  await at('[data-year="2021"]').click()
  assert.match(await at('.subtitle').innerText(), /2021.*junior/i)
  assert.match(await at('.source').getAttribute('href'), /\/m1\/12\/$/)
  await page.evaluate(() => {
    location.hash = 'book=1993.1'
  })
  await at('.source[href$="/metadc179651/m1/1/"]').waitFor()
  await control('panel').click()
  await search.fill('mac cafe')
  assert.match(await at('.found .row').first().innerText(), /Mac Café photo/)
  await search.fill('page 48')
  await search.press('Enter')
  await at('.source[href$="/metadc179651/m1/52/"]').waitFor()
  assert.match(await at('.source').textContent(), /page 48/)
  assert.match(await at('.attribution').textContent(), /Texas Academy/)
  await at('.sheet img, .sheet[data-state=failed]').first().waitFor()
  await control('next').click()
  assert(!/m1\/52\/$/.test(await at('.source').getAttribute('href')))
  await control('close').click()
  console.log('Opened the sign, turned pages, searched contents and revisited a bookmark')
  return link
}

async function touch(seat, book) {
  const page = await room({ mobile: true, storage: false, link: seat })
  const at = (selector) => page.locator(selector)
  if (!offline) {
    await at('#stand').waitFor()
    await at('#seatLink').tap()
    assert.equal(await page.evaluate(() => window.shared), seat)
    await at('#reset').tap()
  }
  assert(await at('#album').isHidden())
  const session = await page.context().newCDPSession(page)
  const move = (type, x) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 473 }] : [] })
  await move('touchStart', 125)
  await move('touchMove', 179)
  await move('touchEnd')
  assert(!(await at('body.seated').count()), 'Looking by touch must not select the seat')
  await at('body:not(.moving)').waitFor({ state: 'attached' })
  await at('#reset').tap()
  await page.waitForTimeout(300)
  await page.touchscreen.tap(179, 473)
  await at('#stand').waitFor()
  await page.clock.fastForward(30000)
  assert(await at('#notice').isVisible())
  assert.match(await at('#notice').innerText(), /Tap the camera/)
  await at('#camera').tap()
  assert(await at('#notice').isHidden())
  await at('.album-card').tap()
  await at('[data-part=unsaved]').waitFor()
  await at('.album [data-do=share]').tap()
  const [type, name, size] = await page.evaluate(() => window.shared)
  assert.equal(type, 'image/jpeg')
  assert(name.endsWith('.jpg') && size > 10000)
  await at('.album [data-do=close]:visible').tap()
  for (const [width, height] of [
    [320, 568],
    [375, 678],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    for (const button of await at('#hud nav button:visible, #seatActions button:visible').all()) {
      const box = await button.boundingBox()
      assert(
        box && box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height,
        'Control outside viewport at ' + width,
      )
    }
  }
  if (!offline) {
    await page.goto(book, { timeout: 90000 })
    await ready(page)
    await at('.yearbooks .source[href$="/m1/11/"]').waitFor()
    await at('.yearbooks [data-do=next]').tap()
    await at('.yearbooks .source[href$="/m1/12/"]').waitFor()
  }
  console.log('Verified touch, small screens, a fresh visitor, denied storage and the Web Share payload')
}

try {
  const { page, link } = await photos()
  const book = await books(page)
  await page.context().close()
  await touch(link, book)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
