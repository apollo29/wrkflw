import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { expectAbortOnTurbo, turboRestore } from './turbo';

/**
 * Durchläufe auf einer Seite ohne Framework (#76), wie `elements-admin.spec.ts`: fertiges Bundle,
 * strenge Content-Security-Policy samt Trusted Types, API und Seite liefert der Test selbst.
 */
const HOST = 'http://localhost:4997';
const read = (path: string): string => readFileSync(join(__dirname, '..', path), 'utf8');
const BUNDLE = read('dist/workflow-elements/wf-admin.js');
const TOKENS = read('projects/workflow-client/src/lib/styles/tokens.css');
const APP = `
  import { configureWorkflowElements } from '/wf-admin.js';
  configureWorkflowElements({ apiBase: '/api', headers: () => ({ 'X-CSRF-TOKEN': 'geheim' }) });
  window.events = [];
  document.addEventListener('wf-instances-change', (e) => window.events.push(e.detail));`;
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'nonce-test'; connect-src 'self'; " +
  "require-trusted-types-for 'script'; trusted-types lit-html";

type Theme = 'hell' | 'dunkel';
const pageHtml = (body: string, theme: Theme): string => `<!doctype html><html lang="de"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Host</title>
  <style nonce="test">${TOKENS}
    body { margin: 0; padding: 8px; background: var(--wfb-bg); color: var(--wfb-text); }</style>
  <script type="module" src="/app.js"></script></head>
  <body class="wf" data-theme="${theme}"><main><h1>Host</h1>${body}</main></body></html>`;

const LONG = 'Donaudampfschifffahrtsgesellschaftskapitän'.repeat(3);

async function serve(
  page: Page,
  body = '<wf-instances instance-url="/durchlauf/{id}"></wf-instances>',
  theme: Theme = 'hell',
) {
  const errors: string[] = [];
  const cancelled: string[] = [];
  page.on('console', (m) => void (m.type() === 'error' && errors.push(m.text())));
  page.on('pageerror', (e) => errors.push(e.message));
  const list = Array.from({ length: 60 }, (_, n) => ({
    id: `i-${n}`,
    definitionId: 'antrag',
    definitionVersion: 3,
    definitionName: n === 1 ? LONG : 'Antrag prüfen',
    currentStep: n === 1 ? LONG : 'pruefen',
    status: n === 0 ? 'waiting_event' : n === 1 ? 'failed' : 'completed',
    subjectType: 'antrag',
    subjectId: n === 1 ? LONG : `A-${n}`,
    wakeAt: n === 1 ? '2026-10-31T08:12:00Z' : null,
    lastError: n === 1 ? `Mailversand: ${LONG}` : null,
    createdAt: '2026-10-30T10:00:00Z',
    updatedAt: '2026-10-31T08:12:00Z',
  }));
  await page.route(`${HOST}/**`, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (path === '/wf-admin.js' || path === '/app.js') {
      const code = path === '/app.js' ? APP : BUNDLE;
      return route.fulfill({ contentType: 'text/javascript', body: code });
    }
    if (!path.startsWith('/api/')) {
      return route.fulfill({
        contentType: 'text/html',
        headers: { 'Content-Security-Policy': CSP },
        body: pageHtml(path === '/' ? body : `<p>${path}</p>`, theme),
      });
    }
    expect(request.headers()['x-csrf-token']).toBe('geheim');
    if (path === '/api/workflows') {
      const steps = [{ name: 'pruefen', kind: 'interactive', transitions: [] }];
      return route.fulfill({
        json: { definitions: [{ id: 'antrag', structure: { startStep: 'pruefen', steps } }] },
      });
    }
    if (path === '/api/instances') {
      const status = url.searchParams.get('status');
      const offset = Number(url.searchParams.get('offset'));
      const counts: Record<string, number> = {};
      list.forEach((i) => (counts[i.status] = (counts[i.status] ?? 0) + 1));
      return route.fulfill({
        json: {
          instances: list
            .filter((i) => status === null || i.status === status)
            .slice(offset, offset + Number(url.searchParams.get('limit'))),
          counts,
        },
      });
    }
    const id = path.split('/')[3];
    if (path.endsWith('/history')) {
      const at = '2026-10-30T16:31:00Z';
      return route.fulfill({
        json: {
          instanceId: id,
          history: [
            { kind: 'start', step: 'a', detail: { contextKeys: ['antrag_id'] }, at },
            { kind: 'error', step: 'mail', detail: { message: LONG }, at },
          ],
        },
      });
    }
    cancelled.push(id);
    list.find((i) => i.id === id)!.status = 'cancelled';
    return route.fulfill({ json: { id, status: 'cancelled', currentStep: 'pruefen' } });
  });
  await page.goto(`${HOST}/`);
  await expect(page.locator('[data-instance="i-0"]')).toBeVisible();
  return { errors, cancelled };
}

/**
 * Was über den Fensterrand ragt, und Ziele unter 44 px. Die Breite der Seite allein genügt nicht: Das
 * Element ist ein Container (`container-type`), der Überstand ist dann abgeschnitten statt scrollbar.
 */
