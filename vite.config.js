import { defineConfig } from 'vite'
export default defineConfig({
  build: { rollupOptions: { output: { inlineDynamicImports: true } }, chunkSizeWarningLimit: 850 },
  server: {
    port: 5174,
    strictPort: true,
    hmr: false,
    watch: { ignored: ['**/research/**', '**/release/**'] },
  },
})
