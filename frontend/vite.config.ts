import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const backend = `http://127.0.0.1:${process.env.BACKEND_PORT ?? '8080'}`

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.FRONTEND_PORT ?? '5173'),
    strictPort: true,
    proxy: { '/api': backend, '/media': backend },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/testSetup.ts'],
    restoreMocks: true,
    unstubGlobals: true,
  },
})
