import { expect, Page, test } from '@playwright/test';

const EDITOR = '/admin/workflows/antrag-pruefung';

function step(page: Page, name: string) {
  return page.getByTestId('step-list').locator(`[data-step="${name}"]`);
}

async function open(page: Page): Promise<void> {
  await page.goto(EDITOR);
  await expect(page.getByTestId('editor-version')).toHaveText('v3');
}

test.describe('Editor', () => {
  test('öffnet mit dem ersten Schritt und zeigt die Verzweigung', async ({ page }) => {
    await open(page);
    await expect(page.getByTestId('step-name')).toHaveValue('daten_laden');
    await expect(page.getByTestId('flow-lane')).toHaveCount(2);
    await expect(page.getByTestId('flow-lane').first()).toContainText(
      "context['antrag_betrag'] > 1000",
    );
    await expect(page.getByTestId('flow-lane').nth(1)).toContainText('Sonst');
    await expect(page.getByText('Zusammenführung')).toBeVisible();
  });

  test('Schritt per Karte hinzufügen, umbenennen zieht den Übergang mit', async ({ page }) => {
    await open(page);
    await page.locator('[data-kind="timer"]').click();
    await expect(page.getByTestId('step-name')).toHaveValue('schritt_1');
    await expect(step(page, 'schritt_1')).toBeVisible();
    await expect(page.getByTestId('editor-dirty')).toBeVisible();

    await step(page, 'warten').click();

    // Erst nach dem Wechsel tippen, sonst landet die Eingabe im alten Schritt.
    await expect(page.getByTestId('step-name')).toHaveValue('warten');
    const name = page.getByTestId('step-name');
    await name.fill('abwarten');
    await name.press('Enter');
    await step(page, 'daten_laden').click();
    await expect(page.getByTestId('transition-else').getByTestId('transition-target')).toHaveValue(
      'abwarten',
    );
    await expect(page.getByTestId('flow-lane').nth(1)).toContainText('abwarten');
  });

  test('Bedingung im Assistenten erzeugt den Ausdruck', async ({ page }) => {
    await open(page);
    await step(page, 'speichern').click();
    await page.getByTestId('add-transition').click();
    await page
      .getByTestId('transition-else')
      .last()
      .getByRole('button', { name: 'Bedingung…' })
      .click();
    const card = page.getByTestId('transition-card');
    await card.getByTestId('condition-field').fill('antragFound');
    await card.getByTestId('condition-value').fill('nein');
    await expect(card.getByTestId('condition-expression')).toHaveText(
      "context['antragFound'] == false",
    );
  });

  test('Löschen mit Rückgängig', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'warten löschen' }).click();
    await expect(step(page, 'warten')).toHaveCount(0);
    await page
      .getByRole('region', { name: 'Meldungen' })
      .getByRole('button', { name: 'Rückgängig' })
      .click();
    await expect(step(page, 'warten')).toHaveCount(1);
  });

  test('Aktiv mit Fehler gesperrt, als Entwurf speicherbar', async ({ page }) => {
    await open(page);
    await page.locator('[data-kind="automatic"]').click();
    // Ohne Ausgang wäre der Schritt ein gültiges Ende; mit Ausgang braucht er eine Aktion.
    await page.getByTestId('add-transition').click();
    await expect(page.getByTestId('step-issues')).toContainText('Keine Aktion gewählt.');
    await expect(page.getByTestId('editor-issues')).toBeVisible();
    await expect(page.getByTestId('editor-save')).toBeDisabled();

    await page.getByTestId('editor-status').getByRole('radio', { name: 'Entwurf' }).click();
    await page.getByTestId('editor-save').click();
    await expect(page.getByTestId('editor-message')).toHaveText(
      'Gespeichert: antrag-pruefung v4 (entwurf).',
    );
    await expect(page.getByTestId('editor-dirty')).toHaveCount(0);
  });

  test('Speichern als Aktiv erzeugt eine neue Version', async ({ page }) => {
    await open(page);
    await page.getByTestId('editor-name').fill('Antrag prüfen (neu)');
    await page.getByTestId('editor-save').click();
    await expect(page.getByTestId('editor-message')).toHaveText(
      'Gespeichert: antrag-pruefung v4 (aktiv).',
    );
    await expect(page.getByTestId('editor-version')).toHaveText('v4');
  });

  test('JSON-Ansicht: ungültiges JSON bleibt mit Meldung', async ({ page }) => {
    await open(page);
    await page.getByRole('radio', { name: 'JSON' }).click();
    const json = page.getByTestId('editor-json');
    await expect(json).toHaveValue(/"startStep": "daten_laden"/);
    await json.fill('{ kaputt');
    await page.getByRole('radio', { name: 'Visuell' }).click();
    await expect(page.getByTestId('editor-message')).toHaveText(
      'Ungültiges JSON – bitte korrigieren.',
    );
    await expect(json).toBeVisible();
  });

  test('Verlassen mit Änderungen fragt nach', async ({ page }) => {
    await open(page);
    await page.getByTestId('editor-name').fill('Geändert');
    await page.getByRole('link', { name: 'Instanzen' }).click();
    const dialog = page.getByRole('dialog', { name: 'Ungespeicherte Änderungen' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button')).toHaveText([
      'Verwerfen',
      'Im Editor bleiben',
      'Speichern und verlassen',
    ]);
    await dialog.getByRole('button', { name: 'Im Editor bleiben' }).click();
    await expect(page).toHaveURL(/antrag-pruefung$/);
    await page.getByRole('link', { name: 'Instanzen' }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Verwerfen' }).click();
    await expect(page).toHaveURL(/\/admin\/instanzen$/);
  });

  test('neuer Workflow: «neu», erster Schritt wird Start, Speichern führt zur eigenen Adresse', async ({
    page,
  }) => {
    await page.goto('/admin/workflows/neu');
    await expect(page.getByTestId('editor-version')).toHaveText('neu');
    await expect(page.getByText('noch keine Schritte')).toBeVisible();
    await page.getByTestId('editor-id').fill('test-ablauf');
    await page.locator('[data-kind="interactive"]').click();
    await expect(step(page, 'schritt_1')).toContainText('Start');
    await page.getByTestId('editor-status').getByRole('radio', { name: 'Entwurf' }).click();
    await page.getByTestId('editor-save').click();
    await expect(page).toHaveURL(/\/admin\/workflows\/test-ablauf$/);
    await expect(page.getByTestId('editor-version')).toHaveText('v1');
  });

  test('Schrittliste per Tastatur', async ({ page }) => {
    await open(page);
    await page.getByTestId('step-list').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByTestId('step-name')).toHaveValue('pruefen');
  });

  test('dunkel: Theme folgt dem System, Seite scrollt nicht waagrecht', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await open(page);
    await expect(page.locator('wf-admin-shell')).toHaveAttribute('data-theme', 'dunkel');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('Bestätigungscode: Karte legt beide Schritte an, Tabelle und Felder wählen (ADR 13)', async ({
    page,
  }) => {
    await open(page);
    await page.locator('[data-kind="otp-request"]').click();
    await expect(step(page, 'schritt_1')).toBeVisible();
    await expect(step(page, 'schritt_2')).toBeVisible();
    await expect(page.getByTestId('step-name')).toHaveValue('schritt_1');
    await expect(page.getByTestId('step-issues')).toContainText('Keine Tabelle gewählt.');

    await page.getByTestId('otp-table').selectOption('antrag');
    await page.getByTestId('otp-field').selectOption('mail');
    await page.getByTestId('otp-email-field').selectOption('mail');
    await page.getByTestId('otp-input-label').fill('Ihre E-Mail');
    await expect(page.getByTestId('step-issues')).toHaveCount(0);

    await step(page, 'schritt_2').click();
    await expect(page.getByTestId('otp-verify-source')).toContainText('schritt_1');
    await page.getByRole('radio', { name: 'JSON' }).click();
    const json = JSON.parse(await page.getByTestId('editor-json').inputValue()) as {
      steps: Record<string, Record<string, unknown>>;
    };
    expect(json.steps['schritt_1']).toMatchObject({
      type: 'interactive',
      action: 'otp_request',
      actionOn: ['senden'],
      config: { entity: 'antrag', field: 'mail', emailField: 'mail' },
      ui: { fields: [{ name: 'otpIdentifier', label: 'Ihre E-Mail', type: 'text' }] },
    });
    expect(json.steps['schritt_2']).toMatchObject({
      action: 'otp_verify',
      actionOn: ['bestaetigen'],
    });
  });

  test('Workflow-Schritt: Startkontext des Ziels zuordnen (F-39)', async ({ page }) => {
    await open(page);
    await step(page, 'abschluss').click();
    const inputs = page.getByTestId('workflow-inputs');
    await expect(inputs).toContainText('Aktenzeichen · Pflicht');
    const select = inputs.locator('[data-input="aktenzeichen"]');
    await expect(select).toHaveValue('antrag_id');

    await select.selectOption('');
    await expect(inputs).toContainText('Pflichtfeld: bitte zuordnen.');
    await expect(page.getByTestId('editor-save')).toBeDisabled();

    await select.selectOption('__custom__');
    await inputs.locator('[data-input-custom="aktenzeichen"]').fill('AZ-{{antrag_id}}');
    await expect(inputs).not.toContainText('Pflichtfeld: bitte zuordnen.');

    await page.getByRole('radio', { name: 'JSON' }).click();
    const json = JSON.parse(await page.getByTestId('editor-json').inputValue()) as {
      steps: Record<string, { config: Record<string, unknown> }>;
    };
    expect(json.steps['abschluss']!.config['inputs']).toEqual({ aktenzeichen: 'AZ-{{antrag_id}}' });
  });
});
