import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';

/**
 * Das Skript der Blade-Komponenten (`laravel/resources/dist`, #46) auf einer Seite, wie sie
 * `<x-wrkflw::scripts>` schreibt, mit dem echten Turbo und einer CSP, die nur die Nonce erlaubt.
 */
const HOST = 'http://localhost:4999';
const DIST = join(__dirname, '../../laravel/resources/dist');
const TURBO = join(__dirname, '../node_modules/@hotwired/turbo/dist/turbo.es2017-esm.js');
const CSP =
  "default-src 'none'; script-src 'nonce-test'; style-src 'nonce-test'; connect-src 'self'";

const RUNNER =
  '<wf-runner api-base="/wrkflw/api" instance-id="i-1" data-url="/antrag/{id}"></wf-runner>';

function html(body: string, config: object, version = '1'): string {
  const content = JSON.stringify(config).replaceAll('"', '&quot;');
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>App</title>
    <meta name="csp-nonce" content="test">
    <script type="module" src="/turbo.js" nonce="test"></script>
    <meta name="wrkflw-config" content="${content}">
    <script type="module" src="/vendor/wrkflw/wf-laravel.js?v=${version}" data-turbo-track="reload" nonce="test"></script>
    </head><body><nav><a href="/">Start</a> <a href="/antrag/i-1">Antrag</a> <a href="/neu">Neu</a></nav>${body}</body></html>`;
}

async function serve(page: Page) {
  const errors: string[] = [];
  const scripts: string[] = [];
  const tokens: (string | undefined)[] = [];
  const uploads: string[] = [];
  page.on('console', (m) => void (m.type() === 'error' && errors.push(m.text())));
  page.on('pageerror', (e) => errors.push(e.message));
  const pages: Record<string, string> = {
    '/': html('<h1>Start</h1>', { csrf: 'eins' }),
    '/antrag/i-1': html(RUNNER, { csrf: 'zwei', uploadUrl: '/wrkflw/formular/{id}/datei' }),
    '/neu': html('<h1>Neue Fassung</h1>', { csrf: 'eins' }, '2'),
  };
  let done = false;
  await page.route(`${HOST}/**`, async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    if (pathname in pages) {
      const headers = { 'Content-Security-Policy': CSP };
      return route.fulfill({ contentType: 'text/html', headers, body: pages[pathname] });
    }
    if (pathname.endsWith('.js')) {
      const name = pathname.split('/').pop()!;
      scripts.push(name);
      const file = name === 'turbo.js' ? TURBO : join(DIST, name);
      return route.fulfill({ contentType: 'text/javascript', body: readFileSync(file, 'utf8') });
    }
    if (request.method() === 'POST') {
      tokens.push(request.headers()['x-csrf-token']);
      if (pathname.endsWith('/datei')) {
        uploads.push(pathname);
        return route.fulfill({ json: { value: 'd-1' } });
      }
      expect(request.postDataJSON()).toMatchObject({ payload: { beleg: 'd-1' } });
      done = true;
      return route.fulfill({ json: { id: 'i-1' } });
    }
    return pathname.endsWith('/current-step')
      ? route.fulfill({
          json: {
            instanceId: 'i-1',
            status: done ? 'completed' : 'waiting_event',
            step: done ? 'ende' : 'eingabe',
            type: 'interactive',
            interactive: !done,
            finished: done,
            ui: done
              ? {}
              : { title: 'Antrag', fields: [{ name: 'beleg', label: 'Beleg', type: 'file' }] },
            events: done ? [] : [{ event: 'weiter', label: 'Weiter' }],
            canGoBack: false,
            context: {},
          },
        })
      : route.fulfill({ status: 404, body: '' });
  });
  return { errors, scripts, tokens, uploads };
}

const mark = (page: Page) => page.evaluate(() => ((window as { marke?: number }).marke = 1));
const marked = (page: Page) => page.evaluate(() => (window as { marke?: number }).marke === 1);

test('Turbo: lädt nach, nimmt das Token der neuen Seite und übersteht «Zurück»', async ({
  page,
}) => {
  const { errors, scripts, tokens, uploads } = await serve(page);
  await page.goto(`${HOST}/`);
  await expect.poll(() => scripts).toContain('wf-laravel.js');
  expect(scripts).not.toContain('wf-elements.js');
  await mark(page);

  await page.getByRole('link', { name: 'Antrag' }).click();
  await expect(page.getByRole('heading', { name: 'Antrag' })).toBeVisible();
  await page.getByRole('link', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { name: 'Start' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Antrag' })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/antrag/i-1');

  await page
    .getByLabel('Beleg')
    .setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
  await expect(page.getByText('a.pdf', { exact: false }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByText('Der Ablauf ist abgeschlossen.')).toBeVisible();

  expect(uploads).toEqual(['/wrkflw/formular/i-1/datei']);
  expect(tokens).toEqual(['zwei', 'zwei']);
  expect(await marked(page)).toBe(true); // immer noch dieselbe Seite
  expect(scripts.filter((name) => name === 'wf-elements.js')).toHaveLength(1);
  expect(scripts).not.toContain('wf-editor.js');
  expect(errors).toEqual([]);
});

test('Turbo: Eine neue Fassung lädt die ganze Seite neu', async ({ page }) => {
  const { errors } = await serve(page);
  await page.goto(`${HOST}/`);
  await mark(page);
  await page.getByRole('link', { name: 'Neu' }).click();
  await expect(page.getByRole('heading', { name: 'Neue Fassung' })).toBeVisible();
  await expect.poll(() => marked(page)).toBe(false);
  expect(errors).toEqual([]);
});

/** Der Editor lädt die Vorlagen nach; beide Wege müssen dieselbe Datei treffen. */
test('Editor und Vorlagen teilen sich ein Bundle', async ({ page }) => {
  const { errors, scripts } = await serve(page);
  await page.goto(`${HOST}/`);
  await page.evaluate(() => {
    document.body.append(
      document.createElement('wf-editor'),
      document.createElement('wf-templates'),
    );
  });
  await page.waitForFunction(
    () => customElements.get('wf-editor') && customElements.get('wf-templates'),
  );
  expect(scripts.filter((name) => name === 'wf-templates.js')).toHaveLength(1);
  expect(errors).toEqual([]);
});

/** Eine Seite der Verwaltung, wie der Server sie zu jeder Adresse schreibt. */
async function serveAdminPages(page: Page, turbo: boolean): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (m) => void (m.type() === 'error' && errors.push(m.text())));
  page.on('pageerror', (e) => errors.push(e.message));
  const connection = {
    id: 'antrag-api',
    name: 'Anträge',
    baseUrl: 'https://api.example.org',
    authType: 'none',
    secretStored: false,
  };
  const model = {
    name: 'antrag',
    label: 'Antrag',
    connection: 'antrag-api',
    idField: 'id',
    listPath: '',
    subset: {},
    operations: { load: { method: 'GET', path: '/a/{id}' } },
    fields: [{ name: 'id', label: 'ID', type: 'text', path: 'id' }],
  };
  const api: Record<string, object> = {
    '/capabilities': { dataSources: true, publications: false },
    '/data-sources/connections': { connections: [connection] },
    '/data-sources/connections/antrag-api': connection,
    '/data-sources/connections/antrag-api/usage': { models: ['antrag'], endpoints: [] },
    '/data-sources/models': { models: [model] },
    '/data-sources/models/antrag': model,
    '/data-sources/models/antrag/usage': { name: 'antrag', definitions: [], triggers: [] },
    '/data-sources/audit': { entries: [] },
  };
  await page.route(`${HOST}/**`, (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    if (pathname.endsWith('.js')) {
      const name = pathname.split('/').pop()!;
      const file = name === 'turbo.js' ? TURBO : join(DIST, name);
      return route.fulfill({ contentType: 'text/javascript', body: readFileSync(file, 'utf8') });
    }
    const found = pathname.startsWith('/wrkflw/api') && api[pathname.slice('/wrkflw/api'.length)];
    if (found) {
      return route.fulfill({ json: found });
    }
    const nav = `<wf-admin-nav api-base="/wrkflw/api" current="data-sources" overview-url="/workflows"
      publications-url="/oeffentlich" data-sources-url="/datenquellen"></wf-admin-nav>`;
    const [area, id] = ['bereich', 'id'].map((name) => searchParams.get(name) ?? '');
    const manager = `<wf-source-manager api-base="/wrkflw/api" area="${area}" source-id="${id}"
      data-url="/datenquellen?bereich={area}&amp;id={id}"></wf-source-manager>`;
    const body = html(nav + (pathname === '/datenquellen' ? manager : '<h1>Workflows</h1>'), {});
    return route.fulfill({
      contentType: 'text/html',
      headers: { 'Content-Security-Policy': CSP },
      body: turbo ? body : body.replace(/<script[^>]*turbo\.js.*?<\/script>/, ''),
    });
  });
  return errors;
}

