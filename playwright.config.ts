import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  workers: 1,
  // Webpack compiles protected routes on first use in the isolated dev servers.
  timeout: 60000,
  expect: { timeout: 15000 },
  use: { baseURL: 'http://localhost:3003', headless: true },
  projects: [
    { name: 'demo', testIgnore: ['**/live-catalogue.spec.ts', '**/loading-live.spec.ts', '**/auth.spec.ts', '**/checkout.spec.ts', '**/delivery.spec.ts'] },
    { name: 'live', testMatch: ['**/live-catalogue.spec.ts', '**/migration.spec.ts', '**/loading-live.spec.ts', '**/footer.spec.ts', '**/auth.spec.ts', '**/checkout.spec.ts', '**/delivery.spec.ts'], use: { baseURL: 'http://localhost:3005' } },
  ],
  webServer: [{
    command: 'node tests/fixtures/banner-api.mjs',
    url: 'http://127.0.0.1:3004/health',
    reuseExistingServer: false,
  }, {
    command: 'node_modules/.bin/next dev --webpack --port 3003',
    url: 'http://localhost:3003',
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      WYN_E2E: '1',
      STOREFRONT_MODE: 'demo',
      SITE_URL: 'http://localhost:3003',
      DRINKSHARBOUR_API_URL: 'http://127.0.0.1:3004/api/integrations/v1',
      DRINKSHARBOUR_API_KEY: 'banner-test-key',
    },
  }, {
    command: 'node_modules/.bin/next dev --webpack --port 3005',
    url: 'http://localhost:3005', reuseExistingServer: false, timeout: 120000,
    env: { WYN_E2E: 'live', STOREFRONT_MODE: 'live', SITE_URL: 'http://localhost:3005', WHATSAPP_NUMBER: '2348000000000', WHATSAPP_ALTERNATE_NUMBER: '2348000000001', DRINKSHARBOUR_API_URL: 'http://127.0.0.1:3004/api/integrations/v1', DRINKSHARBOUR_API_KEY: 'banner-test-key' },
  }],
});
