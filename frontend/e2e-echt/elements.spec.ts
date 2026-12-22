import { AxeBuilder } from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Web Components gegen das echte Backend (#45), auf einer Seite ohne Framework. Bundles und Seite
 * liefert der Test, die API kommt über denselben Ursprung wie bei der Demo.
 */
const read = (path: string): string => readFileSync(join(__dirname, '..', path), 'utf8');
const TOKENS = read('projects/workflow-client/src/lib/styles/tokens.css');

type Theme = 'hell' | 'dunkel';

async function open(page: Page, body: string, theme: Theme = 'hell'): Promise<void> {
  await page.route(/\/wf-[a-z]+\.js$/, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: read(`dist/workflow-elements${new URL(route.request().url()).pathname}`),
    }),
  );
  await page.route('**/host', (route) =>
    route.fulfill({
      contentType: 'text/html',
      headers: {
        'Content-Security-Policy':
          "default-src 'none'; script-src 'self'; style-src 'nonce-t'; connect-src 'self'; img-src 'self'",
      },
      body: `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Host</title>
        <meta name="viewport" content="width=device-width">
        <style nonce="t">${TOKENS}
          body { margin: 0; padding: 8px; background: var(--wfb-bg); color: var(--wfb-text); }</style>
        <script type="module" src="/wf-templates.js"></script>
        <script type="module" src="/wf-editor.js"></script></head>
        <body class="wf" data-theme="${theme}">
        <main><h1>Host</h1>${body}</main></body></html>`,
    }),
  );
  await page.goto('/host');
}

/** Keine Verstösse gegen WCAG 2.1 A und AA. */
async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

async function expectFits(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
}

const TEMPLATES = '<wf-templates api-base="/api"></wf-templates>';

test.describe('<wf-templates> gegen das echte Backend', () => {
  test('anlegen, vergebene ID, veralteter Stand, löschen', async ({ page }) => {
    const url = '/api/templates/el-neu';
    const stored = async () =>
      ((await (await page.request.get(url)).json()) as { name: string }).name;
    const foreign = async (name: string) =>
      expect((await page.request.post(url, { data: { name, type: 'email' } })).ok()).toBe(true);
    const name = page.getByRole('textbox', { name: 'Name', exact: true });
    const save = page.getByRole('button', { name: 'Speichern', exact: true });
    const stale = page.getByRole('dialog', { name: 'Vorlage inzwischen geändert' });

    await open(page, TEMPLATES);
    await expect(page.getByRole('button', { name: /antrag-ok|Antrag/ }).first()).toBeVisible();
    await page.getByRole('button', { name: '+ Vorlage' }).click();
    await page.getByRole('textbox', { name: /^ID/ }).fill('antrag-ok');
    await name.fill('Meine');
    await save.click();
    await expect(page.getByText('Diese ID gibt es schon.')).toBeVisible();
    await page.getByRole('textbox', { name: /^ID/ }).fill('el-neu');
    await save.click();
    await expect(page.getByText('Gespeichert: el-neu.')).toBeVisible();

    await foreign('Fremd');
    await name.fill('Meine 2');
    await save.click();
    await stale.getByRole('button', { name: 'Abbrechen' }).click();
    expect(await stored()).toBe('Fremd');
    await expect(name).toHaveValue('Meine 2');
    await save.click();
    await stale.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(page.getByText('Gespeichert: el-neu.')).toBeVisible();
    expect(await stored()).toBe('Meine 2');

    await page.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect.poll(async () => (await page.request.get(url)).status()).toBe(404);
  });
});

