import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';
import { expectAbortOnTurbo, turboRestore } from './turbo';

/** `<wf-editor>` auf einer Seite ohne Framework (#45), wie `elements-admin.spec.ts`. */
const HOST = 'http://localhost:4998';
const FILES = Object.fromEntries(
  ['wf-elements.js', 'wf-templates.js', 'wf-editor.js'].map((name) => [
    `/${name}`,
    readFileSync(join(__dirname, '../dist/workflow-elements', name), 'utf8'),
  ]),
);
const TOKENS = readFileSync(
  join(__dirname, '../projects/workflow-client/src/lib/styles/tokens.css'),
  'utf8',
);
const APP = `
  import { configureWorkflowElements } from '/wf-elements.js';
  import '/wf-editor.js';
  configureWorkflowElements({ apiBase: '/api' });
  window.events = [];
  document.addEventListener('wf-definition-saved', (e) => window.events.push(e.detail));`;
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'nonce-test'; connect-src 'self'; img-src 'self'";

const definition = {
  id: 'antrag',
  name: 'Antrag <b>prüfen</b>',
  startStep: 'formular',
  'x-host': { farbe: 'blau' },
  inputs: [{ name: 'name', label: 'Name', required: true, beispiel: 'Anna' }],
  steps: {
    formular: {
      type: 'interactive',
      ui: {
        title: 'Antrag',
        description: '',
        fields: [
          { name: 'iban', label: 'IBAN', type: 'text', sensitive: true },
          { name: 'art', label: 'Art', type: 'display', options: ['Neu', 'Alt'] },
        ],
      },
      transitions: [
        { to: 'freigabe', event: 'submit', when: "context['art'] == 'neu'" },
        { to: 'mail', event: 'submit' },
      ],
    },
    freigabe: {
      type: 'approval',
      role: 'leitung',
      dueDays: 3,
      ui: { title: 'Bitte prüfen' },
      transitions: [{ to: 'mail' }],
    },
    mail: {
      type: 'automatic',
      action: 'send_email',
      config: { to: 'a@example.org', subject: 'Hallo', body: '<p>Guten Tag {{name}}</p>' },
      transitions: [],
    },
  },
};

