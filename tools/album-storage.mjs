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
      body: '<button id="album" hidden><img id="latest"></button>',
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
  await context.close()
}

try {
  server.httpServer.listen(0, '127.0.0.1')
  await once(server.httpServer, 'listening')
  for (const schema of ['new', 'legacy', 'unsorted']) await check(schema)
  assert.deepEqual(errors, [])
  console.log('Album badge, mixed photo formats, reload and cross-tab changes passed')
} finally {
  await browser.close()
  await server.close()
}
