import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { gzipSync } from 'node:zlib'
import { createServer } from 'vite'
import { checkDorm } from './check-dorm.mjs'
import { launchBrowser } from './browser.mjs'

const server = await createServer({
  cacheDir: '../node_modules/.vite-dorm',
  server: { host: '127.0.0.1', port: 0, strictPort: false, open: false },
  optimizeDeps: {
    include: [
      'three/addons/exporters/GLTFExporter.js',
      'three/addons/loaders/GLTFLoader.js',
      'three/addons/objects/Reflector.js',
    ],
  },
})
async function bake(page, origin, samples) {
  const chunks = []
  await page.exposeFunction('append', (s) => chunks.push(Buffer.from(s, 'base64')))
  await page.exposeFunction('stats', () => {})
  await page.goto(origin + 'tools/export.html?room=190&full')
  await page.waitForFunction(() => window.done)
  writeFileSync('tools/dorm-input.bin', Buffer.concat(chunks))
  execFileSync('bash', ['tools/bake.sh', samples, '--dorm'], { stdio: 'inherit' })
  await page.goto(origin + '?room=190&probe')
  await page.waitForFunction(() => !!window.probe, null, { timeout: 90000 })
  const data = await page.evaluate(() => window.probe)
  writeFileSync('public/room190-probe.bin', gzipSync(Buffer.from(data, 'base64'), { level: 9 }))
}

async function exportModels(page, origin) {
  await page.goto(origin + 'tools/dorm.html')
  const assets = await page.evaluate(() => window.exportDorm())
  mkdirSync('release/furniture', { recursive: true })
  for (const [name, base64] of Object.entries(assets)) {
    const data = Buffer.from(base64, 'base64')
    writeFileSync('release/' + name, data)
    console.log(name, data.length, 'bytes')
  }
  if (process.argv.includes('--check')) await checkDorm(page, origin)
}

let browser
try {
  await server.listen()
  browser = await launchBrowser(['--enable-unsafe-swiftshader'])
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.warn(msg.text().slice(0, 240))
  })
  page.on('pageerror', (error) => console.error(error))
  const origin = server.resolvedUrls.local[0]
  if (process.argv[2] === '--bake') await bake(page, origin, process.argv[3] || '1536')
  else await exportModels(page, origin)
} finally {
  await browser?.close()
  await server.close()
}
