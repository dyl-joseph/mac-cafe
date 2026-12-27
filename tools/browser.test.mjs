import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { downloadScene, launchBrowser, openScene } from './browser.mjs'

test('overlapping downloads use separate files and a failed download preserves the previous export', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'mac-cafe-scenes-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const target = join(dir, 'input.bin')
  const stats = join(dir, 'stats.json')
  const page = (data) => ({
    addInitScript() {},
    once() {},
    goto() {},
    exposeFunction: (_, report) => report([data]),
    waitForEvent: () => ({
      async saveAs(path) {
        writeFileSync(path, data)
        if (data === 'partial') throw Error('interrupted')
      },
    }),
  })
  const save = (data) => downloadScene(page(data), 'about:blank', target, stats)
  await Promise.all([save('first'), save('second')])
  const scene = readFileSync(target, 'utf8')
  assert.ok(['first', 'second'].includes(scene))
  assert.deepEqual(JSON.parse(readFileSync(stats)), [scene])
  await assert.rejects(save('partial'), /interrupted/)
  assert.equal(readFileSync(target, 'utf8'), scene)
  assert.deepEqual(JSON.parse(readFileSync(stats)), [scene])
  assert.deepEqual(readdirSync(dir).sort(), ['input.bin', 'stats.json'])
})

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

test('the yearbook audit requires matching file bytes and decodable pixels', async (t) => {
  const repo = mkdtempSync(join(tmpdir(), 'mac-cafe-scans-'))
  t.after(() => rmSync(repo, { recursive: true }))
  execFileSync('git', ['init', '--quiet', '--bare', repo])
  const env = { ...process.env, GIT_DIR: repo }
  const cache = join(repo, 'yearbook-scans')
  mkdirSync(cache)
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1, height: 1 } })
  const jpeg = await page.screenshot({ type: 'jpeg' })
  const unreadable = Buffer.from([0xff, 0xd8, 0xff, 0xd9])
  for (let scan = 2; scan <= 80; scan++) {
    const comment = Buffer.from([0xff, 0xfe, 0, 3, scan === 5 ? 2 : scan])
    const bytes = Buffer.concat([jpeg.subarray(0, 2), comment, jpeg.subarray(2)])
    writeFileSync(join(cache, `1993-${scan}.jpg`), scan === 3 ? unreadable : bytes)
  }
  const offline = 'data:text/javascript,globalThis.fetch = undefined'
  const args = ['--import', offline, 'tools/yearbook-duplicates.mjs', '--year', '1993']
  const run = (...extra) =>
    execFileSync(process.execPath, [...args, ...extra], { stdio: 'pipe', env, encoding: 'utf8' })
  assert.equal(run().trim(), '1993 80 scans, exact duplicates [[2,5]]')

  writeFileSync(join(cache, 'download.lock'), String(process.pid))
  assert.throws(() => run('--download'), /Download locked/)
  assert.throws(() => run(repo), /Missing .*1993-2.jpg/)

  const file = join(cache, '1993-4.jpg')
  writeFileSync(file, jpeg.subarray(0, -1))
  assert.throws(() => run(cache), /Invalid JPEG/)
  writeFileSync(file, unreadable)
  assert.throws(() => run(cache), /decod/i)
})
