import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { devPort } from './tools/dev.mjs'

export default defineConfig(({ command, mode }) => ({
  root: 'src',
  publicDir: '../public',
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
