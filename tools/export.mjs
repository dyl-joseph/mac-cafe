import { downloadScene, launchBrowser } from './browser.mjs'
import fs from 'node:fs'
const pack = process.argv.includes('--pack')
const target = pack ? 'public/room.bin' : 'tools/input.bin'
const browser = await launchBrowser()
try {
  const p = await browser.newPage()
  p.on('console', (msg) => console.log(msg.text()))
  await p.exposeFunction('stats', (m) => fs.writeFileSync('tools/stats.json', JSON.stringify(m)))
  await downloadScene(p, 'http://localhost:5174/tools/' + (pack ? 'pack.html' : 'export.html') + '?full', target)
} finally {
  await browser.close()
}
