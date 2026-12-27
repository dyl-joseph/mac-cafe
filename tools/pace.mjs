// Times the production build from navigation to a ready scene, then records
// every frame while real key presses cross each part of the building.
import { createServer } from 'node:http'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { enterCafe, launchBrowser } from './browser.mjs'
import { floorHeight, isOpen } from '../src/floor.js'
import { viewLink } from '../src/views.js'

const roots = [resolve(process.env.DIST || 'dist'), resolve(process.env.PUBLIC || 'public')]
const rounds = Number(process.env.ROUNDS || 1)
const megabits = Number(process.env.MBPS || 0)
const mode = process.env.QUALITY
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
}
const cache = new Map()
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname
  const name = path === '/' ? '/index.html' : path
  const file = roots.map((root) => join(root, name)).find(existsSync)
  if (!file) return res.writeHead(404).end()
  const type = types[extname(file)] ?? 'application/octet-stream'
  const text = type.startsWith('text/')
  if (!cache.has(file)) cache.set(file, text ? gzipSync(readFileSync(file)) : readFileSync(file))
  res.writeHead(200, {
    'content-type': type,
    ...(text && { 'content-encoding': 'gzip' }),
  })
  res.end(cache.get(file))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const url = `http://127.0.0.1:${server.address().port}/${mode ? '?quality=' + mode : ''}`

const south = Math.PI,
  west = Math.PI / 2
const sprint = ['ShiftLeft', 'KeyW']
const route = [
  ['café turn', null, ['ArrowRight'], 2200],
  ['café to foyer', [9.15, 8, south], sprint, 6000],
  ['foyer to games', [9.15, 30.75, west], sprint, 1600],
  ['foyer to street', [8.66, 33.5, south], sprint, 2500],
  ['street turn', [8.66, 42, 0], ['ArrowRight'], 2200],
  ['lobby to garden', [6.9, 14.72, west], sprint, 3600],
  ['garden to park', [-10, 15.9, 0], sprint, 6000],
  ['books', [10.47, 4.5, south], ['KeyW'], 2200],
]
// LEGS picks parts of the route by name, for a quicker run.
const legsToWalk = process.env.LOAD_ONLY
  ? []
  : route.filter(
      ([name, from]) =>
        (!from || isOpen(from[0], from[1])) &&
        (!process.env.LEGS || process.env.LEGS.split(',').includes(name)),
    )

function instrument() {
  const work = (window.work = { gl: {}, frames: [], tasks: [], marks: {} })
  let now = {}
  const add = (key, n = 1) => (now[key] = (now[key] ?? 0) + n)
  const gl = WebGL2RenderingContext.prototype
  const wrap = (name, before) => {
    const call = gl[name]
    gl[name] = function (...args) {
      before(args)
      const start = performance.now()
      const value = call.apply(this, args)
      const spent = performance.now() - start
      if (spent > 0.5) add(name + ' ms', spent)
      return value
    }
  }
  wrap('linkProgram', () => add('programs'))
  wrap('getProgramParameter', () => {})
  wrap('getProgramInfoLog', () => {})
  wrap('texSubImage2D', () => add('uploads'))
  wrap('texImage2D', () => add('uploads'))
  wrap('texStorage2D', () => add('storages'))
  wrap('generateMipmap', () => {})
  wrap('readPixels', () => {})
  wrap('renderbufferStorageMultisample', () => add('storages'))
  wrap('bufferData', (args) => add('bytes', args[1]?.byteLength ?? 0))
  for (const [name, at] of [
    ['drawElements', 1],
    ['drawArrays', 2],
  ])
    wrap(name, (args) => {
      add('draws')
      if (args[0] === 4) add('triangles', args[at] / 3)
    })
  const raf = window.requestAnimationFrame.bind(window)
  let spent = 0
  window.requestAnimationFrame = (f) =>
    raf((t) => {
      const start = performance.now()
      f(t)
      spent += performance.now() - start
    })
  let last
  const tick = (t) => {
    if (work.recording) {
      if (last) work.frames.push({ gap: t - last, js: spent, ...now })
      last = t
    } else last = undefined
    if (!work.recording) for (const [k, v] of Object.entries(now)) work.gl[k] = (work.gl[k] ?? 0) + v
    now = {}
    spent = 0
    raf(tick)
  }
  raf(tick)
  new PerformanceObserver((list) => {
    for (const { startTime, duration } of list.getEntries()) work.tasks.push([startTime, duration])
  }).observe({ type: 'longtask', buffered: true })
  let value
  Object.defineProperty(window, 'ready', {
    get: () => value,
    set(next) {
      value = next
      work.marks.ready = performance.now()
    },
  })
}

const rank = (list, p) =>
  list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(p * list.length))]
const round = (n) => Math.round(n * 10) / 10

