import { expect, Page, test } from '@playwright/test';
import { BUNDLE, expectFits, HOST, misfits, serveAdmin, Theme, violations } from './admin-page';
import { expectAbortOnTurbo, turboRestore } from './turbo';

/** Durchläufe auf einer Seite ohne Framework (#76). */
const LONG = 'Donaudampfschifffahrtsgesellschaftskapitän'.repeat(3);

async function serve(
  page: Page,
  body = '<wf-instances instance-url="/durchlauf/{id}"></wf-instances>',
  theme: Theme = 'hell',
) {
  const cancelled: string[] = [];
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
  const errors = await serveAdmin(page, body, theme, (route, _, url) => {
    const path = url.pathname;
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
  await expect(page.locator('[data-instance="i-0"]')).toBeVisible();
  return { errors, cancelled };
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
        // Zwei axe-Läufe und mehrere Klicks: auf einem ausgelasteten Rechner mehr als 30 Sekunden.
        test.slow();
        await page.setViewportSize({ width, height: 640 });
        await serve(page, undefined, theme);
        await history(page, 'i-1').click();
        await expect(page.locator('.history li')).toHaveCount(2);
        await expectFits(page, 'wf-instances');
        // Schmal ein Block je Zeile mit Beschriftung, breit eine Tabelle mit Kopfzeile.
        const table = width === 1280;
        await expect(page.locator('thead')).toBeVisible({ visible: table });
        await expect(page.locator('.col').first()).toBeVisible({ visible: !table });
        // ID und Fehlertext stehen auf eigener Zeile, bündig mit dem Wert darüber.
        const row = page.locator('[data-instance="i-1"]');
        for (const [above, below] of [
          ['[part=name]', '[part=hint]'],
          ['[part=pill]', '[part=error]'],
        ]) {
          const a = (await row.locator(above).first().boundingBox())!;
          const b = (await row.locator(below).first().boundingBox())!;
          expect(b.y).toBeGreaterThanOrEqual(a.y + a.height - 1);
          expect(Math.abs(b.x - a.x)).toBeLessThan(2);
        }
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
        expect(await misfits(page, 'wf-instances')).toEqual([]);
      });
    }
  }
});