for (const turbo of [true, false]) {
  test(`Verwaltung ${turbo ? 'mit' : 'ohne'} Turbo: Navigation, «Zurück» zum vorigen Bereich`, async ({
    page,
  }) => {
    const errors = await serveAdminPages(page, turbo);
    // Die Navigation allein genügt, damit ihr Bundle lädt.
    await page.goto(`${HOST}/workflows`);
    const nav = page.getByRole('navigation', { name: 'Bereiche' });
    await expect(nav.getByRole('link')).toHaveText(['Workflows', 'Datenquellen']);
    await nav.getByRole('link', { name: 'Datenquellen' }).click();

    await page.locator('[data-source="antrag-api"]').click();
    await expect(page).toHaveURL(/bereich=connections&id=antrag-api$/);
    await page.locator('[data-usage]').getByRole('button', { name: 'antrag' }).click();
    await expect(page).toHaveURL(/bereich=models&id=antrag$/);
    await expect(page.locator('#model-name')).toHaveValue('antrag');
    await page.goBack();
    await expect(page).toHaveURL(/bereich=connections&id=antrag-api$/);
    await expect(page.locator('#connection-id')).toHaveValue('antrag-api');
    await page.goForward();
    await expect(page.locator('#model-name')).toHaveValue('antrag');
    await page.goBack();
    await expect(page.locator('#connection-id')).toHaveValue('antrag-api');
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Workflows' })).toBeVisible();

    // Direkter Einstieg über die Adresse: Auch dieser erste Eintrag kennt seinen Stand.
    await page.goto(`${HOST}/datenquellen?bereich=connections&id=antrag-api`);
    await page.locator('[data-usage]').getByRole('button', { name: 'antrag' }).click();
    await expect(page.locator('#model-name')).toHaveValue('antrag');
    await page.goBack();
    await expect(page.locator('#connection-id')).toHaveValue('antrag-api');
    expect(errors).toEqual([]);
  });
}
