import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';

/**
 * `<wf-runner>` auf einer Seite ohne Framework (#45): fertiges Bundle über eine Import-Map,
 * strenge Content-Security-Policy, API und Seite liefert der Test selbst.
 */
const HOST = 'http://localhost:4999';
const BUNDLE = readFileSync(join(__dirname, '../dist/workflow-elements/wf-elements.js'), 'utf8');
const CSP =
  "default-src 'none'; script-src 'self' 'nonce-test'; style-src 'nonce-test'; connect-src 'self'";

const page$ = (body: string, style = ''): string => `<!doctype html><html lang="de"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Host</title>
  <style nonce="test">:root { color-scheme: light dark; } body { margin: 0; padding: 8px; font-family: serif; } ${style}</style>
  <meta name="csrf-token" content="geheim">
  <script type="importmap" nonce="test">{"imports":{"@apollo29/workflow-elements":"/wf-elements.js"}}</script>
  <script type="module" src="/app.js"></script></head><body><main><h1>Host</h1>${body}</main></body></html>`;

const APP = `
  import { configureWorkflowElements } from '@apollo29/workflow-elements';
  configureWorkflowElements({
    headers: () => ({ 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content }),
    uploadFile: async (file) => file.name.endsWith('.pdf') ? { value: 'datei-1' } : { rejected: 'Nur PDF.' },
  });
  window.events = [];
  document.addEventListener('wf-finished', (e) => window.events.push(e.detail));`;

const RUNNER = '<wf-runner api-base="/api" instance-id="i-1"></wf-runner>';

async function serve(page: Page, html: string): Promise<{ polls: () => number; errors: string[] }> {
  const errors: string[] = [];
  page.on('console', (m) => {
    // Die abgelehnte Eingabe (422) meldet der Browser selbst.
    if (m.type() === 'error' && !m.text().includes('422')) {
      errors.push(m.text());
    }
  });
  page.on('pageerror', (e) => errors.push(e.message));
  let done = false;
  let polls = 0;
  const base = { instanceId: 'i-1', canGoBack: true, context: { betrag: 1250 } };
  await page.route(`${HOST}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const json = (body: unknown, status = 200) => route.fulfill({ status, json: body });
    if (path === '/wf-elements.js' || path === '/app.js') {
      return route.fulfill({
        contentType: 'text/javascript',
        body: path === '/app.js' ? APP : BUNDLE,
      });
    }
    if (!path.startsWith('/api/')) {
      return path === '/'
        ? route.fulfill({
            contentType: 'text/html',
            headers: { 'Content-Security-Policy': CSP },
            body: html,
          })
        : route.fulfill({ status: 404, body: '' });
    }
    expect(request.headers()['x-csrf-token']).toBe('geheim');
    if (path === '/api/templates/hinweis') {
      return json({ id: 'hinweis', body: '<p>Betrag <b>{{betrag}}</b></p><script>x()</script>' });
    }
    if (path.endsWith('/events')) {
      const { payload } = request.postDataJSON() as { payload: Record<string, unknown> };
      if (payload['name'] === '') {
        return json(
          {
            error: {
              code: 'input_rejected',
              message: '',
              details: { fields: { name: ['Bitte ausfüllen.'] } },
            },
          },
          422,
        );
      }
      expect(payload).toEqual({ name: 'Anna', ok: true, beleg: 'datei-1' });
      done = true;
      return json({ id: 'i-1' });
    }
    polls++;
    return json(
      done
        ? {
            ...base,
            status: 'completed',
            step: 'ende',
            type: 'automatic',
            interactive: false,
            finished: true,
            ui: { title: 'Danke' },
            events: [],
          }
        : {
            ...base,
            status: 'waiting_event',
            step: 'formular',
            type: 'interactive',
            interactive: true,
            finished: false,
            ui: {
              title: 'Anmeldung mit einemsehrlangenwortdasniemandtrennenkannundtrotzdempassenmuss',
              description: 'Bitte ausfüllen.',
              template: 'hinweis',
              fields: [
                { name: 'name', label: 'Name', required: true },
                { name: 'ok', label: 'Einverstanden', type: 'boolean' },
                { name: 'beleg', label: 'Beleg', type: 'file' },
              ],
            },
            events: [
              { event: 'senden', label: 'Senden' },
              { event: 'abbrechen', label: 'Abbrechen und später weitermachen' },
            ],
          },
    );
  });
  await page.goto(`${HOST}/`);
  return { polls: () => polls, errors };
}

test.describe('Web Components ohne Framework', () => {
  test('Formular ausfüllen, ablehnen, absenden – unter strenger CSP', async ({ page }) => {
    const { errors } = await serve(page, page$(RUNNER));
    await expect(page.getByRole('heading', { level: 2 })).toContainText('Anmeldung');
    await expect(page.locator('wf-runner b')).toHaveText('1250');
    await expect(page.getByRole('heading', { level: 2 })).not.toBeFocused();

    await page.getByRole('button', { name: 'Senden' }).click();
    const name = page.getByRole('textbox', { name: 'Name *' });
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription('Bitte ausfüllen.');
    await name.fill('Anna');
    await page.getByRole('checkbox', { name: 'Einverstanden' }).check();
    const file = page.getByLabel('Beleg');
    await file.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('x') });
    await expect(page.getByText('Nur PDF.')).toBeVisible();
    await file.setInputFiles({
      name: 'a.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('x'),
    });
    await expect(page.getByText('Hochgeladen: a.pdf')).toBeVisible();
    await name.press('Enter');

    await expect(page.getByRole('heading', { level: 2, name: 'Danke' })).toBeFocused();
    expect(await page.evaluate('window.events')).toEqual([
      { instanceId: 'i-1', step: 'ende', status: 'completed', finished: true },
    ]);
    expect(errors).toEqual([]);
  });

  test('320 px: nichts ragt hinaus, Ziele sind gross genug', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await serve(page, page$(RUNNER));
    await expect(page.getByRole('button', { name: 'Senden' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    for (const button of await page.getByRole('button').all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('erbt Schrift und Farbe, Tokens und ::part wirken', async ({ page }) => {
    await serve(
      page,
      page$(
        RUNNER,
        'main { color: rgb(1, 2, 3); --wfb-primary: rgb(0, 90, 60); } wf-runner::part(title) { letter-spacing: 3px; }',
      ),
    );
    const title = page.getByRole('heading', { level: 2 });
    await expect(title).toHaveCSS('font-family', 'serif');
    await expect(title).toHaveCSS('color', 'rgb(1, 2, 3)');
    await expect(title).toHaveCSS('letter-spacing', '3px');
    await expect(page.getByRole('button', { name: 'Senden' })).toHaveCSS(
      'background-color',
      'rgb(0, 90, 60)',
    );
  });

  test('Turbo: Seite aus dem Cache lädt neu, die alte hört auf', async ({ page }) => {
    const { polls, errors } = await serve(page, page$(RUNNER));
    await expect(page.getByRole('button', { name: 'Senden' })).toBeVisible();
    // Turbo legt eine Kopie des <body> ab und setzt sie später wieder ein.
    await page.evaluate(() => {
      const cached = document.body.cloneNode(true);
      document.body.replaceWith(document.createElement('body'));
      document.body.replaceWith(cached);
    });
    await expect(page.locator('wf-runner')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Senden' })).toBeVisible();
    expect(polls()).toBe(2);
    expect(errors).toEqual([]);
  });
});
