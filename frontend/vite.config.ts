import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const backend = `http://127.0.0.1:${process.env.BACKEND_PORT ?? '8080'}`

/**
 * For the page that is built. The development server cannot have them, because it puts its own code
 * in the page. The browser refuses everything that does not come from the app itself.
 */
const headers = {
  'Content-Security-Policy': [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

const server = {
  host: '127.0.0.1',
  port: Number(process.env.FRONTEND_PORT ?? '5173'),
  strictPort: true,
  proxy: { '/api': backend, '/media': backend },
}

export default defineConfig({
  plugins: [react()],
  server,
  preview: { ...server, headers },
  // Small pictures would otherwise be put in the code, which the headers do not allow.
  build: { assetsInlineLimit: 0, outDir: process.env.PAGE_DIR ?? 'dist' },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/testSetup.ts'],
    restoreMocks: true,
    unstubGlobals: true,
  },
})
