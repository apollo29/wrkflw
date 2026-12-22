import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideWorkflowAdmin } from '../config/config';
import { WfDialogService } from '../ui/dialog';
import { WfTemplateManager } from './template-manager';

const TEMPLATE = {
  id: 'antrag-ok',
  name: 'Antrag bestätigt',
  type: 'email',
  subject: 'Antrag {{antrag_id}}',
  body: '<p>Hallo {{name}}</p>',
  revision: 'r1',
};

const DEFINITION = {
  id: 'antrag',
  startStep: 'bestaetigung',
  inputs: [{ name: 'antrag_id', label: 'Antrag', required: true, beispiel: 'A-1024' }],
  steps: {
    bestaetigung: {
      type: 'automatic',
      action: 'send_email',
      config: { templateId: 'antrag-ok' },
      transitions: [],
    },
  },
};

describe('WfTemplateManager', () => {
  let http: HttpTestingController;
  let confirm: ReturnType<typeof vi.fn>;

  async function setup(
    url = '/vorlagen',
    list = [{ id: 'antrag-ok', name: 'Antrag bestätigt', type: 'email' }],
  ) {
    confirm = vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api' }),
        provideRouter([{ path: 'vorlagen', component: WfTemplateManager }]),
        { provide: WfDialogService, useValue: { confirm } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(url);
    const type = new URL(url, 'http://x').searchParams.get('type') ?? 'email';
    http
      .expectOne((r) => r.url === '/api/templates' && r.params.get('type') === type)
      .flush({ templates: list });
    await settle(harness);
    return { harness, el: harness.routeNativeElement as HTMLElement };
  }

  async function settle(harness: RouterTestingHarness): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      harness.detectChanges();
    }
  }

  function q<T extends HTMLElement>(el: HTMLElement, testid: string): T | null {
    return el.querySelector<T>(`[data-testid="${testid}"]`);
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function openTemplate(
    harness: RouterTestingHarness,
    usage = [{ definitionId: 'antrag', version: 3, step: 'bestaetigung' }],
  ) {
    http.expectOne('/api/templates/antrag-ok').flush(TEMPLATE);
    await settle(harness);
    http.expectOne('/api/templates/antrag-ok/usage').flush({ templateId: 'antrag-ok', usage });
    http
      .expectOne('/api/workflows')
      .flush({ definitions: [{ id: 'antrag', name: 'Antrag prüfen', version: 3 }] });
    await settle(harness);
    if (usage.length > 0) {
      http
        .expectOne('/api/workflows/antrag/versions/3')
        .flush({ id: 'antrag', version: 3, definition: DEFINITION });
    }
    await settle(harness);
  }

  afterEach(() => http.verify());

  it('lists templates per type and shows an empty state', async () => {
    const { harness, el } = await setup();
    expect(el.querySelector('[data-template="antrag-ok"]')?.textContent).toContain(
      'Antrag bestätigt',
    );
    expect(el.textContent).toContain('Wähle links eine Vorlage');

    el.querySelectorAll<HTMLButtonElement>('wf-segment button')[1]?.click();
    await settle(harness);
    http
      .expectOne((r) => r.url === '/api/templates' && r.params.get('type') === 'page')
      .flush({ templates: [] });
    await settle(harness);
    expect(TestBed.inject(Router).url).toContain('type=page');
    expect(el.textContent).toContain('Noch keine Vorlagen.');
  });

  it('opens a template with usage, workflow names and placeholder suggestions', async () => {
    const { harness, el } = await setup('/vorlagen?id=antrag-ok');
    await openTemplate(harness);

    expect(el.querySelector('[data-template="antrag-ok"]')?.getAttribute('aria-current')).toBe(
      'true',
    );
    expect(q<HTMLInputElement>(el, 'templates-id')?.readOnly).toBe(true);
    expect(q<HTMLInputElement>(el, 'templates-subject')?.value).toBe('Antrag {{antrag_id}}');
    const usage = q(el, 'templates-usage')!;
    expect(usage.textContent).toContain('Verwendet in 1 Schritt(en):');
    expect(usage.textContent).toContain('Antrag prüfen');
    expect(usage.textContent).toContain('bestaetigung');
    expect(usage.querySelector('a')?.getAttribute('href')).toBe('/workflows/antrag');
    const options = [...el.querySelectorAll('wf-html-editor select option')].map((o) =>
      o.textContent?.trim(),
    );
    expect(options).toContain('antrag_id');
    expect(q(el, 'templates-subject-preview')?.textContent).toContain('Betreff: Antrag A-1024');
    expect(q(el, 'templates-dirty')).toBeNull();
  });

  it('creates a template, checks the ID and saves with 201', async () => {
    const { harness, el } = await setup('/vorlagen', []);
    q<HTMLButtonElement>(el, 'templates-new')!.click();
    await settle(harness);
    expect(q(el, 'templates-delete')).toBeNull();

    q<HTMLButtonElement>(el, 'templates-save')!.click();
    await settle(harness);
    expect(el.textContent).toContain('Bitte eine ID angeben.');

    type(q<HTMLInputElement>(el, 'templates-id')!, 'neu ung');
    q<HTMLButtonElement>(el, 'templates-save')!.click();
    await settle(harness);
    expect(el.textContent).toContain('Die ID besteht aus Buchstaben');

    type(q<HTMLInputElement>(el, 'templates-id')!, 'neu');
    type(q<HTMLInputElement>(el, 'templates-name')!, 'Neue Vorlage');
    await settle(harness);
    expect(q(el, 'templates-dirty')).not.toBeNull();
    q<HTMLButtonElement>(el, 'templates-save')!.click();
    await settle(harness);
    const req = http.expectOne('/api/templates/neu');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Neue Vorlage',
      type: 'email',
      subject: '',
      body: '',
      create: true,
    });
    req.flush(
      { id: 'neu', name: 'Neue Vorlage', type: 'email', subject: '', body: '' },
      { status: 201, statusText: 'Created' },
    );
    await settle(harness);
    http
      .expectOne((r) => r.url === '/api/templates')
      .flush({ templates: [{ id: 'neu', name: 'Neue Vorlage', type: 'email' }] });
    await settle(harness);
    // Nach dem Speichern steht die Auswahl in der Adresse und lädt die Vorlage.
    expect(TestBed.inject(Router).url).toContain('id=neu');
    http
      .expectOne('/api/templates/neu')
      .flush({ id: 'neu', name: 'Neue Vorlage', type: 'email', subject: '', body: '' });
    await settle(harness);
    http.expectOne('/api/templates/neu/usage').flush({ templateId: 'neu', usage: [] });
    http.expectOne('/api/workflows').flush({ definitions: [] });
    await settle(harness);
    expect(q(el, 'templates-usage')?.textContent).toContain(
      'Wird derzeit von keinem Workflow verwendet.',
    );
    expect(q(el, 'templates-dirty')).toBeNull();
  });

  it('shows field errors from the engine', async () => {
    const { harness, el } = await setup('/vorlagen', []);
    q<HTMLButtonElement>(el, 'templates-new')!.click();
    await settle(harness);
    type(q<HTMLInputElement>(el, 'templates-id')!, 'x');
    q<HTMLButtonElement>(el, 'templates-save')!.click();
    await settle(harness);
    http.expectOne('/api/templates/x').flush(
      {
        error: {
          code: 'validation_failed',
          message: 'Ungültig',
          details: { fields: { id: ['ID schon vergeben.'] } },
        },
      },
      { status: 422, statusText: 'Unprocessable' },
    );
    await settle(harness);
    expect(el.textContent).toContain('ID schon vergeben.');
  });

  it('does not replace an existing template when creating one', async () => {
    const { harness, el } = await setup('/vorlagen', []);
    q<HTMLButtonElement>(el, 'templates-new')!.click();
    await settle(harness);
    type(q<HTMLInputElement>(el, 'templates-id')!, 'antrag-ok');
    q<HTMLButtonElement>(el, 'templates-save')!.click();
    await settle(harness);
    http
      .expectOne('/api/templates/antrag-ok')
      .flush(
        { error: { code: 'exists', message: 'Gibt es.' } },
        { status: 409, statusText: 'Conflict' },
      );
    await settle(harness);
    expect(el.textContent).toContain('Diese ID gibt es schon.');
  });

  it('asks before overwriting what someone else changed', async () => {
    const { harness, el } = await setup('/vorlagen?id=antrag-ok');
    await openTemplate(harness);
    const save = async () => {
      q<HTMLButtonElement>(el, 'templates-save')!.click();
      await settle(harness);
      return http.expectOne('/api/templates/antrag-ok');
    };
    const stale = {
      error: { code: 'stale', message: 'Die Vorlage wurde inzwischen geändert oder gelöscht.' },
    };
    type(q<HTMLInputElement>(el, 'templates-name')!, 'Meine');
    confirm.mockResolvedValueOnce(false);
    let req = await save();
    expect(req.request.body).toMatchObject({ name: 'Meine', revision: 'r1' });
    req.flush(stale, { status: 409, statusText: 'Conflict' });
    await settle(harness);
    expect(confirm.mock.calls[0]?.[0].text).toContain('ersetzt deine Fassung die andere');
    expect(q<HTMLInputElement>(el, 'templates-name')!.value).toBe('Meine');
    expect(q(el, 'templates-message')?.textContent).toContain('inzwischen geändert');

    req = await save();
    req.flush(stale, { status: 409, statusText: 'Conflict' });
    await settle(harness);
    req = http.expectOne('/api/templates/antrag-ok');
    expect(req.request.body).not.toHaveProperty('revision');
    req.flush({ ...TEMPLATE, name: 'Meine', revision: 'r3' });
    await settle(harness);
    http.expectOne((r) => r.url === '/api/templates').flush({ templates: [] });
    await settle(harness);
    req = await save();
    expect(req.request.body).toMatchObject({ revision: 'r3' });
    req.flush({ ...TEMPLATE, name: 'Meine', revision: 'r3' });
    await settle(harness);
    http.expectOne((r) => r.url === '/api/templates').flush({ templates: [] });
    await settle(harness);
  });

  describe('late answers', () => {
    const B = { ...TEMPLATE, id: 'b', name: 'B', revision: 'b1' };

    /** Speichert A, wechselt zu B, solange die Anfrage läuft, und gibt die Anfrage für A zurück. */
    async function switchWhileSaving() {
      const { harness, el } = await setup('/vorlagen?id=antrag-ok', [
        { id: 'antrag-ok', name: 'Antrag bestätigt', type: 'email' },
        { id: 'b', name: 'B', type: 'email' },
      ]);
      await openTemplate(harness, []);
      type(q<HTMLInputElement>(el, 'templates-name')!, 'Meine');
      q<HTMLButtonElement>(el, 'templates-save')!.click();
      await settle(harness);
      const saveA = http.expectOne({ method: 'POST', url: '/api/templates/antrag-ok' });
      el.querySelector<HTMLButtonElement>('[data-template="b"]')!.click();
      await settle(harness);
      expect(confirm).toHaveBeenCalledTimes(1);
      const loadB = http.expectOne({ method: 'GET', url: '/api/templates/b' });
      const openB = async () => {
        loadB.flush(B);
        await settle(harness);
        http.expectOne('/api/templates/b/usage').flush({ templateId: 'b', usage: [] });
        await settle(harness);
      };
      return { harness, el, saveA, openB };
    }

    const STALE = { error: { code: 'stale', message: 'Inzwischen geändert.' } };
    const CONFLICT = { status: 409, statusText: 'Conflict' };

    it.each([true, false])(
      'never overwrites the template opened meanwhile (loaded: %s)',
      async (loaded) => {
        const { harness, el, saveA, openB } = await switchWhileSaving();
        if (loaded) {
          await openB();
        }
        saveA.flush(STALE, CONFLICT);
        await settle(harness);
        expect(confirm).toHaveBeenCalledTimes(1);
        http.expectNone({ method: 'POST', url: '/api/templates/b' });
        http.expectNone({ method: 'POST', url: '/api/templates/antrag-ok' });
        if (!loaded) {
          await openB();
        }
        expect(q<HTMLInputElement>(el, 'templates-id')!.value).toBe('b');
        expect(q(el, 'templates-message')).toBeNull();
      },
    );

    it('shows no usage of the template opened before', async () => {
      const { harness, el } = await setup('/vorlagen?id=antrag-ok');
      http.expectOne('/api/templates/antrag-ok').flush(TEMPLATE);
      await settle(harness);
      const usageA = http.expectOne('/api/templates/antrag-ok/usage');
      http.expectOne('/api/workflows').flush({ definitions: [] });
      q<HTMLButtonElement>(el, 'templates-new')!.click();
      await settle(harness);
      usageA.flush({
        templateId: 'antrag-ok',
        usage: [{ definitionId: 'antrag', version: 3, step: 'bestaetigung' }],
      });
      await settle(harness);
      expect(el.textContent).not.toContain('bestaetigung');
    });

    it('keeps the template opened meanwhile when saving succeeds', async () => {
      const { harness, el, saveA, openB } = await switchWhileSaving();
      await openB();
      saveA.flush({ ...TEMPLATE, name: 'Meine', revision: 'r2' });
      await settle(harness);
      http.expectOne((r) => r.url === '/api/templates').flush({ templates: [] });
      await settle(harness);
      expect(q<HTMLInputElement>(el, 'templates-id')!.value).toBe('b');
      expect(q(el, 'templates-dirty')).toBeNull();
      q<HTMLButtonElement>(el, 'templates-save')!.click();
      await settle(harness);
      const req = http.expectOne({ method: 'POST', url: '/api/templates/b' });
      expect(req.request.body).toMatchObject({ name: 'B', revision: 'b1' });
    });
  });

  it('loads the current version when the open template is chosen again', async () => {
    const { harness, el } = await setup('/vorlagen?id=antrag-ok');
    await openTemplate(harness, []);
    type(q<HTMLInputElement>(el, 'templates-name')!, 'Meine');
    el.querySelector<HTMLButtonElement>('[data-template="antrag-ok"]')!.click();
    await settle(harness);
    expect(confirm).toHaveBeenCalledTimes(1);
    http.expectOne('/api/templates/antrag-ok').flush({ ...TEMPLATE, name: 'Fremd' });
    http.expectOne((r) => r.url === '/api/templates').flush({ templates: [] });
    await settle(harness);
    http.expectOne('/api/templates/antrag-ok/usage').flush({ templateId: 'antrag-ok', usage: [] });
    await settle(harness);
    expect(q<HTMLInputElement>(el, 'templates-name')!.value).toBe('Fremd');
    expect(q(el, 'templates-dirty')).toBeNull();
  });

  it('asks before deleting, names the usage and shows a 409 reason', async () => {
    const { harness, el } = await setup('/vorlagen?id=antrag-ok');
    await openTemplate(harness);
    q<HTMLButtonElement>(el, 'templates-delete')!.click();
    await settle(harness);
    expect(confirm.mock.calls[0]?.[0].text).toContain('1 Schritt(en)');
    const req = http.expectOne('/api/templates/antrag-ok');
    expect(req.request.method).toBe('DELETE');
    req.flush(
      { error: { code: 'in_use', message: 'Vorlage wird noch in antrag v3 verwendet.' } },
      { status: 409, statusText: 'Conflict' },
    );
    await settle(harness);
    expect(q(el, 'templates-message')?.textContent).toContain('verwendet');
  });

  it('says so when the usage cannot be loaded, also before deleting', async () => {
    const { harness, el } = await setup('/vorlagen?id=antrag-ok');
    http.expectOne('/api/templates/antrag-ok').flush(TEMPLATE);
    await settle(harness);
    http
      .expectOne('/api/templates/antrag-ok/usage')
      .flush(null, { status: 500, statusText: 'Error' });
    http.expectOne('/api/workflows').flush({ definitions: [] });
    await settle(harness);
    const usage = q(el, 'templates-usage')!;
    expect(usage.textContent).toContain('liess sich nicht laden');
    expect(usage.textContent).not.toContain('von keinem Workflow');
    confirm.mockResolvedValueOnce(false);
    q<HTMLButtonElement>(el, 'templates-delete')!.click();
    await settle(harness);
    expect(confirm.mock.calls[0]?.[0].text).toContain('ist nicht bekannt');

    usage.querySelector('button')!.click();
    await settle(harness);
    http.expectOne('/api/templates/antrag-ok/usage').flush({ templateId: 'antrag-ok', usage: [] });
    http.expectOne('/api/workflows').flush({ definitions: [] });
    await settle(harness);
    expect(usage.textContent).toContain('von keinem Workflow');
  });

  it('deletes an unused template after confirmation', async () => {
    const { harness, el } = await setup('/vorlagen?id=antrag-ok');
    await openTemplate(harness, []);
    q<HTMLButtonElement>(el, 'templates-delete')!.click();
    await settle(harness);
    expect(confirm.mock.calls[0]?.[0].text).toBe('Die Vorlage wird endgültig gelöscht.');
    http
      .expectOne('/api/templates/antrag-ok')
      .flush(null, { status: 204, statusText: 'No Content' });
    await settle(harness);
    http.expectOne((r) => r.url === '/api/templates').flush({ templates: [] });
    await settle(harness);
    expect(TestBed.inject(Router).url).not.toContain('id=');
    expect(q(el, 'templates-message')?.textContent).toContain('Gelöscht: antrag-ok.');
  });

  it('asks before switching away from unsaved changes', async () => {
    const { harness, el } = await setup('/vorlagen?id=antrag-ok');
    await openTemplate(harness);
    type(q<HTMLInputElement>(el, 'templates-name')!, 'Geändert');
    await settle(harness);
    expect(q(el, 'templates-dirty')).not.toBeNull();
    expect(harness.routeDebugElement?.componentInstance.hasUnsavedChanges()).toBe(true);

    confirm.mockResolvedValueOnce(false);
    q<HTMLButtonElement>(el, 'templates-new')!.click();
    await settle(harness);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(q<HTMLInputElement>(el, 'templates-name')?.value).toBe('Geändert');

    q<HTMLButtonElement>(el, 'templates-new')!.click();
    await settle(harness);
    expect(q<HTMLInputElement>(el, 'templates-name')?.value).toBe('');
    expect(q(el, 'templates-dirty')).toBeNull();
  });
});
