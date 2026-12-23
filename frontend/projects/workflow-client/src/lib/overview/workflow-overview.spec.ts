import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { WfOverview } from '@apollo29/workflow-elements';
import { EMPTY } from 'rxjs';
import type { DefinitionSummary } from '../api/models';
import { WorkflowApi } from '../api/workflow-api';
import { provideWorkflowAdmin, resolveConfig, WF_CONFIG } from '../config/config';
import { WF_MESSAGES } from '../i18n/i18n';
import { MESSAGES_DE } from '../i18n/messages.de';
import { elementsConfig } from '../elements/elements-api';
import { stubDialog } from '../elements/jsdom-dialog.testing';
import { WfWorkflowOverview } from './workflow-overview';

const DEF: DefinitionSummary = {
  id: 'antrag-pruefung',
  name: 'Antrag prüfen',
  version: 3,
  status: 'active',
  updatedAt: '2026-10-28T09:00:00Z',
  runningInstances: 2,
  totalInstances: 12,
  olderVersions: 1,
  olderRunning: [{ version: 2, running: 1 }],
  structure: { startStep: 'a', steps: [{ name: 'a', kind: 'interactive', transitions: [] }] },
};
const V2 = {
  version: 2,
  name: 'x',
  status: 'inactive',
  createdAt: '',
  updatedAt: '2026-10-03T00:00:00Z',
  runningInstances: 0,
  totalInstances: 0,
  deletable: true,
  deleteBlockedBy: null,
};

describe('hideDelete', () => {
  it('gilt über die Einstellungen der Host-App für die Elemente', () => {
    expect(resolveConfig({ apiBaseUrl: '/api' }).hideDelete).toBe(false);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideWorkflowAdmin({ apiBaseUrl: '/api', hideDelete: true }),
      ],
    });
    expect(TestBed.runInInjectionContext(elementsConfig).hideDelete).toBe(true);
  });
});

describe('draftsOnly und editorReadOnly', () => {
  it('gelten über die Einstellungen der Host-App für die Elemente, sonst fehlen sie', () => {
    const limits = { draftsOnly: true, editorReadOnly: true };
    const seen = (config: object) => {
      TestBed.resetTestingModule().configureTestingModule({
        providers: [provideHttpClient(), provideWorkflowAdmin({ apiBaseUrl: '/api', ...config })],
      });
      return TestBed.runInInjectionContext(elementsConfig);
    };
    expect(seen(limits)).toMatchObject(limits);
    expect(seen({}).draftsOnly).toBeUndefined();
    expect(seen({}).editorReadOnly).toBeUndefined();
  });
});

describe('WfWorkflowOverview', () => {
  let http: HttpTestingController;

  beforeAll(stubDialog);
  afterEach(() => (document.documentElement.lang = ''));

  async function setup(
    component: unknown = WfWorkflowOverview,
    interceptor: HttpInterceptorFn = (req, next) => next(req),
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([interceptor])),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api' }),
        provideRouter([
          {
            path: 'admin',
            children: [
              { path: '', component: component as typeof WfWorkflowOverview },
              { path: 'workflows', children: [{ path: '**', children: [] }] },
            ],
          },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create('/admin');
    await settle(harness);
    const roots = [...harness.fixture.nativeElement.querySelectorAll('wf-overview')].map(
      (e: WfOverview) => e.shadowRoot!,
    );
    return { harness, root: roots[0]!, roots };
  }

  /** Lädt das Element nach und lässt Angular und Lit fertig zeichnen. */
  async function settle(harness: RouterTestingHarness): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  it('zeigt das Datum wie die übrigen Seiten, auch mit dem lang="en" von ng new', async () => {
    document.documentElement.lang = 'en';
    const { harness, root } = await setup();
    http.expectOne('/api/workflows').flush({ definitions: [DEF] });
    await settle(harness);
    expect(root.textContent).toContain('geändert 28.10.2026');
  });

  it('zeigt die Abläufe und öffnet sie über den Router (E-60 bis E-64)', async () => {
    const { harness, root } = await setup();
    http.expectOne('/api/workflows').flush({ definitions: [DEF] });
    await settle(harness);
    const item = root.querySelector('[data-workflow="antrag-pruefung"]')!;
    expect(item.textContent).toContain('2 laufend · 12 gesamt');
    expect(item.textContent).toContain('1 laufend auf v2');
    expect(root.querySelector('[part~="link-new"]')?.getAttribute('href')).toBe(
      '/admin/workflows/neu',
    );
    root.querySelector<HTMLElement>('[part="row"]')!.click();
    await settle(harness);
    expect(TestBed.inject(Router).url).toBe('/admin/workflows/antrag-pruefung');
  });

  it('entfernt eine ältere Version nach Rückfrage (E-65, 9.14)', async () => {
    const { harness, root } = await setup();
    http.expectOne('/api/workflows').flush({ definitions: [DEF] });
    await settle(harness);
    root.querySelector<HTMLButtonElement>('[data-toggle]')!.click();
    const versions = '/api/workflows/antrag-pruefung/versions';
    http.expectOne(versions).flush({ id: DEF.id, versions: [V2] });
    await settle(harness);
    expect(root.querySelector('[data-version="2"] a')?.getAttribute('href')).toBe(
      '/admin/workflows/antrag-pruefung/v/2',
    );
    root.querySelector<HTMLButtonElement>('[data-remove]')!.click();
    await settle(harness);
    http.expectNone(`${versions}/2`);
    root.querySelector<HTMLButtonElement>('[data-confirm]')!.click();
    await settle(harness);
    http
      .expectOne({ method: 'DELETE', url: `${versions}/2` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await settle(harness);
    http.expectOne(versions).flush({ id: DEF.id, versions: [] });
    http.expectOne('/api/workflows').flush({ definitions: [{ ...DEF, olderVersions: 0 }] });
    await settle(harness);
    expect(root.textContent).toContain('antrag-pruefung v2 entfernt.');
  });

  it('bietet einen neuen Versuch an, wenn ein Interceptor ohne Antwort endet', async () => {
    const { root } = await setup(WfWorkflowOverview, () => EMPTY);
    expect(root.querySelector('[role="alert"] button')?.textContent).toContain('Erneut versuchen');
  });

  it('hält zwei Übersichten mit verschiedener API und eigenen Texten auseinander', async () => {
    const area = (apiBaseUrl: string, label: string) => [
      WorkflowApi,
      { provide: WF_CONFIG, useValue: resolveConfig({ apiBaseUrl }) },
      { provide: WF_MESSAGES, useValue: { ...MESSAGES_DE, 'overview.label': label } },
    ];
    @Component({
      selector: 'test-one',
      imports: [WfWorkflowOverview],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/eins', 'Eins'),
      template: '<wf-workflow-overview />',
    })
    class One {}
    @Component({
      selector: 'test-two',
      imports: [WfWorkflowOverview],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/zwei', 'Zwei'),
      template: '<wf-workflow-overview />',
    })
    class Two {}
    @Component({
      imports: [One, Two],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<test-one /><test-two />',
    })
    class Both {}
    const { harness, roots } = await setup(Both);
    http.expectOne('/eins/workflows').flush({ definitions: [DEF] });
    http.expectOne('/zwei/workflows').flush({ definitions: [] });
    http.verify();
    await settle(harness);
    expect(roots.map((r) => r.querySelector('h2')?.textContent)).toEqual(['Eins', 'Zwei']);
    expect(roots.map((r) => r.querySelectorAll('[data-workflow]').length)).toEqual([1, 0]);
  });
});
