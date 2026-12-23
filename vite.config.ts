import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Phone testing through an ngrok tunnel:  npm run dev:tunnel
// Any *.ngrok-free.app / *.ngrok.app / *.ngrok.dev / *.ngrok.io host is accepted; to allow another
// domain put NGROK_HOST=your.domain in .env.local.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const tunnel = mode === 'tunnel'
  return {
    plugins: [react()],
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
