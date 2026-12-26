import { launchBrowser, openScene } from './browser.mjs'
import { devUrl } from './dev.mjs'
import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
fs.mkdirSync('research', { recursive: true })
const destination = process.env.SHOTS || 'research'
fs.mkdirSync(destination, { recursive: true })
const probe = process.argv[2] === 'probe'
const browser = await launchBrowser(['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], {
  graphics: !probe,
})
try {
  const p = await browser.newPage({
    viewport: { width: +process.env.W || 1152, height: +process.env.H || 720 },
  })
  const start = Date.now()
  p.on('console', (msg) => console.log(Date.now() - start, msg.text().slice(0, 1500)))
  p.on('pageerror', (e) => console.log(e.stack))
  await openScene(
    p,
    devUrl + '?test' + (process.env.FULL ? '&full' : '') + (probe ? '&probe' : ''),
    { navigationTimeout: 30000, readyTimeout: 180000 },
  )
  if (probe)
    fs.writeFileSync(
      'public/probe.bin',
      gzipSync(Buffer.from(await p.evaluate(() => window.probe), 'base64'), { level: 9 }),
    )
  const capture = async (i) => {
    const url = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.96))
    fs.writeFileSync(destination + '/view' + i + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
    console.log(i, Date.now() - start)
  }
  if (!probe) {
    await capture(0)
    await p.waitForTimeout(520)
    await p.screenshot({ path: destination + '/hud.jpg', quality: 94 })
    for (const [i, q] of process.argv.slice(2).entries())
      if (q !== 'probe') {
        await p.evaluate((q) => window.pose(...q), q.split(',').map(Number))
        await capture(i + 1)
      }
  }
} finally {
  await browser.close()
}
