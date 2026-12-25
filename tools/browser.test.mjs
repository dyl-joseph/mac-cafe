import assert from 'node:assert/strict'
import test from 'node:test'
import { launchBrowser, openScene } from './browser.mjs'

test('scene startup reports broken modules and waits for a working scene', async (t) => {
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.route('http://scene.localhost/**', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/main.js') return route.fulfill({ status: 500 })
    return route.fulfill({
      contentType: 'text/html',
      body:
        pathname === '/broken'
          ? '<script type="module" src="/main.js"></script>'
          : '<img src="/main.js"><script>setTimeout(() => window.ready = true, 100)</script>',
    })
  })
  await assert.rejects(
    openScene(page, 'http://scene.localhost/broken', { readyTimeout: 3000 }),
    /Failed to load scene module .*main\.js/,
  )
  await openScene(page, 'http://scene.localhost/working', { readyTimeout: 3000 })
  assert.equal(await page.evaluate(() => window.ready), true)
})
