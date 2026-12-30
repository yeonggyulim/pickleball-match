import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Apps in Toss serves the bundled app from its own origin.
export default defineConfig({
  base: './',
  plugins: [react()],
})
