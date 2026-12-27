import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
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

function startScene(modules) {
  window.sceneFile = sceneDownloads()
  Promise.all(modules.map((url) => window.sceneFile(url)))
    .then(() => import(modules[0]))
    .catch(() => {
      document.getElementById('arrivals').close()
      document.documentElement.classList.add('unavailable')
      document.querySelector('#retry button').focus()
    })
}

function sceneEntry(html, { path, bundle }) {
  if (path !== '/index.html') return
  const modules = []
  const page = html
    .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, url) => {
      modules.push(url)
      return ''
    })
    .replace(/<link rel="modulepreload" crossorigin href="([^"]+)">/g, (_, url) => {
      modules.push(url)
      return ''
    })
    .replace(
      /<link rel="stylesheet" crossorigin href="([^"]+)">/g,
      (_, url) => '<style>' + bundle[url.slice(1)].source + '</style>',
    )
  if (!modules.length || !bundle[modules[0].slice(1)].isEntry) throw Error('Missing scene entry module')
  return {
    html: page,
    tags: [
      {
        tag: 'script',
        attrs: { type: 'module' },
        children: [sceneDownloads, startScene, 'startScene(' + JSON.stringify(modules) + ')'].join('\n'),
        injectTo: 'head',
      },
    ],
  }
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
    transformIndexHtml: sceneEntry,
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
