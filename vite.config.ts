import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Tone loads lazily on power-on. Without this, Vite finds it late and reloads the page.
  optimizeDeps: {
    include: [
      'tone',
      'tone/build/esm/core/Global.js',
      'tone/build/esm/core/context/Context.js',
    ],
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
