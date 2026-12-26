import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { defineConfig } from 'vite'
import { devPort } from './tools/dev.mjs'

function roomParts() {
  const room = readFileSync('public/room.bin')
  const files = new Map()
  const parts = []
  // Stagger parallel downloads so smaller parts can finish and cache before a disconnect.
  for (let offset = 0; offset < room.length; ) {
    const end = offset + (offset === 0 ? 6_000_000 : 4_000_000)
    const source = gzipSync(room.subarray(offset, end))
    const hash = createHash('sha256').update(source).digest()
    const fileName = 'assets/room-' + hash.toString('base64url') + '.dat'
    files.set(fileName, source)
    parts.push({ offset, url: '/' + fileName, integrity: 'sha256-' + hash.toString('base64') })
    offset = end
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
