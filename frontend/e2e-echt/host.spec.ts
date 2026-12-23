import { AxeBuilder } from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { DEMO_HOST, MAIL_LOG } from '../playwright.echt.config';

/** Demo ohne Framework (`backend/demo/host`, #45): eigene Seiten, Sitzung, CSRF und strenge CSP. */
test.use({ baseURL: DEMO_HOST });

type Person = 'team' | 'leitung' | 'finanzen' | 'admin';

/** Fehler der Konsole, auch Verstösse gegen die Content-Security-Policy. */
const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('console', (m) => void (m.type() === 'error' && errors.push(m.text())));
  page.on('pageerror', (e) => errors.push(e.message));
});

async function as(page: Page, person: Person): Promise<void> {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Angemeldet als' }).selectOption(person);
  await page.getByRole('button', { name: 'Wechseln' }).click();
  await expect(page.getByRole('combobox', { name: 'Angemeldet als' })).toHaveValue(person);
}

async function submitExpenses(page: Page, purpose: string): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Spesen erfassen' }).click();
  await page.getByRole('textbox', { name: 'Zweck' }).fill(purpose);
  await page.getByLabel('Betrag in Franken').fill('120');
  await page.getByLabel('Datum des Belegs').fill('2026-02-03');
  await page.getByLabel('Art').selectOption('Reise');
  await page.getByRole('textbox', { name: 'IBAN' }).fill('CH93-GEHEIM');
  await page.getByRole('button', { name: 'Einreichen' }).click();
  await expect(page.getByRole('button', { name: 'Einreichen' })).toHaveCount(0);
}

/** Öffnet die Freigabe mit diesem Zweck; die Liste nennt ihn nicht, daher über die API. */
async function openApproval(page: Page, purpose: string): Promise<void> {
  const list = (await (await page.request.get('/api/approvals')).json()) as {
    approvals: { id: number }[];
  };
  for (const { id } of list.approvals) {
    if ((await (await page.request.get(`/api/approvals/${id}`)).text()).includes(purpose)) {
      await page.goto('/freigaben');
      await page.locator(`a[href="/freigaben/${id}"]`).click();
      await expect(page.getByText(purpose)).toBeVisible();
      return;
    }
  }
  throw new Error(`Keine offene Freigabe für «${purpose}».`);
}

async function decide(page: Page, button: 'Freigeben' | 'Ablehnen', comment: string) {
  await page.getByRole('button', { name: button }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill(comment);
  await dialog.getByRole('button', { name: button }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: button })).toHaveCount(0);
}

const mails = (): string => (existsSync(MAIL_LOG) ? readFileSync(MAIL_LOG, 'utf8') : '');

