import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Dev server is reachable on the LAN / Tailscale so Muse can load it
  // remotely (http://100.116.176.113:5173/) and hot reload works there too:
  // the HMR client must connect back to the Mac's Tailscale IP, not
  // localhost, or the websocket fails from a remote browser.
  server: {
    port: 5173,
    strictPort: true,
    host: '0.0.0.0',
    hmr: { host: '100.116.176.113', clientPort: 5173 },
  },
})
