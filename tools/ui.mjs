import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { launchBrowser, openScene } from './browser.mjs'

const { URL: origin, SHOTS } = process.env
const doctor = process.argv[2] === 'doctor'
const proof = (file) => join(SHOTS, file)

function scene(png) {
  const { width, height, data } = PNG.sync.read(png)
  const row = Math.floor(width / 2)
  const lines = Math.floor(height / 3)
  const pixels = new Uint8Array(row * lines)
  for (let y = 0; y < lines; y++) {
    for (let x = 0; x < row; x++) {
      const i = y * row + x
      const at = ((y + lines) * width + x + Math.floor(width / 4)) * 4
      pixels[i] = (data[at] + 2 * data[at + 1] + data[at + 2]) / 4
    }
  }
  const sharpness = [1, row].map((stride) => {
    let edge = 0,
      detail = 0
    for (let i = row * 2; i < pixels.length; i++) {
      if (i % row < 2) continue
      const delta = pixels[i] - pixels[i - stride]
      edge += Math.abs(delta)
      detail += Math.abs(delta - (pixels[i - stride] - pixels[i - 2 * stride]))
    }
    assert(edge / pixels.length > 1, 'blank or obscured room')
    const ratio = detail / edge
    assert(ratio > 0.95, 'fine detail blurred, edge ratio ' + ratio)
    assert(ratio < 1.85, 'blocky upscaling, edge ratio ' + ratio)
    return ratio
  })
  return { pixels, row, sharpness }
}

function difference(a, b, offset = 0) {
  assert.equal(a.pixels.length, b.pixels.length)
  let total = 0,
    count = 0
  for (let i = 0; i < a.pixels.length; i += 3) {
    const x = i % a.row
    if (x < 48 || x >= a.row - 48) continue
    total += Math.abs(a.pixels[i] - b.pixels[i + offset])
    count++
  }
  return total / count
}

