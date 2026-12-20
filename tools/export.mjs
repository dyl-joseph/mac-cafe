import { launchBrowser } from './browser.mjs'
import fs from 'node:fs'
const pack = process.argv.includes('--pack')
const target = pack ? 'public/room.bin' : 'tools/input.bin'
const browser = await launchBrowser()
try {
  const p = await browser.newPage()
  const error = new Promise((_, reject) => p.on('pageerror', reject))
  p.on('console', (msg) => console.log(msg.text()))
  await p.exposeFunction('stats', (m) => fs.writeFileSync('tools/stats.json', JSON.stringify(m)))
  await p.exposeFunction('append', (s) => fs.appendFileSync(target + '.tmp', Buffer.from(s, 'base64')))
  fs.writeFileSync(target + '.tmp', '')
  await Promise.race([
    error,
    (async () => {
      await p.goto('http://localhost:5174/tools/' + (pack ? 'pack.html' : 'export.html') + '?full')
      await p.waitForFunction(() => window.done, null, { timeout: 90000 })
    })(),
  ])
  fs.renameSync(target + '.tmp', target)
} finally {
  fs.rmSync(target + '.tmp', { force: true })
  await browser.close()
}
