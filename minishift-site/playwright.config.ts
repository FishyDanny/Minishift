import { defineConfig } from '@playwright/test';

const deployedUrl = 'https://s72-minishift-site.pages.dev';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? deployedUrl,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL,
    headless: true,
    trace: 'retain-on-failure',
  },
});
