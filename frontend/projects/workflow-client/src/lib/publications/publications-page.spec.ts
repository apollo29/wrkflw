import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideWorkflowAdmin } from '../config/config';
import { WfDialogService } from '../ui/dialog';
import { WfToastService } from '../ui/toast';
import { WfPublicationsPage } from './publications-page';

const ANMELDUNG = {
  name: 'anmeldung',
  definitionId: 'anmeldung',
  title: 'Anmeldung',
  description: 'Für die neue Saison.',
  active: true,
  validUntil: null,
  fixedInputs: { saison: '2026/27' },
  urlInputs: ['team'],
  starts: 12,
  updatedAt: '2026-12-01T10:00:00+00:00',
  url: 'https://coach.example.org/w/anmeldung',
};

const WORKFLOWS = {
  definitions: [
    { id: 'anmeldung', name: 'Anmeldung Saison', version: 2, status: 'active' },
    { id: 'kontakt', name: 'Kontakt', version: 1, status: 'active' },
    { id: 'alt', name: 'Alt', version: 1, status: 'inactive' },
  ],
};

/** `GET /workflows/anmeldung`: zwei Pflichtangaben, ein Schritt schreibt Daten. */
const ANMELDUNG_DEFINITION = {
  id: 'anmeldung',
  version: 2,
  status: 'active',
  readOnly: false,
  updatedAt: '2026-12-01T10:00:00+00:00',
  definition: {
    startStep: 'erfassen',
    inputs: [
      { name: 'team', label: 'Team', required: true, beispiel: 'Da' },
      { name: 'saison', label: 'Saison', required: true },
      { name: 'notiz', label: 'Notiz' },
    ],
    steps: {
      erfassen: { type: 'interactive', transitions: [{ to: 'ablegen', event: 'submit' }] },
      ablegen: { type: 'automatic', action: 'write_data', transitions: [] },
    },
  },
};

const KONTAKT_DEFINITION = {
  id: 'kontakt',
  version: 1,
  status: 'active',
  readOnly: false,
  updatedAt: '2026-12-01T10:00:00+00:00',
  definition: {
    startStep: 'erfassen',
    inputs: [],
    steps: { erfassen: { type: 'interactive', transitions: [] } },
  },
};

