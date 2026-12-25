import { createReadStream, readFileSync as read, readdirSync } from 'node:fs'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { extname, sep } from 'node:path'
import { widths } from '../src/textureSizes.js'
const type = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.bin': 'application/octet-stream',
}
const prefix = (path) => 'data:' + type[extname(path)] + ';base64,'
const full = process.argv.includes('--full')
const assets = []
for (const entry of readdirSync('dist', { recursive: true })) {
  const name = entry.split(sep).join('/')
  if (!type[extname(name)] || name.startsWith('font/') || name === 'welcome.jpg') continue
  if (
    full
      ? name.startsWith('compact/') || name === 'room.bin'
      : widths[name] || name === 'gi.bin'
  )
    continue
  assets.push('/' + name)
}
let code = ''
const page = read('dist/index.html', 'utf8')
  .replace(/<link rel="preload".*?>/, '')
  .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, path) => {
    code = read('dist' + path, 'utf8').replaceAll('</script', '<\\/script')
    return ''
  })
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, path) =>
      '<style>' +
      read('dist' + path, 'utf8').replace(
        /url\(["']?(\/[^"')]+)["']?\)/g,
        (_, asset) => 'url(' + prefix(asset) + read('dist' + asset).toString('base64') + ')',
      ) +
      '</style>',
  )
const license = [
  'node_modules/three/LICENSE',
  'node_modules/meshoptimizer/LICENSE.md',
  'public/font/instrumentsans.txt',
  'public/outside/SOURCES.md',
]
  .map((p) => read(p, 'utf8'))
  .join('\n')
async function* html() {
  const end = page.indexOf('</body>')
  if (end < 0) throw Error('Missing </body> in dist/index.html')
  yield page.slice(0, end)
  for (const [i, path] of assets.entries()) {
    if (i) yield '\n'
    yield `<script type="application/octet-stream" data-asset="${path}">${prefix(path)}`
    yield* createReadStream('dist' + path, { encoding: 'base64' })
    yield '</script>'
  }
  yield `<script type="module">
    window.macAssets = {}
    for (const tag of document.querySelectorAll('script[data-asset]')) {
      window.macAssets[tag.dataset.asset] = tag.textContent
      tag.remove()
    }
    ${code}</script>\n<!--\n${license}\n-->\n`
  yield page.slice(end)
}
const output = full ? 'release/Mac-Cafe-Full.html' : 'release/Mac-Cafe.html'
const temp = `${output}.${process.pid}.tmp`
await mkdir('release', { recursive: true })
try {
  await writeFile(temp, html())
  await rename(temp, output)
} finally {
  await rm(temp, { force: true })
}
