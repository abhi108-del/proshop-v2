// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * CSE731 Software Testing — Final Project
 * Playwright configuration for end-to-end testing of ProShop v2 (MERN).
 *
 * Prerequisites (see TESTING_README.md):
 *   1. ProShop v2 backend running on http://localhost:5000
 *   2. ProShop v2 frontend running on http://localhost:3000
 *   3. Database seeded with `npm run data:import`
 *
 * Base URLs are read from env vars so the same suite runs against a
 * different host without code changes.
 */
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';

module.exports = defineConfig({
  testDir: './tests',
  // Each test starts from a clean slate; no shared state between files.
  fullyParallel: false,
  // Fail the build on CI if test.only is left in the source by mistake.
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Run serially (workers:1) so that data-mutating workflow tests
  // (registration, order placement) do not race each other.
  workers: 1,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  timeout: 30 * 1000,
  expect: { timeout: 7 * 1000 },

  use: {
    baseURL: FRONTEND_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    // Expose the backend URL to tests via an extra config value.
    extraHTTPHeaders: {},
  },

  // Cross-browser matrix — satisfies the brief's browser-compatibility ask.
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});

module.exports.FRONTEND_URL = FRONTEND_URL;
module.exports.BACKEND_URL = BACKEND_URL;
