import { expect, Page, test } from '@playwright/test';
import { expectFits, misfits, serveAdmin, Theme, violations } from './admin-page';
import { expectAbortOnTurbo, turboRestore } from './turbo';

/** Veröffentlichungen auf einer Seite ohne Framework (#76). */
const LONG = 'donaudampfschifffahrtsgesellschaft'.repeat(3);
/** So lang, wie ein Name höchstens sein darf. */
const LONG_NAME = LONG.slice(0, 64);
const MANAGER = 'wf-publication-manager';

interface Stored {
  name: string;
  [field: string]: unknown;
}

async function serve(page: Page, name = '', theme: Theme = 'hell') {
  const publication = (id: string, over: object = {}): Stored => ({
    name: id,
    definitionId: 'anmeldung',
    title: 'Anmeldung',
    description: '',
    active: true,
    validUntil: null,
    fixedInputs: { saison: '2026/27' },
    urlInputs: ['team'],
    starts: 3,
    updatedAt: null,
    url: `https://example.org/w/${id}`,
    ...over,
  });
  const stored = new Map<string, Stored>(
    [
      publication('anmeldung'),
      publication(LONG_NAME, { active: false }),
      ...Array.from({ length: 30 }, (_, n) => publication(`a-${n}`, { validUntil: '2020-01-01' })),
    ].map((p) => [p.name, p]),
  );
  const body = `<${MANAGER}${name ? ` publication="${name}"` : ''}></${MANAGER}>`;
  const errors = await serveAdmin(page, body, theme, (route, request, url) => {
    const [, , area, id] = url.pathname.split('/').map(decodeURIComponent);
    if (area === 'capabilities') {
      return route.fulfill({ json: { dataSources: false, publications: true } });
    }
    if (area === 'workflows') {
      const steps = { ablegen: { type: 'automatic', action: 'write_data' } };
      const inputs = [
        { name: 'team', label: 'Team', required: true },
        { name: 'saison', label: LONG, required: true },
      ];
      return route.fulfill({
        json:
          id === undefined
            ? {
                definitions: [{ id: 'anmeldung', name: 'Anmeldung', version: 2, status: 'active' }],
              }
            : { definition: { inputs, steps } },
      });
    }
    if (request.method() === 'DELETE') {
      stored.delete(id);
      return route.fulfill({ status: 204 });
    }
    if (request.method() !== 'GET') {
      const sent = request.postDataJSON() as Stored;
      stored.set(sent.name, publication(sent.name, sent));
      return route.fulfill({ json: stored.get(sent.name) });
    }
    return route.fulfill({
      json: id === undefined ? { publications: [...stored.values()] } : stored.get(id),
    });
  });
  await expect(page.locator('[data-publication="anmeldung"]')).toBeVisible();
  return { errors, stored };
}

