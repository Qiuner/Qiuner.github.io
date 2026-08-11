import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: './',
  server: {
    port: 5175,
    strictPort: true,
  },
  build: {
    // three 核心包已单独分块，当前 gzip 体积约 144 kB；600 kB 阈值避免把可接受的 vendor 包误报成待拆问题。
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/examples/')) return 'three-extras'
          if (id.includes('/node_modules/three/')) return 'three'
          if (id.includes('/node_modules/vue/') || id.includes('/node_modules/@vue/')) return 'vue'
        },
      },
    },
  },
})
