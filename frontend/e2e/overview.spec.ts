import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectNoAxeViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

test.describe('Übersicht', () => {
  test('eine Zeile je Workflow mit Durchläufen, Suche und Filter', async ({ page }) => {
    await page.goto('/admin');
    const row = page.locator('[data-workflow="antrag-pruefung"]');
    await expect(row).toContainText('Antrag prüfen');
    await expect(row).toContainText('2 laufend · 12 gesamt');
    await expect(row.locator('svg[role="img"]')).toHaveAttribute(
      'aria-label',
      '8 Schritte, 1 Verzweigung(en)',
    );

    await page.getByRole('searchbox').fill('nichts-da');
    await expect(page.getByText('Keine Workflows gefunden.')).toBeVisible();
    await page.getByRole('searchbox').fill('');
    await page.locator('wf-overview').getByRole('combobox').selectOption('draft');
    await expect(page.locator('[data-workflow]')).toHaveCount(1);
    await expect(page.locator('[data-workflow="mahnung"]')).toBeVisible();
  });

  test('ältere Versionen: v1 gesperrt, v2 entfernen mit Rückfrage, Ansehen schreibgeschützt', async ({
    page,
  }) => {
    await page.goto('/admin');
    await page.locator('[data-workflow="antrag-pruefung"]').locator('[data-toggle]').click();
    const v1 = page.locator('[data-version="1"]');
    await expect(v1.getByRole('button')).toHaveCount(0);
    await expect(v1).toContainText('Ein abgeschlossener Durchlauf verweist noch darauf.');

    await page
      .locator('[data-version="2"]')
      .getByRole('button', { name: 'Version v2 entfernen' })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Version v2 entfernen?' });
    await dialog.getByRole('button', { name: 'Version v2 entfernen' }).click();
    await expect(page.getByText('antrag-pruefung v2 entfernt.')).toBeVisible();
    await expect(page.locator('[data-version="2"]')).toHaveCount(0);

    await v1.getByRole('link', { name: 'Ansehen: Antrag prüfen v1' }).click();
    await expect(page).toHaveURL(/workflows\/antrag-pruefung\/v\/1$/);
    await expect(page.getByText('Ältere Version – schreibgeschützt.')).toBeVisible();
    await expect(page.locator('[data-save]')).toHaveCount(0);
  });

  test('Entwurf neben der aktiven Version, bis zum Veröffentlichen, mit der Tastatur', async ({
    page,
  }) => {
    await page.goto('/admin/workflows/antrag-pruefung');
    const state = page.locator('wf-editor [data-state]');
    await expect(state).toHaveText(/Aktiv\s+Neue Durchläufe nutzen diese Version\./);
    const aktiv = (await page.locator('wf-editor h2 .pill').innerText()).trim();
    const status = page.locator('#definition-status');
    await status.focus();
    await page.keyboard.press('e'); // «Entwurf»
    await expect(status).toHaveValue('draft');
    await page.locator('[data-save]').press('Enter');
    await expect(state).toContainText(`Aktiv ist ${aktiv}: Damit starten neue Durchläufe.`);
    await expect(state).toContainText('Entwurf');

    await page.goto('/admin');
    const row = page.locator('[data-workflow="antrag-pruefung"]');
    await expect(row.locator('[data-active-version]')).toHaveText(`${aktiv} aktiv`);
    await row.locator('[data-toggle]').press('Enter');
    const old = page.locator(`[data-version="${aktiv.slice(1)}"]`);
    await expect(old).toContainText('Neue Durchläufe nutzen diese Version.');
    await expect(old.getByRole('button')).toHaveCount(0);
    await expectNoAxeViolations(page);
    await old.getByRole('link').press('Enter');
    await expect(state).toContainText('Aktive Version – schreibgeschützt.');

    await page.goto('/admin/workflows/antrag-pruefung');
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expectNoAxeViolations(page);
    }
    await status.selectOption('active');
    await page.locator('[data-save]').click();
    await expect(state).toHaveText(/Aktiv\s+Neue Durchläufe nutzen diese Version\./);
    await page.goto('/admin');
    await expect(row).toBeVisible();
    await expect(row.locator('[data-active-version]')).toHaveCount(0);
  });

  test('Entwurf verwerfen, mit Rückfrage und Tastatur', async ({ page }) => {
    await page.goto('/admin/workflows/antrag-pruefung');
    const version = page.locator('wf-editor h2 .pill');
    const state = page.locator('wf-editor [data-state]');
    const aktiv = (await version.innerText()).trim();
    const verwerfen = page.locator('[data-discard]');
    await expect(state).toContainText('Aktiv');
    await expect(verwerfen).toHaveCount(0);
    await page.locator('#definition-status').selectOption('draft');
    await page.locator('[data-save]').click();
    await expect(version).not.toHaveText(aktiv);

    await verwerfen.press('Enter');
    const frage = page.getByRole('dialog', { name: /Entwurf v\d+ verwerfen\?/ });
    await expect(frage).toContainText(`Neue Durchläufe starten weiterhin mit ${aktiv}.`);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expectNoAxeViolations(page);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    await page.keyboard.press('Escape');
    await expect(frage).toBeHidden();
    await expect(verwerfen).toBeFocused();

    await page.keyboard.press('Enter');
    await frage.locator('[data-confirm]').press('Enter');
    await expect(version).toHaveText(aktiv);
    await expect(state).toHaveText(/Aktiv\s+Neue Durchläufe nutzen diese Version\./);
    await expect(
      page.locator('wf-editor [role=status]').filter({ hasText: 'verworfen' }),
    ).toHaveText(`Entwurf v${Number(aktiv.slice(1)) + 1} verworfen. Offen ist jetzt ${aktiv}.`);
    await expect(page.locator('wf-editor h2')).toBeFocused();
    await expect(verwerfen).toHaveCount(0);
    await page.reload();
    await expect(version).toHaveText(aktiv);
  });

  test('Workflow löschen in Übersicht und Editor, mit Rückfrage und Tastatur', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.locator('[data-delete="antrag-pruefung"]')).toHaveCount(0);
    // Noch verwendet: nichts geschieht, die Meldung nennt, wo.
    await page.goto('/admin/workflows/archivierung');
    await expect(page.locator('[data-delete]')).toHaveCount(0);
    await page.locator('#definition-status').selectOption('inactive');
    await page.locator('[data-save]').click();
    await page.locator('[data-delete]').press('Enter');
    await page.getByRole('dialog').locator('[data-confirm]').press('Enter');
    await expect(page.locator('wf-editor [role=alert]')).toContainText(
      'wird noch verwendet: Workflow',
    );

    await page.goto('/admin');
    const loeschen = page.locator('[data-delete="mahnung"]');
    await loeschen.press('Enter');
    const frage = page.getByRole('dialog', { name: /löschen\?/ });
    await expect(frage).toContainText('mit allen Versionen');
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expectNoAxeViolations(page);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    await page.keyboard.press('Escape');
    await expect(loeschen).toBeFocused();
    await page.keyboard.press('Enter');
    await frage.locator('[data-confirm]').press('Enter');
    await expect(page.locator('wf-overview [part=notice]')).toContainText('gelöscht.');
    await expect(page.locator('wf-overview [part=notice]')).toBeInViewport();
    await expect(page.locator('[data-workflow="mahnung"]')).toHaveCount(0);
    await expect(page.locator('wf-overview h2')).toBeFocused();
    await page.reload();
    await expect(page.locator('[data-workflow="antrag-pruefung"]')).toBeVisible();
    await expect(page.locator('[data-workflow="mahnung"]')).toHaveCount(0);

    // Im Editor führt es zur Übersicht.
    await page.goto('/admin/workflows/neu');
    await page.locator('#definition-id').fill('wegwerf');
    await page.locator('#definition-status').selectOption('draft');
    await page.locator('[data-save]').click();
    await expect(page).toHaveURL(/workflows\/wegwerf$/);
    await page.locator('[data-delete]').press('Enter');
    await page.getByRole('dialog').locator('[data-confirm]').press('Enter');
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.locator('[data-workflow="wegwerf"]')).toHaveCount(0);
    await expect(page.locator('wf-overview [part=notice]')).toContainText('gelöscht.');
    await expect(page.locator('wf-overview h2')).toBeFocused();
    await page.reload();
    await expect(page.locator('[data-workflow]').first()).toBeVisible();
    await expect(page.locator('wf-overview [part=notice]')).toHaveCount(0);
  });

  test('Zeile und «+ Neuer Workflow» öffnen den Editor, auch per Tastatur', async ({ page }) => {
    await page.goto('/admin');
    await page.getByRole('link', { name: 'Antrag prüfen' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/workflows\/antrag-pruefung$/);
    await page.goto('/admin');
    await page.getByRole('link', { name: '+ Neuer Workflow' }).click();
    await expect(page).toHaveURL(/workflows\/neu$/);
  });
});

