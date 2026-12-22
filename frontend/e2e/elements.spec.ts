import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, Page, test } from '@playwright/test';
import { expectAbortOnTurbo, turboRestore } from './turbo';

/**
 * Die Elemente auf einer Seite ohne Framework (#45): fertiges Bundle über eine Import-Map,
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

async function serve(
  page: Page,
  html: string,
  csp = CSP,
): Promise<{ polls: () => number; errors: string[] }> {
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
            headers: { 'Content-Security-Policy': csp },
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

/** «Meine Freigaben» mit einer offenen Freigabe; nach dem Entscheid ist die Liste leer. */
async function serveApprovals(page: Page): Promise<{ errors: string[]; decisions: unknown[] }> {
  const errors: string[] = [];
  const decisions: unknown[] = [];
  page.on('console', (m) => void (m.type() === 'error' && errors.push(m.text())));
  page.on('pageerror', (e) => errors.push(e.message));
  const item = {
    id: 7,
    instanceId: 'i-1',
    definitionId: 'spesen',
    definitionName: 'Spesen',
    step: 'freigabe_1',
    title: 'Freigabe Leitung',
    role: 'leitung',
    level: 1,
    subjectType: null,
    subjectId: null,
    requestedAt: '2026-01-02T08:00:00+00:00',
    dueAt: '2026-01-09T08:00:00+00:00',
    overdue: true,
  };
  const submitted = { step: 'formular', type: 'text' };
  await page.route(`${HOST}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const decided = decisions.length > 0;
    switch (path) {
      case '/':
        return route.fulfill({
          contentType: 'text/html',
          headers: { 'Content-Security-Policy': CSP },
          body: page$('<wf-approvals api-base="/api"></wf-approvals>'),
        });
      case '/wf-elements.js':
        return route.fulfill({ contentType: 'text/javascript', body: BUNDLE });
      case '/app.js':
        return route.fulfill({ contentType: 'text/javascript', body: APP });
      case '/api/approvals':
        return route.fulfill({
          json: decided ? { approvals: [], total: 0 } : { approvals: [item], total: 1 },
        });
      case '/api/approvals/7/approve':
        expect(request.headers()['x-csrf-token']).toBe('geheim');
        decisions.push(request.postDataJSON());
        return route.fulfill({ json: { id: 'i-1', status: 'completed', currentStep: 'ende' } });
      case '/api/approvals/7':
        return route.fulfill({
          json: {
            ...item,
            state: decided ? 'approved' : 'open',
            decidedAt: decided ? '2026-01-10T08:00:00+00:00' : null,
            decidedBy: decided ? { id: 'lea', name: 'Lea' } : null,
            comment: decided ? 'In Ordnung' : null,
            instanceStatus: decided ? 'completed' : 'waiting_event',
            canDecide: !decided,
            blockedReason: decided ? 'not_open' : null,
            fields: [
              { ...submitted, name: 'zweck', label: 'Zweck', value: 'a'.repeat(200) },
              { ...submitted, name: 'iban', label: 'IBAN', hidden: true },
            ],
            previous: [],
          },
        });
      default:
        return route.fulfill({ status: 404, body: '' });
    }
  });
  await page.goto(`${HOST}/`);
  return { errors, decisions };
}

test.describe('Web Components ohne Framework', () => {
  test('Trusted Types: `lit-html` und `dompurify` genügen', async ({ page }) => {
    const { errors } = await serve(
      page,
      page$(RUNNER),
      `${CSP}; require-trusted-types-for 'script'; trusted-types lit-html dompurify`,
    );
    await expect(page.locator('wf-runner b')).toHaveText('1250');
    expect(errors).toEqual([]);
  });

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
    await turboRestore(page);
    await expect(page.locator('wf-runner')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Senden' })).toBeVisible();
    expect(polls()).toBe(2);
    await expectAbortOnTurbo(page, '**/current-step', () =>
      page.locator('wf-runner').evaluate((e: any) => void e.refresh()),
    );
    await expect(page.getByRole('button', { name: 'Senden' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Freigabe: Liste, Angaben, Rückfrage mit Fokusfalle und Entscheid', async ({ page }) => {
    const { errors, decisions } = await serveApprovals(page);
    await expect(page.getByRole('heading', { level: 2, name: 'Meine Freigaben' })).toBeVisible();
    await page.getByRole('button', { name: 'Freigabe Leitung' }).click();
    const title = page.getByRole('heading', { level: 2, name: 'Freigabe Leitung' });
    await expect(title).toBeFocused();
    await expect(page.getByRole('definition').filter({ hasText: 'Verborgen' })).toBeVisible();

    const approve = page.getByRole('button', { name: 'Freigeben' });
    await approve.click();
    const dialog = page.getByRole('dialog', { name: '«Freigabe Leitung» freigeben?' });
    const comment = dialog.getByRole('textbox', { name: 'Kommentar (freiwillig)' });
    await expect(comment).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(approve).toBeFocused();
    expect(decisions).toEqual([]);

    await approve.click();
    await comment.fill('In Ordnung');
    await dialog.getByRole('button', { name: 'Freigeben' }).click();
    await expect(page.getByText('Freigegeben von Lea')).toBeVisible();
    await expect(title).toBeFocused();
    expect(decisions).toEqual([{ comment: 'In Ordnung' }]);

    await page.getByRole('button', { name: 'Zurück zur Liste' }).click();
    await expect(page.getByText('Zurzeit wartet nichts auf eine Freigabe.')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Turbo: Freigaben laden nach dem Cache neu, die offene Rückfrage ist weg', async ({
    page,
  }) => {
    const { errors, decisions } = await serveApprovals(page);
    await page.getByRole('button', { name: 'Freigabe Leitung' }).click();
    await page.getByRole('button', { name: 'Freigeben' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const loaded = page.waitForRequest('**/api/approvals?**');
    await turboRestore(page);
    await loaded;
    await expect(page.locator('wf-approvals')).toHaveCount(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // Auch die neue Anzeige ist bedienbar.
    await page.getByRole('button', { name: 'Freigabe Leitung' }).click();
    await expect(page.getByRole('button', { name: 'Ablehnen' })).toBeVisible();
    expect(decisions).toEqual([]);

    await page.getByRole('button', { name: 'Zurück zur Liste' }).click();
    await expect(page.getByRole('button', { name: 'Freigabe Leitung' })).toBeVisible();
    await expectAbortOnTurbo(page, '**/api/approvals?**', () =>
      page.locator('wf-approvals').evaluate((e: any) => void e.refresh()),
    );
    await expect(page.getByRole('button', { name: 'Freigabe Leitung' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Freigabe bei 320 px: nichts ragt hinaus, Ziele sind gross genug', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await serveApprovals(page);
    const check = async (): Promise<void> => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
      for (const button of await page.getByRole('button').all()) {
        expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
    };
    await page.getByRole('button', { name: 'Freigabe Leitung' }).waitFor();
    await check();
    await page.getByRole('button', { name: 'Freigabe Leitung' }).click();
    await page.getByRole('button', { name: 'Ablehnen' }).click();
    const box = (await page.getByRole('dialog').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await check();
  });
});
