import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';
import { expectAbortOnTurbo, turboRestore } from './turbo';

/**
 * Übersicht und Vorlagen auf einer Seite ohne Framework (#45), wie `elements.spec.ts`: fertige
 * Bundles, strenge Content-Security-Policy, API und Seite liefert der Test selbst.
 */
const HOST = 'http://localhost:4998';
const bundle = (name: string): string =>
  readFileSync(join(__dirname, '../dist/workflow-elements', name), 'utf8');
const BUNDLES: Record<string, string> = {
  '/wf-elements.js': bundle('wf-elements.js'),
  '/wf-templates.js': bundle('wf-templates.js'),
  // Eingestellt wird nur über den einen Einstieg; es gilt für beide.
  '/app.js': `
    import { configureWorkflowElements } from '/wf-elements.js';
    import '/wf-templates.js';
    configureWorkflowElements({ apiBase: '/api', headers: () => ({ 'X-CSRF-TOKEN': 'geheim' }) });
    window.events = [];
    document.addEventListener('wf-template-change', (e) => window.events.push(e.detail));`,
};
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'nonce-test'; connect-src 'self'; img-src 'self'";

const html = (body: string): string => `<!doctype html><html lang="de"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Host</title>
  <style nonce="test">body { margin: 0; padding: 8px; }</style>
  <script type="module" src="/app.js"></script></head><body><main><h1>Host</h1>${body}</main></body></html>`;

const structure = {
  startStep: 'a',
  steps: [
    { name: 'a', kind: 'interactive', transitions: [{ to: 'b', conditional: false, event: 'x' }] },
    { name: 'b', kind: 'automatic', transitions: [] },
  ],
};

interface Stored {
  id: string;
  name: string;
  type: string;
  subject: string;
  body: string;
}

