import { expect, test } from '@playwright/test';

test.describe('Datenquellen (9.16)', () => {
  test('Verbindung anlegen, testen, Zugangsdaten ersetzen – das Geheimnis taucht nie auf', async ({
    page,
  }) => {
    await page.goto('/admin/datenquellen');
    await page.locator('[data-new]').click();
    await page.locator('#connection-id').fill('kurs-api');
    await page.locator('#connection-name').fill('Kurs-API');
    await page.locator('#connection-url').fill('http://127.0.0.1');
    await page.locator('#connection-auth').selectOption('bearer');
    await page.locator('#connection-secret').fill('erstes-geheimnis');
    await page.locator('[data-save]').click();
    await expect(page.getByText('Die Adresse muss mit https:// beginnen.')).toBeVisible();

    await page.locator('#connection-url').fill('https://127.0.0.1');
    await page.locator('[data-save]').click();
    // Die Engine (hier die Demo) begründet die Ablehnung am Feld.
    await expect(
      page.getByText('Die Adresse zeigt auf ein internes Netz und ist gesperrt.'),
    ).toBeVisible();

    await page.locator('#connection-url').fill('https://kurse.example.org');
    await page.locator('[data-save]').click();
    await expect(page.locator('[part=notice], [part=banner]')).toContainText(
      'Gespeichert: kurs-api.',
    );
    await expect(page).toHaveURL(/id=kurs-api/);
    await expect(page.locator('[data-stored]')).toHaveText('Hinterlegt');

    await page.locator('[data-test]').click();
    await expect(page.locator('[data-test-result]')).toHaveText(/200 · \d+ ms/);

    await page.locator('[data-replace]').click();
    await page.locator('#connection-secret').fill('zweites-geheimnis');
    await page.locator('[data-replace-apply]').click();
    await expect(page.locator('[part=notice], [part=banner]')).toContainText(
      'Zugangsdaten ersetzt.',
    );
    await expect(page.locator('#connection-secret')).toHaveCount(0);

    await page.locator('[data-audit]').locator('summary').click();
    await expect(page.locator('[data-audit]')).toContainText('Zugangsdaten ersetzt von Demo');
    await expect(page.locator('[data-audit]')).toContainText('Angelegt von Demo');

    for (const secret of ['erstes-geheimnis', 'zweites-geheimnis']) {
      expect(await page.content()).not.toContain(secret);
      expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(secret);
    }

    await page.locator('[data-delete]').click();
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.locator('[part=notice], [part=banner]')).toContainText('Gelöscht: kurs-api.');
  });

  test('verwendete Verbindung: Löschen gesperrt, Link zum Datenmodell', async ({ page }) => {
    await page.goto('/admin/datenquellen?bereich=verbindungen&id=antrag-api');
    await expect(page.locator('[data-usage]')).toContainText('Verwendet von 1 Datenmodell(en):');
    await expect(page.locator('[data-delete]')).toBeDisabled();
    await expect(page.getByText('Löschen gesperrt: wird noch verwendet.')).toBeVisible();
    await page.locator('[data-usage]').getByRole('button', { name: 'antrag' }).click();
    await expect(page).toHaveURL(/bereich=modelle&id=antrag/);
    await expect(page.locator('#model-label')).toHaveValue('Anträge');
    await page.goBack();
    await expect(page).toHaveURL(/bereich=verbindungen&id=antrag-api/);
    await expect(page.locator('#connection-id')).toHaveValue('antrag-api');
  });

  test('Datenmodell: Beispiel abrufen, Feld übernehmen, gesperrtes «×»', async ({ page }) => {
    await page.goto('/admin/datenquellen?bereich=modelle&id=antrag');
    const status = page.locator('[data-field="status"]');
    await expect(status.getByRole('button')).toBeDisabled();
    await expect(status.getByRole('button')).toHaveAttribute(
      'title',
      /antrag-pruefung v3 · daten_laden/,
    );
    await expect(page.locator('[data-delete]')).toBeDisabled();

    await page.locator('#sample-id').fill('A-1024');
    await page.locator('[data-sample-fetch]').click();
    await expect(page.locator('[data-sample-result]')).toHaveText(/200 · \d+ ms/);
    const tree = page.locator('[data-tree]');
    await expect(tree.locator('[data-path="data.status"]')).toBeDisabled();
    await tree.locator('[data-path="data.archiviert"]').click();
    const archiviert = page.locator('[data-field="archiviert"]');
    await expect(archiviert).toBeVisible();
    await expect(archiviert.getByRole('combobox', { name: 'Typ' })).toHaveValue('bool');
    await expect(tree.locator('[data-path="data.archiviert"]')).toBeDisabled();
    await expect(page.locator('.actions [role=status]:not(:empty)')).toBeVisible();

    await page.locator('[data-save]').click();
    await expect(page.locator('[part=notice], [part=banner]')).toContainText(
      'Gespeichert: antrag.',
    );
    await expect(page.locator('.actions [role=status]:not(:empty)')).toHaveCount(0);
  });

  test('Trigger anlegen mit Bedingung und Startkontext, «Jetzt prüfen»', async ({ page }) => {
    await page.goto('/admin/datenquellen?bereich=trigger');
    await page.locator('[data-new]').click();
    await page.locator('#trigger-id').fill('grosse-antraege');
    await page.locator('#trigger-name').fill('Grosse Anträge');
    await page.locator('#trigger-model').selectOption('antrag');
    await page.locator('#trigger-workflow').selectOption('antrag-pruefung');
    await expect(page.locator('[data-input="antrag_id"]')).toContainText('(Pflicht)');
    await page.locator('#condition-add').click();
    const row = page.locator('[data-conditions]').locator('[data-condition]').first();
    await row.getByRole('combobox', { name: 'Feld' }).selectOption('betrag');
    await row.getByRole('combobox', { name: 'Vergleich' }).selectOption('>');
    await row.getByRole('spinbutton', { name: 'Wert' }).fill('1000');
    await page.locator('#trigger-every').fill('2');
    await page.locator('[data-save]').click();
    await expect(page.getByText('Die Pflichtangabe braucht ein Feld.')).toBeVisible();
    await expect(page.getByText('Bitte die markierten Angaben prüfen.')).toBeVisible();

    await page.getByRole('combobox', { name: 'Feld für antrag_id' }).selectOption('id');
    await page.locator('#trigger-unit').selectOption('h');
    await page.locator('[data-save]').click();
    await expect(page.locator('[part=notice], [part=banner]')).toContainText(
      'Gespeichert: grosse-antraege.',
    );
    await expect(page.locator('#trigger-unit')).toHaveValue('h');
    await expect(page.locator('#trigger-active')).not.toBeChecked();

    await page.locator('[data-check]').click();
    await expect(page.locator('[data-check-result]')).toHaveText(
      '3 Datensätze treffen aktuell zu. Gestartet wird nichts.',
    );
    await expect(page.locator('li:has([data-source="grosse-antraege"])')).toContainText(
      'antrag → antrag-pruefung',
    );
  });

  test('dunkel und schmal: ohne waagrechtes Scrollen', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    for (const url of [
      '/admin/datenquellen?bereich=verbindungen&id=antrag-api',
      '/admin/datenquellen?bereich=modelle&id=antrag',
      '/admin/datenquellen?bereich=trigger&id=offene-antraege',
    ]) {
      await page.goto(url);
      await expect(page.locator('wf-admin-shell')).toHaveAttribute('data-theme', 'dunkel');
      await expect(page.locator('[data-save]')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    }
  });
});
