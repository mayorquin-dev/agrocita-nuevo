import { defineConfig, devices } from '@playwright/test'

// Recorrido por planes (recorridos/). No es parte de la CI: crea datos reales en el servidor indicado.
export default defineConfig({
  testDir: './recorridos',
  testMatch: '*.recorrido.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 240_000,
  expect: { timeout: 30_000 },
  reporter: 'list',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:5173',
    locale: 'es-HN',
    timezoneId: 'America/Tegucigalpa',
    geolocation: { latitude: 14.0805, longitude: -87.0412, accuracy: 8 },
    permissions: ['geolocation'],
    viewport: { width: 1366, height: 860 },
    screenshot: 'only-on-failure',
    acceptDownloads: true,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 } } }],
})
