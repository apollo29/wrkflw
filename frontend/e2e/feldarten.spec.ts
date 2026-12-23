import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';

/** Datum, Zahl und Auswahl (#106): im Formular, in der Freigabe und im Editor. */
const HOST = 'http://localhost:4997';
const root = join(__dirname, '..');
const FILES = Object.fromEntries(
  ['wf-elements.js', 'wf-templates.js', 'wf-editor.js'].map((name) => [
    `/${name}`,
    readFileSync(join(root, 'dist/workflow-elements', name), 'utf8'),
  ]),
);
const TOKENS = readFileSync(
  join(root, 'projects/workflow-client/src/lib/styles/tokens.css'),
  'utf8',
);
const APP = `import { configureWorkflowElements } from '/wf-elements.js';
  import '/wf-editor.js';
  configureWorkflowElements({ apiBase: '/api' });`;

const fields = [
  { name: 'geburt', label: 'Geburtsdatum', type: 'date', required: true },
  { name: 'betrag', label: 'Betrag', type: 'number' },
  {
    name: 'art',
    label: 'Art der Ausgabe',
    type: 'select',
    options: [
      { value: 'reise', label: 'Reise' },
      { value: 'lang', label: 'Eine sehr lange Beschriftung, die auf keinem Telefon Platz hat' },
    ],
  },
];
const step = {
  instanceId: 'i-1',
  status: 'waiting_event',
  step: 'formular',
  type: 'interactive',
  interactive: true,
  finished: false,
  ui: { title: 'Spesen', fields },
  events: [{ event: 'senden', label: 'Senden' }],
  canGoBack: false,
  context: {},
};
const approval = {
  id: 7,
  instanceId: 'i-1',
  definitionId: 'spesen',
  definitionName: 'Spesen',
  step: 'freigabe',
  title: 'Freigabe',
  role: 'leitung',
  level: 1,
  subjectType: null,
  subjectId: null,
  requestedAt: '2026-01-02T08:00:00+00:00',
  dueAt: null,
  overdue: false,
  state: 'open',
  decidedAt: null,
  decidedBy: null,
  comment: null,
  instanceStatus: 'waiting_event',
  canDecide: true,
  blockedReason: null,
  previous: [],
  fields: [
    { ...fields[0], step: 'formular', value: '1990-02-03' },
    { ...fields[1], step: 'formular', value: 1250.5 },
    { ...fields[2], step: 'formular', value: 'reise' },
  ],
};
const definition = {
  id: 'spesen',
  name: 'Spesen',
  startStep: 'formular',
  steps: {
    formular: {
      type: 'interactive',
      ui: { title: 'Spesen', fields: [{ name: 'art', label: 'Art', type: 'text' }] },
      transitions: [],
    },
  },
};

async function serve(page: Page, body: string) {
  const errors: string[] = [];
  const sent: Record<string, unknown>[] = [];
  const saved: Record<string, any>[] = [];
  page.on('console', (m) => {
    // Die abgelehnte Eingabe (422) meldet der Browser selbst.
    if (m.type() === 'error' && !m.text().includes('422')) {
      errors.push(m.text());
    }
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(`${HOST}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const script = path === '/app.js' ? APP : FILES[path];
    if (script !== undefined) {
      return route.fulfill({ contentType: 'text/javascript', body: script });
    }
    if (!path.startsWith('/api/')) {
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="de"><head><meta charset="utf-8">
          <meta name="viewport" content="width=device-width"><title>Host</title>
          <style>${TOKENS} body { margin: 0; padding: 8px; background: var(--wfb-bg); color: var(--wfb-text); }</style>
          <script type="module" src="/app.js"></script></head>
          <body class="wf"><main><h1>Host</h1>${body}</main></body></html>`,
      });
    }
    const json = (value: object, status = 200) => route.fulfill({ status, json: value });
    switch (path) {
      case '/api/instances/i-1/current-step':
        return json(step);
      case '/api/instances/i-1/events': {
        const { payload } = request.postDataJSON() as { payload: Record<string, unknown> };
        sent.push(payload);
        const rejected = { betrag: ['Bitte eine Zahl ohne Tausendertrennzeichen angeben.'] };
        return payload['betrag'] === "1'000"
          ? json(
              { error: { code: 'input_rejected', message: '', details: { fields: rejected } } },
              422,
            )
          : json({ id: 'i-1' });
      }
      case '/api/approvals/7':
        return json(approval);
      case '/api/workflows/validate':
        return json({ valid: true, errors: [] });
      case '/api/workflows/spesen':
        if (request.method() === 'POST') {
          const body = request.postDataJSON() as { definition: Record<string, any> };
          saved.push(body.definition);
          return json({ id: 'spesen', version: 2, status: 'active', validation: [] });
        }
        return json({
          id: 'spesen',
          version: 1,
          status: 'active',
          readOnly: false,
          updatedAt: '',
          definition,
        });
      case '/api/workflows':
        return json({ definitions: [] });
      case '/api/actions':
        return json({ actions: [] });
      case '/api/data-models':
        return json({ models: [] });
      default:
        return json({ templates: [], endpoints: [], uploadHandlers: [], handlers: [] });
    }
  });
  await page.goto(`${HOST}/`);
  return { errors, sent, saved };
}

