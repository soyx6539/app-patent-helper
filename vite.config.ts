import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 등 하위 경로 배포를 위해 VITE_BASE_PATH 로 base 를 바꿀 수 있습니다.
// 예) VITE_BASE_PATH=/app-patent-helper/ npm run build
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  server: { port: 4173, host: true },
  preview: { port: 4173, host: true },
})