test.describe('Veröffentlichungen ohne Framework', () => {
  test('anlegen, ändern und löschen per Tastatur', async ({ page }) => {
    const { errors, stored } = await serve(page);
    await page.getByRole('button', { name: '+ Veröffentlichung' }).click();
    await expect(page.getByRole('heading', { name: 'Neue Veröffentlichung' })).toBeFocused();
    const name = page.getByRole('textbox', { name: 'Name' });
    await name.fill('Neu!');
    await page.keyboard.press('Enter');
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription(/^Nur Kleinbuchstaben/);
    await name.fill('neu');
    await page.getByRole('combobox', { name: 'Workflow' }).selectOption('anmeldung');
    await expect(page.getByText('lösen jetzt auch Unbekannte diese Schritte aus')).toBeVisible();
    await page
      .getByRole('group', { name: 'Team' })
      .getByRole('checkbox', { name: 'Aus Adresse erlaubt' })
      .check();
    await page
      .getByRole('group', { name: LONG })
      .getByRole('textbox', { name: 'Fester Wert' })
      .fill('2026/27');
    await page.getByRole('switch', { name: 'Aktiv' }).check();
    // Ein angefangenes Datum hiesse sonst «unbefristet».
    const until = page.getByLabel('Gültig bis');
    await until.focus();
    await page.keyboard.type('31');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(until).toHaveAccessibleDescription(/^Bitte ein gültiges Datum/);
    await until.fill('2027-07-31');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: neu.')).toBeVisible();
    expect(stored.get('neu')).toMatchObject({
      active: true,
      validUntil: '2027-07-31',
      fixedInputs: { saison: '2026/27' },
      urlInputs: ['team'],
    });
    await expect(name).not.toBeEditable();
    await expect(page.getByRole('textbox', { name: 'Adresse', exact: true })).toHaveValue(
      'https://example.org/w/neu',
    );
    await page.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.getByText('Gelöscht: neu.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Veröffentlichungen' })).toBeFocused();
    expect(stored.has('neu')).toBe(false);
    expect(await page.evaluate('window.events')).toEqual([
      { publication: null },
      { publication: 'neu' },
      { publication: null },
    ]);
    expect(errors).toEqual([]);
  });

  test('Turbo: neu geladen, offene Anfragen enden, offene Änderungen fragen nach', async ({
    page,
  }) => {
    const { errors } = await serve(page, 'anmeldung');
    const title = page.getByRole('textbox', { name: 'Titel' });
    await title.fill('Offen');
    const visit = () =>
      page.evaluate(
        () =>
          !document.dispatchEvent(
            new CustomEvent('turbo:before-visit', { cancelable: true, detail: { url: '/weg' } }),
          ),
      );
    expect(await visit()).toBe(true);
    await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
    await expect(title).toHaveValue('Offen');

    await turboRestore(page);
    await expect(title).toHaveValue('Anmeldung');
    // Das ersetzte Element fragt nicht mehr mit.
    expect(await visit()).toBe(false);
    const refresh = () =>
      page.locator(MANAGER).evaluate((e: any) => {
        void e.refresh();
      });
    for (const url of ['**/capabilities', '**/publications', '**/workflows', '**/versions/2']) {
      await expectAbortOnTurbo(page, url, refresh);
      await expect(title).toHaveValue('Anmeldung');
    }
    await expectAbortOnTurbo(page, '**/publications/a-1', () =>
      page.locator('[data-publication="a-1"]').click(),
    );
    expect(errors).toEqual([]);
  });

  for (const width of [320, 768, 1280]) {
    for (const theme of ['hell', 'dunkel'] as const) {
      test(`${width} px, ${theme}: nichts ragt hinaus, axe ohne Befund`, async ({ page }) => {
        await page.setViewportSize({ width, height: 640 });
        await serve(page, LONG_NAME, theme);
        await expect(page.locator('[data-writes]')).toBeVisible();
        await expectFits(page, MANAGER);
        // Schmal steht das Formular unter der Liste und hat eine Spalte, sonst daneben.
        const x = async (selector: string) => (await page.locator(selector).boundingBox())!.x;
        const beside = width === 1280;
        expect((await x('form')) > (await x('[data-new]')) + 50).toBe(beside);
        expect((await x('#publication-workflow')) > (await x('#publication-name')) + 50).toBe(
          beside,
        );
        expect(await violations(page)).toEqual([]);

        // Fehler am Feld und offene Rückfrage.
        const fixed = page.getByRole('textbox', { name: 'Fester Wert' }).last();
        await fixed.fill('');
        await page.getByRole('button', { name: 'Speichern' }).click();
        await expect(fixed).toBeFocused();
        await expect(page.getByRole('alert')).toBeVisible();
        expect(await violations(page)).toEqual([]);
        await page.getByRole('button', { name: 'Löschen' }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        expect(await violations(page)).toEqual([]);
        expect(await misfits(page, MANAGER)).toEqual([]);
      });
    }
  }
});
