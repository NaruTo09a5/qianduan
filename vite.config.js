import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },

  server: {
    port: 5173,
    open: true,
    proxy: {
      // ✅ AI 接口（关键）
      '/api/ai': {
        target: 'http://localhost:8990',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },

      // 其他接口
      '/api': {
        target: 'http://localhost:8990',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})
