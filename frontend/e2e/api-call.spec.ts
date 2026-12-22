import { expect, test } from '@playwright/test';
import { definition, issues, message, save, select } from './editor-page';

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
    await select(page, 'anlegen');
    const form = page.locator('wf-editor .detail');
    await expect(page.locator('wf-editor #endpoint')).toHaveValue('kontakt_anlegen');
    await expect(form).toContainText('{{crmStatus}}, {{crmOk}}, {{crm_id}}, {{crm_nummer}}');

    // Pflichtfeld leeren: Meldung am Feld, Speichern gesperrt.
    await form.locator('#payload-email').selectOption('');
    const invalid = form.locator('[aria-invalid=true]');
    await expect(invalid).toHaveCount(1);
    await expect(invalid).toHaveAccessibleName('E-Mail (email) · Pflicht');
    await expect(invalid).toHaveAccessibleDescription(/Pflichtfeld: bitte zuordnen\./);
    await save(page);
    await expect(message(page).getByRole('alert')).toBeVisible();
    await form.locator('#payload-email').selectOption('email');
    await expect(issues(page)).toHaveCount(0);

    // Liste: aus einer Variable statt fester Einträge.
    const telefone = form.locator('[data-payload="telefone"]');
    await telefone.locator('[id="payload-telefone-mode"]').selectOption('each');
    await telefone.locator('[id="payload-telefone-each"]').selectOption('mobil');
    await telefone.locator('[id="payload-telefone.item.nummer"]').selectOption('item.nummer');

    await form.locator('details summary').click();
    const preview = JSON.parse((await form.locator('details pre').textContent()) ?? '{}') as Record<
      string,
      unknown
    >;
    expect(preview).toEqual({
      vorname: '{{vorname}}',
      nachname: '{{nachname}}',
      email: '{{email}}',
      newsletter: false,
      adresse: { strasse: '{{strasse}}', ort: '{{ort}}' },
      telefone: [{ nummer: '{{item.nummer}}' }],
    });

    const json = await definition<{
      steps: Record<string, { config: Record<string, unknown> }>;
    }>(page);
    expect(json.steps['anlegen']!.config['payload']).toMatchObject({
      telefone: { each: '{{mobil}}', item: { nummer: '{{item.nummer}}' } },
    });
  });
});
