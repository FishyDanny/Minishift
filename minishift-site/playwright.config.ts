import { defineConfig } from '@playwright/test';

// Smoke-test the build in this repo by default. These tests were inherited from
// the ship72 run, where they pointed at that run's Cloudflare deployment; left
// that way they would silently assert against a site this repo does not own.
// Set PLAYWRIGHT_BASE_URL to smoke-test a real deployment instead.
const localPreviewUrl = 'http://localhost:4173';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: 'list',
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --port 4173 --strictPort',
        url: localPreviewUrl,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? localPreviewUrl,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL,
    headless: true,
    trace: 'retain-on-failure',
  },
});