test('Spesen: einreichen, zwei Stufen freigeben, Mail geht hinaus', async ({ page }) => {
  // Eindeutig, damit der Test auch wiederholt auf derselben Datenbank läuft.
  const purpose = `Hotel ${Date.now()}`;
  await as(page, 'team');
  await submitExpenses(page, purpose);
  const run = page.url();
  expect(run).toMatch(/\/durchlauf\/[0-9a-f-]{36}$/);

  await as(page, 'leitung');
  await openApproval(page, purpose);
  await expect(page.getByText('CH93-GEHEIM')).toHaveCount(0);
  const fact = (name: string) => page.locator(`wf-approval [data-field="${name}"]`);
  await expect(fact('betrag')).toHaveText('120');
  await expect(fact('datum')).toHaveText('3.2.2026');
  await expect(fact('art')).toHaveText('Reise');
  await decide(page, 'Freigeben', 'In Ordnung');
  expect(mails()).not.toContain(purpose);

  await as(page, 'finanzen');
  await openApproval(page, purpose);
  await expect(page.getByText('In Ordnung')).toBeVisible();
  await decide(page, 'Freigeben', '');
  expect(mails()).toContain(`Spesen auszahlen: ${purpose}`);

  await as(page, 'team');
  await page.goto(run);
  await expect(page.getByText('Der Ablauf ist abgeschlossen.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Ablehnen beendet den Durchlauf', async ({ page }) => {
  await as(page, 'team');
  await submitExpenses(page, 'Zirkus');
  const run = page.url();
  await as(page, 'leitung');
  await openApproval(page, 'Zirkus');
  await decide(page, 'Ablehnen', 'Privat');
  await as(page, 'team');
  await page.goto(run);
  await expect(page.getByText('Die Freigabe wurde abgelehnt.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Vier Augen: wer eingereicht hat, gibt nicht frei', async ({ page }) => {
  await as(page, 'leitung');
  await submitExpenses(page, 'Eigene Reise');
  await openApproval(page, 'Eigene Reise');
  await expect(page.getByRole('button', { name: 'Freigeben' })).toHaveCount(0);
});

test('Ein fremder Durchlauf ist nicht zu sehen und nicht abzusenden', async ({ page }) => {
  await as(page, 'team');
  await page.goto('/');
  await page.getByRole('button', { name: 'Spesen erfassen' }).click();
  await expect(page.getByRole('textbox', { name: 'Zweck' })).toBeVisible();
  const run = page.url();
  const api = `/api/instances/${run.split('/').at(-1)}`;
  const step = async (path = api) => {
    const response = await page.request.get(`${path}/current-step`);
    return { status: response.status(), body: await response.text() };
  };
  const post = async (path: string, data: object) => {
    const token = await page.locator('meta[name=csrf-token]').getAttribute('content');
    const headers = { 'X-CSRF-Token': token ?? '' };
    return (await page.request.post(`${api}/${path}`, { data, headers })).status();
  };
  expect((await step()).status).toBe(200);

  // Auch die Administration nicht: Ein offenes Formular zeigt heikle Werte.
  for (const person of ['leitung', 'finanzen', 'admin'] as const) {
    await as(page, person);
    const missing = await step('/api/instances/00000000-0000-4000-8000-000000000000');
    expect(missing.status, person).toBe(404);
    expect(await step(), person).toEqual(missing);
    expect(await post('events', { event: 'einreichen', payload: {} }), person).toBe(404);
    expect(await post('back', {}), person).toBe(404);
    const response = await page.goto(run);
    expect(response?.status(), person).toBe(404);
    await expect(page.locator('wf-runner')).toHaveCount(0);
  }

  // Unverändert: Alex reicht danach selbst ein.
  await as(page, 'team');
  await page.goto(run);
  await page.getByRole('textbox', { name: 'Zweck' }).fill('Eigene Angabe');
  await page.getByLabel('Betrag in Franken').fill('5');
  await page.getByRole('button', { name: 'Einreichen' }).click();
  await expect(page.getByRole('button', { name: 'Einreichen' })).toHaveCount(0);
});

test.describe('ohne JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('Spesen erfassen, Fehler am Feld, danach wartet die Freigabe', async ({ page }) => {
    await as(page, 'team');
    await page.getByRole('button', { name: 'Ohne JavaScript erfassen' }).click();
    await expect(page).toHaveURL(/\/formular\/[0-9a-f-]{36}$/);
    const url = page.url();

    await page.getByRole('textbox', { name: 'Zweck' }).fill('<b>Taxi</b> & Zug');
    await page.getByRole('button', { name: 'Einreichen' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('Betrag in Franken')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('textbox', { name: 'Zweck' })).toHaveValue('<b>Taxi</b> & Zug');

    // Eine falsche Zahl bleibt stehen, der Rest auch (#106).
    await page.getByLabel('Betrag in Franken').fill("1'000");
    await page.getByLabel('Datum des Belegs').fill('2026-02-03');
    await page.getByLabel('Art').selectOption('Reise');
    await page.getByRole('button', { name: 'Einreichen' }).click();
    await expect(page.getByLabel('Betrag in Franken')).toHaveValue("1'000");
    await expect(page.getByText(/ohne Tausendertrennzeichen/).first()).toBeVisible();
    await expect(page.getByLabel('Datum des Belegs')).toHaveValue('2026-02-03');
    await expect(page.getByLabel('Art')).toHaveValue('reise');
    // Ein `select` wird sonst so breit wie seine längste Option.
    await page.getByLabel('Art').evaluate((select) => {
      const long =
        'Eine sehr lange Beschriftung, die auf keinem Telefon Platz hat, auch nicht quer gehalten';
      (select as HTMLSelectElement).options[1].text = long;
    });
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.locator('html').evaluate((e) => e.scrollWidth)).toBeLessThanOrEqual(320);
    await page.getByLabel('Betrag in Franken').fill('40,5');
    await page.getByRole('button', { name: 'Einreichen' }).click();
    await expect(page.getByRole('button', { name: 'Einreichen' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Aktualisieren' })).toBeVisible();

    // Fremde Personen sehen auch dieses Formular nicht.
    await as(page, 'admin');
    expect((await page.goto(url))?.status()).toBe(404);
  });

  test('der Durchlauf mit JavaScript verweist auf das Formular', async ({ page }) => {
    await as(page, 'team');
    await page.getByRole('button', { name: 'Spesen erfassen' }).click();
    await page.getByRole('link', { name: 'Ohne JavaScript weiter' }).click();
    await expect(page.getByRole('textbox', { name: 'Zweck' })).toBeVisible();
  });
});

test('Rechte und CSRF: Seiten und API weisen ab', async ({ page }) => {
  await as(page, 'team');
  await expect(page.getByRole('link', { name: 'Verwaltung' })).toHaveCount(0);
  for (const [url, status] of [
    ['/workflows', 403],
    ['/vorlagen', 403],
    ['/instanzen', 403],
    ['/oeffentlich', 403],
    ['/datenquellen', 403],
    ['/api/capabilities', 403],
    ['/api/data-sources/connections', 403],
    ['/api/publications', 403],
    ['/api/workflows', 403],
    ['/api/instances', 403],
    ['/api/approvals', 200],
    ['/api/templates/antrag-info', 200],
    ['/api/templates/antrag-ok', 404],
    ['/gibt-es-nicht', 404],
  ] as const) {
    expect((await page.request.get(url)).status(), url).toBe(status);
  }
  expect((await page.request.post('/person', { form: { person: 'admin' } })).status()).toBe(419);
  await as(page, 'admin');
  expect((await page.request.post('/api/workflows/x', { data: {} })).status()).toBe(419);
});

test('Administration: vom Überblick in den Editor, Vorlage in der Adresse', async ({ page }) => {
  await as(page, 'admin');
  await page.getByRole('link', { name: 'Verwaltung' }).click();
  await page.getByRole('link', { name: 'Spesen' }).first().click();
  await expect(page).toHaveURL(/\/workflows\/spesen$/);
  await page.locator('[data-step="freigabe_leitung"]').getByRole('button').first().click();
  await expect(page.getByRole('textbox', { name: 'Rolle' })).toHaveValue('leitung');

  await page.goto('/workflows/neu');
  await page.getByRole('textbox', { name: 'Workflow-ID' }).fill('host-ablauf');
  await page.getByRole('button', { name: /^Interaktiv Hält/ }).click();
  await page.getByRole('combobox', { name: /^Status/ }).selectOption('draft');
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page).toHaveURL(/\/workflows\/host-ablauf$/);

  await page.goto('/vorlagen?type=email&id=antrag-ok');
  await expect(page.getByRole('textbox', { name: 'Inhalt' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Administration: alle Bereiche über die Navigation, die Auswahl steht in der Adresse', async ({
  page,
}) => {
  await as(page, 'admin');
  await page.getByRole('link', { name: 'Verwaltung' }).click();
  const nav = page.getByRole('navigation', { name: 'Bereiche' });
  const open = async (name: string) => {
    await nav.getByRole('link', { name }).click();
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  };
  await open('Instanzen');
  const failed = page.locator('wf-instances').getByRole('button', { name: 'fehlgeschlagen' });
  await failed.click();
  await expect(page).toHaveURL(/\/instanzen\?status=failed$/);
  await page.reload();
  await expect(failed).toHaveAttribute('aria-pressed', 'true');

  await open('Veröffentlichungen');
  const name = `host-${Date.now()}`;
  await page.getByRole('button', { name: '+ Veröffentlichung' }).click();
  await page.locator('#publication-name').fill(name);
  await page.locator('#publication-workflow').selectOption('spesen');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page).toHaveURL(new RegExp(`/oeffentlich\\?name=${name}$`));
  await page.getByRole('button', { name: 'Löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(page).toHaveURL(/\/oeffentlich$/);

  await open('Datenquellen');
  await page.locator('[data-source="antrag-api"]').click();
  await expect(page).toHaveURL(/\/datenquellen\?area=connections&id=antrag-api$/);

  // «Zurück» führt nach einem Wechsel des Bereichs zum vorigen Eintrag, danach auf die vorige Seite.
  await page.locator('[data-usage]').getByRole('button', { name: 'antrag_api' }).click();
  await expect(page).toHaveURL(/\/datenquellen\?area=models&id=antrag_api$/);
  await expect(page.locator('#model-name')).toHaveValue('antrag_api');
  await page.goBack();
  await expect(page).toHaveURL(/\/datenquellen\?area=connections&id=antrag-api$/);
  await expect(page.locator('#connection-id')).toHaveValue('antrag-api');
  await page.goForward();
  await expect(page.locator('#model-name')).toHaveValue('antrag_api');
  await page.goBack();
  await expect(page.locator('#connection-id')).toHaveValue('antrag-api');
  await page.goBack();
  await expect(nav.getByRole('link', { name: 'Veröffentlichungen' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await open('Datenquellen');

  await page.getByRole('button', { name: 'Trigger', exact: true }).click();
  await page.locator('[data-source="offene-antraege"]').click();
  await page.locator('[data-check]').click();
  await expect(page.locator('[data-check-result]')).toContainText('Gestartet wird nichts.');
  await page.reload();
  await expect(page.locator('#trigger-id')).toHaveValue('offene-antraege');
  expect(errors).toEqual([]);
});

test('ungültige Adressen bleiben Text', async ({ page }) => {
  await as(page, 'admin');
  await page.goto('/workflows/' + encodeURIComponent('"><img src=x onerror=alert(1)>'));
  await expect(page.locator('wf-editor')).toHaveAttribute(
    'definition-id',
    '"><img src=x onerror=alert(1)>',
  );
  await expect(page.locator('main > img')).toHaveCount(0);
});

for (const width of [320, 1280]) {
  test(`axe auf allen Seiten, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async (ready: string) => {
      await expect(page.locator(ready).first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual(
        [],
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    };
    await as(page, 'leitung');
    await check('main .primary');
    await page.getByRole('button', { name: 'Spesen erfassen' }).click();
    await check('wf-runner input');
    await submitExpenses(page, `Prüfung ${width}`);
    await check('wf-runner [part~=card]');

    await as(page, 'team');
    await page.getByRole('button', { name: 'Ohne JavaScript erfassen' }).click();
    await page.getByRole('button', { name: 'Einreichen' }).click();
    await check('.wf-errors');
    await submitExpenses(page, `Barrierefrei ${width}`);
    await as(page, 'leitung');
    await page.goto('/freigaben');
    await check('wf-approvals a');
    await openApproval(page, `Barrierefrei ${width}`);
    await check('wf-approval [part~=button-primary]');

    await as(page, 'admin');
    for (const [url, ready] of [
      ['/workflows', 'wf-overview [part~=item]'],
      ['/workflows/spesen', 'wf-editor [data-step]'],
      ['/vorlagen?type=email&id=antrag-ok', 'wf-templates [contenteditable]'],
      ['/instanzen', 'wf-instances [data-instance]'],
      ['/oeffentlich', 'wf-publication-manager [data-new]'],
      ['/datenquellen?id=antrag-api', '[data-usage] button'],
      ['/datenquellen?area=models&id=antrag_api', '[data-field="id"]'],
      ['/datenquellen?area=trigger', 'wf-source-manager [data-new]'],
      ['/datenquellen?area=triggers&id=offene-antraege', '#input-0'],
    ]) {
      await page.goto(url);
      await check(ready);
    }
  });
}
