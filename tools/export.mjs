import { launchBrowser } from './browser.mjs'
import fs from 'node:fs'
const browser = await launchBrowser()
try {
  const p = await browser.newPage()
  p.on('console', (msg) => console.log(msg.text()))
  p.on('pageerror', (e) => console.log(e.stack))
  fs.writeFileSync('tools/input.bin', '')
  await p.exposeFunction('stats', (m) => fs.writeFileSync('tools/stats.json', JSON.stringify(m)))
  await p.exposeFunction('append', (s) => fs.appendFileSync('tools/input.bin', Buffer.from(s, 'base64')))
  await p.goto('http://localhost:5174/tools/export.html')
  await p.waitForFunction(() => window.done, null, { timeout: 90000 })
} finally {
  await browser.close()
}
