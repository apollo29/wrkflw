import { defineConfig, devices } from '@playwright/test';

/**
 * Abnahme von #46 im Browser: frische Laravel-App mit dem Beispiel aus `laravel/example`.
 *
 *     tools/laravel-app.sh /tmp/spesen
 *     WF_LARAVEL_APP=/tmp/spesen npx playwright test -c playwright.laravel.config.ts
 */
const app = process.env['WF_LARAVEL_APP'];
if (!app) {
  throw new Error('WF_LARAVEL_APP nennt den Ordner der App (tools/laravel-app.sh).');
}
const url = `http://127.0.0.1:${Number(process.env['E2E_LARAVEL_PORT'] ?? 8125)}`;
const executablePath = process.env['PW_CHROMIUM_PATH'] || undefined;

export default defineConfig({
  testDir: './e2e-laravel',
  workers: 1,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  reporter: process.env['CI']
    ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-laravel' }]]
    : 'list',
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    { name: 'laravel', use: { ...devices['Desktop Chrome'], launchOptions: { executablePath } } },
  ],
  webServer: {
    command: `php -S ${new URL(url).host} ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php`,
    cwd: `${app}/public`,
    url: `${url}/up`,
    stderr: 'ignore',
    reuseExistingServer: !process.env['CI'],
  },
});
