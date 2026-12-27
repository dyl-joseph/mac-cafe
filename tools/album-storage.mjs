import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'vite'
import { launchBrowser } from './browser.mjs'

const server = await createServer({ server: { hmr: false } })
const browser = await launchBrowser(['--disable-gpu'])
const errors = []

async function check(schema) {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  context.on('weberror', (error) => errors.push(error.error().message))
  const page = await context.newPage()
  const url = `http://127.0.0.1:${server.httpServer.address().port}/album-storage`
  await context.route(url, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<button id="album" hidden><img id="latest" alt=""></button>',
    }),
  )
  await page.goto(url)
  await page.evaluate(async (schema) => {
    const { film } = await import('/film.js')
    if (schema === 'new') await film.all()
    const request = indexedDB.open('mac-cafe-album', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id' })
    const db = await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const canvas = document.createElement('canvas')
    const records = []
    for (const [i, offset] of [1, 3, 2].entries()) {
      canvas.width = offset
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg'))
      const created = 1700000000000 + offset
      const id = schema === 'legacy' ? created.toString(36) + '-abcdefgh' : 'photo-' + i
      const image = offset === 3 ? { bytes: await blob.arrayBuffer() } : { blob }
      records.push({ id, created, ...image, location: 'Cafe', caption: 'Seat ' + offset })
    }
    const tx = db.transaction('photos', 'readwrite')
    for (const record of records) tx.objectStore('photos').put(record)
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  }, schema)
  const start = async () => {
    await page.reload()
    await page.evaluate(async () => {
      const { album } = await import('/album.js')
      const { paper } = await import('/prints.js')
      await paper()
      window.records = 0
      for (const prototype of [IDBObjectStore.prototype, IDBIndex.prototype]) {
        for (const method of ['get', 'getAll', 'openCursor']) {
          const original = prototype[method]
          prototype[method] = function (...args) {
            const request = original.apply(this, args)
            request.addEventListener('success', () => {
              if (request.result) window.records += method === 'getAll' ? request.result.length : 1
            })
            return request
          }
        }
      }
      const create = URL.createObjectURL
      window.photos = 0
      URL.createObjectURL = (blob) => {
        window.photos++
        return create(blob)
      }
      const app = album({
        show: (d) => d.showModal(),
        capture: () => ({ canvas: document.createElement('canvas'), location: 'Cafe' }),
      })
      window.take = app.take
      document.querySelector('#album').onclick = app.open
    })
  }
  const badge = async (count, width) => {
    await page.waitForFunction(
      ({ count, width }) =>
        document.querySelector('#album').ariaLabel === 'Photo album, ' + count + ' photos' &&
        document.querySelector('#latest').naturalWidth === width,
      { count, width },
    )
    assert(await page.locator('#album').isVisible())
    assert.equal(await page.evaluate(() => window.photos), 1)
  }
  await start()
  await badge(3, 3)
  if (schema !== 'unsorted') assert.equal(await page.evaluate(() => window.records), 1)
  if (schema === 'new') {
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = () => {
        throw new DOMException('Full', 'QuotaExceededError')
      }
      window.take()
      document.querySelector('.album-card').click()
    })
    await page.locator('[data-part=unsaved]').waitFor()
    assert.equal(await page.locator('#album').getAttribute('aria-label'), 'Photo album, 4 photos')
    assert.equal(await page.evaluate(() => window.records), 1)
    await page.locator('[data-do=back]').click()
    await page.locator('[data-id]').nth(3).waitFor()
    await start()
    await badge(3, 3)
  }
  const other = await context.newPage()
  await other.goto(url)
  await other.evaluate(async () => {
    const { film } = await import('/film.js')
    const photos = await film.all()
    const latest = photos.find((p) => p.caption === 'Seat 3')
    await film.remove(latest.id)
    await film.put({
      ...photos.find((p) => p.caption === 'Seat 1'),
      id: 'extra',
      created: 1800000000000,
      caption: 'New',
    })
  })
  await page.locator('#album').click()
  await page.locator('[data-id="extra"]').waitFor()
  assert.deepEqual(
    await page.locator('[data-id]').evaluateAll((tiles) => tiles.map((tile) => tile.ariaLabel.split(',')[0])),
    ['New', 'Seat 2', 'Seat 1'],
  )
  const tile = page.locator('[data-id="extra"]')
  const picture = await tile.locator('img').elementHandle()
  await tile.press('Enter')
  await page.locator('#album-caption').fill('Edited')
  await page.locator('[data-do=back]').click()
  assert(await tile.evaluate((el) => el === document.activeElement))
  assert.match(await tile.getAttribute('aria-label'), /^Edited,/)
  assert(await picture.evaluate((img) => img.isConnected), 'returning to the list replaced a photo')
  await start()
  await badge(3, 1)
  const read = (id) => other.evaluate(async (id) => (await import('/film.js')).film.get(id), id)
  async function removedElsewhere(id) {
    await other.evaluate(async (id) => (await import('/film.js')).film.remove(id), id)
    await page.locator('#album-caption').fill('Stale edit')
    await page
      .locator('[data-part=unsaved]')
      .filter({ hasText: /removed/ })
      .waitFor()
    await page.locator('[data-do=back]').click()
    assert.equal(await page.locator(`[data-id="${id}"]`).count(), 0)
    assert.equal(await read(id), undefined)
  }
  if (schema === 'legacy') {
    await page.locator('#album').click()
    await tile.click()
    await removedElsewhere('extra')
  }
  if (schema === 'new') {
    await other.evaluate(async () => {
      const { film } = await import('/film.js')
      const photo = (await film.all()).find((p) => p.id === 'extra')
      await Promise.all(
        Array.from({ length: 160 }, (_, i) => {
          const created = photo.created + i + 1
          return film.put({ ...photo, created, id: created.toString(36) + '-a', caption: 'Print ' + (i + 1) })
        }),
      )
    })
    await page.setViewportSize({ width: 860, height: 640 })
    await page.locator('#album').click()
    const prints = page.locator('[data-id]')
    await prints.nth(162).waitFor({ state: 'attached' })
    await prints.nth(4).locator('img').waitFor()
    assert.equal(await prints.count(), 163)
    assert((await page.evaluate(() => window.records)) < 80, 'opening the list read distant photos')
    const oldest = prints.last()
    await oldest.press('Enter')
    await page.locator('[data-part=save][href]').waitFor()
    assert.equal(await page.locator('#album-caption').inputValue(), 'Seat 1')
    await page.locator('[data-do=back]').click()
    assert(await oldest.evaluate((el) => el === document.activeElement))
    await prints.nth(4).locator('img').waitFor({ state: 'detached' })
    await page.evaluate(() => {
      const encode = HTMLCanvasElement.prototype.toBlob
      window.exports = 0
      HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
        if (type === 'image/jpeg') window.exports++
        return encode.call(this, callback, type, quality)
      }
    })
    const download = page.locator('[data-part=save][href]')
    async function exported() {
      const url = await download.evaluate((link) => link.href)
      return page.evaluate(async (url) => {
        const file = await (await fetch(url)).arrayBuffer()
        return [...new Uint8Array(await crypto.subtle.digest('SHA-256', file))]
      }, url)
    }
    await prints.first().press('Enter')
    assert.equal(await page.locator('#album-caption').inputValue(), 'Print 160')
    const initial = await exported()
    await page.locator('[data-do=back]').click()
    await prints.first().press('Enter')
    assert.deepEqual(await exported(), initial)
    assert.equal(await page.evaluate(() => window.exports), 1, 'reopening encoded the same photo twice')
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (record) {
        if (record.blob) throw new DOMException('Bytes only', 'DataCloneError')
        return put.call(this, record)
      }
    })
    await page.locator('#album-caption').fill('Edited again')
    assert.notDeepEqual(await exported(), initial)

    const year = page.locator('[name=year]')
    await year.fill('1889')
    assert.equal(await year.getAttribute('aria-invalid'), 'true')
    await year.fill('')
    assert.equal(await year.getAttribute('aria-invalid'), 'false')
    await year.fill('202x')
    assert(await page.locator('#album-year-help').isVisible())

    const id = await prints.first().getAttribute('data-id')
    assert.equal((await read(id)).caption, 'Edited again')
    await removedElsewhere(id)

    const next = await prints.first().getAttribute('data-id')
    await prints.first().click()
    await page.evaluate(async () => {
      const { film } = await import('/film.js')
      const remove = film.remove
      film.remove = async (id) => {
        await new Promise((resolve) => (window.resume = resolve))
        await remove(id)
      }
    })
    await page.locator('[data-do=ask]').click()
    await page.locator('[data-do=remove]').click()
    for (const selector of ['[data-do=keep]', '#album-caption', '[name=year]'])
      assert(await page.locator(selector).isDisabled())
    await page.locator('[data-do=back]').click()
    assert(await prints.first().isDisabled())
    await page.evaluate(() => window.resume())
    await page.locator(`[data-id="${next}"]`).waitFor({ state: 'detached' })
    await prints.first().click()
    const caption = page.locator('#album-caption')
    assert(await caption.isEnabled())
    const last = await prints.first().getAttribute('data-id')
    await page.evaluate(async () => {
      const { film } = await import('/film.js')
      const put = film.put
      film.put = async (...args) => {
        film.put = put
        const id = await put(...args)
        await new Promise((resolve) => (window.finishWrite = resolve))
        return id
      }
      film.remove = async () => {
        throw Error('Delete failed')
      }
    })
    await caption.fill('Part')
    await page.waitForFunction(() => window.finishWrite)
    await caption.fill('Part two')
    await page.locator('[data-do=ask]').click()
    await page.locator('[data-do=remove]').click()
    await page.evaluate(() => window.finishWrite())
    await page
      .locator('[data-part=status]')
      .filter({ hasText: /couldn’t be removed/ })
      .waitFor()
    assert.equal((await read(last)).caption, 'Part two')
    assert(await caption.isEnabled())
  }
  await context.close()
}

try {
  server.httpServer.listen(0, '127.0.0.1')
  await once(server.httpServer, 'listening')
  for (const schema of ['new', 'legacy', 'unsorted']) await check(schema)
  assert.deepEqual(errors, [])
  console.log('Album cover, mixed formats, reload, large lists and cross-tab changes passed')
} finally {
  await browser.close()
  await server.close()
}
