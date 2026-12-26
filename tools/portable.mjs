import { createReadStream, readFileSync as read, readdirSync } from 'node:fs'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { extname, sep } from 'node:path'
import { compactPath, widths } from '../src/textureSizes.js'
const type = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.bin': 'application/octet-stream',
}
const prefix = (path) => 'data:' + type[extname(path)] + ';base64,'
const dorm = process.argv.includes('--dorm')
const full = !dorm && process.argv.includes('--full')
const dormAssets = new Set(
  [
    'paint.jpg',
    'oak.jpg',
    'floor.jpg',
    'weave.jpg',
    'floor-r.jpg',
    'floor-n.jpg',
    'varnish.jpg',
    'patina.jpg',
    'transmission.png',
    'room190-gi.bin',
    'room190-probe.bin',
  ].map(compactPath),
)
const assets = []
for (const entry of readdirSync('dist', { recursive: true })) {
  const name = entry.split(sep).join('/')
  if (dorm && !dormAssets.has(name) && !/^(compact\/)?outside\//.test(name)) continue
  if (!dorm && name.startsWith('room190-')) continue
  if (!type[extname(name)] || name.startsWith('font/') || name === 'welcome.jpg') continue
  if (full ? name.startsWith('compact/') || name === 'room.bin' : widths[name] || name === 'gi.bin') continue
  assets.push('/' + name)
}
let code = ''
let page = read('dist/index.html', 'utf8')
  .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, path) => {
    code = read('dist' + path, 'utf8').replaceAll('</script', '<\\/script')
    return ''
  })
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, path) =>
      '<style>' +
      read('dist' + path, 'utf8').replace(/url\(["']?(\/[^"')]+)["']?\)/g, (_, asset) =>
        dorm && asset === '/welcome.jpg' ? 'none' : 'url(' + prefix(asset) + read('dist' + asset).toString('base64') + ')',
      ) +
      '</style>',
  )
if (dorm) page = page.replace('<body class="loading">', '<body class="loading dorm">')
const license = [
  'node_modules/three/LICENSE',
  'node_modules/meshoptimizer/LICENSE.md',
  'public/font/instrumentsans.txt',
  'public/font/caveat.txt',
  'public/outside/SOURCES.md',
  'public/covers/SOURCES.md',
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
const name = dorm ? 'Room-190' : full ? 'Mac-Cafe-Full' : 'Mac-Cafe'
const output = `release/${name}.html`
const temp = `${output}.${process.pid}.tmp`
await mkdir('release', { recursive: true })
try {
  await writeFile(temp, html())
  await rename(temp, output)
} finally {
  await rm(temp, { force: true })
}
