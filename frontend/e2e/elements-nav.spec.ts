import { expect, Page, test } from '@playwright/test';
import { expectFits, serveAdmin, Theme, violations } from './admin-page';
import { turboRestore } from './turbo';

/** Navigation der Verwaltung auf einer Seite ohne Framework (#76). */
const NAV = 'wf-admin-nav';

async function serve(page: Page, theme: Theme = 'hell', capabilities: object | null = {}) {
  const urls =
    'overview-url="/workflows" instances-url="/instanzen" templates-url="/vorlagen" ' +
    'publications-url="/oeffentlich" data-sources-url="/datenquellen"';
  return serveAdmin(page, `<${NAV} current="instances" ${urls}></${NAV}>`, theme, (route) =>
    capabilities === null
      ? route.fulfill({ status: 403, json: { error: { code: 'forbidden', message: '' } } })
      : route.fulfill({ json: { dataSources: true, publications: true, ...capabilities } }),
  );
}

test.describe('Navigation ohne Framework', () => {
  test('gewöhnliche Links per Tastatur; die offene Seite ist markiert', async ({ page }) => {
    const errors = await serve(page);
    const nav = page.getByRole('navigation', { name: 'Bereiche' });
    await expect(nav.getByRole('link')).toHaveText([
      'Workflows',
      'Instanzen',
      'Vorlagen',
      'Veröffentlichungen',
      'Datenquellen',
    ]);
    await expect(nav.getByRole('link', { name: 'Instanzen' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await turboRestore(page);
    await expect(nav.getByRole('link')).toHaveCount(5);
    await nav.getByRole('link', { name: 'Datenquellen' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('/datenquellen')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('ohne eingerichtete Teile oder ohne Recht fehlen deren Links', async ({ page }) => {
    await serve(page, 'hell', { publications: false });
    await expect(page.getByRole('link', { name: 'Datenquellen' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Veröffentlichungen' })).toHaveCount(0);
    await page.unrouteAll();
    await serve(page, 'hell', null);
    await expect(page.getByRole('link')).toHaveText(['Workflows', 'Instanzen', 'Vorlagen']);
  });

  for (const width of [320, 768, 1280]) {
    for (const theme of ['hell', 'dunkel'] as const) {
      test(`${width} px, ${theme}: nichts ragt hinaus, axe ohne Befund`, async ({ page }) => {
        await page.setViewportSize({ width, height: 640 });
        await serve(page, theme);
        await expect(page.getByRole('link')).toHaveCount(5);
        expect(await violations(page)).toEqual([]);
        await expectFits(page, NAV);
      });
    }
  }
});
