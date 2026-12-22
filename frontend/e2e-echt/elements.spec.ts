import { AxeBuilder } from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Web Components gegen das echte Backend (#45), auf einer Seite ohne Framework. Bundles und Seite
 * liefert der Test, die API kommt über denselben Ursprung wie bei der Demo.
 */
const read = (path: string): string => readFileSync(join(__dirname, '..', path), 'utf8');
const TOKENS = read('projects/workflow-client/src/lib/styles/tokens.css');

type Theme = 'hell' | 'dunkel';

async function open(page: Page, body: string, theme: Theme = 'hell'): Promise<void> {
  await page.route(/\/wf-[a-z]+\.js$/, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: read(`dist/workflow-elements${new URL(route.request().url()).pathname}`),
    }),
  );
  await page.route('**/host', (route) =>
    route.fulfill({
      contentType: 'text/html',
      headers: {
        'Content-Security-Policy':
          "default-src 'none'; script-src 'self'; style-src 'nonce-t'; connect-src 'self'; img-src 'self'",
      },
      body: `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Host</title>
        <meta name="viewport" content="width=device-width">
        <style nonce="t">${TOKENS}
          body { margin: 0; padding: 8px; background: var(--wfb-bg); color: var(--wfb-text); }</style>
        <script type="module" src="/wf-templates.js"></script>
        <script type="module" src="/wf-editor.js"></script>
        <script type="module" src="/wf-admin.js"></script></head>
        <body class="wf" data-theme="${theme}">
        <main><h1>Host</h1>${body}</main></body></html>`,
    }),
  );
  await page.goto('/host');
}

/** Keine Verstösse gegen WCAG 2.1 A und AA. */
async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

async function expectFits(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
}

const TEMPLATES = '<wf-templates api-base="/api"></wf-templates>';

test.describe('<wf-templates> gegen das echte Backend', () => {
  test('anlegen, vergebene ID, veralteter Stand, löschen', async ({ page }) => {
    const url = '/api/templates/el-neu';
    const stored = async () =>
      ((await (await page.request.get(url)).json()) as { name: string }).name;
    const foreign = async (name: string) =>
      expect((await page.request.post(url, { data: { name, type: 'email' } })).ok()).toBe(true);
    const name = page.getByRole('textbox', { name: 'Name', exact: true });
    const save = page.getByRole('button', { name: 'Speichern', exact: true });
    const stale = page.getByRole('dialog', { name: 'Vorlage inzwischen geändert' });

    await open(page, TEMPLATES);
    await expect(page.getByRole('button', { name: /antrag-ok|Antrag/ }).first()).toBeVisible();
    await page.getByRole('button', { name: '+ Vorlage' }).click();
    await page.getByRole('textbox', { name: /^ID/ }).fill('antrag-ok');
    await name.fill('Meine');
    await save.click();
    await expect(page.getByText('Diese ID gibt es schon.')).toBeVisible();
    await page.getByRole('textbox', { name: /^ID/ }).fill('el-neu');
    await save.click();
    await expect(page.getByText('Gespeichert: el-neu.')).toBeVisible();

    await foreign('Fremd');
    await name.fill('Meine 2');
    await save.click();
    await stale.getByRole('button', { name: 'Abbrechen' }).click();
    expect(await stored()).toBe('Fremd');
    await expect(name).toHaveValue('Meine 2');
    await save.click();
    await stale.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(page.getByText('Gespeichert: el-neu.')).toBeVisible();
    expect(await stored()).toBe('Meine 2');

    await page.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect.poll(async () => (await page.request.get(url)).status()).toBe(404);
  });
});

