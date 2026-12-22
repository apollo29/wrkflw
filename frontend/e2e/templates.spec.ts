import { expect, test } from '@playwright/test';

test.describe('Vorlagen', () => {
  test('Vorlage anlegen: Tabelle, Platzhalter, Bild, Vorschau, speichern, löschen', async ({
    page,
  }) => {
    await page.goto('/admin/vorlagen');
    await page.locator('[data-new]').click();
    await page.locator('#template-id').fill('willkommen');
    await page.locator('#template-name').fill('Willkommen');
    await page.locator('#template-subject').fill('Hallo {{name}}');
    await expect(page.locator('wf-templates .actions [role=status]')).toHaveText(
      'Ungespeicherte Änderungen',
    );

    const content = page.locator('wf-html-field .ProseMirror');
    await content.click();
    await page.keyboard.type('Guten Tag ');
    await page.locator('[data-custom]').fill('name');
    await page.locator('[data-custom]').press('Enter');
    await expect(content.locator('.wf-ph')).toHaveText('{{name}}');

    await page.getByRole('button', { name: 'Tabelle', exact: true }).click();
    const bar = page.locator('[data-table]');
    await expect(bar).toBeVisible();
    await bar.getByRole('button', { name: 'Zeile +' }).click();
    await expect(content.locator('table tr')).toHaveCount(4);

    await page.locator('wf-html-field input[type=file]').setInputFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: Buffer.from('x'),
    });
    await expect(content.locator('img[src="/demo-bild.png"]')).toBeVisible();

    await page.locator('[data-toggle=preview]').click();
    await expect(page.frameLocator('wf-html-field iframe').locator('body')).toContainText(
      'Guten Tag [Beispielwert name]',
    );
    await expect(page.locator('[data-subject-preview]')).toContainText(
      'Betreff: Hallo [Beispielwert name]',
    );

    await page.locator('[data-toggle=source]').click();
    await expect(page.locator('textarea.source')).toHaveValue(/border:1px solid #d4d4d9/);
    await expect(page.locator('textarea.source')).toHaveValue(/width="100%"/);
    await page.locator('[data-toggle=source]').click();

    await page.locator('[data-save]').click();
    await expect(page.locator('wf-templates :is([part=notice], [part=banner])')).toContainText(
      'Gespeichert: willkommen.',
    );
    await expect(page).toHaveURL(/id=willkommen/);
    await expect(page.locator('wf-templates .actions [role=status]')).toBeEmpty();
    await expect(page.locator('wf-templates .usage')).toContainText(
      'Wird derzeit von keinem Workflow verwendet.',
    );
    await expect(page.locator('[data-template="willkommen"]')).toHaveAttribute(
      'aria-current',
      'true',
    );

    // Nach dem Neuladen bleibt die Vorlage (Demo speichert im Browser).
    await page.reload();
    await expect(page.locator('#template-name')).toHaveValue('Willkommen');

    await page.locator('[data-delete]').click();
    await expect(page.getByRole('dialog')).toContainText('endgültig gelöscht');
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.locator('wf-templates :is([part=notice], [part=banner])')).toContainText(
      'Gelöscht: willkommen.',
    );
    await expect(page.locator('[data-template="willkommen"]')).toHaveCount(0);
  });

  test('Verwendung ablesen, Vorschläge nutzen und Löschen einer verwendeten Vorlage', async ({
    page,
  }) => {
    await page.goto('/admin/vorlagen?id=antrag-ok');
    const usage = page.locator('wf-templates .usage');
    await expect(usage).toContainText('Verwendet in 3 Schritt(en):');
    await expect(usage).toContainText('Antrag prüfen · v3 · bestaetigung');
    await expect(
      page
        .getByRole('combobox', { name: 'Platzhalter' })
        .locator('option', { hasText: 'antrag_id' }),
    ).toHaveCount(1);
    await page.locator('[data-toggle=preview]').click();
    const preview = page.frameLocator('wf-html-field iframe');
    await expect(preview.locator('body')).toContainText('Ihr Antrag A-1024 wurde geprüft');
    // Die Inline-Stile der E-Mail-Tabelle bleiben in der Vorschau erhalten.
    await expect(preview.locator('th').first()).toHaveCSS('border-top-style', 'solid');
    await expect(page.locator('[data-subject-preview]')).toContainText(
      'Betreff: Ihr Antrag A-1024 ist geprüft',
    );

    await page.locator('[data-delete]').click();
    await expect(page.getByRole('dialog')).toContainText('3 Schritt(en)');
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.locator('wf-templates :is([part=notice], [part=banner])')).toContainText(
      'wird noch verwendet',
    );
    await expect(page.locator('[data-template="antrag-ok"]')).toBeVisible();

    await usage.getByRole('link').last().click();
    await expect(page).toHaveURL(/\/admin\/workflows\/antrag-pruefung$/);
  });

  test('Seitenvorlagen und Rückfrage bei ungespeicherten Änderungen', async ({ page }) => {
    await page.goto('/admin/vorlagen');
    await page.getByLabel('Art der Vorlage').selectOption('page');
    await expect(page).toHaveURL(/type=page/);
    await page.locator('[data-template="antrag-info"]').click();
    await expect(page.locator('#template-subject')).toHaveCount(0);
    await page.locator('#template-name').fill('Geändert');
    await page.locator('[data-new]').click();
    await expect(page.getByRole('dialog')).toContainText('noch nicht gespeichert');
    await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
    await expect(page.locator('#template-name')).toHaveValue('Geändert');
  });

  test('dunkel und schmal: ohne waagrechtes Scrollen', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/admin/vorlagen?id=antrag-ok');
    await expect(page.locator('wf-admin-shell')).toHaveAttribute('data-theme', 'dunkel');
    await expect(page.locator('wf-templates .usage')).toContainText('Verwendet in');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });

  test('«2 Spalten» bleiben nach Speichern und erneutem Öffnen Spalten', async ({ page }) => {
    await page.goto('/admin/vorlagen');
    await page.locator('[data-new]').click();
    await page.locator('#template-id').fill('spalten');
    const content = page.locator('wf-html-field .ProseMirror');
    await content.click();
    await page.getByRole('button', { name: '2 Spalten' }).click();
    await expect(content.locator('td[data-column]')).toHaveCount(2);
    await page.locator('[data-save]').click();
    await expect(page.locator('wf-templates :is([part=notice], [part=banner])')).toContainText(
      'Gespeichert: spalten.',
    );

    await page.reload();
    await expect(content.locator('td[data-column]')).toHaveCount(2);
    await content.locator('td[data-column]').first().click();
    await page.keyboard.type('Neu ');
    await page.locator('[data-save]').click();
    await expect(page.locator('wf-templates .actions [role=status]')).toBeEmpty();

    await page.reload();
    await expect(content.locator('td[data-column]').first()).toContainText('Neu');
    await expect(content.locator('table')).toHaveCount(1);
    await page.locator('[data-toggle=source]').click();
    await expect(page.locator('textarea.source')).toHaveValue(/data-columns.*role="presentation"/);
    await expect(page.locator('textarea.source')).not.toHaveValue(/border:\s?1px/);
  });
});
