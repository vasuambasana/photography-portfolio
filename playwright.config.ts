import { defineConfig, devices } from '@playwright/test';

// Its own port, so a running `astro dev` or `astro preview` is never tested by mistake.
const baseURL = 'http://localhost:4329';

// Browser tests against the built site in dist/. Run `npm run build` first.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    // Partytown runs the analytics through a service worker; see e2e/fixtures.ts.
    serviceWorkers: 'block',
    // Start every test with Labs off, as a visitor has it, even if dist/ was built with
    // LABS_DEFAULT=on.
    storageState: {
      cookies: [],
      origins: [{ origin: baseURL, localStorage: [{ name: 'labs', value: 'off' }] }],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run preview -- --port 4329',
    url: baseURL,
    reuseExistingServer: false,
  },
});
