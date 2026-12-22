import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, Page, Request, Route } from '@playwright/test';

/**
 * Eine Seite ohne Framework für die Elemente aus `wf-admin.js` (#76), wie in `elements-admin.spec.ts`:
 * fertiges Bundle, strenge Content-Security-Policy samt Trusted Types, API und Seite liefert der Test
 * selbst.
 */
export const HOST = 'http://localhost:4997';
const read = (path: string): string => readFileSync(join(__dirname, '..', path), 'utf8');
export const BUNDLE = read('dist/workflow-elements/wf-admin.js');
const TOKENS = read('projects/workflow-client/src/lib/styles/tokens.css');
const APP = `
  import { configureWorkflowElements } from '/wf-admin.js';
  configureWorkflowElements({ apiBase: '/api', headers: () => ({ 'X-CSRF-TOKEN': 'geheim' }) });
  window.events = [];
  for (const name of ['wf-instances-change', 'wf-publication-change', 'wf-source-change']) {
    document.addEventListener(name, (e) => window.events.push(e.detail));
  }`;
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'nonce-test'; connect-src 'self'; " +
  "require-trusted-types-for 'script'; trusted-types lit-html";

export type Theme = 'hell' | 'dunkel';
const pageHtml = (body: string, theme: Theme): string => `<!doctype html><html lang="de"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Host</title>
  <style nonce="test">${TOKENS}
    body { margin: 0; padding: 8px; background: var(--wfb-bg); color: var(--wfb-text); }</style>
  <script type="module" src="/app.js"></script></head>
  <body class="wf" data-theme="${theme}"><main><h1>Host</h1>${body}</main></body></html>`;

/** `/` zeigt `body`; Anfragen an die API beantwortet `api`. Liefert, was der Browser an Fehlern meldet. */
export async function serveAdmin(
  page: Page,
  body: string,
  theme: Theme,
  api: (route: Route, request: Request, url: URL) => Promise<void>,
): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (m) => void (m.type() === 'error' && errors.push(m.text())));
  page.on('pageerror', (e) => errors.push(e.message));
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
    return api(route, request, url);
  });
  await page.goto(`${HOST}/`);
  return errors;
}

/**
 * Was über den Fensterrand ragt, und Ziele unter 44 px. Die Breite der Seite allein genügt nicht: Das
 * Element ist ein Container (`container-type`), der Überstand ist dann abgeschnitten statt scrollbar.
 */
export async function misfits(page: Page, element: string): Promise<string[]> {
  return page.locator(element).evaluate((el) => {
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
    const targets = 'a, button, input, select, textarea, summary';
    for (const target of el.shadowRoot!.querySelectorAll<HTMLElement>(targets)) {
      // Bei einem Kästchen zählt die ganze Beschriftung.
      const box = (target.closest('label') ?? target).getBoundingClientRect();
      if (box.height < 44) {
        out.push(target.id || target.textContent!.trim());
      }
    }
    return out;
  });
}

/** Die Seite passt; mit Gegenprobe, dass die Messung auch Inhalt weit unterhalb des Fensters sieht. */
export async function expectFits(page: Page, element: string): Promise<void> {
  expect(await misfits(page, element)).toEqual([]);
  await page.locator(element).evaluate((el) => {
    const wide = document.createElement('p');
    wide.style.width = '3000px';
    el.shadowRoot!.append(wide);
  });
  expect(await misfits(page, element)).toHaveLength(1);
  await page.locator(element).evaluate((el) => el.shadowRoot!.lastChild!.remove());
}

/** Verstösse gegen WCAG 2.1 A und AA. */
export async function violations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`);
}
