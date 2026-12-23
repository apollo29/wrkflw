import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, type Route, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { WfEditor } from '@apollo29/workflow-elements/editor';
import { EMPTY } from 'rxjs';
import { WorkflowApi } from '../../api/workflow-api';
import { provideWorkflowAdmin, resolveConfig, WF_CONFIG } from '../../config/config';
import { stubDialog } from '../../elements/jsdom-dialog.testing';
import { WfUnsavedChanges } from '../../shell/unsaved-changes';
import { WfWorkflowOverview } from '../../overview/workflow-overview';
import { WfWorkflowEditor } from './workflow-editor';

const loaded = (id: string, version = 3) => ({
  id,
  version,
  status: 'active',
  readOnly: version < 3,
  updatedAt: '',
  revision: 'r1',
  definition: {
    id,
    name: `Ablauf ${id}`,
    startStep: 'frage',
    steps: {
      frage: {
        type: 'interactive',
        ui: { title: 'Frage' },
        transitions: [{ to: 'pruefung', event: 'submit' }],
      },
      pruefung: { type: 'approval', role: 'leitung', dueDays: 3, ui: {}, transitions: [] },
    },
  },
});

const LISTS = {
  '/actions': { actions: [] },
  '/data-models': { models: [] },
  '/data-models?writable=1': { models: [] },
  '/upload-handlers': { handlers: [] },
  '/capabilities': { dataSources: false },
  '/templates?type=email': { templates: [] },
  '/templates?type=page': { templates: [] },
  '/workflows': { definitions: [] },
  '/api-endpoints': { endpoints: [] },
};

