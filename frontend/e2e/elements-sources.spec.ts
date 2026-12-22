import { expect, Page, test } from '@playwright/test';
import { expectFits, misfits, serveAdmin, Theme, violations } from './admin-page';
import { expectAbortOnTurbo, turboRestore } from './turbo';

/** Datenquellen auf einer Seite ohne Framework (#76): alle vier Bereiche und das Protokoll. */
const LONG = 'donaudampfschifffahrtsgesellschaft'.repeat(3);
/** So lang, wie eine ID höchstens sein darf. */
const LONG_ID = LONG.slice(0, 64);
const MANAGER = 'wf-source-manager';

type Row = Record<string, unknown>;

/** Wie der Server: `secret` nimmt er an und nennt danach nur `secretStored`. */
async function serve(page: Page, attributes = '', theme: Theme = 'hell') {
  const connection = (id: string, over: Row = {}): Row => ({
    id,
    name: `Name ${id}`,
    baseUrl: `https://${id.slice(0, 20)}.example.org/${id}`,
    authType: 'bearer',
    authHeader: null,
    secretStored: true,
    ...over,
  });
  const endpoint = (name: string): Row => ({
    name,
    label: `Endpunkt ${name}`,
    connection: 'antrag-api',
    method: 'POST',
    path: `/kunden/{kundeId}/${name}`,
    requestSchema: '{"type":"object"}',
    responseFields: [
      { name: 'id', path: 'data.id' },
      { name: name, path: `data.${name}` },
    ],
  });
  const stored: Record<string, Map<string, Row>> = {
    connections: new Map(
      ['antrag-api', LONG_ID, ...Array.from({ length: 30 }, (_, n) => `c-${n}`)].map((id) => [
        id,
        connection(id),
      ]),
    ),
    endpoints: new Map(['kontakt', LONG_ID].map((name) => [name, endpoint(name)])),
    models: new Map(
      ['antrag', LONG_ID].map((name) => [
        name,
        {
          name,
          label: `Modell ${name}`,
          connection: 'antrag-api',
          idField: 'id',
          subset: { [LONG_ID]: LONG },
          operations: { find: { method: 'GET', path: `/${LONG}` } },
          fields: [
            { name: 'id', label: 'ID', type: 'text', path: 'data.id' },
            { name: LONG_ID, label: LONG, type: 'number', path: `data.${LONG}` },
          ],
        },
      ]),
    ),
    triggers: new Map(
      ['offene', LONG_ID].map((id) => [
        id,
        {
          id,
          name: `Trigger ${id}`,
          model: 'antrag',
          conditions: [{ field: LONG_ID, operator: '>', value: 1000 }],
          definitionId: 'pruefung',
          inputs: { [LONG]: 'id' },
          intervalMinutes: 15,
          lockDays: 7,
          active: true,
        },
      ]),
    ),
  };
  const audit: Row[] = [];
  const log = (action: string, id: string): void =>
    void audit.unshift({
      at: '2026-11-03T11:00:00Z',
      action,
      objectType: 'connection',
      objectId: id,
      actor: { id: 'u1', name: 'Anna' },
      detail: { changed: [LONG] },
    });
  log('connection.updated', LONG_ID);
  const sent: { method: string; path: string; body: string }[] = [];
  const body = `<${MANAGER} ${attributes}></${MANAGER}>`;
  const errors = await serveAdmin(page, body, theme, (route, request, url) => {
    const [, , area, kind, id, action] = url.pathname.split('/').map(decodeURIComponent);
    const method = request.method();
    sent.push({ method, path: url.pathname, body: request.postData() ?? '' });
    if (area === 'capabilities') {
      return route.fulfill({ json: { dataSources: true } });
    }
    if (area === 'workflows') {
      const inputs = [
        { name: LONG, label: LONG, required: true },
        { name: 'notiz', label: 'Notiz', required: true },
      ];
      return route.fulfill({
        json:
          kind === undefined
            ? { definitions: [{ id: 'pruefung', name: LONG, version: 3, status: 'active' }] }
            : { id: 'pruefung', version: 3, definition: { inputs, steps: {} } },
      });
    }
    if (area === 'data-models') {
      const models = [...stored['models']!.values()].map((m) => ({
        ...m,
        operations: { load: true, find: true, update: false, create: false },
      }));
      return route.fulfill({ json: { models } });
    }
    if (id === 'sample') {
      const tree = { data: { id: '1', [LONG]: { mail: LONG, posten: [1] }, status: 'offen' } };
      return route.fulfill({ json: { status: 200, tree, paths: [] } });
    }
    if (kind === 'models' && action === 'usage') {
      const step = { definitionId: LONG_ID, version: 3, step: LONG, fields: [LONG_ID] };
      return route.fulfill({
        json:
          id === LONG_ID
            ? { name: id, definitions: [step], triggers: [LONG_ID] }
            : { name: id, definitions: [], triggers: [] },
      });
    }
    if (kind === 'audit') {
      const entries = audit.filter((e) => e['objectId'] === url.searchParams.get('id'));
      return route.fulfill({ json: { entries } });
    }
    if (action === 'usage') {
      const used = id === 'antrag-api' || id === LONG_ID;
      return route.fulfill({
        json: { id, models: used ? [LONG_ID] : [], endpoints: used ? ['kontakt'] : [] },
      });
    }
    if (action === 'test') {
      return route.fulfill({
        json: { ok: false, status: null, durationMs: 9, message: `Keine Verbindung zu ${LONG}` },
      });
    }
    const rows = stored[kind]!;
    if (method === 'DELETE') {
      rows.delete(id!);
      return route.fulfill({ status: 204 });
    }
    if (method !== 'GET') {
      const { secret, ...rest } = request.postDataJSON() as Row;
      const key = (id ?? rest['id'] ?? rest['name']) as string;
      const old = rows.get(key);
      rows.set(key, {
        ...old,
        ...rest,
        ...(kind === 'connections'
          ? { secretStored: secret !== undefined || old?.['secretStored'] === true }
          : {}),
      });
      if (kind === 'connections') {
        log(`connection.${action ? 'secret_replaced' : old ? 'updated' : 'created'}`, key);
      }
      return route.fulfill({ json: rows.get(key) });
    }
    return route.fulfill({
      json: id === undefined ? { [kind!]: [...rows.values()] } : rows.get(id),
    });
  });
  await expect(page.locator('[data-source]').first()).toBeVisible();
  return { errors, stored, sent };
}

