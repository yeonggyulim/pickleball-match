import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages: https://yeonggyulim.github.io/pickleball-match/
export default defineConfig({
  base: '/pickleball-match/',
  plugins: [react()],
})
