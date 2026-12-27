import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launchBrowser } from './browser.mjs'

const gallery = new URL('../release/views/index.html', import.meta.url)
const room = new URL('../Mac-Cafe.html', gallery)
const views = JSON.parse(readFileSync(new URL('views.json', gallery)))
const guide = readFileSync(new URL('../docs/McConnell.md', import.meta.url), 'utf8')
for (const [name, hash] of Object.entries(views)) {
  const link = 'https://mac-cafe.vercel.app/' + (name === 'desk' ? '#hall' : hash)
  assert(guide.includes(`](${link})`), `Missing public link for ${name}`)
}
const browser = await launchBrowser()
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) errors.push(request.url())
  })
  await page.context().setOffline(true)
  await page.goto(gallery.href + '#desk')
  const stops = await page.locator('a.stop').evaluateAll((links) => links.map((a) => a.hash.slice(1)))
  assert.deepEqual([...stops].sort(), Object.keys(views).sort())
  async function check(name) {
    const hash = '#' + name
    assert.equal(new URL(page.url()).hash, hash)
    await page.waitForFunction((id) => document.querySelector('a[aria-current]')?.hash === id, hash)
    assert.equal(await page.locator('#walk').evaluate((a) => a.href), room.href + views[name])
    const image = await page.locator('#frame').evaluate(async (img) => {
      await img.decode()
      return [img.src, img.naturalWidth, img.naturalHeight]
    })
    assert.deepEqual(image, [new URL(name + '.jpg', gallery).href, 3840, 2160])
  }
  await check('desk')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  await check('desk')
  await page.evaluate(() => {
    document.getElementById('next').click()
    document.getElementById('next').click()
  })
  const start = (stops.indexOf('desk') + 2) % stops.length
  await check(stops[start])
  for (let i = 1; i <= stops.length; i++) {
    await page.keyboard.press('ArrowLeft')
    await check(stops[(start + stops.length - i) % stops.length])
  }
  assert.deepEqual(errors, [])
  console.log('Rapid navigation, wraparound, 4K images and walk links passed for', stops.length, 'views')
} finally {
  await browser.close()
}
