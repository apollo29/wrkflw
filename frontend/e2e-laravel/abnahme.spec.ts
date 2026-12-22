import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const APP = process.env['WF_LARAVEL_APP'] ?? '';

function artisan(...args: string[]): void {
  execFileSync('php', ['artisan', ...args], { cwd: APP, stdio: 'inherit' });
}

function log(): string {
  const file = join(APP, 'storage/logs/laravel.log');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

test('Formular in Blade, Wartezeit über den Scheduler, Mail über die Queue', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const zweck = `Tagung ${Date.now()}`;

  await page.goto('/anmelden');
  await page.getByRole('button', { name: 'Neue Spesen' }).click();
  await expect(page.getByRole('heading', { name: 'Spesen erfassen' })).toBeVisible();

  await page.getByRole('button', { name: 'Einreichen' }).click();
  await expect(page.getByLabel('Zweck')).toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel('Zweck').fill(zweck);
  await page.getByLabel('Betrag').fill('42');
  await page.getByRole('button', { name: 'Einreichen' }).click();
  await expect(page.getByRole('heading', { name: 'Spesen erfassen' })).toBeHidden();
  await expect(page.getByText('Der Ablauf ist abgeschlossen.')).toBeHidden();

  // Die Wartezeit dauert eine Sekunde; der Scheduler gilt für die ganze Minute.
  await page.waitForTimeout(1500);
  artisan('schedule:run');
  await page.reload();
  await expect(page.getByText('Der Ablauf ist abgeschlossen.')).toBeVisible();

  expect(log()).not.toContain(`Subject: Spesen: ${zweck}`);
  artisan('queue:work', '--stop-when-empty');
  expect(log()).toContain(`Subject: Spesen: ${zweck}`);
  // Nur das absichtlich leere Formular.
  expect(errors).toEqual([expect.stringContaining('422')]);
});