describe('WfPublicationsPage', () => {
  let http: HttpTestingController;
  let confirm: ReturnType<typeof vi.fn>;
  let harness: RouterTestingHarness;
  let el: HTMLElement;

  /** `publications`: was die Engine unter `/capabilities` meldet. */
  async function setup(url: string, publications = true): Promise<void> {
    confirm = vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api' }),
        provideRouter([{ path: 'pub', component: WfPublicationsPage }]),
        { provide: WfDialogService, useValue: { confirm } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(url);
    el = harness.routeNativeElement as HTMLElement;
    await settle();
    await reply('/api/capabilities', { dataSources: false, publications });
  }

  async function settle(): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      harness.detectChanges();
    }
  }

  async function reply(
    url: string,
    body: unknown,
    method = 'GET',
    status = 200,
  ): Promise<TestRequest[]> {
    const reqs = http.match((r) => r.url === url && r.method === method);
    expect(reqs.length, `${method} ${url}`).toBeGreaterThan(0);
    reqs.forEach((r) => r.flush(body as object, { status, statusText: 'x' }));
    await settle();
    return reqs;
  }

  async function fail(url: string, method: string, status: number, error: unknown): Promise<void> {
    http
      .expectOne((r) => r.url === url && r.method === method)
      .flush({ error }, { status, statusText: 'x' });
    await settle();
  }

  /** Liste und Workflows, wie sie nach dem Öffnen geladen werden. */
  async function lists(publications: unknown[] = [ANMELDUNG]): Promise<void> {
    await reply('/api/publications', { publications });
    await reply('/api/workflows', WORKFLOWS);
  }

  async function openAnmeldung(): Promise<void> {
    await setup('/pub?name=anmeldung');
    await lists();
    await reply('/api/publications/anmeldung', ANMELDUNG);
    await reply('/api/workflows/anmeldung', ANMELDUNG_DEFINITION);
  }

  const q = <T extends HTMLElement>(id: string): T | null =>
    el.querySelector<T>(`[data-testid="${id}"]`);
  const row = (input: string): HTMLElement =>
    el.querySelector<HTMLElement>(`[data-input="${input}"]`)!;
  async function type(target: string | HTMLInputElement, value: string): Promise<void> {
    const input = typeof target === 'string' ? q<HTMLInputElement>(target)! : target;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  }
  async function choose(id: string, value: string): Promise<void> {
    const select = q<HTMLSelectElement>(id)!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await settle();
  }
  async function toggle(box: HTMLInputElement): Promise<void> {
    box.checked = !box.checked;
    box.dispatchEvent(new Event('change'));
    await settle();
  }
  async function click(id: string): Promise<void> {
    q<HTMLButtonElement>(id)!.click();
    await settle();
  }

  it('explains what is missing instead of calling routes that do not exist', async () => {
    await setup('/pub', false);

    expect(q('pub-unavailable')?.textContent).toContain('Veröffentlichungen sind nicht verfügbar');
    expect(http.match((r) => r.url.startsWith('/api/publications')).length).toBe(0);
  });

  it('lists name, workflow, status and starts', async () => {
    await setup('/pub');
    await lists([
      ANMELDUNG,
      { ...ANMELDUNG, name: 'kontakt', definitionId: 'kontakt', active: false, starts: 1 },
      { ...ANMELDUNG, name: 'probetraining', validUntil: '2020-06-30', starts: 0 },
    ]);

    const item = (name: string) => el.querySelector<HTMLElement>(`[data-item="${name}"]`)!;
    expect(item('anmeldung').textContent).toContain('anmeldung');
    expect(item('anmeldung').textContent).toContain('Anmeldung Saison');
    expect(item('anmeldung').textContent).toContain('12 Start(s)');
    expect(item('anmeldung').querySelector('wf-pill')?.textContent?.trim()).toBe('aktiv');
    expect(item('kontakt').querySelector('wf-pill')?.textContent?.trim()).toBe('aus');
    expect(item('kontakt').textContent).toContain('Kontakt');
    expect(item('probetraining').querySelector('wf-pill')?.textContent?.trim()).toBe('abgelaufen');
    expect(el.textContent).toContain('Wähle links eine Veröffentlichung');
  });

  it('creates a publication and shows its address with an example', async () => {
    await setup('/pub');
    await lists([]);
    expect(el.textContent).toContain('Noch keine Veröffentlichungen.');
    await click('pub-new');
    expect(q<HTMLInputElement>('pub-active')?.checked).toBe(false);
    expect(q('pub-url')).toBeNull();
    expect(el.textContent).toContain('Die Adresse erscheint nach dem Speichern.');

    // Nur aktive Workflows stehen zur Wahl.
    const flows = [...q<HTMLSelectElement>('pub-workflow')!.options].map((o) => o.value);
    expect(flows).toEqual(['', 'anmeldung', 'kontakt']);

    await type('pub-name', 'Anmeldung 2026');
    await choose('pub-workflow', 'anmeldung');
    await reply('/api/workflows/anmeldung', ANMELDUNG_DEFINITION);
    expect(q('pub-inputs')?.textContent).toContain('Team');
    expect(row('team').textContent).toContain('Pflicht');
    expect(row('notiz').textContent).not.toContain('Pflicht');
    expect(row('team').querySelector<HTMLInputElement>('input[type="text"]')?.placeholder).toBe(
      'Da',
    );

    await click('pub-save');
    // Prüfung im Client: kein Aufruf mit ungültigem Namen oder offener Pflichtangabe.
    expect(http.match('/api/publications').length).toBe(0);
    expect(el.textContent).toContain('Nur Kleinbuchstaben, Ziffern und einzelne Bindestriche');
    expect(row('team').textContent).toContain('Fester Wert oder aus der Adresse erlauben.');

    await type('pub-name', 'anmeldung');
    const teamFixed = row('team').querySelector<HTMLInputElement>('input[type="text"]')!;
    const teamUrl = row('team').querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    await type(teamFixed, 'Da');
    await toggle(teamUrl);
    // Das Häkchen leert den festen Wert …
    expect(teamFixed.value).toBe('');
    expect(teamUrl.checked).toBe(true);
    const saison = row('saison').querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    await toggle(saison);
    await type(row('saison').querySelector<HTMLInputElement>('input[type="text"]')!, '2026/27');
    // … und ein fester Wert das Häkchen.
    expect(saison.checked).toBe(false);
    await type('pub-title', ' Anmeldung ');
    await toggle(q<HTMLInputElement>('pub-active')!);
    await type('pub-valid-until', '2027-07-31');
    expect(q('pub-dirty')).not.toBeNull();

    await click('pub-save');
    const [post] = await reply('/api/publications', ANMELDUNG, 'POST', 201);
    expect(post!.request.body).toEqual({
      name: 'anmeldung',
      definitionId: 'anmeldung',
      title: 'Anmeldung',
      description: '',
      active: true,
      validUntil: '2027-07-31',
      fixedInputs: { saison: '2026/27' },
      urlInputs: ['team'],
    });
    await reply('/api/publications', { publications: [ANMELDUNG] });
    expect(TestBed.inject(Router).url).toBe('/pub?name=anmeldung');
    await reply('/api/publications/anmeldung', ANMELDUNG);

    expect(q('pub-message')?.textContent).toContain('Gespeichert: anmeldung.');
    expect(q('pub-dirty')).toBeNull();
    expect(q<HTMLInputElement>('pub-name')?.readOnly).toBe(true);
    expect(q<HTMLInputElement>('pub-url')?.value).toBe('https://coach.example.org/w/anmeldung');
    expect(q('pub-example')?.textContent).toContain('https://coach.example.org/w/anmeldung?team=…');
  });

  it('shows field errors from the engine at the field', async () => {
    await openAnmeldung();
    await type('pub-title', 'Neu');
    await click('pub-save');
    await fail('/api/publications/anmeldung', 'PUT', 422, {
      code: 'validation_error',
      message: 'Bitte die markierten Angaben prüfen.',
      details: {
        fields: {
          title: ['Höchstens 255 Zeichen.'],
          inputs: ['Ohne festen Wert und nicht aus der Adresse erlaubt: team.'],
        },
      },
    });

    expect(q('pub-message')?.textContent).toContain('Bitte die markierten Angaben prüfen.');
    expect(q('pub-title')?.closest('wf-field')?.textContent).toContain('Höchstens 255 Zeichen.');
    expect(q('pub-inputs-error')?.textContent).toContain('nicht aus der Adresse erlaubt: team');
    expect(q('pub-dirty')).not.toBeNull();
  });

  it('shows a taken name at the name field', async () => {
    await setup('/pub');
    await lists([ANMELDUNG]);
    await click('pub-new');
    await type('pub-name', 'anmeldung');
    await choose('pub-workflow', 'kontakt');
    await reply('/api/workflows/kontakt', KONTAKT_DEFINITION);
    expect(el.textContent).toContain('Der Workflow erwartet keine Startangaben.');
    await click('pub-save');
    await fail('/api/publications', 'POST', 409, {
      code: 'exists',
      message: "Eine Veröffentlichung 'anmeldung' gibt es bereits.",
    });

    expect(q('pub-name')?.closest('wf-field')?.textContent).toContain(
      'Diesen Namen gibt es schon.',
    );
  });

  it('warns that strangers can now trigger steps that write data', async () => {
    await openAnmeldung();
    expect(q('pub-writes')?.textContent).toContain('Unbekannte');
    expect(q('pub-writes')?.textContent).toContain('ablegen');

    await choose('pub-workflow', 'kontakt');
    await reply('/api/workflows/kontakt', KONTAKT_DEFINITION);
    expect(q('pub-writes')).toBeNull();
  });

  it('copies the address and confirms briefly', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    try {
      await openAnmeldung();
      await click('pub-copy');

      expect(writeText).toHaveBeenCalledWith('https://coach.example.org/w/anmeldung');
      expect(
        TestBed.inject(WfToastService)
          .toasts()
          .map((t) => t.message),
      ).toEqual(['Adresse kopiert.']);
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('asks before deleting', async () => {
    await openAnmeldung();
    confirm.mockResolvedValueOnce(false);
    await click('pub-delete');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0]![0].text).toContain('Laufende Durchläufe');
    expect(http.match((r) => r.method === 'DELETE').length).toBe(0);

    await click('pub-delete');
    await reply('/api/publications/anmeldung', null, 'DELETE', 204);
    await reply('/api/publications', { publications: [] });
    expect(TestBed.inject(Router).url).toBe('/pub');
    expect(q('pub-message')?.textContent).toContain('Gelöscht: anmeldung.');
    expect(q('pub-name')).toBeNull();
  });

  it('asks before leaving unsaved changes for another entry', async () => {
    await openAnmeldung();
    await type('pub-description', 'Anders');
    const page = harness.routeDebugElement!.componentInstance as WfPublicationsPage;
    expect(page.hasUnsavedChanges()).toBe(true);

    confirm.mockResolvedValueOnce(false);
    await click('pub-new');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(q<HTMLInputElement>('pub-name')?.value).toBe('anmeldung');
    expect(page.hasUnsavedChanges()).toBe(true);
  });
});