test.describe('<wf-editor> gegen das echte Backend', () => {
  const steps = { start: { type: 'interactive', ui: { title: 'Start' }, transitions: [] } };
  const post = (page: Page, id: string, name: string) =>
    page.request.post(`/api/workflows/${id}`, {
      data: { definition: { id, startStep: 'start', steps }, name, status: 'draft' },
    });

  test('Freigabe anlegen, vergebene ID, veralteter Stand', async ({ page }) => {
    const get = async () =>
      (await (await page.request.get('/api/workflows/el-ablauf')).json()) as {
        definition: { name: string; steps: Record<string, object> };
      };
    await open(page, '<wf-editor api-base="/api"></wf-editor>');
    await page.getByRole('textbox', { name: 'Workflow-ID' }).fill('antrag-pruefung');
    await page.getByRole('button', { name: /^Interaktiv Hält/ }).click();
    await page.getByRole('button', { name: /^Freigabe Wartet/ }).click();
    await page.getByRole('textbox', { name: 'Rolle' }).fill('leitung');
    await page.getByRole('spinbutton', { name: /^Frist/ }).fill('5');
    await page.getByRole('combobox', { name: /^Status/ }).selectOption('draft');
    const save = page.getByRole('button', { name: 'Speichern', exact: true });
    await save.click();
    await expect(page.getByText('Die ID «antrag-pruefung» ist schon vergeben.')).toBeVisible();
    await page.getByRole('textbox', { name: 'Workflow-ID' }).fill('x'.repeat(65));
    await save.click();
    await expect(page.getByText('Workflow-ID: Höchstens 64 Zeichen.')).toBeVisible();
    await page.getByRole('textbox', { name: 'Workflow-ID' }).fill('el-ablauf');
    await save.click();
    await expect(page.getByText('Gespeichert: el-ablauf v1 (entwurf).')).toBeVisible();
    expect(Object.values((await get()).definition.steps)).toContainEqual(
      expect.objectContaining({ type: 'approval', role: 'leitung', dueDays: 5 }),
    );

    expect((await post(page, 'el-ablauf', 'Fremd')).ok()).toBe(true);
    await page.getByRole('textbox', { name: 'Anzeigename' }).fill('Meine');
    await save.click();
    const stale = page.getByRole('dialog', { name: 'Workflow inzwischen geändert' });
    await stale.getByRole('button', { name: 'Abbrechen' }).click();
    expect((await get()).definition.name).toBe('Fremd');
    await expect(page.getByText('Ungespeicherte Änderungen')).toBeVisible();
    await save.click();
    await stale.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(page.getByText('Gespeichert: el-ablauf v1 (entwurf).')).toBeVisible();
    expect((await get()).definition.name).toBe('Meine');
  });

  test('jeder Schritt aus dem Seed übersteht das Speichern unverändert', async ({ page }) => {
    const get = async () =>
      (await (await page.request.get('/api/workflows/antrag-pruefung')).json()) as {
        definition: { name: string; steps: object };
      };
    const before = (await get()).definition;
    await open(page, '<wf-editor api-base="/api" definition-id="antrag-pruefung"></wf-editor>');
    for (const name of Object.keys(before.steps)) {
      await page
        .locator(`[data-step="${name}"]`)
        .getByRole('button', { name, exact: true })
        .click();
      await expect(page.getByRole('textbox', { name: 'Schrittname' })).toHaveValue(name);
    }
    await expect(page.getByText('Ungespeicherte Änderungen')).toHaveCount(0);
    await page.getByRole('textbox', { name: 'Anzeigename' }).fill('Rundlauf');
    await page.getByRole('combobox', { name: /^Status/ }).selectOption('draft');
    await page.getByRole('button', { name: 'Speichern', exact: true }).click();
    await expect(page.getByText(/^Gespeichert: antrag-pruefung/)).toBeVisible();
    expect((await get()).definition).toEqual({ ...before, name: 'Rundlauf' });
  });
});

for (const theme of ['hell', 'dunkel'] as const) {
  for (const width of [320, 1280]) {
    test(`axe: Vorlagen und Editor ${theme}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await open(
        page,
        '<wf-templates api-base="/api" template-id="antrag-ok"></wf-templates>',
        theme,
      );
      await expect(page.getByRole('textbox', { name: 'Inhalt' })).toBeVisible();
      await expectAccessible(page);
      await expectFits(page);
      await page.getByRole('button', { name: 'Löschen' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectAccessible(page);

      await open(
        page,
        '<wf-editor api-base="/api" definition-id="antrag-pruefung"></wf-editor>',
        theme,
      );
      await expect(page.locator('body')).toHaveCSS(
        'color-scheme',
        theme === 'dunkel' ? 'dark' : 'light',
      );
      const steps = page.locator('[data-step]');
      await expect(steps.first()).toBeVisible();
      for (let i = 0; i < (await steps.count()); i++) {
        await steps.nth(i).getByRole('button').first().click();
        await expect(steps.nth(i).locator('[aria-current]')).toBeVisible();
        await expectAccessible(page);
        await expectFits(page);
      }
    });
  }
}
