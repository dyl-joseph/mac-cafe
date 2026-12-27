import { downloadScene, launchBrowser } from './browser.mjs'
import { devUrl } from './dev.mjs'
const pack = process.argv.includes('--pack')
const target = pack ? 'public/room.bin' : 'tools/input.bin'
const browser = await launchBrowser()
try {
  const p = await browser.newPage()
  p.on('console', (msg) => console.log(msg.text()))
  const url = devUrl + 'tools/' + (pack ? 'pack.html' : 'export.html') + '?full'
  await downloadScene(p, url, target, pack ? undefined : 'tools/stats.json')
} finally {
  await browser.close()
}
