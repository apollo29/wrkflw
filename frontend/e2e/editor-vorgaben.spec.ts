import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';

/** Der Editor zeigt nur, was die Host-App erlaubt (#109). */
const HOST = 'http://localhost:4996';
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

const definition = {
  id: 'antrag',
  name: 'Antrag',
  startStep: 'formular',
  steps: {
    formular: {
      type: 'interactive',
      ui: { title: 'Antrag', fields: [{ name: 'name', label: 'Name', type: 'text' }] },
      transitions: [{ to: 'freigabe', event: 'senden', label: 'Senden' }],
    },
    freigabe: { type: 'approval', role: 'vorstand', transitions: [{ to: 'liste' }] },
    liste: {
      type: 'automatic',
      action: 'eintragen',
      config: { liste: 'alt' },
      transitions: [{ to: 'crm' }],
    },
    crm: { type: 'automatic', action: 'api_call', config: { endpoint: 'x' }, transitions: [] },
  },
};
/** `api_call` und der Bestätigungscode sind abgeschaltet. */
const actions = [
  {
    key: 'eintragen',
    label: 'In Liste eintragen',
    fields: [
      {
        name: 'liste',
        label: 'Liste',
        type: 'select',
        options: [
          { value: 'neu', label: 'Neue Mitglieder' },
          { value: 'ehrenamt', label: 'Ehrenamtliche mit einer sehr langen Bezeichnung' },
        ],
      },
    ],
  },
  { key: 'send_email', label: 'E-Mail senden', fields: [] },
  { key: 'start_workflow', label: 'Workflow starten', fields: [] },
];

async function serve(page: Page, attributes = '', draftsOnly = false, tasks = false) {
  const errors: string[] = [];
  const saved: Record<string, any>[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
    }
  });
  page.on('pageerror', (e) => errors.push(e.message));
  const answers: Record<string, object> = {
    '/api/workflows/validate': { valid: true, errors: [] },
    '/api/workflows': { definitions: [] },
    '/api/actions': { actions },
    '/api/data-models': { models: [] },
    '/api/upload-handlers': { handlers: [] },
    '/api/templates': { templates: [] },
    '/api/api-endpoints': { endpoints: [] },
    '/api/capabilities': { dataSources: false, roles: true, draftsOnly, tasks },
    '/api/roles': {
      roles: [
        { key: 'leitung', label: 'Leitung' },
        { key: 'finanzen', label: 'Finanzen' },
      ],
    },
  };
  await page.route(`${HOST}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const script = path === '/app.js' ? APP : FILES[path];
    if (script !== undefined) {
      return route.fulfill({ contentType: 'text/javascript', body: script });
    }
    if (path === '/api/workflows/antrag') {
      const info = { id: 'antrag', activeVersion: 3 };
      if (request.method() === 'POST') {
        const sent = request.postDataJSON() as Record<string, any>;
        saved.push(sent);
        return route.fulfill({
          json: { ...info, version: 4, status: sent['status'], validation: [] },
        });
      }
      const version = { version: 3, status: 'active', readOnly: false, updatedAt: '' };
      return route.fulfill({ json: { ...info, ...version, definition } });
    }
    if (path.startsWith('/api/')) {
      return route.fulfill(answers[path] ? { json: answers[path] } : { status: 404 });
    }
    return route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="de"><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width"><title>Host</title>
        <style>${TOKENS} body { margin: 0; padding: 8px; background: var(--wfb-bg); color: var(--wfb-text); }</style>
        <script type="module" src="/app.js"></script></head>
        <body class="wf"><main><h1>Host</h1>
        <wf-editor definition-id="antrag" ${attributes}></wf-editor></main></body></html>`,
    });
  });
  await page.goto(`${HOST}/`);
  return { errors, saved };
}

const step = (page: Page, name: string) =>
  page.locator(`[data-step="${name}"]`).getByRole('button', { name, exact: true });