test.describe('<wf-editor> gegen das echte Backend', () => {
  const steps = { start: { type: 'interactive', ui: { title: 'Start' }, transitions: [] } };
  const post = (page: Page, id: string, name: string) =>
    page.request.post(`/api/workflows/${id}`, {
      data: { definition: { id, startStep: 'start', steps }, name, status: 'draft' },
    });

  test('Freigabe anlegen, vergebene ID, veralteter Stand', async ({ page }) => {
    const get = async () =>
      (await (await page.request.get('/api/workflows/el-ablauf')).json()) as {
        definition: { name: string; steps: Record<string, object> };
      };
    await open(page, '<wf-editor api-base="/api"></wf-editor>');
    await page.getByRole('textbox', { name: 'Workflow-ID' }).fill('antrag-pruefung');
    await page.getByRole('button', { name: /^Interaktiv Hält/ }).click();
    await page.getByRole('button', { name: /^Freigabe Wartet/ }).click();
    await page.getByRole('textbox', { name: 'Rolle' }).fill('leitung');
    await page.getByRole('spinbutton', { name: /^Frist/ }).fill('5');
    await page.getByRole('combobox', { name: /^Status/ }).selectOption('draft');
    const save = page.getByRole('button', { name: 'Speichern', exact: true });
    await save.click();
    await expect(page.getByText('Die ID «antrag-pruefung» ist schon vergeben.')).toBeVisible();
    await page.getByRole('textbox', { name: 'Workflow-ID' }).fill('x'.repeat(65));
    await save.click();
    await expect(page.getByText('Workflow-ID: Höchstens 64 Zeichen.')).toBeVisible();
    await page.getByRole('textbox', { name: 'Workflow-ID' }).fill('el-ablauf');
    await save.click();
    await expect(page.getByText('Gespeichert: el-ablauf v1 (entwurf).')).toBeVisible();
    expect(Object.values((await get()).definition.steps)).toContainEqual(
      expect.objectContaining({ type: 'approval', role: 'leitung', dueDays: 5 }),
    );

    expect((await post(page, 'el-ablauf', 'Fremd')).ok()).toBe(true);
    await page.getByRole('textbox', { name: 'Anzeigename' }).fill('Meine');
    await save.click();
    const stale = page.getByRole('dialog', { name: 'Workflow inzwischen geändert' });
    await stale.getByRole('button', { name: 'Abbrechen' }).click();
    expect((await get()).definition.name).toBe('Fremd');
    await expect(page.getByText('Ungespeicherte Änderungen')).toBeVisible();
    await save.click();
    await stale.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(page.getByText('Gespeichert: el-ablauf v1 (entwurf).')).toBeVisible();
    expect((await get()).definition.name).toBe('Meine');
  });

  test('jeder Schritt aus dem Seed übersteht das Speichern unverändert', async ({ page }) => {
    const get = async () =>
      (await (await page.request.get('/api/workflows/antrag-pruefung')).json()) as {
        definition: { name: string; steps: object };
      };
    const before = (await get()).definition;
    await open(page, '<wf-editor api-base="/api" definition-id="antrag-pruefung"></wf-editor>');
    for (const name of Object.keys(before.steps)) {
      await page
        .locator(`[data-step="${name}"]`)
        .getByRole('button', { name, exact: true })
        .click();
      await expect(page.getByRole('textbox', { name: 'Schrittname' })).toHaveValue(name);
    }
    await expect(page.getByText('Ungespeicherte Änderungen')).toHaveCount(0);
    await page.getByRole('textbox', { name: 'Anzeigename' }).fill('Rundlauf');
    await page.getByRole('combobox', { name: /^Status/ }).selectOption('draft');
    await page.getByRole('button', { name: 'Speichern', exact: true }).click();
    await expect(page.getByText(/^Gespeichert: antrag-pruefung/)).toBeVisible();
    expect((await get()).definition).toEqual({ ...before, name: 'Rundlauf' });
  });
});

