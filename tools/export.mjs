import { launchBrowser } from './browser.mjs'
import { devUrl } from './dev.mjs'
import fs from 'node:fs'
const pack = process.argv.includes('--pack')
const target = pack ? 'public/room.bin' : 'tools/input.bin'
const browser = await launchBrowser()
try {
  const p = await browser.newPage()
  const error = new Promise((_, reject) => p.on('pageerror', reject))
  p.on('console', (msg) => console.log(msg.text()))
  await p.exposeFunction('stats', (m) => fs.writeFileSync('tools/stats.json', JSON.stringify(m)))
  await p.addInitScript(() => {
    window.download = (blob) => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'scene.bin'
      link.click()
    }
  })
  const [download] = await Promise.race([
    error,
    Promise.all([
      p.waitForEvent('download', { timeout: 90000 }),
      p.goto(devUrl + 'tools/' + (pack ? 'pack.html' : 'export.html') + '?full'),
    ]),
  ])
  await download.saveAs(target + '.tmp')
  fs.renameSync(target + '.tmp', target)
} finally {
  fs.rmSync(target + '.tmp', { force: true })
  await browser.close()
}
