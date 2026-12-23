import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Runs the same /api handler locally that Vercel runs in production.
const apiPlugin = (mode) => ({
  name: 'pinterstey-api',
  configureServer(server) {
    Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
    server.middlewares.use('/api', async (req, res) => {
      req.url = '/api' + req.url
      const { default: handler } = await server.ssrLoadModule('/server/handler.js')
      handler(req, res)
    })
  },
})

export default defineConfig(({ mode }) => ({
  plugins: [react(), apiPlugin(mode)],
  build: { target: 'es2020', cssCodeSplit: true, rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-router-dom'] } } } },
  server: { host: '0.0.0.0', port: 3000, allowedHosts: true },
}))