test.describe('<wf-instances> gegen das echte Backend', () => {
  test('filtern, Verlauf ansehen, abbrechen, veralteter Stand', async ({ page }) => {
    // Eigener Ablauf: Den aus dem Seed setzen andere Tests auf «Entwurf».
    const steps = {
      warten: { type: 'interactive', transitions: [{ to: 'ende', event: 'weiter' }] },
      ende: { type: 'automatic', transitions: [] },
    };
    const saved = await page.request.post('/api/workflows/el-durchlauf', {
      data: {
        definition: { id: 'el-durchlauf', startStep: 'warten', steps },
        name: 'Test',
        status: 'active',
      },
    });
    expect(saved.ok()).toBe(true);
    const start = async (subject: string) => {
      const answer = await page.request.post('/api/workflows/el-durchlauf/instances', {
        data: { context: {}, subjectType: 'antrag', subjectId: subject },
      });
      expect(answer.ok()).toBe(true);
      return ((await answer.json()) as { id: string }).id;
    };
    const status = async (id: string) =>
      ((await (await page.request.get(`/api/instances/${id}`)).json()) as { status: string })
        .status;
    const ids = [await start('E-1'), await start('E-2')];

    await open(page, '<wf-instances api-base="/api" instance-url="/i/{id}"></wf-instances>');
    const row = (id: string) => page.locator(`[data-instance="${id}"]`);
    await expect(row(ids[0])).toBeVisible();
    await page.getByRole('button', { name: 'Fehlgeschlagen' }).click();
    await expect(row(ids[0])).toHaveCount(0);
    await page.getByRole('button', { name: 'Wartet auf eine Rückmeldung' }).click();
    await expect(row(ids[0]).getByRole('link', { name: /^Bearbeiten/ })).toHaveAttribute(
      'href',
      `/i/${ids[0]}`,
    );

    const cancel = async (id: string) => {
      await row(id).locator('[data-history]').click();
      await expect(page.locator('.history li').first()).toContainText('Gestartet');
      await page.getByRole('button', { name: 'Durchlauf abbrechen' }).click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Abbrechen', exact: true })
        .click();
    };
    await cancel(ids[0]);
    await expect(page.getByText('Durchlauf abgebrochen.')).toBeVisible();
    await expect(row(ids[0])).toHaveCount(0);
    expect(await status(ids[0])).toBe('cancelled');

    // Inzwischen anderswo abgebrochen: Der Server weist ab, die Liste zeigt den neuen Stand.
    await page.request.post(`/api/instances/${ids[1]}/cancel`);
    await cancel(ids[1]);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(row(ids[1])).toHaveCount(0);
  });
});

test.describe('<wf-publication-manager> gegen das echte Backend', () => {
  test('anlegen, Regeln des Servers, vergebener Name, ändern, löschen', async ({ page }) => {
    const saved = await page.request.post('/api/workflows/el-oeffentlich', {
      data: {
        definition: {
          id: 'el-oeffentlich',
          startStep: 'warten',
          inputs: [
            { name: 'team', label: 'Team', required: true },
            { name: 'saison', label: 'Saison', required: true },
          ],
          steps: {
            warten: { type: 'interactive', transitions: [{ to: 'ende', event: 'weiter' }] },
            ende: { type: 'automatic', transitions: [] },
          },
        },
        name: 'Öffentlich',
        status: 'active',
      },
    });
    expect(saved.ok()).toBe(true);
    const get = () => page.request.get('/api/publications/el-anmeldung');

    await open(page, '<wf-publication-manager api-base="/api"></wf-publication-manager>');
    const create = async () => {
      await page.getByRole('button', { name: '+ Veröffentlichung' }).click();
      await page.getByRole('textbox', { name: 'Name' }).fill('el-anmeldung');
      await page.getByRole('combobox', { name: 'Workflow' }).selectOption('el-oeffentlich');
      await page
        .getByRole('group', { name: 'Team' })
        .getByRole('checkbox', { name: 'Aus Adresse erlaubt' })
        .check();
      await page
        .getByRole('group', { name: 'Saison' })
        .getByRole('textbox', { name: 'Fester Wert' })
        .fill('2026/27');
    };
    const save = page.getByRole('button', { name: 'Speichern' });
    await create();
    // Diese Regel kennt nur der Server; seine Meldung steht am Feld.
    const title = page.getByRole('textbox', { name: 'Titel' });
    await title.evaluate((el: HTMLInputElement) => el.removeAttribute('maxlength'));
    await title.fill('x'.repeat(300));
    await save.click();
    await expect(title).toHaveAttribute('aria-invalid', 'true');
    await expect(title).toBeFocused();
    await title.fill('<b>Anmeldung</b>');
    await save.click();
    await expect(page.getByText('Gespeichert: el-anmeldung.')).toBeVisible();
    expect(await (await get()).json()).toMatchObject({
      title: '<b>Anmeldung</b>',
      active: false,
      validUntil: null,
      fixedInputs: { saison: '2026/27' },
      urlInputs: ['team'],
    });

    await create();
    await save.click();
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveAccessibleDescription(
      /Diesen Namen gibt es schon/,
    );

    await open(
      page,
      '<wf-publication-manager api-base="/api" publication="el-anmeldung"></wf-publication-manager>',
    );
    await expect(title).toHaveValue('<b>Anmeldung</b>');
    await page.getByLabel('Gültig bis').fill('2030-07-31');
    await page.getByRole('switch', { name: 'Aktiv' }).check();
    await save.click();
    await expect(page.getByText('Gespeichert: el-anmeldung.')).toBeVisible();
    expect(await (await get()).json()).toMatchObject({ active: true, validUntil: '2030-07-31' });

    await page.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.getByText('Gelöscht: el-anmeldung.')).toBeVisible();
    expect((await get()).status()).toBe(404);
  });
});

