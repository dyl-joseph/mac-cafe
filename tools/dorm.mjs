import { mkdirSync, writeFileSync } from 'node:fs'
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
let browser
try {
  await server.listen()
  browser = await launchBrowser(['--enable-unsafe-swiftshader'])
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.warn(msg.text().slice(0, 240))
  })
  await page.route('**/export-dorm', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Dorm export</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'export-dorm')
  const assets = await page.evaluate(async () => {
    const { exportDorm } = await import('/tools/dorm.js')
    return exportDorm()
  })
  mkdirSync('release/furniture', { recursive: true })
  for (const [name, base64] of Object.entries(assets)) {
    const data = Buffer.from(base64, 'base64')
    writeFileSync('release/' + name, data)
    console.log(name, data.length, 'bytes')
  }
  if (process.argv.includes('--check')) await checkDorm(page, server.resolvedUrls.local[0])
} finally {
  await browser?.close()
  await server.close()
}
