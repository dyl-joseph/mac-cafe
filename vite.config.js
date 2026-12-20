import { defineConfig } from 'vite'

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
    port: 5174,
    strictPort: true,
    hmr: false,
    watch: { ignored: ['**/research/**', '**/release/**'] },
  },
}))