async function visit() {
  // Only a visible window on an HDR display runs the WebGPU presentation path.
  const browser = process.env.HEADED
    ? await chromium.launch({
        headless: false,
        executablePath: process.env.CHROMIUM_PATH,
        ignoreDefaultArgs: ['--force-color-profile=srgb'],
      })
    : await launchBrowser([], { graphics: true })
  const errors = []
  try {
    const page = await browser.newPage({
      viewport: { width: 1512, height: 860 },
      deviceScaleFactor: 2,
    })
    await page.route('**/_vercel/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || /Unable|INVALID/.test(m.text())) errors.push(m.text().slice(0, 200))
    })
    await page.addInitScript(instrument)
    if (megabits) {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 25,
        downloadThroughput: (megabits * 1e6) / 8,
        uploadThroughput: 2e6,
      })
    }
    await page.goto(url)
    await page.waitForFunction(() => window.ready, null, { timeout: 180000 })
    await enterCafe(page)
    const load = await page.evaluate(() => {
      const files = performance.getEntriesByType('resource')
      return {
        ready: work.marks.ready,
        downloaded: Math.max(
          ...files.filter((f) => f.startTime < work.marks.ready).map((f) => f.responseEnd),
        ),
        megabytes: files.reduce((sum, f) => sum + (f.encodedBodySize || 0), 0) / 1e6,
        blocked: work.tasks.reduce((sum, [, d]) => sum + d, 0),
        longest: Math.max(0, ...work.tasks.map(([, d]) => d)),
        quality: document.getElementById('quality').value,
        hdr: !!document.querySelector('canvas[aria-hidden]'),
        canvas: [document.querySelector('canvas').width, document.querySelector('canvas').height].join('x'),
        gl: work.gl,
      }
    })
    if (process.env.SETTLE) await page.waitForTimeout(Number(process.env.SETTLE))
    const legs = {}
    for (const [name, from, keys, time] of legsToWalk) {
      if (from) {
        const [x, z, yaw] = from
        await page.evaluate((h) => (location.hash = h), viewLink({ x, z, feet: floorHeight(x, z) }, yaw, 0))
        await page.waitForTimeout(Number(process.env.REST ?? 1600))
      } else await page.waitForTimeout(500)
      await page.evaluate(() => {
        work.frames = []
        work.recording = true
      })
      for (const key of keys) await page.keyboard.down(key)
      await page.waitForTimeout(time)
      for (const key of keys) await page.keyboard.up(key)
      legs[name] = await page.evaluate(() => {
        work.recording = false
        return work.frames
      })
      legs[name].place = await page.locator('#location h1').textContent()
    }
    return { load, legs, errors }
  } finally {
    await browser.close()
  }
}

const runs = []
for (let i = 0; i < rounds; i++) {
  const run = await visit()
  runs.push(run)
  const { ready, downloaded, megabytes, blocked, longest, canvas, gl, hdr, quality } = run.load
  console.log(
    `ready ${round(ready)} ms, last download ${round(downloaded)}, ${round(megabytes)} MB, blocked ${round(blocked)}, longest task ${round(longest)}, ${quality} ${canvas}${hdr ? ' HDR' : ''}`,
  )
  if (process.env.VERBOSE) console.log(gl)
  for (const [name, frames] of Object.entries(run.legs)) {
    const gaps = frames.map((f) => f.gap)
    const drawn = frames.filter((f) => f.draws)
    console.log(
      name.padEnd(16),
      String(frames.place).padEnd(15),
      'fps',
      String(round((1000 * drawn.length) / gaps.reduce((a, b) => a + b, 0))).padStart(5),
      'p95',
      String(round(rank(gaps, 0.95))).padStart(6),
      'max',
      String(round(Math.max(...gaps))).padStart(6),
      'over 25ms',
      String(gaps.filter((g) => g > 25).length).padStart(3),
      'js p50',
      String(
        round(
          rank(
            drawn.map((f) => f.js),
            0.5,
          ),
        ),
      ).padStart(5),
      'Mtri',
      String(
        round(
          rank(
            drawn.map((f) => f.triangles ?? 0),
            0.5,
          ) / 1e6,
        ),
      ).padStart(5),
      'draws',
      rank(
        drawn.map((f) => f.draws),
        0.5,
      ),
    )
    if (process.env.VERBOSE)
      for (const [j, f] of frames.entries())
        if (f.gap > 25 || f.js > 12)
          console.log('   ', j, Object.fromEntries(Object.entries(f).map(([k, v]) => [k, round(v)])))
  }
  if (run.errors.length) console.log('ERRORS', run.errors)
}
if (process.env.OUT)
  writeFileSync(
    process.env.OUT,
    JSON.stringify(runs, (k, v) => (v instanceof Array && v.place ? [...v] : v)),
  )
server.close()