test.describe('Instanzen', () => {
  test('Filter «Fehlgeschlagen» zeigt den Grund, Verlauf nur mit Feldnamen', async ({ page }) => {
    await page.goto('/admin/instanzen');
    await page
      .getByRole('group', { name: 'Filter nach Status' })
      .getByRole('button', { name: 'Fehlgeschlagen' })
      .click();
    await expect(page).toHaveURL(/status=failed/);
    await expect(page.locator('[data-instance]')).toHaveCount(1);
    await expect(page.locator('[data-instance] [data-error]')).toHaveText(
      'Mailversand: Zeitüberschreitung nach 3 Versuchen.',
    );
    await page.locator('[data-instance] [data-history]').click();
    await expect(page.locator('wf-instances .history')).toContainText(
      'Ereignis submit in pruefen · Felder: bemerkung',
    );
    await expect(page.locator('wf-instances .history')).toContainText(
      'daten_laden ausgeführt → pruefen',
    );
  });

  test('Durchlauf abbrechen mit Rückfrage', async ({ page }) => {
    await page.goto('/admin/instanzen?status=waiting_event');
    await page.locator('[data-instance] [data-history]').click();
    await page.getByRole('button', { name: 'Durchlauf abbrechen' }).click();
    await page
      .getByRole('dialog', { name: 'Durchlauf abbrechen?' })
      .getByRole('button', { name: 'Abbrechen', exact: true })
      .click();
    await expect(page.getByText('Durchlauf abgebrochen.')).toBeVisible();
    await expect(page.getByText('Keine Durchläufe mit diesem Status.')).toBeVisible();
  });

  test('Fehlgeschlagenen Durchlauf fortsetzen, mit Hinweis auf die Wiederholung', async ({
    page,
  }) => {
    await page.goto('/admin/instanzen?status=failed');
    await page.locator('[data-instance] [data-history]').click();
    await expect(page.getByRole('button', { name: 'Durchlauf abbrechen' })).toBeVisible();
    await page.getByRole('button', { name: 'Fortsetzen', exact: true }).click();
    const frage = page.getByRole('dialog', { name: 'Durchlauf fortsetzen?' });
    await expect(frage).toContainText('geschieht das ein zweites Mal');
    await frage.getByRole('button', { name: 'Fortsetzen', exact: true }).click();
    await expect(page.getByText('Durchlauf fortgesetzt.')).toBeVisible();
    await expect(page.getByText('Keine Durchläufe mit diesem Status.')).toBeVisible();
  });

  test('«Bearbeiten» öffnet den Durchlauf, Zurück führt zum Filter', async ({ page }) => {
    await page.goto('/admin/instanzen');
    await page
      .getByRole('group', { name: 'Filter nach Status' })
      .getByRole('button', { name: 'Wartet auf eine Rückmeldung' })
      .click();
    await expect(page).toHaveURL(/status=waiting_event$/);
    await page.locator('[data-edit]').first().click();
    await expect(page).toHaveURL(/\/admin\/instanzen\/[^?/]+\?status=waiting_event$/);
    await page.goBack();
    await expect(page.locator('[aria-pressed="true"]')).toHaveAttribute(
      'data-status',
      'waiting_event',
    );
  });
});
