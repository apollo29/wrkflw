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
