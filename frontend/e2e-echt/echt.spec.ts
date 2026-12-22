import { AxeBuilder } from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { DEMO_HOST, MAIL_LOG } from '../playwright.echt.config';

/** Offene, nicht archivierte Anträge laut Engine («Jetzt prüfen» des Seed-Triggers). */
async function openApplications(page: Page): Promise<number> {
  const res = await page.request.post('/api/data-sources/triggers/offene-antraege/check-now');
  expect(res.ok()).toBe(true);
  return ((await res.json()) as { matches: number }).matches;
}

async function completed(page: Page): Promise<number> {
  const res = await page.request.get('/api/instances?limit=1');
  return ((await res.json()) as { counts: { completed: number } }).counts.completed;
}

function mails(): { to: string; subject: string; body: string }[] {
  return existsSync(MAIL_LOG)
    ? readFileSync(MAIL_LOG, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : [];
}

/** Keine Verstösse gegen WCAG 2.1 A und AA. */
async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

test.describe('Echtes Backend (Beispieldaten 9.13)', () => {
  test('Übersicht zeigt die Abläufe aus dem Seed mit Zählern', async ({ page }) => {
    await page.goto('/admin');
    const row = page.locator('[data-workflow="antrag-pruefung"]');
    await expect(row).toContainText('Antrag prüfen');
    await expect(row).toContainText('2 laufend · 12 gesamt');
    await expect(page.locator('[data-workflow="archivierung"]')).toBeVisible();
    await expect(page.locator('[data-workflow="mahnung"]')).toBeVisible();
  });

  test('Durchlauf bis zum Abschluss: Daten geschrieben, Mail versandt', async ({ page }) => {
    const before = await openApplications(page);
    const completedBefore = await completed(page);
    await page.goto('/durchspielen');
    await page.getByTestId('playground-workflow').selectOption('antrag-pruefung');
    await page.locator('[data-input="antrag_id"]').fill('A-1030');
    await page.getByTestId('playground-start').click();
    await expect(page.getByRole('heading', { level: 2, name: 'Antrag prüfen' })).toBeVisible();
    await expect(page.locator('wf-runner [part="value"]')).toHaveText('1250');
    await page.locator('[data-field="bemerkung"]').fill('Geprüft im echten Backend');
    await page.getByLabel('Unterlagen vollständig').check();
    await page.locator('[data-field="beleg"]').setInputFiles({
      name: 'beleg.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF'),
    });
    await expect(page.getByText('Hochgeladen: beleg.pdf')).toBeVisible();
    await page.getByRole('button', { name: 'Freigeben' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Zusammenfassung' })).toBeVisible();
    await page.getByRole('button', { name: 'Bestätigen' }).click();
    await expect(page.locator('wf-runner [data-state]')).toContainText(
      'Der Ablauf ist abgeschlossen.',
    );

    // write_data hat den Status gesetzt: A-1030 ist nicht mehr offen.
    expect(await openApplications(page)).toBe(before - 1);
    const mail = mails().find((m) => m.subject.includes('A-1030'));
    expect(mail?.to).toBe('person@example.org');
    expect(mail?.body).toContain('A-1030');

    // Der Durchlauf und der gestartete Unterablauf «archivierung» sind abgeschlossen.
    expect(await completed(page)).toBe(completedBefore + 2);
  });

  test('Freigaben: Der Runner wartet und zeigt nach «Aktualisieren», wie entschieden wurde', async ({
    page,
    browser,
  }) => {
    /** Entscheidet in der Demo ohne Framework als eine andere Person. */
    const decide = async (person: string, purpose: string, button: 'Freigeben' | 'Ablehnen') => {
      const context = await browser.newContext({ baseURL: DEMO_HOST });
      const other = await context.newPage();
      await other.goto('/');
      await other.getByRole('combobox', { name: 'Angemeldet als' }).selectOption(person);
      await other.getByRole('button', { name: 'Wechseln' }).click();
      const list = (await (await other.request.get('/api/approvals')).json()) as {
        approvals: { id: number }[];
      };
      for (const { id } of list.approvals) {
        if ((await (await other.request.get(`/api/approvals/${id}`)).text()).includes(purpose)) {
          await other.goto(`/freigaben/${id}`);
        }
      }
      await other.getByRole('button', { name: button }).click();
      const dialog = other.getByRole('dialog');
      await dialog.getByRole('textbox').fill('Geprüft');
      await dialog.getByRole('button', { name: button }).click();
      await expect(dialog).toHaveCount(0);
      await context.close();
    };
    const submit = async (purpose: string) => {
      await page.goto('/durchspielen');
      await page.getByTestId('playground-workflow').selectOption('spesen');
      await page.getByTestId('playground-start').click();
      await page.getByRole('textbox', { name: 'Zweck' }).fill(purpose);
      await page.getByLabel('Betrag in Franken').fill('120');
      await page.getByRole('textbox', { name: 'IBAN' }).fill('CH93-GEHEIM');
      await page.getByRole('button', { name: 'Einreichen' }).click();
      await expect(state).toContainText('Wartet auf eine Freigabe');
    };
    const state = page.locator('wf-runner [data-state]');
    const refresh = page.locator('wf-runner').getByRole('button', { name: 'Aktualisieren' });

    const hotel = `Angular Hotel ${Date.now()}`;
    await submit(hotel);
    await expectAccessible(page);
    await expect(page.getByRole('button', { name: 'Einreichen' })).toHaveCount(0);
    await expect(page.getByText('CH93-GEHEIM')).toHaveCount(0);
    await expect(state).toContainText('Freigabe Leitung');
    await decide('leitung', hotel, 'Freigeben');
    await refresh.click();
    await expect(state).toContainText('Freigabe Finanzen');
    await expect(state).toContainText('Wartet auf eine Freigabe');
    await decide('finanzen', hotel, 'Freigeben');
    await refresh.click();
    await expect(state).toContainText('Der Ablauf ist abgeschlossen.');

    const zirkus = `Angular Zirkus ${Date.now()}`;
    await submit(zirkus);
    await decide('leitung', zirkus, 'Ablehnen');
    await refresh.click();
    await expect(state).toContainText('Die Freigabe wurde abgelehnt.');
  });

  test('Editor: Entwurf speichern ergibt eine neue Version in der Übersicht', async ({ page }) => {
    await page.goto('/admin/workflows/antrag-pruefung');
    await expect(page.locator('wf-editor #title .pill')).toHaveText('v3');
    await page.locator('#definition-name').fill('Antrag prüfen (Entwurf)');
    await page.locator('#definition-status').selectOption('draft');
    await page.locator('[data-save]').click();
    await expect(page.locator('wf-editor .message')).toContainText(
      'Gespeichert: antrag-pruefung v4 (entwurf).',
    );
    await page.goto('/admin');
    await expect(page.locator('[data-workflow="antrag-pruefung"]')).toContainText('v4');
  });

  test('Editor: Freigabe behält Rolle und Frist; fremde Änderung fragt nach', async ({ page }) => {
    await page.goto('/admin/workflows/spesen');
    const approval = page.locator('[data-step]', { hasText: 'Freigabe' }).first();
    await approval.locator('.open').click();
    await expect(page.locator('wf-editor #role')).toHaveValue('leitung');
    await expectAccessible(page);

    const read = async () => (await page.request.get('/api/workflows/spesen')).json();
    const before = await read();
    const other = await page.request.post('/api/workflows/spesen', {
      data: { definition: before.definition, name: 'Von jemand anderem', status: 'active' },
    });
    expect(other.ok()).toBe(true);
    await page.locator('wf-editor #due-days').fill('9');
    await page.locator('[data-save]').click();
    const dialog = page.getByRole('dialog', { name: 'Workflow inzwischen geändert' });
    await dialog.getByRole('button', { name: 'Abbrechen' }).click();
    expect((await read()).definition.name).toBe('Von jemand anderem');
    await page.locator('[data-save]').click();
    await dialog.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(page.locator('wf-editor .message')).toContainText('Gespeichert: spesen');

    const after = (await read()).definition;
    const name = (await page.locator('#step-name').inputValue())!;
    const expected = structuredClone(before.definition);
    expected.steps[name].dueDays = 9;
    expect(after).toEqual(expected);
  });

  test('Vorlagen: Verwendung ablesen und neue Vorlage speichern', async ({ page }) => {
    await page.goto('/admin/vorlagen?id=antrag-ok');
    await expect(page.locator('wf-templates .usage')).toContainText('bestaetigung');
    await page.locator('[data-new]').click();
    await page.locator('#template-id').fill('echt-test');
    await page.locator('#template-name').fill('Echt');
    await page.locator('#template-subject').fill('Hallo {{antrag_id}}');
    await page.locator('wf-html-field .ProseMirror').click();
    await page.keyboard.type('Inhalt');
    await page.locator('[data-save]').click();
    await expect(page.locator('wf-templates :is([part=notice], [part=banner])')).toContainText(
      'Gespeichert: echt-test.',
    );
    const res = await page.request.get('/api/templates/echt-test');
    expect(((await res.json()) as { subject: string }).subject).toBe('Hallo {{antrag_id}}');
  });

  test('Vorlagen: veralteter Stand – abbrechen, neu laden, überschreiben', async ({ page }) => {
    const url = '/api/templates/echt-stand';
    const change = async (name: string) =>
      expect((await page.request.post(url, { data: { name, type: 'email' } })).ok()).toBe(true);
    const stored = async () =>
      ((await (await page.request.get(url)).json()) as { name: string }).name;
    const name = page.locator('#template-name');
    const save = page.locator('[data-save]');
    const stale = page.getByRole('dialog', { name: 'Vorlage inzwischen geändert' });

    await change('Alt');
    await page.goto('/admin/vorlagen?id=echt-stand');
    await expect(name).toHaveValue('Alt');
    await change('Fremd');

    await name.fill('Meine');
    await save.click();
    await expect(stale.getByRole('button', { name: 'Abbrechen' })).toBeFocused();
    await expectAccessible(page);
    await page.keyboard.press('Escape');
    await expect(stale).toHaveCount(0);
    await expect(name).toHaveValue('Meine');
    await expect(page.locator('wf-templates :is([part=notice], [part=banner])')).toContainText(
      'inzwischen geändert',
    );
    await expectAccessible(page);
    expect(await stored()).toBe('Fremd');

    // Nochmals gewählt, lädt die Liste die fremde Fassung.
    await page.locator('[data-template="echt-stand"]').click();
    await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen' }).click();
    await expect(name).toHaveValue('Fremd');
    await name.fill('Danach');
    await save.click();
    await expect(page.locator('wf-templates .actions [role=status]')).toBeEmpty();
    expect(await stored()).toBe('Danach');

    await change('Fremd 2');
    await name.fill('Meine 2');
    await save.click();
    await stale.getByRole('button', { name: 'Trotzdem speichern' }).click();
    await expect(page.locator('wf-templates :is([part=notice], [part=banner])')).toContainText(
      'Gespeichert: echt-stand.',
    );
    expect(await stored()).toBe('Meine 2');
  });

  test('Vorlagen: eine vergebene ID überschreibt nichts', async ({ page }) => {
    await page.goto('/admin/vorlagen');
    // Erst nach dem Laden der Liste angelegt, wie von jemand anderem.
    await expect(page.locator('[data-template="antrag-ok"]')).toBeVisible();
    const url = '/api/templates/echt-belegt';
    const created = await page.request.post(url, { data: { name: 'Fremd', type: 'email' } });
    expect(created.ok()).toBe(true);
    await page.locator('[data-new]').click();
    await page.locator('#template-id').fill('echt-belegt');
    await page.locator('#template-name').fill('Meine');
    await page.locator('[data-save]').click();
    await expect(page.getByText('Diese ID gibt es schon.')).toBeVisible();
    await expectAccessible(page);
    expect(await (await page.request.get(url)).json()).toMatchObject({ name: 'Fremd' });

    await page.locator('#template-id').fill('echt-frei');
    await page.locator('[data-save]').click();
    await expect(page.locator('wf-templates :is([part=notice], [part=banner])')).toContainText(
      'Gespeichert: echt-frei.',
    );
    expect(await (await page.request.get('/api/templates/echt-frei')).json()).toMatchObject({
      name: 'Meine',
    });
  });

  test('Datenquellen: interne Adresse abgewiesen, Zugangsdaten nie in Antworten', async ({
    page,
  }) => {
    const responses: string[] = [];
    page.on('response', async (r) => {
      if (r.url().includes('/api/data-sources')) {
        responses.push(await r.text().catch(() => ''));
      }
    });
    await page.goto('/admin/datenquellen');
    await expect(page.locator('[data-source="antrag-api"]')).toBeVisible();
    await page.locator('[data-new]').click();
    await page.locator('#connection-id').fill('intern');
    await page.locator('#connection-name').fill('Intern');
    await page.locator('#connection-url').fill('https://127.0.0.1');
    await page.locator('#connection-auth').selectOption('bearer');
    await page.locator('#connection-secret').fill('geheim-echt-1');
    await page.locator('[data-save]').click();
    await expect(page.locator('.field').filter({ hasText: 'Basis-URL' })).toContainText(
      /127\.0\.0\.1|intern|gesperrt|nicht erlaubt/i,
    );

    await page.goto('/admin/datenquellen?bereich=verbindungen&id=antrag-api');
    await expect(page.locator('[data-stored]')).toHaveText('Hinterlegt');
    await page.locator('[data-replace]').click();
    await page.locator('#connection-secret').fill('geheim-echt-2');
    await page.locator('[data-replace-apply]').click();
    await expect(page.locator('[part=notice], [part=banner]')).toContainText(
      'Zugangsdaten ersetzt.',
    );
    await page.locator('[data-audit]').locator('summary').click();
    await expect(page.locator('[data-audit]')).toContainText('Zugangsdaten ersetzt');
    for (const body of responses) {
      expect(body).not.toContain('geheim-echt');
    }
  });

  test('Trigger: Takt unter 5 Minuten wird abgewiesen, «Jetzt prüfen» zählt', async ({ page }) => {
    await page.goto('/admin/datenquellen?bereich=trigger&id=offene-antraege');
    await expect(page.locator('#trigger-model')).toHaveValue('antrag');
    await page.locator('[data-check]').click();
    await expect(page.locator('[data-check-result]')).toContainText(
      'Datensätze treffen aktuell zu.',
    );
    await page.locator('#trigger-every').fill('3');
    await page.locator('[data-save]').click();
    await expect(page.getByText('Mindestens 5 Minuten.').first()).toBeVisible();
    await expect(page.locator('[part=notice], [part=banner]')).toContainText(
      'Bitte die markierten Angaben prüfen.',
    );
  });
  test('API-Aufruf und Veröffentlichungen sind im Demo-Backend verdrahtet', async ({ page }) => {
    const caps = (await (await page.request.get('/api/capabilities')).json()) as Record<
      string,
      boolean
    >;
    expect(caps).toMatchObject({ dataSources: true, apiEndpoints: true, publications: true });
    const { actions } = (await (await page.request.get('/api/actions')).json()) as {
      actions: { key: string }[];
    };
    expect(actions.map((a) => a.key)).toContain('api_call');

    await page.goto('/admin/datenquellen?bereich=endpunkte');
    await page.locator('[data-new]').click();
    await page.locator('#endpoint-name').fill('antrag_melden');
    await page.locator('#endpoint-label').fill('Antrag melden');
    await page.locator('#endpoint-connection').selectOption('antrag-api');
    await page.locator('#endpoint-method').selectOption('POST');
    await page.locator('#endpoint-path').fill('/antraege/{antragId}/meldungen');
    await page
      .locator('#endpoint-schema')
      .fill('{"type":"object","required":["text"],"properties":{"text":{"type":"string"}}}');
    await page.locator('[data-save]').click();
    await expect(page.locator('[part=notice], [part=banner]')).toContainText(
      'Gespeichert: antrag_melden.',
    );
    const { endpoints } = (await (await page.request.get('/api/api-endpoints')).json()) as {
      endpoints: { name: string }[];
    };
    expect(endpoints.map((e) => e.name)).toContain('antrag_melden');

    await page.goto('/admin');
    await expect(
      page.getByRole('navigation', { name: 'Bereiche' }).getByRole('link', {
        name: 'Veröffentlichungen',
      }),
    ).toBeVisible();
  });
});