async function check(browser, touch) {
  const device = touch ? 'touch' : 'desktop'
  const context = await browser.newContext({
    viewport: touch ? { width: 320, height: 568 } : { width: 1024, height: 640 },
    deviceScaleFactor: touch ? 2 : 1,
    reducedMotion: 'reduce',
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = []
  const page = await context.newPage()
  const quality = page.getByLabel('Rendering quality')
  const canvas = page.locator('body > canvas').first()
  const moving = page.locator('body.moving')
  const stopped = () => moving.waitFor({ state: 'detached' })
  const shot = (name) => page.screenshot({ path: proof(device + '-' + name + '.png') })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /Unable to load|WebGL: INVALID/.test(m.text())) errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  page.on('requestfailed', (r) => errors.push('Failed to load ' + r.url().slice(0, 140)))
  await context.tracing.start({ screenshots: true, snapshots: true })
  try {
    await openScene(page, origin + '?quality=fine')
    await page.evaluate(() => document.fonts.ready)
    assert.deepEqual(errors, [])
    assert.equal(await page.locator('h1').innerText(), 'Mac Café')
    assert.equal(await page.getByRole('link', { name: 'Room 190' }).count(), 0)
    assert(await quality.isEnabled())
    assert.equal(await quality.inputValue(), 'fine')
    const display = await canvas.evaluate((el) => {
      const gl = el.getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return {
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        gpu: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
      }
    })
    const software = /swiftshader|llvmpipe|software/i.test(display.gpu)
    if (!software) assert.deepEqual([display.width, display.height], touch ? [640, 1136] : [1536, 960])
    const before = scene(await shot('start'))
    console.log(device, display, { sharpness: before.sharpness })
    writeFileSync(proof(device + '.aria.txt'), await page.locator('body').ariaSnapshot())
    if (doctor) return
    if (touch) {
      const cdp = await context.newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      const pad = await page.locator('#pad').boundingBox()
      const x = pad.x + pad.width / 2,
        y = pad.y + pad.height / 2
      const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
      await send('touchStart', [{ x: 160, y: 250 }])
      await send('touchMove', [{ x: 177, y: 250 }])
      await moving.waitFor({ state: 'attached' })
      await send('touchEnd', [])
      await stopped()
      const turned = scene(await shot('look'))
      assert(difference(before, turned) > 4, 'finger drag did not turn the camera')
      await page.waitForFunction(() => window.loaded, null, { timeout: 90000 })
      await context.setOffline(true)
      await send('touchStart', [{ x, y }])
      await send('touchMove', [{ x, y: y - 32 }])
      await moving.waitFor({ state: 'attached' })
      await page.waitForTimeout(300)
      assert(difference(turned, scene(await shot('walking'))) > 4, 'lost movement when the network dropped')
      await send('touchCancel', [])
      await stopped()
      assert.equal(await page.locator('#stick').evaluate((el) => getComputedStyle(el).transform), 'none')
      await context.setOffline(false)
      await page.setViewportSize({ width: 568, height: 320 })
      await page.getByRole('button', { name: 'Jump' }).tap()
      await moving.waitFor({ state: 'attached' })
      await stopped()
      await shot('landscape')
    } else {
      let prior = before
      const shifts = []
      for (let step = 1; step <= 3; step++) {
        await page.mouse.move(512, 320)
        await page.mouse.down()
        await page.mouse.move(527, 320, { steps: 3 })
        await moving.waitFor({ state: 'attached' })
        await page.mouse.up()
        await stopped()
        const next = scene(await shot('turn-' + step))
        const distances = Array.from({ length: 81 }, (_, i) => difference(prior, next, i - 40))
        const shift = distances.indexOf(Math.min(...distances)) - 40
        shifts.push(shift)
        assert(shift < -10 && shift > -36, 'turning right should move the scene left, saw ' + shift)
        prior = next
      }
      console.log('Horizontal motion in pixels', shifts)
      assert(Math.max(...shifts) - Math.min(...shifts) <= 4, 'equal drags must move evenly')
      await page.waitForTimeout(1500)
      assert(difference(prior, scene(await shot('idle'))) < 0.1, 'the view drifted at rest')
      await page.getByRole('button', { name: 'Reset view' }).click()
      await page.waitForTimeout(350)
      const reset = scene(await shot('reset'))
      assert(difference(before, reset) < difference(before, prior) / 2, 'reset did not restore the room')
      const overlay = page.locator('#hud')
      await page.keyboard.press('Tab')
      assert(await overlay.locator('button:focus').count())
      await overlay.evaluate((el) => {
        window.addEventListener('keydown', () => (window.hiddenFocus = el.contains(document.activeElement)), {
          once: true,
        })
      })
      await page.keyboard.press('h')
      assert.equal(await page.evaluate(() => window.hiddenFocus), false, 'release focus before the next key')
      await page.keyboard.press('Tab')
      const hidden = await overlay.evaluate((el) => {
        const box = el.querySelector('#reset').getBoundingClientRect()
        const target = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        return [getComputedStyle(el).opacity, el.contains(document.activeElement), el.contains(target)]
      })
      assert.deepEqual(hidden, ['0', false, false], 'hidden toolbar must release keyboard and pointer input')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Reset view' }).click({ trial: true })
      assert.equal(await overlay.evaluate((el) => getComputedStyle(el).opacity), '1')
      if (await page.evaluate(() => document.fullscreenEnabled)) {
        await page.getByRole('button', { name: 'Fullscreen' }).click()
        await page.waitForFunction(() => !!document.fullscreenElement)
        await page.keyboard.press('f')
        await page.waitForFunction(() => !document.fullscreenElement)
      }
      await page.keyboard.press('m')
      await page.getByRole('button', { name: 'Mute sound', pressed: true }).click()
      await page.getByRole('button', { name: 'Enable sound', pressed: false }).waitFor()
      await quality.selectOption('balanced')
      await page.goto(origin, { timeout: 90000 })
      await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
      assert.equal(await quality.inputValue(), 'balanced')
      await quality.selectOption('fine')
      await page.reload({ timeout: 90000 })
      await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
      assert.equal(await quality.inputValue(), 'fine', 'quality must survive a new visit')
      await shot('reopened')
      await openScene(page, origin + '?room=190')
      assert.equal(await page.locator('h1').innerText(), 'Mac Café')
      assert.doesNotMatch(await page.title(), /room 190/i)
      assert.equal(await page.getByRole('link', { name: 'Room 190' }).count(), 0)
      assert.equal(await quality.inputValue(), 'fine')
      const cafe = scene(await shot('legacy-link'))
      await page.keyboard.down('ArrowRight')
      await moving.waitFor({ state: 'attached' })
      await page.waitForTimeout(300)
      await page.keyboard.up('ArrowRight')
      await stopped()
      assert(difference(cafe, scene(await shot('legacy-link-turn'))) > 4, 'café did not turn')
      await page.getByRole('button', { name: 'Take a photo' }).click({ trial: true })
    }
    await page.goto(page.url() + '#view=1,c0,1.57,0')
    const stand = page.getByRole('button', { name: 'Stand up' })
    await stand.waitFor()
    await page.setViewportSize(touch ? { width: 480, height: 285 } : { width: 740, height: 360 })
    for (const button of [stand, page.getByRole('button', { name: 'Share seat' })]) {
      const issues = await button.evaluate((el) => {
        const b = el.getBoundingClientRect()
        const problems = []
        if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight)
          problems.push('clipped')
        for (const part of document.querySelectorAll('#location, .instructions, #pad, #notice')) {
          const r = part.getBoundingClientRect()
          if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top)
            problems.push(part.id || part.className)
        }
        for (const x of [0.15, 0.5, 0.85]) {
          if (!el.contains(document.elementFromPoint(b.x + x * b.width, b.y + b.height / 2)))
            problems.push('blocked')
        }
        return problems
      })
      assert.deepEqual(issues, [], device + ' ' + (await button.innerText()))
    }
    if (touch) await stand.tap()
    else await stand.click()
    await stand.waitFor({ state: 'hidden' })
    assert.deepEqual(errors, [])
  } catch (error) {
    await shot('failure').catch(() => {})
    throw error
  } finally {
    await context.tracing.stop({ path: proof(device + '.zip') })
    await context.close()
  }
}
const browser = await launchBrowser(['--mute-audio', '--enable-unsafe-swiftshader'], { graphics: true })
try {
  await check(browser, false)
  if (!doctor) await check(browser, true)
} finally {
  await browser.close()
}
