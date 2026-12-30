import { defineConfig, type Project } from '@playwright/test'

const url = `http://127.0.0.1:${process.env.FRONTEND_PORT ?? '5183'}`

const screens = {
  phone: { width: 360, height: 740 },
  laptop: { width: 1280, height: 720 },
}

/** Every browser at both sizes. The tests in screens.spec.ts choose a size themselves. */
const projects = (['chromium', 'firefox', 'webkit'] as const).flatMap((browserName): Project[] => [
  { name: `${browserName} phone`, use: { browserName, viewport: screens.phone } },
  {
    name: `${browserName} laptop`,
    testIgnore: 'screens.spec.ts',
    use: { browserName, viewport: screens.laptop },
  },
])

/** Started by scripts/e2e.sh, which provides the backend and its content. */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  // The tests only read from the backend, so they do not disturb each other.
  fullyParallel: true,
  workers: '60%',
  projects,
  use: {
    baseURL: url,
    locale: 'nb-NO',
    screenshot: 'only-on-failure',
  },
  // Built, as the children use it, so that its security headers are tested too.
  webServer: { command: 'npm run build && npm run preview', url, reuseExistingServer: false },
})
