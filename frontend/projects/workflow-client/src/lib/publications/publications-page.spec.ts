import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { WfPublicationManager } from '@apollo29/workflow-elements/admin';
import { EMPTY } from 'rxjs';
import { WorkflowApi } from '../api/workflow-api';
import { provideWorkflowAdmin, resolveConfig, WF_CONFIG } from '../config/config';
import { stubDialog } from '../elements/jsdom-dialog.testing';
import { WF_MESSAGES } from '../i18n/i18n';
import { MESSAGES_DE } from '../i18n/messages.de';
import { wfUnsavedChangesGuard } from '../shell/unsaved-changes';
import { WfDialogService } from '../ui/dialog';
import { WfPublicationsPage } from './publications-page';

const KONTAKT = {
  name: 'kontakt',
  definitionId: 'kontakt',
  title: 'Kontakt',
  description: '',
  active: true,
  validUntil: null,
  fixedInputs: {},
  urlInputs: [],
  starts: 1,
  updatedAt: null,
  url: 'https://example.org/w/kontakt',
};
const WORKFLOWS = { definitions: [{ id: 'kontakt', name: 'K', version: 1, status: 'active' }] };

describe('WfPublicationsPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  let elements: WfPublicationManager[];
  let confirm: ReturnType<typeof vi.fn>;

  beforeAll(stubDialog);

  async function setup(
    url: string,
    component: Type<unknown> = WfPublicationsPage,
    interceptor: HttpInterceptorFn = (req, next) => next(req),
  ): Promise<void> {
    confirm = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([interceptor])),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api' }),
        provideRouter([
          { path: 'pub', component, canDeactivate: [wfUnsavedChangesGuard] },
          { path: 'weg', children: [] },
        ]),
        { provide: WfDialogService, useValue: { confirm } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(url);
    await settle();
    elements = [...harness.fixture.nativeElement.querySelectorAll('wf-publication-manager')];
  }

  async function settle(): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  /** Beantwortet, was gerade offen ist, bis nichts mehr kommt. */
  async function answer(base = '/api', publications: unknown[] = [KONTAKT]): Promise<void> {
    const bodies: Record<string, unknown> = {
      '/capabilities': { dataSources: false, publications: true },
      '/publications': { publications },
      '/publications/kontakt': KONTAKT,
      '/workflows': WORKFLOWS,
      '/workflows/kontakt/versions/1': { definition: { inputs: [], steps: {} } },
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

  it('hält die Auswahl in der Adresse', async () => {
    await setup('/pub');
    await answer();
    $('[data-publication=kontakt]').click();
    await answer();
    expect(url()).toBe('/pub?name=kontakt');
    expect($<HTMLInputElement>('#publication-heading').value).toBe('Kontakt');
    await harness.navigateByUrl('/pub');
    await settle();
    expect($('form')).toBeNull();
    $('[data-new]').click();
    await settle();
    expect(url()).toBe('/pub');
    expect($('form')).not.toBeNull();
  });

  it('schützt offene Änderungen über den Guard und speichert auf Wunsch', async () => {
    await setup('/pub?name=kontakt');
    await answer();
    await type('#publication-heading', 'Neu');
    const page = harness.routeDebugElement!.componentInstance as WfPublicationsPage;
    expect(page.hasUnsavedChanges()).toBe(true);

    confirm.mockResolvedValueOnce('stay');
    const router = TestBed.inject(Router);
    expect(await router.navigateByUrl('/weg')).toBe(false);
    expect(url()).toBe('/pub?name=kontakt');

    confirm.mockResolvedValueOnce('save');
    const left = router.navigateByUrl('/weg');
    // Nicht `whenStable()`: Es wartete auf die Navigation und diese auf die Antwort.
    await new Promise((resolve) => setTimeout(resolve, 5));
    const put = http.expectOne((r) => r.method === 'PUT');
    expect(put.request.url).toBe('/api/publications/kontakt');
    expect(put.request.body).toMatchObject({ title: 'Neu' });
    put.flush({ ...KONTAKT, title: 'Neu' });
    await left;
    expect(url()).toBe('/weg');
  });

  it('bietet einen neuen Versuch an, wenn ein Interceptor ohne Antwort endet', async () => {
    let empty = true;
    await setup('/pub?name=kontakt', WfPublicationsPage, (req, next) =>
      empty ? EMPTY : next(req),
    );
    expect($('[role=alert] button').textContent).toContain('Erneut versuchen');
    empty = false;
    $('[role=alert] button').click();
    await answer();
    await type('#publication-heading', 'Neu');
    empty = true;
    $('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect($('[role=alert]')).not.toBeNull();
    expect($('[data-save]').hasAttribute('aria-disabled')).toBe(false);
  });

  it('hält zwei Seiten mit verschiedener API und eigenen Texten auseinander', async () => {
    const area = (apiBaseUrl: string, label: string) => [
      WorkflowApi,
      { provide: WF_CONFIG, useValue: resolveConfig({ apiBaseUrl }) },
      { provide: WF_MESSAGES, useValue: { ...MESSAGES_DE, 'publications.label': label } },
    ];
    @Component({
      selector: 'test-one',
      imports: [WfPublicationsPage],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/eins', 'Eins'),
      template: '<wf-publications />',
    })
    class One {}
    @Component({
      selector: 'test-two',
      imports: [WfPublicationsPage],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/zwei', 'Zwei'),
      template: '<wf-publications />',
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
    await setup('/pub', Both);
    // Eine ist abgeschaltet: Die Angaben gelten je API, nicht für die ganze Anwendung.
    http.expectOne('/zwei/capabilities').flush({ dataSources: false });
    await answer('/eins');
    http.verify();
    expect(elements.map((e) => $('h2', e).textContent!.trim())).toEqual(['Eins', 'Zwei']);
    expect(elements.map((e) => $('[data-unavailable]', e) !== null)).toEqual([false, true]);
    expect($('[data-publication]')).not.toBeNull();
  });
});