test.describe('Datenquellen ohne Framework', () => {
  test('Verbindung per Tastatur: Zugangsdaten gehen zweimal an die API und stehen sonst nirgends', async ({
    page,
  }) => {
    const logged: string[] = [];
    page.on('console', (m) => logged.push(m.text()));
    const secrets = ['erstes-geheimnis', 'zweites-geheimnis', 'drittes-geheimnis'];
    /** Baum samt Shadow DOM, Feldwerte, Speicher, Verlauf, Ereignisse und Konsole. */
    const expectNoTrace = async () => {
      const trace = await page.evaluate((selector) => {
        const root = document.querySelector(selector)!.shadowRoot!;
        return [
          document.documentElement.outerHTML,
          root.innerHTML,
          ...Array.from(root.querySelectorAll('input, textarea'), (i: any) => i.value),
          JSON.stringify({ ...localStorage }),
          JSON.stringify({ ...sessionStorage }),
          JSON.stringify(history.state),
          location.href,
          JSON.stringify((window as any).events),
        ].join('\n');
      }, MANAGER);
      for (const secret of secrets) {
        expect(trace + logged.join('\n')).not.toContain(secret);
      }
    };

    const { errors, sent } = await serve(page);
    await page.getByRole('button', { name: '+ Verbindung' }).click();
    await expect(page.getByRole('heading', { name: 'Neue Verbindung' })).toBeFocused();
    const id = page.getByRole('textbox', { name: 'ID' });
    await id.fill('Kurs!');
    await page.keyboard.press('Enter');
    await expect(id).toBeFocused();
    await expect(id).toHaveAccessibleDescription(/^Die ID besteht aus/);
    await id.fill('kurs-api');
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Kurse');
    await page.getByRole('textbox', { name: 'Basis-URL' }).fill('https://kurse.example.org');
    await page.getByRole('combobox', { name: 'Anmeldung' }).selectOption('bearer');
    const token = page.getByLabel('Token', { exact: true }).and(page.locator('input'));
    await expect(token).toHaveAttribute('type', 'password');
    await expect(token).toHaveAttribute('autocomplete', 'new-password');
    await token.fill(secrets[0]!);
    await page.keyboard.press('Enter');
    await expect(page.getByText('Gespeichert: kurs-api.')).toBeVisible();
    await expect(page.getByText('Hinterlegt', { exact: true })).toBeVisible();
    await expectNoTrace();

    await page.getByRole('button', { name: 'Ersetzen' }).click();
    await expect(token).toBeFocused();
    await token.fill(secrets[1]!);
    await page.keyboard.press('Enter');
    await expect(page.getByText('Zugangsdaten ersetzt.', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ersetzen' })).toBeFocused();
    await expect(token).toHaveCount(0);
    await expectNoTrace();

    // Abgebrochen: nichts gesendet, nichts übrig.
    await page.getByRole('button', { name: 'Ersetzen' }).click();
    await token.fill(secrets[2]!);
    await page.getByRole('button', { name: 'Abbrechen' }).click();
    await expect(token).toHaveCount(0);
    await expectNoTrace();

    await page.getByText('Protokoll', { exact: true }).click();
    await expect(page.locator('[data-audit]')).toContainText('Zugangsdaten ersetzt von Anna');
    await page.getByRole('button', { name: 'Verbindung testen' }).click();
    await expect(page.locator('[data-test-result]')).toHaveText('Keine Antwort · 9 ms');

    await page.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.getByText('Gelöscht: kurs-api.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Datenquellen' })).toBeFocused();

    expect(
      sent
        .filter((r) => secrets.some((s) => (r.path + r.body).includes(s)))
        .map((r) => `${r.method} ${r.path}`),
    ).toEqual([
      'POST /api/data-sources/connections',
      'PUT /api/data-sources/connections/kurs-api/secret',
    ]);
    expect(await page.evaluate('window.events')).toEqual([
      { area: 'connections', sourceId: null },
      { area: 'connections', sourceId: 'kurs-api' },
      { area: 'connections', sourceId: null },
    ]);
    expect(errors).toEqual([]);
  });

  test('von der Verwendung zum Endpunkt: Zeilen ändern und speichern', async ({ page }) => {
    const { errors, stored } = await serve(page, 'source-id="antrag-api"');
    await expect(page.locator('[data-delete]')).toHaveAccessibleDescription(
      'Löschen gesperrt: wird noch verwendet.',
    );
    await page.locator('[data-usage]').getByRole('button', { name: 'kontakt' }).click();
    await expect(page.getByRole('heading', { name: 'Endpunkt kontakt' })).toBeFocused();
    await expect(page.getByRole('combobox', { name: 'Verbindung' })).toHaveValue('antrag-api');
    await expect(page.getByRole('combobox', { name: 'Methode' })).toHaveValue('POST');
    await page.locator('.remove').first().click();
    await expect(page.locator('#response-add')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#response-1-name')).toBeFocused();
    await page.keyboard.type('status');
    await page.getByRole('button', { name: 'Speichern' }).click();
    const path = page.locator('#response-1-path');
    await expect(path).toBeFocused();
    await path.fill('data.status');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: kontakt.')).toBeVisible();
    expect(stored['endpoints']!.get('kontakt')).toMatchObject({
      responseFields: [
        { name: 'kontakt', path: 'data.kontakt' },
        { name: 'status', path: 'data.status' },
      ],
    });
    expect(errors).toEqual([]);
  });

  test('Datenmodell und Trigger per Tastatur', async ({ page }) => {
    const { errors, stored } = await serve(page, 'area="models" source-id="antrag"');
    await page.getByRole('textbox', { name: 'ID für das Beispiel' }).fill('A-1');
    await page.keyboard.press('Enter');
    const status = page.getByRole('button', { name: 'status: "offen"' });
    await status.focus();
    await page.keyboard.press('Enter');
    await expect(status).toBeDisabled();
    await expect(status).toBeFocused();
    const row = page.getByRole('group', { name: 'status' });
    await expect(row.getByRole('textbox', { name: 'Pfad' })).toHaveValue('data.status');
    // Der Text entsteht Zeichen für Zeichen: «id2» ist zwischendurch «id».
    await page.getByRole('button', { name: '+ Feld' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#field-3-name')).toBeFocused();
    await page.keyboard.type('id2');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag.')).toBeVisible();
    expect(stored['models']!.get('antrag')).toMatchObject({
      idField: 'id',
      fields: [{ name: 'id' }, {}, { name: 'status', path: 'data.status' }, { name: 'id2' }],
    });

    await page.getByRole('button', { name: 'Trigger', exact: true }).click();
    await expect(page.locator('[data-tree]')).toHaveCount(0);
    await page.locator('[data-source="offene"]').click();
    await expect(page.getByRole('heading', { name: 'Trigger offene' })).toBeFocused();
    await page.getByRole('button', { name: 'Speichern' }).click();
    const notiz = page.getByRole('combobox', { name: 'Feld für notiz' });
    await expect(notiz).toBeFocused();
    await expect(notiz).toHaveAccessibleDescription(/Die Pflichtangabe braucht ein Feld/);
    await notiz.selectOption('status');
    await page.getByRole('spinbutton', { name: 'Prüfen alle' }).fill('2');
    await page.getByRole('combobox', { name: 'Einheit' }).selectOption('h');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: offene.')).toBeVisible();
    expect(stored['triggers']!.get('offene')).toMatchObject({
      intervalMinutes: 120,
      conditions: [{ field: LONG_ID, operator: '>', value: 1000 }],
      inputs: { [LONG]: 'id', notiz: 'status' },
    });
    expect(errors).toEqual([]);
  });

  test('Turbo: neu geladen, Eingaben weg, offene Anfragen enden, offene Änderungen fragen nach', async ({
    page,
  }) => {
    const { errors } = await serve(page, 'source-id="antrag-api"');
    const name = page.getByRole('textbox', { name: 'Name', exact: true });
    await page.getByRole('button', { name: 'Ersetzen' }).click();
    await page.locator('#connection-secret').fill('geheim-im-cache');
    await name.fill('Offen');
    const visit = () =>
      page.evaluate(
        () =>
          !document.dispatchEvent(
            new CustomEvent('turbo:before-visit', { cancelable: true, detail: { url: '/weg' } }),
          ),
      );
    expect(await visit()).toBe(true);
    await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
    await expect(name).toHaveValue('Offen');

    // Auch das alte, ausgehängte Element behält keine Zugangsdaten.
    await page.evaluate((s) => void ((window as any).old = document.querySelector(s)), MANAGER);
    await turboRestore(page);
    await expect(name).toHaveValue('Name antrag-api');
    expect(await page.evaluate(() => (window as any).old.shadowRoot.innerHTML)).toContain(
      'data-replace',
    );
    expect(
      await page.evaluate(() =>
        Array.from((window as any).old.shadowRoot.querySelectorAll('input'), (i: any) => i.value),
      ),
    ).not.toContain('geheim-im-cache');
    expect(await visit()).toBe(false);

    const refresh = () =>
      page.locator(MANAGER).evaluate((e: any) => {
        void e.refresh();
      });
    for (const url of ['**/capabilities', '**/connections', '**/antrag-api/usage', '**/audit?*']) {
      await expectAbortOnTurbo(page, url, refresh);
      await expect(name).toHaveValue('Name antrag-api');
    }
    await expectAbortOnTurbo(page, '**/connections/c-1', () =>
      page.locator('[data-source="c-1"]').click(),
    );
    const open = (area: string, id: string) =>
      page.locator(MANAGER).evaluate(
        (e: any, [a, i]) => {
          e.area = a;
          e.sourceId = i;
        },
        [area, id],
      );
    await open('models', 'antrag');
    await expectAbortOnTurbo(page, '**/models/sample', async () => {
      await page.locator('#sample-id').fill('A-1');
      await page.keyboard.press('Enter');
    });
    await expect(page.locator('#model-name')).toHaveValue('antrag');
    await expectAbortOnTurbo(page, '**/workflows/pruefung/versions/3', () =>
      open('triggers', 'offene'),
    );
    await expect(page.locator('#input-0')).toHaveValue('id');
    expect(errors).toEqual([]);
  });

  for (const width of [320, 768, 1280]) {
    for (const theme of ['hell', 'dunkel'] as const) {
      test(`${width} px, ${theme}: nichts ragt hinaus, axe ohne Befund`, async ({ page }) => {
        await page.setViewportSize({ width, height: 640 });
        await serve(page, `source-id="${LONG_ID}"`, theme);
        const x = async (selector: string) => (await page.locator(selector).boundingBox())!.x;
        const beside = width === 1280;
        /** Der Eintrag mit den langen Wörtern; offene Änderungen fallen weg. */
        const open = async (area: string) => {
          await page.locator(`[data-area=${area}]`).click();
          await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen' }).click();
          await page.locator(`[data-source="${LONG_ID}"]`).click();
        };

        await page.locator('[data-audit] summary').click();
        await expect(page.locator('[data-audit]')).toContainText(LONG);
        await page.locator('[data-test]').click();
        await expect(page.locator('[data-test-result]')).toBeVisible();
        await expectFits(page, MANAGER);
        expect((await x('form')) > (await x('[data-new]')) + 50).toBe(beside);
        expect((await x('#connection-name')) > (await x('#connection-id')) + 50).toBe(beside);
        expect(await violations(page)).toEqual([]);

        // Fehler am Feld und offenes Ersetzen.
        await page.locator('[data-replace]').click();
        await page.locator('[data-replace-apply]').click();
        await expect(page.locator('#connection-secret')).toBeFocused();
        await expect(page.getByRole('alert')).toBeVisible();
        expect(await violations(page)).toEqual([]);
        expect(await misfits(page, MANAGER)).toEqual([]);

        await page.locator('[data-source="c-1"]').click();
        await page.locator('[data-delete]').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        expect(await violations(page)).toEqual([]);
        expect(await misfits(page, MANAGER)).toEqual([]);
        await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();

        await page.getByRole('button', { name: 'Endpunkte' }).click();
        await page.locator(`[data-source="${LONG_ID}"]`).click();
        await expect(page.locator('#response-1-name')).toBeVisible();
        expect((await x('#response-0-path')) > (await x('#response-0-name')) + 50).toBe(beside);
        await page.locator('#response-1-path').fill('kein pfad');
        await page.getByRole('button', { name: 'Speichern' }).click();
        await expect(page.locator('#response-1-path')).toBeFocused();
        expect(await violations(page)).toEqual([]);
        await expectFits(page, MANAGER);
        await open('models');
        await page.locator('#sample-id').fill('1');
        await page.locator('[data-sample-fetch]').click();
        await expect(page.locator('[data-tree]')).toBeVisible();
        expect((await x('#field-1-path')) > (await x('#field-1-name')) + 50).toBe(beside);
        await page.locator('#field-0-path').fill('kein pfad');
        await page.locator('#op-update-path').fill('/ohne');
        await page.locator('[data-save]').click();
        await expect(page.locator('#op-update-path')).toBeFocused();
        expect(await violations(page)).toEqual([]);
        await expectFits(page, MANAGER);

        await open('triggers');
        await expect(page.locator('#input-1')).toBeVisible();
        expect((await x('#condition-0-value')) > (await x('#condition-0-field')) + 50).toBe(beside);
        await page.locator('[data-save]').click();
        await expect(page.locator('#input-1')).toBeFocused();
        expect(await violations(page)).toEqual([]);
        await expectFits(page, MANAGER);
      });
    }
  }
});
