import { expect, test } from '@playwright/test';
import {
  addStep,
  definition,
  dirty,
  EDITOR,
  issues,
  lanes,
  message,
  open,
  save,
  select,
  step,
  stepName,
  version,
  view,
} from './editor-page';

test.describe('Editor', () => {
  test('öffnet mit dem ersten Schritt und zeigt die Verzweigung', async ({ page }) => {
    await open(page);
    await expect(stepName(page)).toHaveValue('daten_laden');
    await expect(lanes(page)).toHaveCount(2);
    await expect(lanes(page).first()).toContainText("context['antrag_betrag'] > 1000");
    await expect(lanes(page).nth(1)).toContainText('Sonst');
    await expect(page.getByText('Zusammenführung')).toBeVisible();
  });

  test('Schritt per Karte hinzufügen, umbenennen zieht den Übergang mit', async ({ page }) => {
    await open(page);
    await addStep(page, 'timer');
    await expect(stepName(page)).toHaveValue('schritt_1');
    await expect(step(page, 'schritt_1')).toBeVisible();
    await expect(dirty(page)).toBeVisible();

    await select(page, 'warten');

    // Erst nach dem Wechsel tippen, sonst landet die Eingabe im alten Schritt.
    await expect(stepName(page)).toHaveValue('warten');
    const name = stepName(page);
    await name.fill('abwarten');
    await name.press('Enter');
    await select(page, 'daten_laden');
    await expect(page.locator('[data-transition=else] select[id$=-to]')).toHaveValue('abwarten');
    await expect(lanes(page).nth(1)).toContainText('abwarten');
  });

  test('Bedingung im Assistenten erzeugt den Ausdruck', async ({ page }) => {
    await open(page);
    await select(page, 'speichern');
    await page.locator('#transition-add').click();
    await page.locator('[data-condition]').last().click();
    const card = page.locator('[data-transition=assistant]');
    await card.locator('[id$=-field]').fill('antragFound');
    await card.locator('[id$=-value]').fill('nein');
    await expect(card.locator('[data-expression]')).toHaveText("context['antragFound'] == false");
  });

  test('Löschen mit Rückgängig', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'warten löschen' }).click();
    await expect(step(page, 'warten')).toHaveCount(0);
    await page.locator('[data-undo]').click();
    await expect(step(page, 'warten')).toHaveCount(1);
  });

  test('Aktiv mit Fehler gesperrt, als Entwurf speicherbar', async ({ page }) => {
    await open(page);
    await addStep(page, 'automatic');
    // Ohne Ausgang wäre der Schritt ein gültiges Ende; mit Ausgang braucht er eine Aktion.
    await page.locator('#transition-add').click();
    await expect(issues(page)).toContainText('Keine Aktion gewählt.');
    await expect(page.locator('[data-issues]')).toBeVisible();
    await save(page);
    await expect(message(page).getByRole('alert')).toContainText('Aktiv');
    await expect(version(page)).toHaveText('v3');

    await page.locator('#definition-status').selectOption('draft');
    await save(page);
    await expect(message(page)).toContainText('Gespeichert: antrag-pruefung v4 (entwurf).');
    await expect(dirty(page)).toHaveCount(0);
  });

  test('Speichern als Aktiv erzeugt eine neue Version', async ({ page }) => {
    await open(page);
    await page.locator('#definition-name').fill('Antrag prüfen (neu)');
    await save(page);
    await expect(message(page)).toContainText('Gespeichert: antrag-pruefung v4 (aktiv).');
    await expect(version(page)).toHaveText('v4');
  });

  test('JSON-Ansicht: ungültiges JSON bleibt mit Meldung', async ({ page }) => {
    await open(page);
    await view(page, 'json');
    const json = page.locator('wf-editor #json');
    await expect(json).toHaveValue(/"startStep": "daten_laden"/);
    await json.fill('{ kaputt');
    await view(page, 'visual');
    await expect(message(page)).toContainText('Ungültiges JSON – bitte korrigieren.');
    await expect(json).toBeVisible();
  });

  for (const width of [320, 768]) {
    test(`Fehler weiter rechts im Ablauf verbreitert die Seite nicht, ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(EDITOR);
      const changed = await definition<{ steps: Record<string, { transitions: unknown[] }> }>(page);
      changed.steps['abschluss']!.transitions = [{ to: 'fehlt' }];
      await page.locator('wf-editor #json').fill(JSON.stringify(changed));
      await view(page, 'visual');
      const hint = page.locator('wf-editor .frame .sr-only', { hasText: 'Hinweise' }).first();
      await expect(hint).toBeAttached();
      // Der Schritt liegt ausserhalb des Sichtbereichs; scrollen darf nur die Ablauf-Vorschau.
      expect(
        await hint.evaluate((e) => e.parentElement!.getBoundingClientRect().right),
      ).toBeGreaterThan(width);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    });
  }

  test('Verlassen mit Änderungen fragt nach', async ({ page }) => {
    await open(page);
    await page.locator('#definition-name').fill('Geändert');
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
    await expect(version(page)).toHaveText('neu');
    await expect(page.getByText('noch keine Schritte').first()).toBeVisible();
    await page.locator('#definition-id').fill('test-ablauf');
    await addStep(page, 'interactive');
    await expect(step(page, 'schritt_1')).toContainText('Start');
    await page.locator('#definition-status').selectOption('draft');
    await save(page);
    await expect(page).toHaveURL(/\/admin\/workflows\/test-ablauf$/);
    await expect(version(page)).toHaveText('v1');
  });

  test('Schrittliste per Tastatur', async ({ page }) => {
    await open(page);
    await step(page, 'daten_laden').locator('.open').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(stepName(page)).toHaveValue('pruefen');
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
    await addStep(page, 'otp-request');
    await expect(step(page, 'schritt_1')).toBeVisible();
    await expect(step(page, 'schritt_2')).toBeVisible();
    await expect(stepName(page)).toHaveValue('schritt_1');
    await expect(issues(page)).toContainText('Keine Tabelle gewählt.');

    await page.locator('wf-editor #entity').selectOption('antrag');
    await page.locator('wf-editor #field').selectOption('mail');
    await page.locator('wf-editor #emailField').selectOption('mail');
    await page.locator('wf-editor #otp-label').fill('Ihre E-Mail');
    await expect(issues(page)).toHaveCount(0);

    await select(page, 'schritt_2');
    await expect(page.locator('wf-editor .detail')).toContainText('schritt_1');
    const json = await definition<{
      steps: Record<string, Record<string, unknown>>;
    }>(page);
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
    await select(page, 'abschluss');
    const inputs = page.getByRole('group', { name: 'Startkontext' });
    await expect(inputs).toContainText('Aktenzeichen · Pflicht');
    const target = inputs.locator('#inputs-aktenzeichen');
    await expect(target).toHaveValue('antrag_id');

    await target.selectOption('');
    await expect(inputs).toContainText('Pflichtfeld: bitte zuordnen.');
    await save(page);
    await expect(message(page).getByRole('alert')).toBeVisible();

    await target.selectOption('__custom__');
    await inputs.locator('#inputs-aktenzeichen-custom').fill('AZ-{{antrag_id}}');
    await expect(inputs).not.toContainText('Pflichtfeld: bitte zuordnen.');

    const json = await definition<{
      steps: Record<string, { config: Record<string, unknown> }>;
    }>(page);
    expect(json.steps['abschluss']!.config['inputs']).toEqual({ aktenzeichen: 'AZ-{{antrag_id}}' });
  });

  test('Freigabe anlegen: Rolle und Frist (ADR 18)', async ({ page }) => {
    await open(page);
    await addStep(page, 'approval');
    await expect(stepName(page)).toHaveValue('schritt_1');
    await expect(page.locator('#step-kind')).toHaveValue('approval');
    await page.getByRole('textbox', { name: 'Rolle' }).fill('leitung');
    await page.locator('#due-days').fill('5');
    const json = await definition<{ steps: Record<string, unknown> }>(page);
    expect(json.steps['schritt_1']).toMatchObject({
      type: 'approval',
      role: 'leitung',
      dueDays: 5,
    });
  });

  test('fremde Änderung: fragt, bevor sie ersetzt wird', async ({ page }) => {
    await open(page);
    await page.locator('#definition-name').fill('Meine Fassung');
    // Die Demo hält ihren Stand im Speicher der Seite; die Antwort steht für jemand anderen.
    await page.evaluate(() => {
      const editor = document.querySelector('wf-editor') as any;
      const { api } = editor.config;
      const send = api.saveDefinition;
      api.saveDefinition = (id: string, body: any) =>
        send(id, body.revision ? { ...body, revision: 'alt' } : body);
    });
    await save(page);
    const dialog = page.getByRole('dialog', { name: 'Workflow inzwischen geändert' });
    await dialog.getByRole('button', { name: 'Abbrechen' }).click();
    await expect(page.locator('#definition-name')).toHaveValue('Meine Fassung');
    await expect(dirty(page)).toBeVisible();
    await save(page);
    await dialog.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(message(page)).toContainText('Gespeichert: antrag-pruefung v4 (aktiv).');
  });

  test('neuer Workflow: «Speichern und verlassen» führt ans Ziel', async ({ page }) => {
    await page.goto('/admin/workflows/neu');
    await page.locator('#definition-id').fill('test-verlassen');
    await page.locator('#definition-status').selectOption('draft');
    await page.getByRole('link', { name: 'Instanzen' }).click();
    await page.getByRole('button', { name: 'Speichern und verlassen' }).click();
    await expect(page).toHaveURL(/\/admin\/instanzen$/);
    await page.getByRole('link', { name: 'Workflows' }).click();
    await expect(page.locator('[data-workflow="test-verlassen"]')).toBeVisible();
  });

  test('«← Alle Workflows» führt zurück, auch aus einer älteren Version', async ({ page }) => {
    for (const url of [EDITOR, `${EDITOR}/v/1`, '/admin/workflows/neu']) {
      await page.goto(url);
      await page.getByRole('link', { name: '← Alle Workflows' }).click();
      await expect(page).toHaveURL(/\/admin$/);
    }
  });
});