async function serve(
  page: Page,
  body: string,
  policy = CSP,
): Promise<{ errors: string[]; templates: Map<string, Stored>; deleted: string[] }> {
  const errors: string[] = [];
  const deleted: string[] = [];
  const templates = new Map<string, Stored>([
    [
      'antrag-ok',
      {
        id: 'antrag-ok',
        name: 'Antrag geprüft',
        type: 'email',
        subject: 'Hallo {{name}}',
        body:
          '<h2 style="text-align: center">Guten Tag {{name}}</h2><p>Ihr Antrag.</p>' +
          '<table style="width:100%"><tbody><tr><td style="border:3px solid #d4d4d9"><p>Zelle</p></td></tr></tbody></table>',
      },
    ],
  ]);
  page.on('console', (m) => {
    // 409 meldet der Browser selbst; hier ist nur die ID vergeben. Blockierte Skripte im Rahmen der
    // Vorschau stammen vom Trace von Playwright, der in der CI läuft.
    if (m.type() === 'error' && !/409|Blocked script execution in 'about:srcdoc'/.test(m.text())) {
      errors.push(m.text());
    }
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(`${HOST}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    if (BUNDLES[path] !== undefined) {
      return route.fulfill({ contentType: 'text/javascript', body: BUNDLES[path] });
    }
    if (!path.startsWith('/api/')) {
      return route.fulfill({
        contentType: 'text/html',
        headers: policy === '' ? {} : { 'Content-Security-Policy': policy },
        body: path === '/' ? html(body) : html(`<p>${path}</p>`),
      });
    }
    expect(request.headers()['x-csrf-token']).toBe('geheim');
    if (path === '/api/workflows') {
      const base = {
        version: 3,
        status: 'active',
        updatedAt: '2026-01-02T08:00:00+00:00',
        runningInstances: 1,
        totalInstances: 4,
        olderVersions: 1 - deleted.length,
        structure,
      };
      return route.fulfill({
        json: {
          definitions: [
            { ...base, id: 'antrag', name: 'Antrag prüfen' },
            {
              ...base,
              id: 'einsehrlangername-'.repeat(5),
              name: 'Donaudampfschifffahrtsgesellschaftskapitän'.repeat(3),
              status: 'draft',
              olderVersions: 0,
            },
          ],
        },
      });
    }
    if (path === '/api/workflows/antrag/versions') {
      const v = {
        name: 'Antrag',
        status: 'active',
        createdAt: '2026-01-01T08:00:00+00:00',
        updatedAt: '2026-01-01T08:00:00+00:00',
        runningInstances: 0,
        totalInstances: 0,
        deletable: true,
        deleteBlockedBy: null,
      };
      const latest = { ...v, version: 3, deletable: false, deleteBlockedBy: 'latest' };
      return route.fulfill({
        json: {
          id: 'antrag',
          versions: deleted.length ? [latest] : [latest, { ...v, version: 2 }],
        },
      });
    }
    if (path === '/api/workflows/antrag/versions/2' && method === 'DELETE') {
      deleted.push(path);
      return route.fulfill({ status: 204 });
    }
    if (path === '/api/workflows/antrag/versions/3') {
      return route.fulfill({
        json: {
          id: 'antrag',
          version: 3,
          definition: {
            name: 'Antrag',
            startStep: 'a',
            inputs: [{ name: 'name', label: 'Name', beispiel: '<b>Anna</b>' }],
            steps: [{ name: 'a', type: 'automatic', transitions: [] }],
          },
        },
      });
    }
    if (path === '/api/templates') {
      return route.fulfill({ json: { templates: [...templates.values()] } });
    }
    const id = decodeURIComponent(path.split('/')[3] ?? '');
    if (path.endsWith('/usage')) {
      return route.fulfill({
        json: {
          templateId: id,
          usage: id === 'antrag-ok' ? [{ definitionId: 'antrag', version: 3, step: 'mail' }] : [],
        },
      });
    }
    if (method === 'POST') {
      const { create, ...sent } = request.postDataJSON() as Omit<Stored, 'id'> & {
        create?: boolean;
      };
      if (create && templates.has(id)) {
        return route.fulfill({
          status: 409,
          json: { error: { code: 'exists', message: 'Gibt es.' } },
        });
      }
      templates.set(id, { id, ...sent });
    } else if (method === 'DELETE') {
      templates.delete(id);
      return route.fulfill({ status: 204 });
    }
    const found = templates.get(id);
    return found
      ? route.fulfill({ json: found })
      : route.fulfill({ status: 404, json: { error: { code: 'not_found', message: '' } } });
  });
  await page.goto(`${HOST}/`);
  return { errors, templates, deleted };
}

async function expectFits(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  const targets = [
    ...(await page.getByRole('button').all()),
    ...(await page.getByRole('link').all()),
    ...(await page.getByRole('combobox').all()),
  ];
  expect(targets.length).toBeGreaterThan(2);
  for (const target of targets) {
    const box = (await target.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
}

const OVERVIEW =
  '<wf-overview editor-url="/w/{id}" version-url="/w/{id}/v/{version}" new-url="/w/neu"></wf-overview>';
const TEMPLATES = '<wf-templates editor-url="/w/{id}"></wf-templates>';

test.describe('Übersicht ohne Framework', () => {
  test('suchen, ältere Version entfernen, Zeile öffnet den Editor', async ({ page }) => {
    const { errors, deleted } = await serve(page, OVERVIEW);
    await page.getByRole('searchbox', { name: 'Suche nach Name oder ID' }).fill('antrag');
    await expect(page.getByRole('status')).toContainText('1 Workflows.');
    await expect(page.getByRole('img', { name: '2 Schritte, keine Verzweigung' })).toBeVisible();

    const older = page.getByRole('button', { name: 'Antrag prüfen: 1 ältere Versionen' });
    await older.click();
    await expect(older).toHaveAttribute('aria-expanded', 'true');
    const remove = page.getByRole('button', { name: 'Version v2 entfernen' });
    await remove.click();
    const dialog = page.getByRole('dialog', { name: 'Version v2 entfernen?' });
    await expect(dialog.getByRole('button', { name: 'Abbrechen' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(remove).toBeFocused();
    expect(deleted).toEqual([]);
    await remove.click();
    await dialog.getByRole('button', { name: 'Version v2 entfernen' }).click();
    await expect(page.getByText('antrag v2 entfernt.')).toBeVisible();
    await expect(older).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Alle Workflows' })).toBeFocused();
    expect(errors).toEqual([]);

    await page.getByRole('img').click();
    await expect(page).toHaveURL(`${HOST}/w/antrag`);
  });

  test('Turbo: Seite aus dem Cache lädt neu und bleibt bedienbar', async ({ page }) => {
    const { errors, deleted } = await serve(page, OVERVIEW);
    const older = page.getByRole('button', { name: 'Antrag prüfen: 1 ältere Versionen' });
    const remove = page.getByRole('button', { name: 'Version v2 entfernen' });
    await older.click();
    await remove.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const loaded = page.waitForRequest('**/api/workflows');
    await turboRestore(page);
    await loaded;
    await expect(page.locator('wf-overview')).toHaveCount(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(deleted).toEqual([]);
    // Die neue Anzeige folgt Links und entfernt genau einmal.
    await older.click();
    await remove.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Version v2 entfernen' }).click();
    await expect(page.getByText('antrag v2 entfernt.')).toBeVisible();
    expect(deleted).toHaveLength(1);

    await expectAbortOnTurbo(page, '**/api/workflows', () =>
      page.locator('wf-overview').evaluate((e: any) => void e.refresh()),
    );
    await expect(page.getByRole('heading', { name: 'Alle Workflows' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('320 px: nichts ragt hinaus, Ziele sind gross genug', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await serve(page, OVERVIEW);
    await page.getByRole('button', { name: /ältere Versionen/ }).click();
    await expect(page.getByRole('link', { name: 'Ansehen: Antrag prüfen v2' })).toBeVisible();
    await expectFits(page);
  });
});

test.describe('Vorlagen ohne Framework', () => {
  test('bearbeiten und Vorschau unter strenger CSP, Stile bleiben erhalten', async ({ page }) => {
    const { errors, templates } = await serve(page, TEMPLATES);
    await page.getByRole('button', { name: 'Antrag geprüft' }).click();
    await expect(page.getByRole('heading', { name: 'Vorlage antrag-ok' })).toBeFocused();
    const content = page.getByRole('textbox', { name: 'Inhalt' });
    await expect(content.getByRole('heading')).toHaveCSS('text-align', 'center');
    await expect(content.locator('.wf-ph')).toHaveText('{{name}}');

    // Tippen, markieren und formatieren im Shadow DOM.
    await content.getByText('Ihr Antrag.').click();
    await page.keyboard.press('End');
    await page.keyboard.type(' Neu');
    await page.keyboard.press('Shift+Control+ArrowLeft');
    await page.getByRole('button', { name: 'Fett' }).click();
    await expect(content.locator('strong')).toHaveText('Neu');
    await expect(page.getByRole('button', { name: 'Fett' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // ProseMirror übergeht Auswahländerungen kurz nach einer eigenen Änderung (rund 50 ms).
    await expect(content).toBeFocused();
    await page.waitForTimeout(200);
    await page.keyboard.press('End');
    await page.getByRole('combobox', { name: 'Platzhalter' }).selectOption('name');
    await expect(content.locator('p').first()).toHaveText('Ihr Antrag. Neu{{name}}');
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Adresse' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Bitte eine Adresse mit https://')).toBeVisible();
    await page.getByRole('button', { name: 'Schliessen' }).click();
    await expect(page.getByRole('button', { name: 'Link', exact: true })).toBeFocused();

    await page.getByRole('button', { name: 'Vorschau' }).click();
    const preview = page.frameLocator('iframe');
    await expect(preview.locator('h2')).toHaveText('Guten Tag <b>Anna</b>');
    await expect(preview.locator('h2')).toHaveCSS('text-align', 'center');
    await expect(preview.locator('td')).toHaveCSS('border-top-style', 'solid');
    await expect(preview.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');

    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag-ok.')).toBeVisible();
    expect(templates.get('antrag-ok')!.body).toContain('<strong>Neu{{name}}</strong>');
    expect(templates.get('antrag-ok')!.body).toMatch(/<h2 style="text-align: center;?">/);
    expect(errors).toEqual([]);
  });

  test('Skripte im Inhalt laufen auch in der Vorschau nicht', async ({ page }) => {
    const { templates, errors } = await serve(page, '');
    templates.get('antrag-ok')!.body =
      '<p>Text</p><img src="/weg.png" onerror="parent.document.title=\'kaputt\'"><script>parent.document.title="kaputt"</script>';
    await page.evaluate(() => {
      document.body.innerHTML = '<wf-templates template-id="antrag-ok"></wf-templates>';
    });
    // Der Quelltext geht unverändert in die Vorschau.
    await page.getByRole('button', { name: 'HTML' }).click();
    await page.getByRole('textbox', { name: 'HTML' }).fill(templates.get('antrag-ok')!.body);
    await page.getByRole('button', { name: 'Vorschau' }).click();
    await expect(page.frameLocator('iframe').locator('p')).toHaveText('Text');
    await expect(page.frameLocator('iframe').locator('img')).toHaveCount(1);
    await expect(page).toHaveTitle('Host');
    // Den eingeschleusten Handler blockiert der Browser und meldet es.
    expect(errors.filter((e) => !e.startsWith('Executing inline event handler'))).toEqual([]);
  });

  test('Button mit javascript: läuft auch ohne Policy nicht, ein guter bleibt erhalten', async ({
    page,
  }) => {
    const { errors, templates } = await serve(page, '', '');
    const button = (href: string, text: string): string =>
      `<a data-email-button href="${href}">${text}</a>`;
    templates.get('antrag-ok')!.body =
      '<p>Text</p>' +
      button("javascript:document.title='kaputt'", 'Böse') +
      button('https://example.org/', 'Gut');
    await page.evaluate(() => {
      document.body.innerHTML = '<wf-templates template-id="antrag-ok"></wf-templates>';
    });
    const content = page.getByRole('textbox', { name: 'Inhalt' });
    await content.getByText('Böse').click();
    await content.getByText('Gut').click();
    await expect(page).toHaveTitle('Host');
    await expect(page).toHaveURL(`${HOST}/`);

    await content.getByText('Text').click();
    await page.keyboard.type('Neu ');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag-ok.')).toBeVisible();
    const saved = templates.get('antrag-ok')!.body;
    expect(saved).not.toContain('javascript:');
    expect(saved).toMatch(/<a (?=[^>]*data-email-button)(?=[^>]*href="https:\/\/example\.org\/")/);

    // Im Quelltext gilt dieselbe Prüfung, auch ohne ihn vor dem Speichern zu schliessen.
    await page.getByRole('button', { name: 'HTML' }).click();
    const text = page.getByRole('textbox', { name: 'HTML' });
    await text.fill(
      button('java&Tab;script:x()', 'Böse') + button('https://a.example/action=b:1/x', 'Gut'),
    );
    await page.getByRole('button', { name: 'Speichern' }).click();
    const checked = button('#', 'Böse') + button('https://a.example/action=b:1/x', 'Gut');
    await expect.poll(() => templates.get('antrag-ok')!.body).toBe(checked);
    await expect(text).toHaveValue(checked);
    expect(errors).toEqual([]);
  });

  test('eine Rückfrage direkt nach der vorigen bleibt offen', async ({ page }) => {
    const { errors } = await serve(page, TEMPLATES);
    await page.getByRole('button', { name: 'Antrag geprüft' }).click();
    await page.getByRole('textbox', { name: 'Name' }).fill('Offen');
    const dialog = page.getByRole('dialog');
    await page.evaluate("document.querySelector('wf-templates').templateId = 'a'");
    await expect(dialog).toBeVisible();
    // Der Host wechselt erneut, bevor der Browser das Schliessen des ersten Dialogs meldet.
    await page.evaluate(`(async () => {
      const el = document.querySelector('wf-templates');
      el.shadowRoot.querySelector('[data-cancel]').click();
      while (el.templateId === 'a') await Promise.resolve();
      el.templateId = 'b';
    })()`);
    await page.waitForTimeout(200);
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(await page.evaluate("document.querySelector('wf-templates').templateId")).toBe(
      'antrag-ok',
    );
    expect(errors).toEqual([]);
  });

  test('neu anlegen, ungespeichert wechseln, löschen', async ({ page }) => {
    const { errors, templates } = await serve(page, TEMPLATES);
    await page.getByRole('button', { name: '+ Vorlage' }).click();
    const id = page.getByRole('textbox', { name: 'ID' });
    await id.fill('antrag-ok');
    await page.keyboard.press('Enter');
    await expect(id).toHaveAccessibleDescription('Diese ID gibt es schon.');
    await expect(id).toBeFocused();
    await page.getByRole('button', { name: 'Antrag geprüft' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Abbrechen' }).click();
    await id.fill('neu');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Gespeichert: neu.')).toBeVisible();
    expect(templates.get('neu')).toMatchObject({ name: 'neu', type: 'email' });
    await page.getByRole('button', { name: 'Löschen' }).click();
    await dialog.getByRole('button', { name: 'Löschen' }).click();
    await expect(page.getByText('Gelöscht: neu.')).toBeVisible();
    expect(await page.evaluate('window.events')).toEqual([
      { templateId: null, type: 'email' },
      { templateId: 'neu', type: 'email' },
      { templateId: null, type: 'email' },
    ]);
    expect(errors).toEqual([]);
  });

  test('Turbo: Seite aus dem Cache lädt neu, offene Anfragen enden', async ({ page }) => {
    const { errors } = await serve(page, TEMPLATES);
    const open = page.getByRole('button', { name: 'Antrag geprüft' });
    const content = page.getByRole('textbox', { name: 'Inhalt' });
    await open.click();
    await expect(content).toBeVisible();
    await turboRestore(page);
    await expect(page.locator('wf-templates')).toHaveCount(1);
    await open.click();
    await expect(content).toHaveCount(1);

    await expectAbortOnTurbo(page, /\/api\/templates(\?.*)?$/, () =>
      page.locator('wf-templates').evaluate((e: any) => void e.refresh()),
    );
    await expectAbortOnTurbo(page, '**/api/templates/antrag-ok', () => open.click());
    await open.click();
    await expect(content).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('320 px: nichts ragt hinaus, Ziele sind gross genug', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await serve(page, TEMPLATES);
    await page.getByRole('button', { name: 'Antrag geprüft' }).click();
    await page.getByRole('textbox', { name: 'Inhalt' }).getByText('Zelle').click();
    await expect(page.getByRole('button', { name: 'Zeile +' })).toBeVisible();
    await page.getByRole('button', { name: 'Button', exact: true }).click();
    await expectFits(page);
  });
});
