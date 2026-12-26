// Draws fixed viewpoints around the building and records the work and pixels of
// each. Compare two builds with BASE=<dist> to prove culling removes no pixels.
import { createServer } from 'node:http'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { PNG } from 'pngjs'
import { launchBrowser } from './browser.mjs'
import { floorHeight } from '../src/floor.js'

const spots = [
  ['café', 0.35, 1.12],
  ['café doors', 9.15, 8],
  ['stage', -3, 8],
  ['lobby', 9.15, 15.9],
  ['front desk', 9.15, 21],
  ['landing', 11.24, 23.73],
  ['mail', 5.2, 14.9],
  ['foyer', 9.15, 28],
  ['vestibule', 9.15, 33],
  ['smitty', 2.44, 30.75],
  ['smitty back', 0.98, 28.4],
  ['portico', 8.66, 36],
  ['street', 8.66, 43],
  ['sidewalk', -20, 39.5],
  ['garden door', -0.5, 14.8],
  ['courtyard', -10, 15.9],
  ['window bench', -10, 0],
  ['park', 0, -32],
  ['van', 23.6, -17],
]
const headings = 12
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
}

async function survey(dist) {
  const roots = [resolve(dist), resolve(process.env.PUBLIC || 'public')]
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname
    const file = roots.map((root) => join(root, path === '/' ? 'index.html' : path)).find(existsSync)
    if (!file) return res.writeHead(404).end()
    res.writeHead(200, {
      'content-type': types[extname(file)] ?? 'application/octet-stream',
    })
    res.end(readFileSync(file))
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  const browser = await launchBrowser([], { graphics: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 640, height: 400 },
    })
    await page.addInitScript(() => {
      window.work = { draws: 0, triangles: 0 }
      for (const [name, at] of [
        ['drawElements', 1],
        ['drawArrays', 2],
      ]) {
        const draw = WebGL2RenderingContext.prototype[name]
        WebGL2RenderingContext.prototype[name] = function (...args) {
          work.draws++
          if (args[0] === 4) work.triangles += args[at] / 3
          return draw.apply(this, args)
        }
      }
    })
    await page.goto(`http://127.0.0.1:${server.address().port}/?test`)
    await page.waitForFunction(() => window.ready && !window.loadingZones, null, { timeout: 60000 })
    const views = []
    for (const [name, x, z] of spots)
      for (let i = 0; i < headings; i++)
        for (const pitch of [-0.35, 0]) {
          const yaw = (2 * Math.PI * i) / headings
          const y = floorHeight(x, z) + 1.56
          views.push({
            name,
            yaw: Math.round((360 * i) / headings),
            pitch,
            at: [x, y, z, x - Math.sin(yaw), y + pitch, z - Math.cos(yaw)],
          })
        }
    for (const view of views) {
      const shot = await page.evaluate((at) => {
        const canvas = document.querySelector('canvas')
        work.draws = work.triangles = 0
        window.pose(...at)
        const copy = (window.copy ??= Object.assign(document.createElement('canvas'), {
          width: canvas.width,
          height: canvas.height,
        }))
        const ctx = copy.getContext('2d', { willReadFrequently: true })
        const { draws, triangles } = work
        ctx.drawImage(canvas, 0, 0)
        const { data } = ctx.getImageData(0, 0, copy.width, copy.height)
        let text = ''
        const bytes = new Uint8Array(data.buffer)
        for (let i = 0; i < bytes.length; i += 32768)
          text += String.fromCharCode(...bytes.subarray(i, i + 32768))
        return {
          draws,
          triangles,
          width: copy.width,
          height: copy.height,
          pixels: btoa(text),
        }
      }, view.at)
      Object.assign(view, shot, { pixels: Buffer.from(shot.pixels, 'base64') })
    }
    return views
  } finally {
    await browser.close()
    server.close()
  }
}

const rank = (list, p) => list.toSorted((a, b) => a - b)[Math.floor(p * (list.length - 1))]
function summarize(label, views) {
  const triangles = views.map((v) => v.triangles / 1e6)
  const draws = views.map((v) => v.draws)
  const worst = views.toSorted((a, b) => b.triangles - a.triangles)[0]
  console.log(
    label.padEnd(8),
    views.length,
    'views, million triangles p50',
    rank(triangles, 0.5).toFixed(1),
    'p95',
    rank(triangles, 0.95).toFixed(1),
    'max',
    rank(triangles, 1).toFixed(1),
    `(${worst.name} ${worst.yaw}°),`,
    'draws p95',
    rank(draws, 0.95),
    'max',
    rank(draws, 1),
  )
}

const [views, before] = await Promise.all([
  survey(process.env.DIST || 'dist'),
  process.env.BASE && survey(process.env.BASE),
])
summarize('now', views)
if (before) {
  summarize('before', before)
  let changed = 0
  for (const [i, view] of views.entries()) {
    let count = 0,
      largest = 0
    for (let p = 0; p < view.pixels.length; p++) {
      const d = Math.abs(view.pixels[p] - before[i].pixels[p])
      if (d > 3) count++
      largest = Math.max(largest, d)
    }
    if (count < 40) continue
    changed++
    console.log('changed', view.name, view.yaw, view.pitch, count, 'samples, largest', largest)
    if (process.env.SHOTS) {
      mkdirSync(process.env.SHOTS, { recursive: true })
      for (const [side, { width, height, pixels }] of [
        ['now', view],
        ['before', before[i]],
      ])
        writeFileSync(
          `${process.env.SHOTS}/${view.name}-${view.yaw}-${view.pitch}-${side}.png`,
          PNG.sync.write(Object.assign(new PNG({ width, height }), { data: pixels })),
        )
    }
  }
  console.log(changed, 'of', views.length, 'views changed')
}
