import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { defineConfig } from 'vite'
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

function roomParts() {
  const room = readFileSync('public/room.bin')
  const files = new Map()
  const parts = []
  let offset = 0
  for (const cut of roomBoundaries(room)) {
    // Smaller parts can finish and cache before a disconnect.
    const count = Math.ceil((cut - offset) / 4_000_000)
    const length = Math.ceil((cut - offset) / count)
    for (; offset < cut; offset = Math.min(cut, offset + length)) {
      const source = gzipSync(room.subarray(offset, Math.min(cut, offset + length)), { level: 9 })
      const hash = createHash('sha256').update(source).digest()
      const fileName = 'assets/room-' + hash.toString('base64url') + '.dat'
      files.set(fileName, source)
      parts.push({ offset, url: '/' + fileName, integrity: 'sha256-' + hash.toString('base64') })
    }
  }
  const manifest = JSON.stringify({ size: room.length, parts })
  return {
    name: 'room-parts',
    config: () => ({ define: { 'import.meta.env.ROOM_PARTS': manifest } }),
    buildStart() {
      for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}

export default defineConfig(({ command, mode }) => ({
  root: 'src',
  publicDir: '../public',
  plugins: [command === 'build' && mode === 'vercel' && roomParts()],
  define: { 'import.meta.env.DEV_SERVER': command === 'serve' && mode === 'development' },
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
