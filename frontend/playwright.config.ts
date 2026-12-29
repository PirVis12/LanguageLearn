import { defineConfig } from '@playwright/test'

const url = `http://127.0.0.1:${process.env.FRONTEND_PORT ?? '5183'}`

/** Started by scripts/e2e.sh, which provides the backend and its content. */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: url,
    locale: 'nb-NO',
    viewport: { width: 390, height: 844 },
    screenshot: 'only-on-failure',
    permissions: ['microphone'],
    launchOptions: {
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        '--autoplay-policy=no-user-gesture-required',
      ],
    },
  },
  webServer: { command: 'npm run dev', url, reuseExistingServer: false },
})
