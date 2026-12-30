import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: '1280 × 720', use: { viewport: { width: 1280, height: 720 } } },
    { name: '1920 × 1080', use: { viewport: { width: 1920, height: 1080 } } },
  ],
  webServer: {
    command: 'pnpm --filter kukan-web dev --mode e2e --port 4173',
    url: baseURL,
  },
});