async function check(page: Page): Promise<void> {
  const html = page.locator('html');
  expect(await html.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

/** Desktop und 320 px, hell und dunkel; Bilder nur mit `WF_BILDER`. */
async function looks(page: Page, name: string): Promise<void> {
  for (const width of [1280, 320]) {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.setViewportSize({ width, height: 800 });
      const theme = colorScheme === 'dark' ? 'dunkel' : 'hell';
      await page.locator('body').evaluate((body, value) => (body.dataset['theme'] = value), theme);
      await check(page);
      const dir = process.env['WF_BILDER'];
      if (dir) {
        const path = join(dir, `106-${name}-${width}-${colorScheme}.png`);
        await page.screenshot({ path, fullPage: true });
      }
    }
  }
}

test.describe('Feldarten Datum, Zahl und Auswahl', () => {
  test.use({ locale: 'de-CH' });

  test('Formular mit der Tastatur: Ablehnung am Feld, Eingaben bleiben', async ({ page }) => {
    const { errors, sent } = await serve(page, '<wf-runner instance-id="i-1"></wf-runner>');
    const date = page.getByLabel('Geburtsdatum *');
    await expect(date).toHaveAttribute('type', 'date');
    await date.focus();
    // Halb ausgefüllt gibt der Browser nichts her; leer darf es nicht hinausgehen.
    await page.keyboard.type('03');
    await page.getByRole('button', { name: 'Senden' }).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ geburt: 'unvollständig' });

    await expect(page.getByRole('button', { name: 'Senden' })).toBeEnabled();
    await date.fill('1990-02-03');
    const amount = page.getByRole('textbox', { name: 'Betrag' });
    await expect(amount).toHaveAttribute('inputmode', 'decimal');
    await amount.focus();
    await page.keyboard.type("1'000");
    await page.keyboard.press('Tab');
    const choice = page.getByRole('combobox', { name: 'Art der Ausgabe' });
    await expect(choice).toBeFocused();
    await page.keyboard.type('R');
    await expect(choice).toHaveValue('reise');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(amount).toBeFocused();
    await expect(amount).toHaveAccessibleDescription(/ohne Tausendertrennzeichen/);
    await expect(amount).toHaveValue("1'000");
    await expect(date).toHaveValue('1990-02-03');
    await expect(choice).toHaveValue('reise');
    await looks(page, 'formular');
    await amount.fill('1000');
    await page.keyboard.press('Enter');
    await expect
      .poll(() => sent.at(-1))
      .toEqual({
        geburt: '1990-02-03',
        betrag: '1000',
        art: 'reise',
      });
    expect(errors).toEqual([]);
  });

  test('Freigabe zeigt Datum und Beschriftung', async ({ page }) => {
    const { errors } = await serve(page, '<wf-approval approval-id="7"></wf-approval>');
    await expect(page.locator('[data-field="geburt"]')).toHaveText('3.2.1990');
    await expect(page.locator('[data-field="betrag"]')).toHaveText('1250.5');
    await expect(page.locator('[data-field="art"]')).toHaveText('Reise');
    await looks(page, 'freigabe');
    expect(errors).toEqual([]);
  });

  test('Editor: Auswahl ohne JSON zusammenstellen', async ({ page }) => {
    const { errors, saved } = await serve(page, '<wf-editor definition-id="spesen"></wf-editor>');
    await page.locator('#field-0-type').selectOption('Auswahl');
    const add = page.getByRole('button', { name: '+ Option' });
    await add.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#field-0-option-0-value')).toBeFocused();
    await page.keyboard.type('reise');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Reise');
    await add.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.type('reise');
    await expect(page.locator('#field-0-option-1-value-error')).toBeVisible();
    await looks(page, 'editor');
    await page.locator('#field-0-option-1-value').fill('material');
    await page.locator('#field-0-option-1-label').fill('Material');
    await page.locator('#field-0-option-1-up').press('Enter');
    await page.getByRole('button', { name: 'Speichern' }).first().click();
    await expect.poll(() => saved.length).toBe(1);
    expect(saved[0]!['steps']['formular']['ui']['fields'][0]).toMatchObject({
      type: 'select',
      options: [
        { value: 'material', label: 'Material' },
        { value: 'reise', label: 'Reise' },
      ],
    });
    expect(errors).toEqual([]);
  });
});