test.describe('<wf-source-manager> gegen das echte Backend', () => {
  test('Verbindung und Endpunkt: der Server nennt Zugangsdaten nie, auch nicht im Protokoll', async ({
    page,
  }) => {
    // Eine Adresse statt eines Namens: Der Server löst Namen auf, das geht nicht überall.
    const PUBLIC = 'https://93.184.215.14';
    const secrets = ['el-geheimnis-eins', 'el-geheimnis-zwei'];
    const answers: string[] = [];
    const sent: string[] = [];
    const reads: Promise<void>[] = [];
    page.on('response', (response) => {
      const request = response.request();
      if (!request.url().includes('/api/')) {
        return;
      }
      reads.push(
        response.text().then(
          (text) => void answers.push(JSON.stringify(response.headers()) + text),
          () => undefined, // Vom Browser verworfen, z. B. 204.
        ),
      );
      if (secrets.some((s) => (request.url() + (request.postData() ?? '')).includes(s))) {
        sent.push(`${request.method()} ${new URL(request.url()).pathname}`);
      }
    });
    const get = (path: string) => page.request.get(`/api/data-sources/${path}`);
    const save = page.getByRole('button', { name: 'Speichern' });
    const id = page.getByRole('textbox', { name: 'ID' });
    const url = page.getByRole('textbox', { name: 'Basis-URL' });
    const token = page.locator('#connection-secret');

    await open(page, '<wf-source-manager api-base="/api"></wf-source-manager>');
    await page.getByRole('button', { name: '+ Verbindung' }).click();
    await id.fill('el-kurse');
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Kurse');
    await url.fill('https://127.0.0.1');
    await page.getByRole('combobox', { name: 'Anmeldung' }).selectOption('bearer');
    await token.fill(secrets[0]!);
    await save.click();
    // Diese Regel kennt nur der Server; seine Meldung steht am Feld.
    await expect(url).toHaveAttribute('aria-invalid', 'true');
    await expect(url).toBeFocused();
    await url.fill(PUBLIC);
    await save.click();
    await expect(page.getByText('Gespeichert: el-kurse.')).toBeVisible();
    await expect(page.locator('[data-stored]')).toHaveText('Hinterlegt');

    await page.getByRole('button', { name: 'Ersetzen' }).click();
    await token.fill(secrets[1]!);
    await page.getByRole('button', { name: 'Übernehmen' }).click();
    await expect(page.getByText('Zugangsdaten ersetzt.', { exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Kurse neu');
    await save.click();
    await expect(page.getByText('Gespeichert: el-kurse.')).toBeVisible();
    const log = page.locator('[data-audit]');
    await log.locator('summary').click();
    await expect(log.locator('li')).toHaveCount(3);
    await expect(log).toContainText('Zugangsdaten ersetzt von');
    expect(await (await get('connections/el-kurse')).json()).toMatchObject({
      name: 'Kurse neu',
      secretStored: true, // Ändern lässt das Hinterlegte stehen.
    });

    // Ein Endpunkt darauf sperrt das Löschen der Verbindung.
    await page.getByRole('button', { name: 'Endpunkte' }).click();
    await page.getByRole('button', { name: '+ Neuer Endpunkt' }).click();
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('el-liste');
    await page.getByRole('textbox', { name: 'Bezeichnung' }).fill('Liste');
    await page.getByRole('combobox', { name: 'Verbindung' }).selectOption('el-kurse');
    await page.getByRole('textbox', { name: 'Pfad', exact: true }).fill('/kurse');
    await save.click();
    await expect(page.getByText('Gespeichert: el-liste.')).toBeVisible();
    await page.getByRole('button', { name: 'Verbindungen' }).click();
    await page.locator('[data-source="el-kurse"]').click();
    await expect(page.locator('[data-delete]')).toHaveAttribute('aria-disabled', 'true');
    await page.locator('[data-usage]').getByRole('button', { name: 'el-liste' }).click();
    const remove = async () => {
      await page.getByRole('button', { name: 'Löschen' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    };
    await remove();
    await expect(page.getByText('Gelöscht: el-liste.')).toBeVisible();

    // Vergebene ID.
    await page.getByRole('button', { name: 'Verbindungen' }).click();
    await page.getByRole('button', { name: '+ Verbindung' }).click();
    await id.fill('el-kurse');
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Doppelt');
    await url.fill(PUBLIC);
    await save.click();
    await expect(id).toHaveAccessibleDescription(/Diese ID gibt es schon/);

    await open(
      page,
      '<wf-source-manager api-base="/api" source-id="el-kurse"></wf-source-manager>',
    );
    await remove();
    await expect(page.getByText('Gelöscht: el-kurse.')).toBeVisible();
    expect((await get('connections/el-kurse')).status()).toBe(404);

    answers.push(await (await get('audit?limit=100')).text());
    await Promise.all(reads);
    expect(answers.length).toBeGreaterThan(20);
    for (const secret of secrets) {
      expect(answers.join('\n')).not.toContain(secret);
    }
    expect(sent).toEqual([
      'POST /api/data-sources/connections', // vom Server abgewiesen
      'POST /api/data-sources/connections',
      'PUT /api/data-sources/connections/el-kurse/secret',
    ]);
  });
});

for (const theme of ['hell', 'dunkel'] as const) {
  for (const width of [320, 1280]) {
    test(`axe: Vorlagen, Instanzen und Editor ${theme}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await open(
        page,
        '<wf-templates api-base="/api" template-id="antrag-ok"></wf-templates>',
        theme,
      );
      await expect(page.getByRole('textbox', { name: 'Inhalt' })).toBeVisible();
      await expectAccessible(page);
      await expectFits(page);
      await page.getByRole('button', { name: 'Löschen' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectAccessible(page);

      await open(page, '<wf-instances api-base="/api"></wf-instances>', theme);
      await page.locator('[data-history]').first().click();
      await expect(page.locator('.history li').first()).toBeVisible();
      await expectAccessible(page);
      await expectFits(page);

      await open(
        page,
        '<wf-editor api-base="/api" definition-id="antrag-pruefung"></wf-editor>',
        theme,
      );
      await expect(page.locator('body')).toHaveCSS(
        'color-scheme',
        theme === 'dunkel' ? 'dark' : 'light',
      );
      const steps = page.locator('[data-step]');
      await expect(steps.first()).toBeVisible();
      for (let i = 0; i < (await steps.count()); i++) {
        await steps.nth(i).getByRole('button').first().click();
        await expect(steps.nth(i).locator('[aria-current]')).toBeVisible();
        await expectAccessible(page);
        await expectFits(page);
      }
    });
  }
}