/** axe und waagrechtes Scrollen, Desktop und 320 px, hell und dunkel; Bilder nur mit `WF_BILDER`. */
async function views(page: Page, name: string, issue = 109): Promise<void> {
  const dir = process.env['WF_BILDER'];
  const before = page.viewportSize()!;
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const theme of ['hell', 'dunkel']) {
      await page
        .locator('body')
        .evaluate((body, value) => (body.dataset['theme'] = value as string), theme);
      const html = page.locator('html');
      expect(await html.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      if (dir) {
        await page.screenshot({
          path: join(dir, `${issue}-${name}-${width}-${theme}.png`),
          fullPage: true,
        });
      }
    }
  }
  await page.setViewportSize(before);
}

test.describe('Vorgaben der Host-App im Editor', () => {
  test('nur erlaubte Karten; Rollen und Listen zur Auswahl, mit der Tastatur', async ({ page }) => {
    const { errors, saved } = await serve(page);
    const cards = page.locator('.add-step');
    await expect(cards).toHaveCount(5);
    await expect(page.locator('[data-kind="api-call"].add-step')).toHaveCount(0);
    await step(page, 'crm').click();
    await expect(page.locator('.detail')).toContainText('Diese Aktion ist nicht verfügbar.');
    await expect(page.getByRole('combobox', { name: 'Schritt-Art' })).toHaveValue('api-call');

    await step(page, 'freigabe').click();
    const role = page.getByRole('combobox', { name: 'Rolle' });
    await expect(role).toHaveValue('vorstand');
    await expect(role).toHaveAccessibleDescription(/kennt die Anwendung nicht/);
    await views(page, 'rolle');
    await role.focus();
    await page.keyboard.type('Finanzen');
    await expect(role).toHaveValue('finanzen');
    await expect(page.getByText(/kennt die Anwendung nicht/)).toHaveCount(0);

    await step(page, 'liste').click();
    const list = page.getByRole('combobox', { name: 'Liste', exact: true });
    await expect(list).toHaveValue('alt');
    await expect(list).toHaveAccessibleDescription(/gibt es nicht mehr/);
    await views(page, 'liste');
    await list.selectOption('Neue Mitglieder');

    await page.getByRole('combobox', { name: 'Status' }).selectOption('Entwurf');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag v4 (entwurf).')).toBeVisible();
    expect(saved[0]!['definition'].steps.freigabe.role).toBe('finanzen');
    expect(saved[0]!['definition'].steps.liste.config).toEqual({ liste: 'neu' });
    expect(errors).toEqual([]);
  });

  test('Aufgaben anlegen, ordnen und speichern, mit der Tastatur (#107)', async ({ page }) => {
    const { errors, saved } = await serve(page, '', false, true);
    const { keyboard } = page;
    await page.locator('.add-step[data-kind="tasks"]').press('Enter');
    await expect(page.getByRole('textbox', { name: 'Schrittname' })).toBeFocused();
    const name = await page.getByRole('textbox', { name: 'Schrittname' }).inputValue();
    await expect(page.getByRole('combobox', { name: 'Schritt-Art' })).toBeDisabled();

    const add = page.locator('#task-add');
    await add.press('Enter');
    await expect(page.locator('#task-0-title')).toBeFocused();
    await keyboard.type('Schlüssel übergeben');
    await keyboard.press('Tab');
    await expect(page.locator('#task-0-role')).toBeFocused();
    await expect(page.locator('#task-0-key')).toHaveValue('schluessel_uebergeben');
    await keyboard.type('Leitung');
    await keyboard.press('Tab');
    await keyboard.type('5');

    await add.press('Enter');
    await expect(page.locator('#task-1-title')).toBeFocused();
    await keyboard.type(
      'Vertrag für die neue Person unterschreiben lassen und danach im Archiv ablegen',
    );
    await keyboard.press('Tab');
    await expect(page.locator('#task-1-role')).toHaveAccessibleDescription(/Bitte ausfüllen/);
    await views(page, 'aufgaben', 107);
    await keyboard.type('Finanzen');
    await page.locator('#task-1-up').press('Enter');
    await expect(page.locator('#task-0-down')).toBeFocused();

    await page.getByRole('combobox', { name: 'Status' }).selectOption('Entwurf');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag v4 (entwurf).')).toBeVisible();
    expect(saved[0]!['definition'].steps[name].tasks).toEqual([
      {
        key: 'vertrag_fuer_die_neue_person_unterschreiben_lassen_und_danach_im',
        title: 'Vertrag für die neue Person unterschreiben lassen und danach im Archiv ablegen',
        role: 'finanzen',
      },
      { key: 'schluessel_uebergeben', title: 'Schlüssel übergeben', role: 'leitung', dueDays: 5 },
    ]);
    expect(errors).toEqual([]);
  });

  test('eigener Weg nach einer Ablehnung, mit der Tastatur (#116)', async ({ page }) => {
    const { errors, saved } = await serve(page);
    await step(page, 'freigabe').click();
    const target = page.getByRole('combobox', { name: 'Weiter mit' });
    await expect(target).toHaveValue('');
    await expect(target).toHaveAccessibleDescription(/rejection\.comment/);
    await views(page, 'ablehnung-ohne', 116);
    await target.focus();
    await page.keyboard.type('crm');
    const row = page.locator('[data-rejection] [data-transition]');
    await expect(row.locator('select')).toBeFocused();
    await expect(row.locator('select')).toHaveValue('crm');
    const lanes = page.locator('[data-lane]');
    await expect(lanes).toHaveCount(2);
    await expect(lanes.first()).toContainText('Freigegeben');
    await expect(lanes.last()).toContainText('Abgelehnt');
    await row.getByRole('button', { name: 'Bedingung…' }).press('Enter');
    await page.keyboard.type('name');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Muster');
    await expect(page.getByText('Trifft keine Bedingung zu, endet der Ablauf.')).toBeVisible();
    await views(page, 'ablehnung', 116);

    await page.getByRole('combobox', { name: 'Status' }).selectOption('Entwurf');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag v4 (entwurf).')).toBeVisible();
    expect(saved[0]!['definition'].steps.freigabe.transitions).toEqual([
      { to: 'liste' },
      { to: 'crm', event: 'reject', when: "context['name'] == 'Muster'" },
    ]);
    await row.getByRole('button', { name: 'Übergang entfernen' }).press('Enter');
    await expect(target).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('Löschen führt nie in die Absage und sagt, was offen ist (#116)', async ({ page }) => {
    const { errors } = await serve(page);
    await step(page, 'freigabe').click();
    await page.getByRole('combobox', { name: 'Weiter mit' }).selectOption('crm');
    const removeStep = (name: string) =>
      page.getByRole('button', { name: `${name} löschen`, exact: true }).click();
    const notice = page.locator('wf-editor [part=notice]');
    const undo = page.getByRole('button', { name: 'Rückgängig' });

    await removeStep('crm');
    await expect(notice).toContainText(
      'Bei «freigabe» ist damit auch der Weg nach einer Ablehnung',
    );
    await undo.click();

    // Nur der Weg nach einer Ablehnung bleibt übrig, dann geht die Freigabe selbst.
    await page
      .locator('[data-transition]')
      .first()
      .getByRole('button', { name: 'Übergang entfernen' })
      .click();
    await removeStep('freigabe');
    await expect(notice).toContainText('fehlt jetzt ein Weg');
    await views(page, 'loeschen', 116);
    expect(errors).toEqual([]);
  });

  test('nur Entwürfe: kein Status, gespeichert wird ein Entwurf', async ({ page }) => {
    const { errors, saved } = await serve(page, '', true);
    await expect(page.getByText('Speichern legt einen Entwurf ab.')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Status' })).toHaveCount(0);
    await views(page, 'entwurf');
    await page.getByRole('textbox', { name: 'Anzeigename' }).fill('Antrag neu');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert: antrag v4 (entwurf).')).toBeVisible();
    expect(saved[0]!['status']).toBe('draft');
    await expect(page.getByText('Ungespeicherte Änderungen')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('schreibgeschützt: auch die neueste Version nur zum Lesen', async ({ page }) => {
    const { errors } = await serve(page, 'readonly');
    await expect(page.getByText('Schreibgeschützt. Neue Durchläufe nutzen')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Speichern' })).toHaveCount(0);
    await expect(page.locator('.add-step')).toHaveCount(0);
    await step(page, 'freigabe').click();
    await expect(page.getByRole('combobox', { name: 'Rolle' })).toBeDisabled();
    await views(page, 'lesen');
    expect(errors).toEqual([]);
  });
});
