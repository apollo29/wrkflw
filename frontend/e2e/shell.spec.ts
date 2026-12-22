import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Shell der Admin-Oberfläche', () => {
  test('fünf Reiter, der aktive ist markiert', async ({ page }) => {
    await page.goto('/admin');
    const nav = page.getByRole('navigation', { name: 'Bereiche' });
    await expect(nav.getByRole('link')).toHaveText([
      'Workflows',
      'Instanzen',
      'Vorlagen',
      'Veröffentlichungen',
      'Datenquellen',
    ]);
    await expect(nav.getByRole('link', { name: 'Workflows' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await nav.getByRole('link', { name: 'Vorlagen' }).click();
    await expect(page).toHaveURL(/\/admin\/vorlagen$/);
    await expect(nav.getByRole('link', { name: 'Vorlagen' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('heading', { name: 'Vorlagen' })).toBeVisible();
  });

  test('Reiter per Tastatur erreichbar', async ({ page }) => {
    await page.goto('/admin');
    const instances = page.getByRole('link', { name: 'Instanzen' });
    await instances.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/admin\/instanzen$/);
  });

  test('Trusted Types: Übersicht, Instanzen, Veröffentlichungen, Datenquellen, Vorlagen und Editor brauchen nur die Policies aus dem Leitfaden', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // Nicht die Konsole: Der Entwicklungsserver meldet dort seine eigene Verbindung.
    await page.addInitScript(() => {
      const violations: string[] = [];
      Object.assign(window, { violations });
      document.addEventListener('securitypolicyviolation', (e) =>
        violations.push(`${e.violatedDirective}: ${e.sample}`),
      );
    });
    await page.route(/\/admin/, async (route) => {
      const response = await route.fetch();
      const headers = {
        ...response.headers(),
        'content-security-policy':
          "require-trusted-types-for 'script'; trusted-types angular lit-html dompurify wrkflw-html ProseMirrorClipboard 'allow-duplicates'",
      };
      await route.fulfill({ response, headers });
    });
    await page.goto('/admin');
    await expect(page.locator('[data-workflow="antrag-pruefung"]')).toBeVisible();
    await page.getByRole('link', { name: 'Instanzen' }).click();
    await page.locator('[data-history]').first().click();
    await expect(page.locator('wf-instances .history li').first()).toBeVisible();
    await page.getByRole('link', { name: 'Veröffentlichungen' }).click();
    await page.getByRole('button', { name: '+ Veröffentlichung' }).click();
    await page.getByRole('combobox', { name: 'Workflow' }).selectOption('antrag-pruefung');
    await expect(page.locator('wf-publication-manager .inputs')).toBeVisible();
    await page.getByRole('link', { name: 'Datenquellen' }).click();
    await page.getByRole('button', { name: 'Verwerfen' }).click();
    await page.locator('[data-source="antrag-api"]').click();
    await page.locator('[data-usage]').getByRole('button', { name: 'antrag' }).click();
    await page.locator('#sample-id').fill('A-1024');
    await page.keyboard.press('Enter');
    await page.locator('[data-path="data.archiviert"]').click();
    await page.getByRole('link', { name: 'Vorlagen' }).click();
    await page.getByRole('button', { name: 'Verwerfen' }).click();
    await page.locator('[data-template="antrag-ok"]').click();
    await page.locator('[data-toggle=preview]').click();
    await expect(page.frameLocator('wf-html-field iframe').locator('table')).toBeVisible();
    const content = page.locator('wf-html-field .ProseMirror');
    await content.click();
    await content.evaluate((el) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/html', '<p><strong>Eingefügt</strong></p>');
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
    });
    await expect(content.locator('strong', { hasText: 'Eingefügt' })).toBeVisible();
    await page.getByRole('link', { name: 'Workflows' }).click();
    await page.getByRole('button', { name: 'Verwerfen' }).click();
    await page.locator('[data-workflow="antrag-pruefung"] a.open').click();
    await page.locator('[data-step="bestaetigung"] .open').click();
    await expect(page.locator('#step-name')).toHaveValue('bestaetigung');
    await page.locator('[data-view=json]').click();
    await expect(page.locator('wf-editor #json')).toBeVisible();
    expect(await page.evaluate('window.violations')).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('Übersicht, Instanzen, Vorlagen, Datenquellen und Editor sind barrierefrei (WCAG 2.1 AA)', async ({
    page,
  }) => {
    for (const [url, ready] of [
      ['/admin', '[data-workflow]'],
      ['/admin/instanzen', '[data-instance]'],
      ['/admin/vorlagen?id=antrag-ok', '.usage a'],
      ['/admin/datenquellen?id=antrag-api', '[data-usage] button'],
      ['/admin/datenquellen?bereich=modelle&id=antrag', '[data-usage] button'],
      ['/admin/datenquellen?bereich=trigger&id=offene-antraege', '#input-0'],
      ['/admin/workflows/antrag-pruefung', '#step-name'],
    ] as const) {
      await page.goto(url);
      await expect(page.locator(ready).first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual(
        [],
      );
    }
  });
});
