import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/db': {
        target: 'http://localhost:5015',
        changeOrigin: true,
      },
      '/predict': {
        target: 'http://localhost:5015',
        changeOrigin: true,
      },
      '/report': {
        target: 'http://localhost:5015',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:5015',
        changeOrigin: true,
      },
    },
  },
})
