import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { WfSourceManager } from '@apollo29/workflow-elements/admin';
import { EMPTY } from 'rxjs';
import { WorkflowApi } from '../api/workflow-api';
import { provideWorkflowAdmin, resolveConfig, WF_CONFIG } from '../config/config';
import { stubDialog } from '../elements/jsdom-dialog.testing';
import { WF_MESSAGES } from '../i18n/i18n';
import { MESSAGES_DE } from '../i18n/messages.de';
import { wfUnsavedChangesGuard } from '../shell/unsaved-changes';
import { WfDialogService } from '../ui/dialog';
import { WfDataSourcesPage } from './data-sources-page';

const CONNECTION = {
  id: 'antrag-api',
  name: 'Antrag-API',
  baseUrl: 'https://api.example.org',
  authType: 'bearer',
  authHeader: null,
  secretStored: true,
};
const MODEL = {
  name: 'antrag',
  label: 'Anträge',
  connection: 'antrag-api',
  operations: {},
  fields: [{ name: 'id', label: 'ID', type: 'text', path: 'id' }],
};

describe('WfDataSourcesPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  let elements: WfSourceManager[];
  let confirm: ReturnType<typeof vi.fn>;

  beforeAll(stubDialog);

  async function setup(
    url: string,
    component: Type<unknown> = WfDataSourcesPage,
    interceptor: HttpInterceptorFn = (req, next) => next(req),
  ): Promise<void> {
    confirm = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([interceptor])),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api' }),
        provideRouter([
          { path: 'ds', component, canDeactivate: [wfUnsavedChangesGuard] },
          { path: 'weg', children: [] },
        ]),
        { provide: WfDialogService, useValue: { confirm } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(url);
    await settle();
    elements = [...harness.fixture.nativeElement.querySelectorAll('wf-source-manager')];
  }

  async function settle(): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  /** Beantwortet, was gerade offen ist, bis nichts mehr kommt. */
  async function answer(base = '/api'): Promise<void> {
    const bodies: Record<string, unknown> = {
      '/capabilities': { dataSources: true },
      '/data-sources/connections': { connections: [CONNECTION] },
      '/data-sources/connections/antrag-api': CONNECTION,
      '/data-sources/connections/antrag-api/usage': { models: ['antrag'], endpoints: [] },
      '/data-sources/models': { models: [MODEL] },
      '/data-sources/models/antrag': MODEL,
      '/data-sources/models/antrag/usage': { name: 'antrag', definitions: [], triggers: [] },
      '/data-sources/endpoints': { endpoints: [] },
      '/data-sources/triggers': { triggers: [] },
      '/data-models': { models: [] },
      '/workflows': { definitions: [] },
      '/data-sources/audit': { entries: [] },
    };
    for (let i = 0; i < 4; i++) {
      for (const r of http.match((q) => q.method === 'GET' && q.url.startsWith(`${base}/`))) {
        r.flush(bodies[r.request.url.slice(base.length)] as object);
      }
      await settle();
    }
  }

  const $ = <T extends HTMLElement>(selector: string, el = elements[0]): T =>
    el.shadowRoot!.querySelector<T>(selector)!;
  async function type(selector: string, value: string): Promise<void> {
    $<HTMLInputElement>(selector).value = value;
    $(selector).dispatchEvent(new Event('input'));
    await settle();
  }
  const url = (): string => TestBed.inject(Router).url;

  it('hält Bereich und Auswahl deutsch in der Adresse', async () => {
    await setup('/ds?bereich=verbindungen&id=antrag-api');
    await answer();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    const replaced = (): unknown => navigate.mock.lastCall![1]!.replaceUrl;
    $('[data-usage] button').click();
    await answer();
    expect(url()).toBe('/ds?bereich=modelle&id=antrag');
    expect(replaced()).toBe(false); // «Zurück» führt wieder zur Verbindung.
    $('[data-new]').click();
    await answer();
    $('[data-source=antrag]').click();
    await answer();
    expect(url()).toBe('/ds?bereich=modelle&id=antrag');
    expect(replaced()).toBe(true);
    expect($<HTMLInputElement>('#model-label').value).toBe('Anträge');
    for (const [area, bereich] of [
      ['endpoints', 'endpunkte'],
      ['triggers', 'trigger'],
      ['connections', 'verbindungen'],
    ]) {
      $(`[data-area=${area}]`).click();
      await answer();
      expect(url()).toBe(`/ds?bereich=${bereich}`);
    }
    for (const [query, area] of [
      ['?bereich=modelle', 'models'],
      ['?bereich=toString', 'connections'],
      ['', 'connections'],
    ]) {
      await harness.navigateByUrl(`/ds${query}`);
      await answer();
      expect($('[aria-pressed=true]').dataset['area']).toBe(area);
    }
  });

  it('schützt offene Änderungen über den Guard und speichert ohne Zugangsdaten', async () => {
    await setup('/ds?id=antrag-api');
    await answer();
    await type('#connection-name', 'Neu');
    const page = harness.routeDebugElement!.componentInstance as WfDataSourcesPage;
    expect(page.hasUnsavedChanges()).toBe(true);

    confirm.mockResolvedValueOnce('stay');
    const router = TestBed.inject(Router);
    expect(await router.navigateByUrl('/weg')).toBe(false);
    expect(url()).toBe('/ds?id=antrag-api');

    confirm.mockResolvedValueOnce('save');
    const left = router.navigateByUrl('/weg');
    // Nicht `whenStable()`: Es wartete auf die Navigation und diese auf die Antwort.
    await new Promise((resolve) => setTimeout(resolve, 5));
    const put = http.expectOne((r) => r.method === 'PUT');
    expect(put.request.url).toBe('/api/data-sources/connections/antrag-api');
    expect(put.request.body).toMatchObject({ name: 'Neu' });
    expect(put.request.body).not.toHaveProperty('secret');
    put.flush({ ...CONNECTION, name: 'Neu' });
    await left;
    expect(url()).toBe('/weg');
  });

  it('meldet ohne Admin-Recht das fehlende Recht, nicht dass der Host nichts eingerichtet hat', async () => {
    await setup('/ds');
    http
      .expectOne('/api/capabilities')
      .flush({ error: { code: 'forbidden', message: 'x' } }, { status: 403, statusText: 'x' });
    await settle();
    expect($('[role=alert]').textContent).toContain('Dafür fehlt das Recht.');
    expect(elements[0].shadowRoot!.textContent).not.toContain('nicht eingeschaltet');
    http.verify();
  });

  it('bietet einen neuen Versuch an, wenn ein Interceptor ohne Antwort endet', async () => {
    let empty = true;
    await setup('/ds?id=antrag-api', WfDataSourcesPage, (req, next) => (empty ? EMPTY : next(req)));
    expect($('[role=alert] button').textContent).toContain('Erneut versuchen');
    empty = false;
    $('[role=alert] button').click();
    await answer();
    await type('#connection-name', 'Neu');
    empty = true;
    $('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect($('[role=alert]')).not.toBeNull();
    expect($('[data-save]').hasAttribute('aria-disabled')).toBe(false);
  });

  it('hält zwei Seiten mit verschiedener API und eigenen Texten auseinander', async () => {
    const area = (apiBaseUrl: string, title: string) => [
      WorkflowApi,
      { provide: WF_CONFIG, useValue: resolveConfig({ apiBaseUrl }) },
      { provide: WF_MESSAGES, useValue: { ...MESSAGES_DE, 'sources.title': title } },
    ];
    @Component({
      selector: 'test-one',
      imports: [WfDataSourcesPage],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/eins', 'Eins'),
      template: '<wf-data-sources />',
    })
    class One {}
    @Component({
      selector: 'test-two',
      imports: [WfDataSourcesPage],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/zwei', 'Zwei'),
      template: '<wf-data-sources />',
    })
    class Two {}
    @Component({
      imports: [One, Two],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<test-one /><test-two />',
    })
    class Both {
      hasUnsavedChanges = () => false;
    }
    await setup('/ds', Both);
    http.expectOne('/zwei/capabilities').flush({ dataSources: false });
    await answer('/eins');
    http.verify();
    expect(elements.map((e) => $('h2', e).textContent!.trim())).toEqual(['Eins', 'Zwei']);
    expect(elements.map((e) => $('[data-unavailable]', e) !== null)).toEqual([false, true]);
    expect($('[data-source]')).not.toBeNull();
  });
});
