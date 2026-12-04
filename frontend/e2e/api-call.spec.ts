import { expect, test } from '@playwright/test';

test.describe('API-Aufruf mit JSON Schema (ADR 14)', () => {
  test('Endpunkt anlegen: Schema wird geprüft, Verbindung ist danach gesperrt', async ({
    page,
  }) => {
    await page.goto('/admin/datenquellen?bereich=endpunkte');
    await expect(page.locator('[data-item="kontakt_anlegen"]')).toBeVisible();

    await page.getByTestId('ds-new').click();
    await page.getByTestId('endpoint-name').fill('notiz_anlegen');
    await page.getByTestId('endpoint-label').fill('Notiz anlegen');
    await page.getByTestId('endpoint-connection').selectOption('demo-crm');
    await page.getByTestId('endpoint-path').fill('/kunden/{kundeId}/notizen');
    await expect(page.getByText('Pfad-Parameter: kundeId')).toBeVisible();

    await page.getByTestId('endpoint-schema').fill('{"type": "array"}');
    await page.getByTestId('ds-save').click();
    await expect(
      page.getByText('Die Wurzel des Schemas muss ein Objekt mit «type: object» sein.'),
    ).toBeVisible();

    await page
      .getByTestId('endpoint-schema')
      .fill('{"type":"object","required":["text"],"properties":{"text":{"type":"string"}}}');
    await page.getByTestId('endpoint-response-add').click();
    await page.locator('[data-response="0"] input').first().fill('id');
    await page.locator('[data-response="0"] input').nth(1).fill('data.id');
    await page.getByTestId('ds-save').click();
    await expect(page.getByTestId('ds-message')).toContainText('Gespeichert: notiz_anlegen.');
    await expect(page).toHaveURL(/id=notiz_anlegen/);

    await page.goto('/admin/datenquellen?bereich=verbindungen&id=demo-crm');
    await expect(page.getByTestId('ds-usage')).toContainText('notiz_anlegen');
    await expect(page.getByTestId('ds-delete')).toBeDisabled();
  });

  test('Schritt «API-Aufruf»: Felder zuordnen, Pflicht prüfen, Vorschau ohne leere Teile', async ({
    page,
  }) => {
    await page.goto('/admin/workflows/kontakt-anlegen');
    await page.getByTestId('step-list').locator('[data-step="anlegen"]').click();
    const form = page.getByTestId('api-call-form');
    await expect(form).toBeVisible();
    await expect(page.getByTestId('api-endpoint')).toHaveValue('kontakt_anlegen');
    await expect(form).toContainText('{{crmStatus}}, {{crmOk}}, {{crm_id}}, {{crm_nummer}}');

    // Pflichtfeld leeren: Meldung am Feld, Speichern gesperrt.
    await form.locator('select[data-pick="email"]').selectOption('');
    const invalid = form.locator('wf-field.wf-field--invalid');
    await expect(invalid).toHaveCount(1);
    await expect(invalid).toContainText('E-Mail (email) · Pflicht');
    await expect(invalid).toContainText('Pflichtfeld: bitte zuordnen.');
    await expect(page.getByTestId('editor-save')).toBeDisabled();
    await form.locator('select[data-pick="email"]').selectOption('email');
    await expect(page.getByTestId('editor-save')).toBeEnabled();

    // Liste: aus einer Variable statt fester Einträge.
    const telefone = form.locator('[data-payload="telefone"]');
    await telefone.getByRole('radio', { name: 'Aus Liste' }).click();
    await telefone.locator('select[data-pick="telefone.each"]').selectOption('mobil');
    await telefone.locator('select[data-pick="telefone.item.nummer"]').selectOption('item.nummer');

    await page.getByTestId('api-preview').locator('summary').click();
    const preview = JSON.parse(
      (await page.getByTestId('api-preview').locator('pre').textContent()) ?? '{}',
    ) as Record<string, unknown>;
    expect(preview).toEqual({
      vorname: '{{vorname}}',
      nachname: '{{nachname}}',
      email: '{{email}}',
      newsletter: false,
      adresse: { strasse: '{{strasse}}', ort: '{{ort}}' },
      telefone: [{ nummer: '{{item.nummer}}' }],
    });

    await page.getByRole('radio', { name: 'JSON' }).click();
    const json = JSON.parse(await page.getByTestId('editor-json').inputValue()) as {
      steps: Record<string, { config: Record<string, unknown> }>;
    };
    expect(json.steps['anlegen']!.config['payload']).toMatchObject({
      telefone: { each: '{{mobil}}', item: { nummer: '{{item.nummer}}' } },
    });
  });
});
