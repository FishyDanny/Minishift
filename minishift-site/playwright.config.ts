import { defineConfig } from '@playwright/test';

// Smoke-test the build in this repo by default. These tests were inherited from
// the ship72 run, where they pointed at that run's Cloudflare deployment; left
// that way they would silently assert against a site this repo does not own.
// Set PLAYWRIGHT_BASE_URL to smoke-test a real deployment instead.
const localPreviewUrl = 'http://localhost:4173';
// An empty value (a CI input left blank) means "not set", not "no base URL".
const deployedUrl = process.env.PLAYWRIGHT_BASE_URL?.trim() || undefined;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: 'list',
  webServer: deployedUrl
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --port 4173 --strictPort',
        url: localPreviewUrl,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
  use: {
    baseURL: deployedUrl ?? localPreviewUrl,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL,
    headless: true,
    trace: 'retain-on-failure',
  },
});
