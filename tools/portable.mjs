import { readFileSync as read, writeFileSync as write, readdirSync, mkdirSync } from 'node:fs'
import { extname, sep } from 'node:path'
const type = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.bin': 'application/octet-stream',
}
const data = (path) => 'data:' + type[extname(path)] + ';base64,' + read('dist' + path).toString('base64')
const assetMap = {}
for (const entry of readdirSync('dist', { recursive: true })) {
  const name = entry.split(sep).join('/')
  if (type[extname(name)] && !name.startsWith('font/') && name !== 'welcome.jpg')
    assetMap['/' + name] = data('/' + name)
}
let code = ''
let page = read('dist/index.html', 'utf8')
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
        (_, asset) => 'url(' + data(asset) + ')',
      ) +
      '</style>',
  )
const license = [
  'node_modules/three/LICENSE',
  'node_modules/meshoptimizer/LICENSE.md',
  'public/font/dmsans.txt',
  'public/font/sourceserif4.txt',
  'public/outside/SOURCES.md',
]
  .map((p) => read(p, 'utf8'))
  .join('\n')
page = page.replace(
  '</body>',
  () =>
    '<script type="module">window.macAssets=' +
    JSON.stringify(assetMap) +
    ';\n' +
    code +
    '</script>\n<!--\n' +
    license +
    '\n-->\n</body>',
)
mkdirSync('release', { recursive: true })
write('release/Mac-Cafe.html', page)
