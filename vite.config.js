import { defineConfig } from 'vite'
import { devPort } from './tools/dev.mjs'

export default defineConfig(({ mode }) => ({
  root: 'src',
  publicDir: '../public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    copyPublicDir: mode !== 'vercel',
    rollupOptions: { output: { inlineDynamicImports: true } },
    chunkSizeWarningLimit: 850,
  },
  server: {
    port: devPort,
    strictPort: true,
    hmr: false,
    watch: { ignored: ['**/research/**', '**/release/**'] },
  },
}))
