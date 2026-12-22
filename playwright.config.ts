import { randomBytes } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

const PORT = 3200;
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;

// Optional. Set it to a Deskline checkout and Playwright seeds, builds and
// starts the app when nothing answers on baseURL yet. In CI the workflow
// starts Deskline in its own steps, so this stays unset there.
const desklineDir = process.env.DESKLINE_DIR;

export default defineConfig({
  testDir: './tests',
  // Each test creates the tickets, users and articles it needs, so tests can
  // run side by side and in any order.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A test that only passes on a second try still has a problem.
  retries: 0,
  // In GitHub Actions, failures are also marked on the run's page and a table
  // of results goes to the run summary.
  reporter: process.env.CI
    ? [
        ['list'],
        ['github'],
        ['html', { open: 'never' }],
        ['./reporters/summary.ts'],
      ]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // Signs in each demo account once and saves the cookies to .auth/.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
  webServer: desklineDir
    ? {
        command: `bun run db:seed && bun run build && bun run start -p ${PORT}`,
        cwd: desklineDir,
        url: `${baseURL}/sign-in`,
        timeout: 300_000,
        reuseExistingServer: true,
        env: {
          // A PGlite folder inside the Deskline checkout, apart from its dev data.
          DATABASE_URL: '.pglite-regression',
          BETTER_AUTH_URL: baseURL,
          BETTER_AUTH_SECRET: randomBytes(32).toString('base64'),
          // Deskline allows 3 sign-in attempts per 10 seconds. The suite signs
          // in more often than that, so it uses the app's own test switch.
          AUTH_RATE_LIMIT: 'off',
        },
      }
    : undefined,
});
