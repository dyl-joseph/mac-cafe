import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { enterCafe, launchBrowser, measurePhoto } from './browser.mjs'
import { assertInViewport, changeHash } from './browser-checks.mjs'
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
        value: {
          writeText: (text) => (window.copied = text),
          async write([item]) {
            if (!navigator.userActivation.isActive) throw Error('Copy image left the tap handler')
            if (window.denyCopy) throw new DOMException('Denied', 'NotAllowedError')
            const blob = await item.getType('image/png')
            const image = await createImageBitmap(blob)
            window.pasted = [blob.type, image.width, image.height]
            image.close()
          },
        },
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
  await enterCafe(page)
}

async function saveImage(page, format) {
  const save = page.locator('.album a[download][href]')
  const { width, height, range } = await save.evaluate(measurePhoto)
  assert.deepEqual([width, height], format === 'social' ? [1080, 1920] : [1408, 1712])
  assert(range > 50, 'The photo should show the room even after rendering goes idle')
  const download = page.waitForEvent('download')
  await save.click()
  const file = await download
  assert.match(file.suggestedFilename(), format === 'social' ? /-social\.jpg$/ : /\d\.jpg$/)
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
  await page.clock.fastForward(28500)
  await page.evaluate(() => (location.hash = 'view=1,13.2,20.35,0,0,0'))
  const unavailable = page.getByText('This spot is unavailable.', { exact: true })
  await unavailable.waitFor()
  await page.clock.fastForward(1700)
  assert(await unavailable.isVisible(), 'The camera reminder must wait for the closed area notice')
  await page.clock.runFor(3000)
  assert(await at('#notice').isVisible())
  assert.match(await at('#notice').innerText(), /Press C/)
  await page.mouse.move(570, 465)
  await at('#aim').waitFor()
  await page.mouse.click(570, 465)
  await at('#stand').waitFor()
  assert.match(await at('#notice').innerText(), /Press E to stand up/)
  assert.equal(await at('#stand kbd').innerText(), 'E')
  await page.clock.fastForward(3800)
  assert(await at('#notice').isHidden())
  assert(await at('#stand kbd').isVisible(), 'E should stay visible after the notice fades')
  await page.keyboard.press('e')
  await at('body:not(.seated)').waitFor({ state: 'attached' })
  await at('#reset').click()
  await page.waitForTimeout(350)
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
  await photo('copyImage').click()
  await at('[data-part=status]').filter({ hasText: 'Image copied.' }).waitFor()
  assert.deepEqual(await page.evaluate(() => window.pasted), ['image/png', 1408, 1712])
  await page.clock.fastForward(5200)
  assert.equal(await at('[data-part=status]').textContent(), '')
  assert.equal(await at('.album-format label').last().innerText(), 'Post on social media')
  assert((await photo('share').count()) === 0)
  await at('[name="caption"]').pressSequentially('WASD club & <friends>')
  await at('[name="year"]').fill('2024')
  await at('.album-format label').last().click()
  await saveImage(page, 'social')
  await photo('copyImage').click()
  await at('[data-part=status]').filter({ hasText: 'Image copied.' }).waitFor()
  assert.deepEqual(await page.evaluate(() => window.pasted), ['image/png', 1080, 1920])
  await page.evaluate(() => {
    window.denyCopy = true
  })
  await photo('copyImage').click()
  await at('[data-part=status]').filter({ hasText: 'Use Save image' }).waitFor()
  await page.clock.fastForward(5200)
  assert.match(await at('[data-part=status]').innerText(), /Use Save image/)
  assert.match(await at('.album-social').getAttribute('alt'), /Who sat next to you/)
  await photo('copy').click()
  const link = await page.evaluate(() => window.copied)
  if (offline) assert.equal(link, undefined)
  else {
    assert.match(new URL(link).hash, /^#view=1,c\d+,-?[.\d]+,-?[.\d]+$/)
    assert.equal(new URL(link).search, '')
  }
  await photo('close').click()
  await at('.album:not([open])').evaluate((album) =>
    album.dispatchEvent(new KeyboardEvent('keydown', { key: 'e', code: 'KeyE', bubbles: true })),
  )
  assert(await at('#stand').isHidden(), 'E must stand up even if focus is still on the closed album')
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
  console.log(
    'Captured a seated view, copied and downloaded both formats, restored edits and handled an early tap',
  )
  return { page, link }
}

async function books(page) {
  const at = (selector) => page.locator('.yearbooks ' + selector)
  const control = (name) => at('[data-do="' + name + '"]')
  const images = []
  page.on('request', (r) => {
    if (r.url().startsWith(archive)) images.push(r.url())
  })
  const visit = (spot) => page.evaluate(changeHash, spot)
  await visit(table)
  if (!offline && !process.env.LIVE_UNT) {
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#still')).opacity === '0')
    const brightness = async () => {
      const jpeg = await page.screenshot({ type: 'jpeg', quality: 94 })
      const src = 'data:image/jpeg;base64,' + jpeg.toString('base64')
      return (await page.evaluate(measurePhoto, { src })).mean
    }
    const first = await brightness()
    await visit('#view=1,d00,1.5708,0.26')
    await visit(table)
    const revisited = await brightness()
    assert(Math.abs(first - revisited) < 1, `Yearbook wall brightness changed from ${first} to ${revisited}`)
  }
  await page.mouse.move(615, 279)
  await page.waitForFunction(() => document.getElementById('aim').textContent.includes('yearbook'))
  await page.mouse.click(615, 279)
  await at('[data-year="2025"]').waitFor()
  assert.equal(await at('.cover:not(.junior)').count(), 32)
  const thumbnail = at('[data-year="2025"] .board:not(.loading-cover) img')
  assert.equal(await thumbnail.evaluate((img) => img.naturalWidth), 360)
  assert.equal(images.length, 0, 'The table and shelf must not contact UNT')
  for (const year of [2021, 2026]) {
    const card = at(`[data-year="${year}"]`)
    assert.equal(await card.locator('.board img').count(), 0)
    assert.equal(await card.locator('.board').textContent(), '')
    assert.match(await card.innerText(), /Junior pages only/i)
  }
  await at('[data-year="2025"]').click()
  const cover = at('.sheet[data-state="ready"] img')
  await cover.waitFor()
  assert.equal(await at('.heading').innerText(), 'Class of 2025')
  assert.match(await at('.source').getAttribute('href'), /metadc2476437\/m1\/1\//)
  assert.equal(await cover.evaluate((img) => img.naturalWidth), 1500)
  await control('larger').click()
  await control('fit').click()
  await cover.dblclick()
  assert.equal(await control('fit').textContent(), '200%')
  await cover.dblclick()
  assert.equal(await control('fit').textContent(), '100%')
  assert.equal(images.length, 0, 'Opening or zooming the cover must not contact UNT')
  await page.keyboard.press('ArrowRight')
  await at('.source[href$="/m1/2/"]').waitFor()
  if (offline) await at('.sheet button:visible').first().waitFor()
  else {
    await at('.sheet img').first().waitFor()
    assert(images.some((url) => url.includes('/m1/2/')))
  }
  console.log('Verified local covers, blank junior cards and loading inside scans only after turning')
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
  if (!offline) assert.equal(link, new URL('/yearbooks#book=2025.11', url).href)
  await control('close').click()
  await page.reload({ timeout: 90000 })
  await ready(page)
  await page.keyboard.press('b')
  if (other) {
    const second = at('.saved .row').nth(1)
    await second.waitFor()
    assert.match(await second.innerText(), /Class of 1993, scan 52/)
    await other.locator('.yearbooks [data-do=bookmark]').click()
    await second.waitFor({ state: 'hidden' })
    await other.close()
  }
  await at('.saved .row').first().click()
  await at('.source[href$="/m1/11/"]').waitFor()
  await control('shelf').click()
  await at('[data-year="2026"]').click()
  assert.match(await at('.heading').innerText(), /^Class of 2026\s+Junior pages only$/)
  assert.match(await at('.source').getAttribute('href'), /metadc2476437\/m1\/11\/$/)
  await control('shelf').click()
  assert.match(await at('.subtitle').innerText(), /from the UNT Digital Library/)
  await at('[data-year="2021"]').click()
  assert.match(await at('.heading').innerText(), /^Class of 2021\s+Junior pages only$/)
  assert.match(await at('.source').getAttribute('href'), /\/m1\/12\/$/)
  await page.evaluate(() => {
    location.hash = 'book=1993.1'
  })
  await at('.source[href$="/metadc179651/m1/1/"]').waitFor()
  assert.equal(await at('.heading').innerText(), 'Class of 1993')
  await at('.sheet[data-state="ready"] img').waitFor()
  assert.equal(await at('.scrub').getAttribute('aria-valuetext'), 'Scan 1 of 80, Front cover')
  await control('next').click()
  assert.equal(await at('.scrub').getAttribute('aria-valuetext'), 'Scan 2 of 80')
  assert(!images.some((url) => url.includes('/m1/1/')), 'Cover links must also be local')
  await control('panel').click()
  await search.fill('Parents’')
  assert.match(await at('.found .row').innerText(), /Parents' pride/)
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

async function scanLoading(page) {
  const reader = page.locator('.yearbooks')
  const scans = []
  const current = Promise.withResolvers()
  const next = Promise.withResolvers()
  let denyDetail = true
  await page.route(archive + '**', async (route) => {
    const url = route.request().url()
    const scan = Number(url.match(/\/m1\/(\d+)\//)[1])
    scans.push(scan)
    if (url.includes('/full/max/')) {
      if (denyDetail && scan === 44) return route.abort()
    } else if (scan < 44) await current.promise
    else if (scan < 46) await next.promise
    return route.fulfill({ path: sample })
  })
  await page.evaluate(() => (location.hash = 'book=2025.42'))
  const busy = reader.locator('.spread > .sheet[aria-busy="true"]')
  await busy.nth(1).waitFor()
  assert.match(await busy.first().innerText(), /Loading scan 42/)
  assert.equal(
    await busy
      .first()
      .locator('.note')
      .evaluate((n) => getComputedStyle(n, '::before').animationName),
    'yearbooks-spin',
  )
  const upcoming = [44, 45].map((n) => page.waitForRequest((r) => r.url().includes('/m1/' + n + '/')))
  current.resolve()
  await Promise.all(upcoming)
  await page.keyboard.press('ArrowRight')
  await reader.locator('.source[href$="/m1/44/"]').waitFor()
  await busy.nth(1).waitFor()
  next.resolve()
  await reader.locator('.spread > .sheet[data-state=ready]').nth(1).waitFor()
  assert.deepEqual(scans.filter((n) => n <= 45).sort(), [42, 43, 44, 45], 'reuse the pending spread')
  await reader.locator('[data-do=larger]').click()
  const limited = reader.locator('.sheet[data-state=limited]')
  await limited.locator('img').waitFor()
  const retry = limited.getByText('Try again')
  const button = await retry.boundingBox()
  const area = await reader.locator('.desk').boundingBox()
  assert(button.y + button.height <= area.y + area.height, 'The zoomed page must keep retry above the footer')
  denyDetail = false
  await retry.click()
  await reader.locator('.spread > .sheet[data-state=ready] img[src*="/full/max/"]').nth(1).waitFor()
  const prefetched = [52, 53].map((n) =>
    page.waitForEvent('requestfinished', (r) => r.url().includes('/m1/' + n + '/med_res/')),
  )
  await page.evaluate(() => (location.hash = 'book=2025.50'))
  await Promise.all(prefetched)
  await page.context().setOffline(true)
  await page.keyboard.press('ArrowRight')
  for (const n of [52, 53]) await reader.locator(`.spread > .sheet img[src*="/m1/${n}/"]`).waitFor()
  await page.keyboard.press('ArrowRight')
  await reader.locator('.spread > .sheet[data-state=failed]').nth(1).waitFor()
  assert.match(await reader.locator('.spread').innerText(), /offline\. Scan 54/)
  await page.context().setOffline(false)
  await reader.locator('.spread > .sheet[data-state=ready]').nth(1).waitFor()
  await reader.locator('[data-do=close]').click()
  await page.unroute(archive + '**')
  console.log('Verified loading, retrying detail, turning pages offline and reconnecting')
}

async function slowScans(page) {
  const preview = Promise.withResolvers()
  const fallback = Promise.withResolvers()
  const detail = Promise.withResolvers()
  const reader = page.locator('.yearbooks')
  await page.route(archive + '**', async (route) => {
    const url = route.request().url()
    if (url.includes('/med_res/')) await preview.promise
    else if (url.includes('/full/700,')) await fallback.promise
    else await detail.promise
    return route.fulfill({ path: sample })
  })
  try {
    await page.evaluate(() => (location.hash = 'book=2025.62'))
    await reader.locator('.sheet[data-state=loading]').nth(1).waitFor()
    const alternate = page.waitForRequest((r) => r.url().includes('/m1/62/full/700,'))
    await page.clock.fastForward(7100)
    await alternate
    await reader.locator('.sheet[data-state=slow]').nth(1).waitFor()
    await page.clock.fastForward(2000)
    preview.resolve()
    await reader.locator('.sheet[data-state=ready] img[src*="/med_res/"]').nth(1).waitFor({ timeout: 5000 })
    await page.setViewportSize({ width: 1920, height: 1260 })
    const readable = reader.locator('.sheet[aria-busy=true] img[src*="/med_res/"]')
    await readable.nth(1).waitFor({ timeout: 5000 })
    const badge = reader.locator('.sheet[data-state=refining] .note').first()
    assert.equal(await badge.evaluate((n) => getComputedStyle(n, '::before').width), '15px')
    fallback.resolve()
    await page.clock.fastForward(9000)
    assert.equal(await readable.count(), 2, 'The preview stays visible while higher detail is slow')
    detail.resolve()
    await reader.locator('.sheet[data-state=ready] img[src*="/full/max/"]').nth(1).waitFor()
    await reader.locator('[data-do=close]').click()
    console.log('Kept the first request alive past seven seconds and sharpened the visible preview')
  } finally {
    preview.resolve()
    fallback.resolve()
    detail.resolve()
    await page.unroute(archive + '**')
  }
}

async function touch(seat, book) {
  const page = await room({ mobile: true, storage: false, link: seat })
  const at = (selector) => page.locator(selector)
  if (!offline) {
    await at('#stand').waitFor()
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
  assert(await at('#stand kbd').isHidden())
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
      assertInViewport(box, width, height, 'Control outside viewport at ' + width)
    }
  }
  await at('#stand').tap()
  await at('body:not(.seated)').waitFor({ state: 'attached' })
  if (!offline) {
    await page.goto(book, { timeout: 90000 })
    await at('.yearbooks .source[href$="/m1/11/"]').waitFor()
    await at('.yearbooks [data-do=next]').tap()
    await at('.yearbooks .source[href$="/m1/12/"]').waitFor()
  }
  console.log('Verified touch, small screens, a fresh visitor, denied storage and the Web Share payload')
}

async function directShelf() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  page.on('pageerror', (error) => errors.push(error.message))
  const requests = []
  page.on('request', (request) => {
    if (request.url().startsWith(archive) || /\.bin\b|\/welcome\.jpg/.test(request.url()))
      requests.push(request.url())
  })
  await page.route(archive + '**', (route) => route.abort())
  await page.goto(new URL('/yearbooks', url).href)
  assert.equal(await page.title(), 'TAMS yearbooks · Mac Café')
  const shelf = page.locator('.yearbooks .covers')
  const family = (el) => getComputedStyle(el).fontFamily
  const card = shelf.locator('[data-year="2025"]')
  assert.match(await card.locator('strong').evaluate(family), /^"?Rethink Sans/)
  assert.match(await card.locator('small').evaluate(family), /^"?Instrument Sans/)
  await card.tap()
  await page.locator('.sheet[data-state="ready"] img').waitFor()
  assert.match(await page.locator('#yearbooks-title').evaluate(family), /^"?Rethink Sans/)
  assert(
    await page.evaluate(async () => {
      await document.fonts.ready
      return [...document.fonts].some((face) => face.family === 'Rethink Sans' && face.status === 'loaded')
    }),
  )
  assert.equal(new URL(page.url()).hash, '#book=2025.1')
  await page.reload()
  await page.locator('.sheet[data-state="ready"] img').waitFor()
  await page.goBack()
  await shelf.waitFor()
  const oldest = shelf.locator('[data-year="1993"]')
  await oldest.tap()
  await page.locator('.sheet[data-state="ready"] img').waitFor()
  await page.evaluate(() => addEventListener('hashchange', () => (window.returned = true), { once: true }))
  await page.locator('[data-do=shelf]').tap()
  await page.waitForURL(new URL('/yearbooks', url).href)
  await page.waitForFunction(() => window.returned)
  assert.equal(
    await page.evaluate(() => document.activeElement.dataset.year),
    '1993',
    'return to the selected class',
  )
  for (const year of [2025, 2024]) {
    await shelf.locator(`[data-year="${year}"]`).tap()
    await page.locator('.sheet[data-state="ready"] img').waitFor()
    await page.keyboard.press('Escape')
    await page.waitForURL(new URL('/yearbooks', url).href)
    assert(await shelf.isVisible(), `Escape after ${year} must return to the class picker`)
  }
  await page.keyboard.press('Escape')
  assert(await shelf.isVisible(), 'Escape on the class picker must not close the page')
  assert.equal(await page.locator('canvas').count(), 0)
  assert.deepEqual(requests, [], 'The class picker should open without the room or the archive')
  await page.route(archive + '**', (route) => route.fulfill({ path: sample }))
  for (const [year, scan] of [[2021, 12], [2026, 11]]) {
    await shelf.locator(`[data-year="${year}"]`).tap()
    const label = `Class of ${year}, scan ${scan}`
    const source = await page.locator('.source').getAttribute('href')
    await page.locator('[data-do=bookmark]').tap()
    await page.locator('[data-do=shelf]').tap()
    const saved = page.locator('.saved .row')
    assert.equal(await saved.locator('span').textContent(), label)
    assert.equal(await page.locator('.saved .remove').getAttribute('aria-label'), 'Remove bookmark, ' + label)
    await saved.tap()
    assert.equal(await page.locator('#yearbooks-title').textContent(), `Class of ${year}`)
    assert.equal(await page.locator('.source').getAttribute('href'), source)
    await page.locator('.sheet img').first().waitFor()
    assert((await page.locator('.sheet img').first().getAttribute('alt')).startsWith(label))
    await page.locator('[data-do=bookmark]').tap()
    await page.locator('[data-do=shelf]').tap()
  }
  await shelf.locator('[data-year="2025"]').tap()
  const toast = page.locator('.yearbooks .toast')
  for (const [width, height, control] of [
    [492, 355, '.scrub'],
    [320, 480, '[data-do=next]'],
  ]) {
    await page.setViewportSize({ width, height })
    await page.locator('[data-do=bookmark]').tap()
    const notice = await toast.boundingBox()
    const footer = await page.locator('.yearbooks .foot').boundingBox()
    assert(notice && notice.y + notice.height <= footer.y, 'Bookmark message covers controls at ' + width)
    const before = page.url()
    await page.locator(control).tap()
    await page.waitForURL((current) => current.href !== before)
    assert(await toast.isVisible(), 'Page controls must work while the bookmark message is visible')
  }
  await page.setViewportSize({ width: 892, height: 360 })
  await page.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      for (const animation of document.querySelector('.yearbooks .frame').getAnimations()) {
        animation.pause()
        animation.currentTime = 0
      }
    })
  })
  await page.goto(new URL('/yearbooks?resize#book=2025.1', url).href)
  await page.setViewportSize({ width: 1280, height: 740 })
  const clipped = await page
    .locator('.foot button, .foot input')
    .evaluateAll((controls) =>
      controls.filter((el) => el.getBoundingClientRect().bottom > innerHeight).map((el) => el.ariaLabel),
    )
  assert.deepEqual(clipped, [], 'Keep page controls inside the viewport while the reader opens')
  await page.close()
  console.log('Opened the yearbook link, restored the cover on reload and went back to the shelf')
}

try {
  if (!offline) await directShelf()
  const { page, link } = await photos()
  const book = await books(page)
  if (!offline && !process.env.LIVE_UNT) {
    await scanLoading(page)
    await slowScans(page)
  }
  await page.context().close()
  await touch(link, book)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