describe('WfWorkflowEditor', () => {
  let http: HttpTestingController;
  let asked: number;
  let guard: (page: WfUnsavedChanges) => boolean | Promise<boolean>;

  beforeAll(stubDialog);

  async function setup(
    url = '/admin/workflows/antrag',
    component: unknown = WfWorkflowEditor,
    interceptor: HttpInterceptorFn = (req, next) => next(req),
    overview: Route = { children: [] },
  ) {
    asked = 0;
    guard = () => true; // Steht für «Verwerfen» in der Rückfrage des Guards.
    const editor = {
      component: component as typeof WfWorkflowEditor,
      canDeactivate: [
        (page: WfUnsavedChanges) => {
          if (!page.hasUnsavedChanges?.()) {
            return true;
          }
          asked++;
          return guard(page);
        },
      ],
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([interceptor])),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api', messages: { 'editor.approval.role': 'Amt' } }),
        provideRouter(
          [
            {
              path: 'admin',
              children: [
                { path: '', pathMatch: 'full', ...overview },
                { path: 'workflows/neu', ...editor },
                { path: 'workflows/:id', ...editor },
                { path: 'workflows/:id/v/:version', ...editor },
              ],
            },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(url);
    await settle(harness);
    return {
      harness,
      elements: () =>
        [...harness.fixture.nativeElement.querySelectorAll('wf-editor')] as WfEditor[],
      root: () => harness.fixture.nativeElement.querySelector('wf-editor').shadowRoot as ShadowRoot,
      page: () => harness.routeDebugElement!.componentInstance as WfWorkflowEditor,
      url: () => TestBed.inject(Router).url,
    };
  }

  /** Lädt das Element nach und lässt Angular und Lit fertig zeichnen. */
  async function settle(harness: RouterTestingHarness): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  function lists(base = '/api'): void {
    for (const [path, body] of Object.entries(LISTS)) {
      http.expectOne((q) => q.method === 'GET' && q.urlWithParams === base + path).flush(body);
    }
  }

  function fill(root: ShadowRoot, id: string, value: string): void {
    const input = root.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  const save = (id: string) => http.expectOne({ method: 'POST', url: `/api/workflows/${id}` });
  const saved = (id: string, version: number) => ({
    id,
    version,
    status: 'active',
    newVersion: true,
    revision: 'r2',
    validation: [],
  });

  it('öffnet den Workflow aus der Adresse, zeigt Freigaben und führt zurück zur Übersicht', async () => {
    const { harness, root, url } = await setup();
    http.expectOne('/api/workflows/antrag').flush(loaded('antrag'));
    lists();
    await settle(harness);
    root().querySelector<HTMLButtonElement>('[data-step="pruefung"] .open')!.click();
    await settle(harness);
    expect(root().querySelector<HTMLInputElement>('#role')!.value).toBe('leitung');
    expect(root().querySelector('label[for="role"]')!.textContent).toContain('Amt');

    const back = root().querySelector<HTMLAnchorElement>('a.open')!;
    expect(back.getAttribute('href')).toBe('/admin');
    back.click();
    await settle(harness);
    expect(url()).toBe('/admin');
  });

  it('zeigt eine ältere Version schreibgeschützt', async () => {
    const { harness, root, page } = await setup('/admin/workflows/antrag/v/2');
    http.expectOne('/api/workflows/antrag/versions/2').flush(loaded('antrag', 2));
    lists();
    await settle(harness);
    expect(root().querySelector('[data-save]')).toBeNull();
    expect(root().querySelector('a.open')!.getAttribute('href')).toBe('/admin');
    expect(page().hasUnsavedChanges()).toBe(false);
  });

  it('gibt einem neuen Workflow nach dem Speichern seine Adresse', async () => {
    const { harness, root, page, url } = await setup('/admin/workflows/neu');
    lists();
    expect(root().querySelector('a.open')!.getAttribute('href')).toBe('/admin');
    fill(root(), 'definition-id', 'neuer');
    expect(page().hasUnsavedChanges()).toBe(true);
    const done = page().save();
    const request = save('neuer');
    expect(request.request.body).toMatchObject({ create: true });
    request.flush(saved('neuer', 1));
    await expect(done).resolves.toBe(true);
    await settle(harness);
    expect(url()).toBe('/admin/workflows/neuer');
    http.expectOne('/api/workflows/neuer').flush(loaded('neuer'));
  });

  it('gibt die Adresse beim nächsten Speichern, wenn die Person beim ersten geblieben ist', async () => {
    const { harness, root, page, url } = await setup('/admin/workflows/neu');
    lists();
    fill(root(), 'definition-id', 'neuer');
    guard = () => false; // «Im Editor bleiben»
    const first = page().save();
    fill(root(), 'definition-name', 'Weitergetippt');
    save('neuer').flush(saved('neuer', 1));
    await first;
    await settle(harness);
    expect(asked).toBe(1);
    expect(url()).toBe('/admin/workflows/neu');

    const second = page().save();
    save('neuer').flush(saved('neuer', 1));
    await second;
    await settle(harness);
    expect(url()).toBe('/admin/workflows/neuer');
    http.expectOne('/api/workflows/neuer').flush(loaded('neuer'));
  });

  it('«Speichern und verlassen» führt auch bei einem neuen Workflow ans Ziel', async () => {
    const { harness, root, url } = await setup('/admin/workflows/neu');
    lists();
    fill(root(), 'definition-id', 'neuer');
    // Wie `wfUnsavedChangesGuard`: speichern, während die Navigation wartet.
    guard = (page) => page.save!();
    const left = TestBed.inject(Router).navigateByUrl('/admin');
    // Nicht `settle()`: `whenStable()` wartet auf die Navigation und sie auf das Speichern.
    await new Promise((resolve) => setTimeout(resolve));
    save('neuer').flush(saved('neuer', 1));
    await expect(left).resolves.toBe(true);
    await settle(harness);
    expect(url()).toBe('/admin');
  });

  it('schickt den gelesenen Stand mit und fragt, wenn ihn jemand geändert hat', async () => {
    const { harness, root, page } = await setup();
    http.expectOne('/api/workflows/antrag').flush(loaded('antrag'));
    lists();
    await settle(harness);
    fill(root(), 'definition-name', 'Meiner');
    const done = page().save();
    const first = save('antrag');
    expect(first.request.body).toMatchObject({ name: 'Meiner', revision: 'r1' });
    first.flush({ error: { code: 'stale', message: '' } }, { status: 409, statusText: 'Conflict' });
    await settle(harness);
    expect(root().querySelector('dialog')!.textContent).toContain('Workflow inzwischen geändert');
    root().querySelector<HTMLButtonElement>('[data-confirm]')!.click();
    await settle(harness);
    const second = save('antrag');
    expect(second.request.body).not.toHaveProperty('revision');
    second.flush(saved('antrag', 4));
    await expect(done).resolves.toBe(true);
    expect(page().hasUnsavedChanges()).toBe(false);
  });

  it('führt nach dem Löschen zur Übersicht', async () => {
    const { harness, root, url } = await setup(
      '/admin/workflows/antrag',
      WfWorkflowEditor,
      (req, next) => next(req),
      {
        component: WfWorkflowOverview,
      },
    );
    http
      .expectOne('/api/workflows/antrag')
      .flush({ ...loaded('antrag'), status: 'inactive', deletable: true, totalInstances: 2 });
    lists();
    await settle(harness);
    root().querySelector<HTMLButtonElement>('[data-delete]')!.click();
    await settle(harness);
    root().querySelector<HTMLButtonElement>('[data-confirm]')!.click();
    await settle(harness);
    http
      .expectOne(
        (r) => r.method === 'DELETE' && r.urlWithParams === '/api/workflows/antrag?revision=r1',
      )
      .flush(null, { status: 204, statusText: 'No Content' });
    await settle(harness);
    expect(url()).toBe('/admin');
    expect(asked).toBe(0);
    // Bestätigung und Fokus in der Übersicht, wie beim Löschen dort.
    http.expectOne('/api/workflows').flush({ definitions: [] });
    await settle(harness);
    const overview = harness.fixture.nativeElement.querySelector('wf-overview').shadowRoot!;
    expect(overview.querySelector('[data-notice]')!.textContent).toBe('«Ablauf antrag» gelöscht.');
    expect(overview.activeElement?.tagName).toBe('H2');
  });

  it('fragt beim Wechsel zu einem anderen Workflow nur einmal', async () => {
    const { harness, root, elements } = await setup();
    http.expectOne('/api/workflows/antrag').flush(loaded('antrag'));
    lists();
    await settle(harness);
    fill(root(), 'definition-name', 'Verworfen');
    await harness.navigateByUrl('/admin/workflows/andere');
    await settle(harness);
    expect(asked).toBe(1);
    expect(elements()).toHaveLength(1);
    expect(root().querySelector('dialog[open]')).toBeNull();
    http.expectOne('/api/workflows/andere').flush(loaded('andere'));
    lists();
    await settle(harness);
    expect(root().querySelector('#title')!.textContent).toContain('Ablauf andere');
  });

  it('bietet einen neuen Versuch an, wenn ein Interceptor ohne Antwort endet', async () => {
    const { root } = await setup('/admin/workflows/antrag', WfWorkflowEditor, () => EMPTY);
    expect(root().querySelector('[role="alert"] button')?.textContent).toContain(
      'Erneut versuchen',
    );
  });

  it('hält zwei Bereiche mit verschiedener API auseinander', async () => {
    const area = (apiBaseUrl: string) => [
      WorkflowApi,
      { provide: WF_CONFIG, useValue: resolveConfig({ apiBaseUrl }) },
    ];
    @Component({
      selector: 'test-one',
      imports: [WfWorkflowEditor],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/eins'),
      template: '<wf-workflow-editor id="a" />',
    })
    class One {}
    @Component({
      selector: 'test-two',
      imports: [WfWorkflowEditor],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/zwei'),
      template: '<wf-workflow-editor id="b" />',
    })
    class Two {}
    @Component({
      imports: [One, Two],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<test-one /><test-two />',
    })
    class Both {}
    const { harness, elements } = await setup('/admin/workflows/x', Both);
    http.expectOne('/eins/workflows/a').flush(loaded('a'));
    http.expectOne('/zwei/workflows/b').flush(loaded('b'));
    lists('/eins');
    lists('/zwei');
    http.verify();
    await settle(harness);
    expect(
      elements().map((e) => e.shadowRoot!.querySelector('#title')!.textContent!.trim()),
    ).toEqual([expect.stringContaining('Ablauf a'), expect.stringContaining('Ablauf b')]);
  });
});
