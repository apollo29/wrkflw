import { AxeBuilder } from '@axe-core/playwright';
import { APIRequestContext, expect, Page, test } from '@playwright/test';

/** «Meine Freigaben» im Angular-Client (#45) gegen die echte API; Personen wie in der Demo-Leiste. */
type Person = 'team' | 'leitung' | 'finanzen';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('console', (m) => void (m.type() === 'error' && errors.push(m.text())));
  page.on('pageerror', (e) => errors.push(e.message));
});

async function as(page: Page, person: Person): Promise<void> {
  await page.goto('/freigaben');
  const select = page.getByRole('combobox', { name: 'Angemeldet als' });
  // Die Auswahl lädt die Seite neu.
  await Promise.all([page.waitForEvent('load'), select.selectOption(person)]);
  await expect(select).toHaveValue(person);
}

/** Reicht Spesen über die API ein und liefert die ID des Durchlaufs. */
async function submit(request: APIRequestContext, person: Person, purpose: string) {
  const headers = { 'X-Demo-Person': person };
  const started = await request.post('/api/workflows/spesen/instances', { headers, data: {} });
  expect(started.ok()).toBe(true);
  const { id } = (await started.json()) as { id: string };
  const sent = await request.post(`/api/instances/${id}/events`, {
    headers,
    data: {
      event: 'einreichen',
      payload: { zweck: purpose, betrag: 120, iban: 'CH93-GEHEIM' },
    },
  });
  expect(sent.ok()).toBe(true);
  return id;
}

const statusOf = async (request: APIRequestContext, id: string): Promise<string> =>
  ((await (await request.get(`/api/instances/${id}`)).json()) as { status: string }).status;

/** Öffnet die Freigabe des Durchlaufs aus der Liste. */
async function open(page: Page, person: Person, instanceId: string): Promise<void> {
  const res = await page.request.get('/api/approvals?limit=200', {
    headers: { 'X-Demo-Person': person },
  });
  const { approvals } = (await res.json()) as { approvals: { id: number; instanceId: string }[] };
  const { id } = approvals.find((a) => a.instanceId === instanceId)!;
  await page.locator(`a[href="/freigaben/${id}"]`).click();
  await expect(page).toHaveURL(`/freigaben/${id}`);
  await expect(page.locator('wf-approval').getByText('Eingereichte Angaben')).toBeVisible();
}

async function decide(page: Page, button: 'Freigeben' | 'Ablehnen', comment: string) {
  await page.getByRole('button', { name: button }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill(comment);
  await dialog.getByRole('button', { name: button }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: button })).toHaveCount(0);
}

async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

test.describe('Freigaben im Angular-Client', () => {
  test('zwei Stufen freigeben, heikle Angaben bleiben verborgen', async ({ page }) => {
    const purpose = `Angular Hotel ${Date.now()}`;
    const id = await submit(page.request, 'team', purpose);
    await as(page, 'leitung');
    await open(page, 'leitung', id);
    await expect(page.getByText(purpose)).toBeVisible();
    await expect(page.getByText('CH93-GEHEIM')).toHaveCount(0);
    await decide(page, 'Freigeben', 'In Ordnung');
    expect(await statusOf(page.request, id)).toBe('waiting_event');

    await as(page, 'finanzen');
    await open(page, 'finanzen', id);
    await expect(page.getByText('In Ordnung')).toBeVisible();
    await decide(page, 'Freigeben', '');
    expect(await statusOf(page.request, id)).toBe('completed');
    await page.getByRole('link', { name: 'Zurück zur Liste' }).click();
    await expect(page.locator('wf-approvals').getByRole('heading')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Ablehnen beendet den Durchlauf', async ({ page }) => {
    const id = await submit(page.request, 'team', 'Zirkus');
    await as(page, 'leitung');
    await open(page, 'leitung', id);
    await decide(page, 'Ablehnen', 'Privat');
    expect(await statusOf(page.request, id)).toBe('rejected');
    expect(errors).toEqual([]);
  });

  test('Vier Augen: wer eingereicht hat, gibt nicht frei', async ({ page }) => {
    const id = await submit(page.request, 'leitung', 'Eigene Reise');
    await as(page, 'leitung');
    await open(page, 'leitung', id);
    await expect(page.getByText('Wer Angaben eingereicht hat')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Freigeben' })).toHaveCount(0);
    // Auch an der Oberfläche vorbei weist der Server ab.
    const approval = new URL(page.url()).pathname.split('/').pop();
    const forced = await page.request.post(`/api/approvals/${approval}/approve`, {
      headers: { 'X-Demo-Person': 'leitung' },
      data: { comment: null },
    });
    expect(forced.status()).toBe(403);
    expect(await statusOf(page.request, id)).toBe('waiting_event');
  });

  for (const [width, colorScheme] of [
    [320, 'light'],
    [1280, 'dark'],
  ] as const) {
    test(`axe: Liste, Freigabe und Rückfrage, ${width} px, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: 800 });
      const id = await submit(page.request, 'team', 'a'.repeat(200));
      await as(page, 'leitung');
      await expect(page.locator('wf-approvals a').first()).toBeVisible();
      await expectAccessible(page);
      await open(page, 'leitung', id);
      await expectAccessible(page);
      await page.getByRole('button', { name: 'Freigeben' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectAccessible(page);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    });
  }
});
