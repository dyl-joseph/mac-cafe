import fs from 'node:fs'
import assert from 'node:assert/strict'
const output = process.env.SHOTS || 'research'
fs.mkdirSync(output, { recursive: true })
import { launchBrowser } from './browser.mjs'
const browser = await launchBrowser(['--enable-unsafe-swiftshader'])
const page = await browser.newPage({ viewport: { width: 1120, height: 700 } })
const start = Date.now()
const ts = () => Date.now() - start
const errors = []
page.on('console', (msg) => {
  console.log(ts(), msg.text().slice(0, 600))
  if (msg.type() === 'error') errors.push(msg.text())
})
page.on('pageerror', (e) => {
  console.log(e.stack)
  errors.push(e.message)
})
async function shot(name) {
  await page.screenshot({ path: output + '/' + name + '.jpg', quality: 90 })
  console.log(name, ts())
}
try {
  if (process.env.OFFLINE) {
    await page.context().setOffline(true)
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) errors.push('Unexpected network request ' + request.url())
    })
    await page.goto(new URL('../release/Mac-Cafe.html', import.meta.url).href, { timeout: 90000 })
  } else await page.goto(process.env.URL || 'http://localhost:5174/', { timeout: 90000 })
  await page.waitForFunction(() => window.ready, true, { timeout: 90000 })
  console.log(ts(), 'ready')
  await page.waitForTimeout(700)
  assert.doesNotMatch(await page.locator('body').innerText(), /\bREC\b/)
  assert.match(await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily), /Instrument Sans/)
  assert(
    await page.evaluate(() =>
      [...document.fonts].some((face) => face.family.includes('Instrument Sans') && face.status === 'loaded'),
    ),
  )
  await shot('desktop')
  await page.getByRole('button', { name: /sound/i }).click()
  assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('Space')
  await page.waitForFunction(() => document.body.classList.contains('moving'))
  await page.waitForFunction(() => !document.body.classList.contains('moving'))
  assert.equal(
    await page.locator('#audio').getAttribute('aria-pressed'),
    'true',
    'Space still jumps after enabling sound',
  )
  await page.keyboard.down('w')
  await page.waitForTimeout(1800)
  await shot('moving')
  await page.keyboard.up('w')
  await page.waitForTimeout(1400)
  await shot('move')
  if (process.env.EXTENDED) {
    for (const key of ['a', 's', 'd']) {
      await page.keyboard.down(key)
      await page.waitForTimeout(650)
      await shot(key)
      await page.keyboard.up(key)
    }
  }
  await page.mouse.move(500, 350)
  await page.mouse.down()
  await page.mouse.move(200, 350, { steps: 4 })
  await page.mouse.up()
  await page.waitForTimeout(1800)
  await shot('turn')
  await page.keyboard.press('r')
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await shot('reset')
  await page.mouse.click(500, 400)
  await page.waitForTimeout(300)
  console.log('pointerlock', await page.evaluate(() => !!document.pointerLockElement))
  await page.keyboard.press('Escape')
  await page.evaluate(() => document.exitPointerLock())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas')
    return canvas.height > canvas.width && getComputedStyle(document.querySelector('nav')).opacity === '1'
  })
  await shot('mobile')
  await page.getByRole('button', { name: 'Jump' }).click()
  await page.waitForFunction(() => document.body.classList.contains('moving'))
  await page.waitForFunction(() => !document.body.classList.contains('moving'))
  const touch = await browser.newPage({
    viewport: { width: 820, height: 1180 },
    hasTouch: true,
    isMobile: true,
  })
  if (process.env.OFFLINE) await touch.context().setOffline(true)
  await touch.goto(page.url())
  await touch.waitForFunction(() => window.ready, null, { timeout: 90000 })
  for (const [width, height] of [
    [820, 1180],
    [1180, 820],
    [568, 320],
  ]) {
    await touch.setViewportSize({ width, height })
    for (const selector of ['nav', '#pad', '#jump', '#location', '.touch-tip']) {
      const box = await touch.locator(selector).boundingBox()
      assert(
        box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height,
        `${selector} must fit at ${width} × ${height}`,
      )
    }
    await touch.getByRole('button', { name: 'Jump' }).tap()
    await touch.waitForFunction(() => document.body.classList.contains('moving'))
    await touch.waitForFunction(() => !document.body.classList.contains('moving'))
  }
  console.log('errors', errors.length)
  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