async function serve(
  page: Page,
  body: string,
  missing: readonly string[] = [],
  shown: object = definition,
  csp = CSP,
): Promise<{ errors: string[]; saved: Record<string, any>[]; requested: string[] }> {
  const errors: string[] = [];
  const saved: Record<string, any>[] = [];
  const requested: string[] = [];
  page.on('console', (m) => {
    // «zweiter» gibt es hier nicht; den 404 dazu meldet der Browser selbst.
    if (m.type() === 'error' && m.location().url !== `${HOST}/api/workflows/zweiter`) {
      errors.push(m.text());
    }
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(`${HOST}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    requested.push(path);
    if (missing.includes(path)) {
      return route.fulfill({ status: 404 });
    }
    const script = path === '/app.js' ? APP : FILES[path];
    if (script !== undefined) {
      return route.fulfill({ contentType: 'text/javascript', body: script });
    }
    if (!path.startsWith('/api/')) {
      return route.fulfill({
        contentType: 'text/html',
        headers: csp === '' ? {} : { 'Content-Security-Policy': csp },
        body: `<!doctype html><html lang="de"><head><meta charset="utf-8">
          <meta name="viewport" content="width=device-width"><title>Host</title>
          <style nonce="test">${TOKENS} body { margin: 0; padding: 8px; }</style>
          <script type="module" src="/app.js"></script></head>
          <body class="wf"><main><h1>Host</h1>${body}</main></body></html>`,
      });
    }
    const json = (value: object) => route.fulfill({ json: value });
    switch (path) {
      case '/api/workflows/validate':
        return json({ valid: true, errors: [] });
      case '/api/workflows/antrag':
        if (request.method() === 'POST') {
          const sent = request.postDataJSON() as Record<string, any>;
          saved.push(sent);
          return json({ id: 'antrag', version: 4, status: sent['status'], validation: [] });
        }
        return json({
          id: 'antrag',
          version: 3,
          status: 'active',
          readOnly: false,
          updatedAt: '',
          definition: shown,
        });
      case '/api/workflows/antrag/versions/2':
        return json({
          id: 'antrag',
          version: 2,
          status: 'active',
          readOnly: true,
          updatedAt: '',
          definition,
        });
      case '/api/workflows':
        return json({ definitions: [] });
      case '/api/actions':
        return json({
          actions: [
            {
              key: 'send_email',
              label: 'E-Mail senden',
              fields: [
                { name: 'to', label: 'An', type: 'text' },
                { name: 'templateId', label: 'Vorlage', type: 'template-ref' },
                { name: 'subject', label: 'Betreff', type: 'text' },
                { name: 'body', label: 'Inhalt', type: 'html' },
              ],
            },
          ],
        });
      case '/api/data-models':
        return json({ models: [] });
      case '/api/upload-handlers':
        return json({ handlers: [] });
      case '/api/templates':
        return json({ templates: [] });
      case '/api/api-endpoints':
        return json({ endpoints: [] });
      case '/api/capabilities':
        return json({ dataSources: false });
      default:
        return route.fulfill({ status: 404, json: { error: { code: 'not_found', message: '' } } });
    }
  });
  await page.goto(`${HOST}/`);
  return { errors, saved, requested };
}

const EDITOR = '<wf-editor definition-id="antrag" overview-url="/w"></wf-editor>';
const step = (page: Page, name: string) =>
  page.locator(`[data-step="${name}"]`).getByRole('button', { name, exact: true });

test.describe('Editor ohne Framework', () => {
  test('bearbeiten unter strenger CSP; der HTML-Editor kommt erst bei Bedarf', async ({ page }) => {
    const { errors, saved, requested } = await serve(page, EDITOR);
    await expect(page.getByRole('heading', { name: 'Antrag <b>prüfen</b>' })).toBeVisible();
    expect(requested).not.toContain('/wf-templates.js');

    await step(page, 'freigabe').click();
    await page.getByRole('textbox', { name: 'Rolle' }).fill('vorstand');
    await step(page, 'mail').click();
    const content = page.getByRole('textbox', { name: 'Inhalt' });
    await expect(content.locator('.wf-ph')).toHaveText('{{name}}');
    expect(requested).toContain('/wf-templates.js');
    await content.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(' Neu');
    await expect(page.getByText('Ungespeicherte Änderungen')).toBeVisible();

    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag v4 (aktiv).')).toBeVisible();
    const expected = structuredClone(definition);
    expected.steps.freigabe.role = 'vorstand';
    expected.steps.mail.config.body = '<p>Guten Tag {{name}} Neu</p>';
    expect(saved).toEqual([{ definition: expected, name: definition.name, status: 'active' }]);
    expect(await page.evaluate(() => (window as any).events)).toEqual([
      { definitionId: 'antrag', version: 4, status: 'active', created: false },
    ]);
    expect(errors).toEqual([]);
  });

  test('Button mit javascript: im E-Mail-Inhalt eines Schritts läuft auch ohne Policy nicht', async ({
    page,
  }) => {
    const own = structuredClone(definition);
    own.steps.mail.config.body =
      '<p>Text</p><a data-email-button href="java&#10;script:document.title=\'kaputt\'">Böse</a>' +
      '<a data-email-button href="https://example.org/">Gut</a>';
    const { errors, saved } = await serve(page, EDITOR, [], own, '');
    await step(page, 'mail').click();
    const content = page.getByRole('textbox', { name: 'Inhalt' });
    await content.getByText('Böse').click();
    await content.getByText('Gut').click();
    await expect(page).toHaveTitle('Host');
    await expect(page).toHaveURL(`${HOST}/`);

    await content.getByText('Text').click();
    await page.keyboard.type('Neu ');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag v4 (aktiv).')).toBeVisible();
    const { body } = saved[0]!['definition'].steps.mail.config;
    expect(body).not.toContain('script:');
    expect(body).toMatch(/<a (?=[^>]*data-email-button)(?=[^>]*href="#")/);
    expect(body).toMatch(/<a (?=[^>]*data-email-button)(?=[^>]*href="https:\/\/example\.org\/")/);
    expect(errors).toEqual([]);
  });

  test('ohne wf-templates.js bleibt der Quelltext bearbeitbar', async ({ page }) => {
    await serve(page, EDITOR, ['/wf-templates.js']);
    await step(page, 'mail').click();
    await expect(page.getByText('Der HTML-Editor liess sich nicht laden')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Inhalt' })).toHaveValue(
      '<p>Guten Tag {{name}}</p>',
    );
  });

  test('ältere Version: der HTML-Inhalt ist sichtbar, aber fest', async ({ page }) => {
    const { errors } = await serve(
      page,
      '<wf-editor definition-id="antrag" version="2"></wf-editor>',
    );
    await expect(page.getByText('Ältere Version – schreibgeschützt.')).toBeVisible();
    await step(page, 'mail').click();
    const content = page.locator('.ProseMirror');
    await expect(content).toHaveText('Guten Tag {{name}}');
    await expect(content).toHaveAttribute('contenteditable', 'false');
    await expect(page.getByRole('button', { name: 'Fett' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Speichern' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('nur mit der Tastatur: umbenennen, hinzufügen, löschen, zurückholen', async ({ page }) => {
    const { errors } = await serve(page, EDITOR);
    const name = page.getByRole('textbox', { name: 'Schrittname' });
    await name.fill('antragsformular');
    await page.keyboard.press('Tab');
    await expect(step(page, 'antragsformular')).toHaveAttribute('aria-current', 'true');
    await expect(page.getByRole('combobox', { name: 'Schritt-Art' })).toBeFocused();

    await page.getByRole('button', { name: /^Timer Wartet/ }).focus();
    await page.keyboard.press('Enter');
    await expect(name).toBeFocused();
    await page.getByRole('button', { name: 'mail löschen' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Schritt «mail» gelöscht.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Schritte', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Rückgängig' }).click();
    await expect(step(page, 'mail')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Felder und Übergänge umordnen, nur mit der Tastatur', async ({ page }) => {
    const { errors } = await serve(page, EDITOR);
    await step(page, 'formular').click();
    await page.getByRole('button', { name: '+ Feld' }).focus();
    await page.keyboard.press('Enter');
    const names = page.locator('[id^=field-][id$=-name]');
    await expect(names.last()).toBeFocused();
    await page.keyboard.type('_neu');
    const count = await names.count();
    expect(count).toBeGreaterThan(1);
    const before = await names.last().inputValue();

    const up = page.getByRole('button', { name: 'Feld Feld nach oben' });
    await up.focus();
    for (let i = count - 1; i > 0; i--) {
      await page.keyboard.press('Enter');
      await expect(names.nth(i - 1)).toHaveValue(before);
    }
    await expect(up).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Feld Feld nach unten' })).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('axe findet nichts, in keinem Schritt und nicht in der JSON-Ansicht', async ({ page }) => {
    await serve(page, EDITOR);
    const check = async (): Promise<void> => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => [v.id, ...v.nodes.map((n) => n.html)])).toEqual([]);
    };
    for (const name of ['formular', 'freigabe', 'mail']) {
      await step(page, name).click();
      await expect(page.getByRole('textbox', { name: 'Schrittname' })).toHaveValue(name);
      await check();
    }
    await page.getByRole('button', { name: 'JSON' }).click();
    await expect(page.getByRole('textbox', { name: 'Definition' })).toBeVisible();
    await check();
  });

  test('Turbo: Seite aus dem Cache lädt neu, die alte warnt und speichert nicht mehr', async ({
    page,
  }) => {
    const { errors, saved } = await serve(page, EDITOR);
    await step(page, 'freigabe').click();
    await page.getByRole('textbox', { name: 'Rolle' }).fill('alt');
    await expect(page.getByText('Ungespeicherte Änderungen')).toBeVisible();
    const loaded = page.waitForRequest('**/api/workflows/antrag');
    await turboRestore(page);
    await loaded;
    await expect(page.locator('wf-editor')).toHaveCount(1);
    await expect(page.getByText('Ungespeicherte Änderungen')).toHaveCount(0);
    // Das entfernte Element hält das Schliessen der Seite nicht mehr auf.
    expect(
      await page.evaluate(() =>
        window.dispatchEvent(new Event('beforeunload', { cancelable: true })),
      ),
    ).toBe(true);

    await step(page, 'freigabe').click();
    await expect(page.getByRole('textbox', { name: 'Rolle' })).toHaveValue('leitung');
    await page.getByRole('textbox', { name: 'Rolle' }).fill('neu');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag v4 (aktiv).')).toBeVisible();
    expect(saved.map((s) => s['definition'].steps.freigabe.role)).toEqual(['neu']);

    await expectAbortOnTurbo(page, '**/api/workflows/zweiter', () =>
      page.locator('wf-editor').evaluate((e: any) => void (e.definitionId = 'zweiter')),
    );
    expect(errors).toEqual([]);
  });

  test('320 px: nichts ragt hinaus, Ziele sind gross genug', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await serve(page, EDITOR);
    for (const name of ['formular', 'freigabe', 'mail']) {
      await step(page, name).click();
      await expect(page.getByRole('textbox', { name: 'Schrittname' })).toHaveValue(name);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
      const targets = [
        ...(await page.getByRole('button').all()),
        ...(await page.getByRole('link').all()),
        ...(await page.getByRole('combobox').all()),
        ...(await page.getByRole('textbox').all()),
      ];
      expect(targets.length).toBeGreaterThan(20);
      for (const target of targets) {
        const box = (await target.boundingBox())!;
        expect(box.height, await target.evaluate((e) => e.outerHTML)).toBeGreaterThanOrEqual(44);
        // Nur die Ablauf-Vorschau scrollt in ihrem Rahmen (E-18).
        if (!(await target.evaluate((e) => e.closest('.frame') !== null))) {
          expect(box.x + box.width, await target.evaluate((e) => e.outerHTML)).toBeLessThanOrEqual(
            320,
          );
        }
      }
    }
  });
});
