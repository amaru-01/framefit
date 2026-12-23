import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { rmSync, readdirSync } from 'node:fs'

// Phone testing through an ngrok tunnel:  npm run dev:tunnel
// Any *.ngrok-free.app / *.ngrok.app / *.ngrok.dev / *.ngrok.io host is accepted; to allow another
// domain put NGROK_HOST=your.domain in .env.local.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const tunnel = mode === 'tunnel'
  return {
    plugins: [
      react(),
      {
        // A face photo used only for local tests must never ship, and the unused tracker variants are dead weight.
        name: 'strip-dev-files',
        apply: 'build',
        enforce: 'pre',
        closeBundle: { order: 'pre', handler() {
          rmSync('dist/dev', { recursive: true, force: true })
          try { for (const f of readdirSync('dist/mediapipe/wasm')) if (f.startsWith('mask_tracker')) rmSync(`dist/mediapipe/wasm/${f}`) } catch { /* no mediapipe folder */ }
        } },
      },
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'FrameFit',
          short_name: 'FrameFit',
          description: 'Virtual glasses try-on for the shop counter',
          display: 'fullscreen',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'any',
          start_url: '/',
          background_color: '#faf8f4',
          theme_color: '#faf8f4',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        workbox: {
          // The app shell, every frame model and the face-tracking engine are stored on first load,
          // so the shop wifi can drop and the try-on keeps working.
          globDirectory: 'dist',
          globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}', 'frames/*.glb', 'mediapipe/face_landmarker.task', 'mediapipe/wasm/vision_wasm*'],
          globIgnores: ['dev/**', 'mediapipe/wasm/mask_tracker*'],
          maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
          navigateFallback: '/index.html',
          runtimeCaching: [
            // Catalog and branding change without a new build: fresh when online, last copy when offline.
            { urlPattern: ({ url }) => url.pathname === '/catalog.json' || url.pathname === '/brand.json', handler: 'NetworkFirst', options: { cacheName: 'shop-data', networkTimeoutSeconds: 3 } },
            // Frames added to the catalog later are stored the first time they are opened.
            { urlPattern: ({ url }) => url.pathname.startsWith('/frames/'), handler: 'CacheFirst', options: { cacheName: 'frame-models', expiration: { maxEntries: 200 } } },
          ],
        },
      }),
    ],
    server: {
      host: true,
      port: 5173,
      strictPort: true,
      allowedHosts: [env.NGROK_HOST, '.ngrok-free.app', '.ngrok.app', '.ngrok.dev', '.ngrok.io'].filter(Boolean) as string[],
      // behind the https tunnel the browser reaches the HMR socket on 443 over wss
      hmr: tunnel ? { protocol: 'wss', clientPort: 443 } : undefined,
    },
  }
})
