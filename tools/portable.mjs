import { readFileSync as read, writeFileSync as write, readdirSync, mkdirSync } from 'node:fs'
import { extname, sep } from 'node:path'
import { compactPath, widths } from '../src/textureSizes.js'
const type = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.bin': 'application/octet-stream',
}
const data = (path) => 'data:' + type[extname(path)] + ';base64,' + read('dist' + path).toString('base64')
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
  assets.push(`<script type="application/octet-stream" data-asset="/${name}">${data('/' + name)}</script>`)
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
        dorm && asset === '/welcome.jpg' ? 'none' : 'url(' + data(asset) + ')',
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
]
  .map((p) => read(p, 'utf8'))
  .join('\n')
page = page.replace(
  '</body>',
  () =>
    assets.join('\n') +
    `<script type="module">
    window.macAssets = {}
    for (const tag of document.querySelectorAll('script[data-asset]')) {
      window.macAssets[tag.dataset.asset] = tag.textContent
      tag.remove()
    }
    ` +
    code +
    '</script>\n<!--\n' +
    license +
    '\n-->\n</body>',
)
mkdirSync('release', { recursive: true })
const name = dorm ? 'Room-190' : full ? 'Mac-Cafe-Full' : 'Mac-Cafe'
write('release/' + name + '.html', page)
