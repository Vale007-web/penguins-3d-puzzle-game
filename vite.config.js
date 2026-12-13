import { defineConfig } from 'vite'

export default defineConfig({
  base: '/penguins-3d-puzzle-game/',
  server: {
    fs: {
      allow: [process.cwd()],
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
  },
})
