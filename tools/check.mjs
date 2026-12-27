import { assertInViewport } from './browser-checks.mjs'
import { devUrl } from './dev.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const output = process.env.SHOTS || 'research'
fs.mkdirSync(output, { recursive: true })
import { launchBrowser, openScene } from './browser.mjs'
const browser = await launchBrowser(['--enable-unsafe-swiftshader'], { graphics: true })
const page = await browser.newPage({ viewport: { width: 1120, height: 700 } })
const start = Date.now()
const ts = () => Date.now() - start
const errors = []
async function open(page, url, options) {
  page.on('console', (msg) => {
    console.log(ts(), msg.text().slice(0, 600))
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  if (process.env.OFFLINE) {
    await page.context().setOffline(true)
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) errors.push('Unexpected network request ' + request.url())
    })
  }
  await openScene(page, url, options)
}
async function shot(name) {
  await page.screenshot({ path: output + '/' + name + '.jpg', quality: 90 })
  console.log(name, ts())
}
try {
  const url = process.env.OFFLINE
    ? new URL('../release/Mac-Cafe.html', import.meta.url).href
    : process.env.URL || devUrl
  await open(page, url)
  console.log(ts(), 'ready')
  await page.waitForTimeout(700)
  assert.doesNotMatch(await page.locator('body').innerText(), /\bREC\b/)
  const family = (el) => getComputedStyle(el).fontFamily
  assert.match(await page.locator('h1').evaluate(family), /^"?Instrument Sans/)
  assert.match(await page.locator('#camera').evaluate(family), /^"?Rethink Sans/)
  assert.match(await page.locator('#chooseRoom').evaluate(family), /^"?Rethink Sans/)
  assert(
    await page.evaluate(() =>
      [...document.fonts].some((face) => face.family.includes('Instrument Sans') && face.status === 'loaded'),
    ),
  )
  await shot('desktop')
  await page.getByRole('button', { name: 'Reset view' }).click()
  await page.keyboard.press('Space')
  await page.waitForFunction(() => document.body.classList.contains('moving'))
  await page.waitForFunction(() => !document.body.classList.contains('moving'))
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
  await page.mouse.click(500, 125)
  await page.waitForFunction(() => document.pointerLockElement === document.querySelector('body > canvas'))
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
  if (process.env.OFFLINE) {
    await touch.addInitScript(() => {
      delete Uint8Array.fromBase64
    })
  }
  await open(touch, page.url(), { navigationTimeout: 30000 })
  for (const [width, height] of [
    [820, 1180],
    [1180, 820],
    [568, 320],
  ]) {
    await touch.setViewportSize({ width, height })
    for (const selector of ['nav', '#pad', '#jump', '#location', '.touch-tip']) {
      const box = await touch.locator(selector).boundingBox()
      assertInViewport(box, width, height, `${selector} must fit at ${width} × ${height}`)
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
