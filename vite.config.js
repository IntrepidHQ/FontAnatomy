import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Local dev server for the Studio. The HMR client follows the page host.
  server: {
    port: 4173,
    strictPort: true,
    host: '127.0.0.1',
    hmr: { clientPort: 4173 },
  },
})