async function misfits(page: Page): Promise<string[]> {
  return page.locator('wf-instances').evaluate((el) => {
    const out: string[] = [];
    const over = document.documentElement.scrollWidth - window.innerWidth;
    if (over > 0) {
      out.push(`Seite ${over} px zu breit`);
    }
    const content = document.createRange();
    content.selectNodeContents(el.shadowRoot!);
    const right = Math.max(...Array.from(content.getClientRects(), (r) => r.right));
    if (right > window.innerWidth) {
      out.push(`Inhalt bis ${right} px`);
    }
    for (const target of el.shadowRoot!.querySelectorAll('a, button')) {
      if (target.getBoundingClientRect().height < 44) {
        out.push(target.textContent!.trim());
      }
    }
    return out;
  });
}

async function violations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`);
}

const history = (page: Page, id: string) => page.locator(`[data-instance="${id}"] [data-history]`);

test.describe('Durchläufe ohne Framework', () => {
  test('das Bundle bringt kein TipTap mit', () => {
    expect(BUNDLE).not.toContain('ProseMirror');
    expect(BUNDLE.length).toBeLessThan(200_000);
  });

  test('filtern, nachladen, Verlauf ansehen, per Tastatur abbrechen', async ({ page }) => {
    const { errors, cancelled } = await serve(page);
    await expect(page.getByRole('row')).toHaveCount(
      // Schmal entfällt die Kopfzeile; die Beschriftung steht dann vor dem Wert.
      (await page.locator('thead').isVisible()) ? 51 : 50,
    );
    await page.getByRole('button', { name: 'Weitere laden' }).click();
    await expect(page.locator('[data-instance]')).toHaveCount(60);
    await expect(history(page, 'i-50')).toBeFocused();

    const filter = page.getByRole('group', { name: 'Filter nach Status' });
    await filter.getByRole('button', { name: 'Wartet auf eine Rückmeldung' }).click();
    await expect(page.locator('[data-instance]')).toHaveCount(1);
    await expect(page.locator('wf-instances')).toHaveAttribute('status', 'waiting_event');
    expect(await page.evaluate('window.events')).toEqual([{ status: 'waiting_event' }]);

    await history(page, 'i-0').click();
    await expect(page.getByText('Gestartet · Startkontext: antrag_id')).toBeVisible();
    const cancel = page.getByRole('button', { name: 'Durchlauf abbrechen' });
    await cancel.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Durchlauf abbrechen?' });
    await expect(dialog.getByRole('button', { name: 'Weiterlaufen lassen' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(cancel).toBeFocused();
    expect(cancelled).toEqual([]);
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Abbrechen', exact: true }).click();
    await expect(page.getByText('Durchlauf abgebrochen.')).toBeVisible();
    await expect(page.getByText('Keine Durchläufe mit diesem Status.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Durchläufe' })).toBeFocused();
    expect(cancelled).toEqual(['i-0']);
    expect(errors).toEqual([]);
  });

  test('«Bearbeiten» ist ein gewöhnlicher Link', async ({ page }) => {
    await serve(page);
    await page.getByRole('link', { name: 'Bearbeiten: Antrag prüfen A-0' }).click();
    await expect(page).toHaveURL(`${HOST}/durchlauf/i-0`);
  });

  test('Turbo: Seite aus dem Cache lädt neu, offene Anfragen enden', async ({ page }) => {
    const { errors, cancelled } = await serve(page);
    await history(page, 'i-0').click();
    await page.getByRole('button', { name: 'Durchlauf abbrechen' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await turboRestore(page);
    await expect(page.locator('[data-instance="i-0"]')).toBeVisible();
    await expect(page.locator('wf-instances')).toHaveCount(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(cancelled).toEqual([]);

    const refresh = () =>
      page.locator('wf-instances').evaluate((e: any) => {
        void e.refresh();
      });
    await expectAbortOnTurbo(page, /\/api\/instances\?/, refresh);
    await expect(page.locator('[data-instance="i-0"]')).toBeVisible();
    await expectAbortOnTurbo(page, '**/api/workflows', refresh);
    await expect(page.locator('[data-instance="i-0"]')).toBeVisible();
    await expectAbortOnTurbo(page, '**/history', () => history(page, 'i-0').click());
    await expect(page.locator('[data-instance="i-0"]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  for (const width of [320, 768, 1280]) {
    for (const theme of ['hell', 'dunkel'] as const) {
      test(`${width} px, ${theme}: nichts ragt hinaus, axe ohne Befund`, async ({ page }) => {
        await page.setViewportSize({ width, height: 640 });
        await serve(page, undefined, theme);
        await history(page, 'i-1').click();
        await expect(page.locator('.history li')).toHaveCount(2);
        expect(await misfits(page)).toEqual([]);
        // Gegenprobe: Die Messung sieht auch einen Inhalt weit unterhalb des Fensters.
        await page.locator('wf-instances').evaluate((el) => {
          const wide = document.createElement('p');
          wide.style.width = '3000px';
          el.shadowRoot!.append(wide);
        });
        expect(await misfits(page)).toHaveLength(1);
        await page.locator('wf-instances').evaluate((el) => el.shadowRoot!.lastChild!.remove());
        expect(await violations(page)).toEqual([]);

        // Fehler und offene Rückfrage.
        await page.route('**/cancel', (route) => route.fulfill({ status: 500 }));
        await history(page, 'i-0').click();
        const cancel = page.getByRole('button', { name: 'Durchlauf abbrechen' });
        await cancel.click();
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('button', { name: 'Abbrechen', exact: true }).click();
        await expect(page.getByRole('alert')).toContainText('Erneut versuchen');
        await cancel.click();
        await expect(dialog).toBeVisible();
        expect(await violations(page)).toEqual([]);
        expect(await misfits(page)).toEqual([]);
      });
    }
  }
});
