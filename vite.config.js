import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { posix, resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { defineConfig } from 'vite'
import { openZones } from './src/floor.js'
import { probes } from './src/probes.js'
import { sceneDownloads } from './src/sceneFile.js'
import { devPort } from './tools/dev.mjs'

// Offsets where the packed room moves on to another room's images or geometry.
function roomBoundaries(room) {
  const start = 4 + room.readUInt32LE()
  const { textures, imageSizes, meshes } = JSON.parse(room.toString('utf8', 4, start))
  const owners = imageSizes.map((_, image) =>
    meshes.find(({ material }) => Object.values(material).some((id) => textures[id]?.name === image)),
  )
  const cuts = [start]
  let offset = start,
    zone = owners[0]?.zone
  function add(next, size) {
    if (next !== zone) cuts.push(offset)
    zone = next
    offset += size
  }
  for (const [image, size] of imageSizes.entries()) add(owners[image]?.zone, size)
  cuts.push(offset)
  for (const { zone, sizes } of meshes)
    add(
      zone,
      sizes.reduce((sum, n) => sum + n),
    )
  return [...new Set([...cuts, room.length])]
}

async function startScene(modules, styles) {
  window.sceneFile = sceneDownloads()
  const urls = []
  function apply(rule) {
    const style = document.createElement('style')
    style.textContent = rule
    document.head.append(style)
  }
  function local(file) {
    const url = URL.createObjectURL(file)
    urls.push(url)
    return url
  }
  try {
    const search = new URLSearchParams(location.search)
    if (search.has('full') || search.has('probe')) {
      for (const [, rule] of styles) apply(rule)
      return await import(modules[0].url)
    }

    const files = modules.map(({ url, integrity }) => window.sceneFile(url, integrity))
    for (const [url, rule] of styles) {
      window.sceneFile(url).then(
        (file) => apply(rule.replace(url, URL.createObjectURL(file))),
        () => apply(rule),
      )
    }
    const [entry, ...dependencies] = await Promise.all(files)
    let code = await entry.text()
    for (const [i, file] of dependencies.entries()) {
      code = code.replace(modules[i + 1].specifier, JSON.stringify(local(file)))
    }
    await import(local(new Blob([code], { type: 'text/javascript' })))
  } catch {
    document.getElementById('arrivals').close()
    document.documentElement.classList.add('unavailable')
    document.querySelector('#retry button').focus()
  } finally {
    for (const url of urls) URL.revokeObjectURL(url)
  }
}

function sceneEntry(_, bundle) {
  const html = bundle['index.html']
  const modules = []
  const styles = new Map()
  function inlineStyle(_, path) {
    const css = bundle[path.slice(1)].source
    const startup =
      /[^{}]*\{[^{}]*url\((\/welcome\.jpg|\/font\/(?:instrument|rethink)sans(?:-italic)?\.ttf)\)[^{}]*\}/g
    const rest = css.replace(startup, (rule, url) => {
      const regular = url.replace('-italic.ttf', '.ttf')
      styles.set(regular, (styles.get(regular) ?? '') + rule)
      return ''
    })
    return '<style>' + rest + '</style>'
  }
  const page = html.source
    .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, url) => {
      modules.push(url)
      return ''
    })
    .replace(/<link rel="modulepreload" crossorigin href="([^"]+)">/g, (_, url) => {
      modules.push(url)
      return ''
    })
    .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/g, inlineStyle)
  const entry = bundle[modules[0]?.slice(1)]
  if (!entry?.isEntry) throw Error('Missing scene entry module')
  const scripts = modules.map((url) => {
    const chunk = bundle[url.slice(1)]
    const integrity = 'sha256-' + createHash('sha256').update(chunk.code).digest('base64')
    if (chunk === entry) return { url, integrity }
    const specifier = JSON.stringify('./' + posix.relative(posix.dirname(modules[0]), url))
    if (chunk.imports.length || chunk.dynamicImports.length || entry.code.split(specifier).length !== 2)
      throw Error('Expected a direct scene dependency with one import: ' + url)
    return { url, integrity, specifier }
  })
  const loader = [
    sceneDownloads,
    startScene,
    'startScene(' + JSON.stringify(scripts) + ',' + JSON.stringify([...styles]) + ')',
  ].join('\n')
  html.source = page.replace('</head>', () => '<script type="module">' + loader + '</script></head>')
}

function roomParts() {
  const room = readFileSync('public/room.bin')
  const files = new Map()
  function part(kind, bytes, offset) {
    const source = gzipSync(bytes, { level: 9 })
    const hash = createHash('sha256').update(source).digest()
    const fileName = 'assets/' + kind + '-' + hash.toString('base64url') + '.dat'
    files.set(fileName, source)
    return { offset, url: '/' + fileName, integrity: 'sha256-' + hash.toString('base64') }
  }
  const parts = []
  let offset = 0
  for (const cut of roomBoundaries(room)) {
    // Smaller parts can finish and cache before a disconnect.
    const count = Math.ceil((cut - offset) / 4_000_000)
    const length = Math.ceil((cut - offset) / count)
    for (; offset < cut; offset = Math.min(cut, offset + length)) {
      parts.push(part('room', room.subarray(offset, Math.min(cut, offset + length)), offset))
    }
  }
  // A streaming reader alone still lets browsers download every room before first control.
  const pixels = gunzipSync(readFileSync('public/probe.bin'))
  const reflections = []
  let start = 0
  for (const [name, { size }] of Object.entries(probes)) {
    const end = start + 3 * size * (4 * size) * Uint32Array.BYTES_PER_ELEMENT
    reflections.push({ name, ...part('probe', pixels.subarray(start, end), start) })
    start = end
  }
  if (start !== pixels.length) throw Error('Rebake reflections for updated probe sizes')
  return {
    name: 'room-parts',
    generateBundle: { order: 'post', handler: sceneEntry },
    config: () => ({
      define: {
        'import.meta.env.ROOM_PARTS': JSON.stringify({ size: room.length, parts }),
        'import.meta.env.PROBE_PARTS': JSON.stringify({ size: pixels.length, parts: reflections }),
      },
    }),
    buildStart() {
      for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}

export default defineConfig(({ command, mode }) => ({
  root: 'src',
  publicDir: '../public',
  plugins: [command === 'build' && mode === 'vercel' && roomParts()],
  define: {
    'import.meta.env.DEV_SERVER': command === 'serve' && mode === 'development',
    'import.meta.env.EARLY_PICKER': !['dorm', 'portable'].includes(mode) && openZones.includes('lobby'),
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    copyPublicDir: mode !== 'vercel',
    rollupOptions: ['portable', 'dorm'].includes(mode)
      ? { output: { inlineDynamicImports: true } }
      : { input: [resolve('src/index.html'), resolve('src/yearbooks.html')] },
    chunkSizeWarningLimit: 850,
  },
  server: {
    port: devPort,
    strictPort: true,
    hmr: false,
    watch: { ignored: ['**/research/**', '**/release/**'] },
  },
}))
