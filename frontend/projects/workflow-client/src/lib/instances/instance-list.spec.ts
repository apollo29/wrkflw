import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { WfInstances } from '@apollo29/workflow-elements/admin';
import { EMPTY } from 'rxjs';
import type { InstanceSummary } from '../api/models';
import { WorkflowApi } from '../api/workflow-api';
import { provideWorkflowAdmin, resolveConfig, WF_CONFIG } from '../config/config';
import { stubDialog } from '../elements/jsdom-dialog.testing';
import { WF_MESSAGES } from '../i18n/i18n';
import { MESSAGES_DE } from '../i18n/messages.de';
import { INSTANCE_PAGE_SIZE, WfInstanceList } from './instance-list';

function instance(
  id: string,
  status: InstanceSummary['status'],
  extra: Partial<InstanceSummary> = {},
): InstanceSummary {
  return {
    id,
    definitionId: 'antrag',
    definitionVersion: 3,
    definitionName: 'Antrag prüfen',
    currentStep: 'pruefen',
    status,
    subjectType: 'antrag',
    subjectId: `A-${id}`,
    wakeAt: null,
    lastError: null,
    createdAt: '2026-10-30T10:00:00Z',
    updatedAt: '2026-10-31T08:12:00Z',
    ...extra,
  };
}

const COUNTS = {
  running: 0,
  waiting_event: 1,
  waiting_timer: 0,
  completed: 1,
  failed: 1,
  cancelled: 0,
};

describe('WfInstanceList', () => {
  let http: HttpTestingController;

  beforeAll(stubDialog);
  afterEach(() => (document.documentElement.lang = ''));

  async function setup(
    url = '/',
    component: Type<unknown> = WfInstanceList,
    interceptor: HttpInterceptorFn = (req, next) => next(req),
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([interceptor])),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api' }),
        provideRouter([
          { path: '', component },
          { path: ':id', children: [] },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(url);
    await settle(harness);
    const roots = [...harness.fixture.nativeElement.querySelectorAll('wf-instances')].map(
      (e: WfInstances) => e.shadowRoot!,
    );
    return { harness, root: roots[0]!, roots, router: TestBed.inject(Router) };
  }

  /** Lädt das Element nach und lässt Angular und Lit fertig zeichnen. */
  async function settle(harness: RouterTestingHarness): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  function answerDefinitions(): void {
    http.expectOne('/api/workflows').flush({
      definitions: [
        {
          id: 'antrag',
          structure: {
            startStep: 'pruefen',
            steps: [{ name: 'pruefen', kind: 'interactive', transitions: [] }],
          },
        },
      ],
    });
  }

  function answerList(
    instances: InstanceSummary[],
    match: (params: URLSearchParams) => boolean = () => true,
    base = '/api',
  ): void {
    http
      .expectOne(
        (r) => r.url === `${base}/instances` && match(new URLSearchParams(r.params.toString())),
      )
      .flush({ instances, counts: COUNTS });
  }

  const click = (root: ShadowRoot, selector: string): void =>
    root.querySelector<HTMLElement>(selector)!.click();

  it('zeigt Status, Fehlertext, Farbe des Schritts und Zähler (F-92)', async () => {
    document.documentElement.lang = 'en';
    const { harness, root } = await setup();
    answerDefinitions();
    answerList([
      instance('1', 'waiting_event'),
      instance('2', 'failed', { lastError: 'Mailversand: Zeitüberschreitung.' }),
    ]);
    await settle(harness);
    expect(root.querySelectorAll('[data-instance]')).toHaveLength(2);
    expect(root.querySelector('[data-error]')?.textContent).toBe(
      'Mailversand: Zeitüberschreitung.',
    );
    expect(root.querySelector('.square')?.getAttribute('data-kind')).toBe('interactive');
    expect(root.textContent).toContain('3 Durchläufe, davon 1 laufend.');
    expect(root.textContent).toContain('31.10.2026'); // auch mit dem lang="en" von ng new
    const edit = [...root.querySelectorAll('[data-edit]')];
    expect(edit.map((a) => a.getAttribute('href'))).toEqual(['/1']);
  });

  it('hält den Filter in der Adresse und ersetzt den Eintrag im Verlauf', async () => {
    const { harness, root, router } = await setup('/?status=failed');
    answerList([], (p) => p.get('status') === 'failed');
    await settle(harness);
    expect(root.textContent).toContain('Keine Durchläufe mit diesem Status.');

    const navigate = vi.spyOn(router, 'navigate');
    click(root, '[data-status=all]');
    await settle(harness);
    answerList([], (p) => !p.has('status'));
    expect(router.url).toBe('/');
    expect(navigate).toHaveBeenCalledExactlyOnceWith(
      [],
      expect.objectContaining({ replaceUrl: true }),
    );

    // Umgekehrt führt auch die Adresse den Filter nach, z. B. über «Zurück».
    await harness.navigateByUrl('/?status=completed');
    await settle(harness);
    answerList([], (p) => p.get('status') === 'completed');
    expect(root.querySelector('[aria-pressed=true]')?.getAttribute('data-status')).toBe(
      'completed',
    );
  });

  it('öffnet einen Durchlauf über den Router und behält die Parameter der Adresse', async () => {
    const { harness, root, router } = await setup('/?status=waiting_event&seite=x');
    answerList([instance('a b', 'waiting_event')]);
    await settle(harness);
    expect(root.querySelector('[data-edit]')?.getAttribute('href')).toBe(
      '/a%20b?status=waiting_event&seite=x',
    );
    click(root, '[data-edit]');
    await settle(harness);
    expect(router.url).toBe('/a%20b?status=waiting_event&seite=x');
  });

  it('zeigt den Verlauf und bricht nach der Rückfrage ab', async () => {
    const { harness, root } = await setup();
    answerList([instance('1', 'waiting_event')]);
    await settle(harness);
    click(root, '[data-history]');
    const history = '/api/instances/1/history';
    http.expectOne(history).flush({
      instanceId: '1',
      history: [
        {
          kind: 'start',
          step: 'a',
          detail: { contextKeys: ['antrag_id'] },
          at: '2026-10-30T16:31:00Z',
        },
      ],
    });
    await settle(harness);
    expect(root.querySelector('.history li')?.textContent).toContain(
      'Gestartet · Startkontext: antrag_id',
    );
    click(root, '[data-cancel-instance]');
    await settle(harness);
    http.expectNone('/api/instances/1/cancel');
    click(root, '[data-confirm]');
    await settle(harness);
    http
      .expectOne({ method: 'POST', url: '/api/instances/1/cancel' })
      .flush({ id: '1', status: 'cancelled', currentStep: 'pruefen' });
    await settle(harness);
    answerList([instance('1', 'cancelled')]);
    await settle(harness);
    expect(root.querySelector('[data-cancel-instance]')).toBeNull();
    expect(root.textContent).toContain('Durchlauf abgebrochen.');
  });

  it('lädt weitere, wenn eine volle Seite kam', async () => {
    const { harness, root } = await setup();
    answerList(
      Array.from({ length: INSTANCE_PAGE_SIZE }, (_, i) => instance(String(i), 'completed')),
    );
    await settle(harness);
    click(root, '[data-more]');
    answerList([instance('x', 'completed')], (p) => p.get('offset') === String(INSTANCE_PAGE_SIZE));
    await settle(harness);
    expect(root.querySelectorAll('[data-instance]')).toHaveLength(INSTANCE_PAGE_SIZE + 1);
    expect(root.querySelector('[data-more]')).toBeNull();
  });

  it('bietet einen neuen Versuch an, wenn ein Interceptor ohne Antwort endet', async () => {
    let empty = true;
    const { harness, root } = await setup('/', WfInstanceList, (req, next) =>
      empty ? EMPTY : next(req),
    );
    const retry = '[role="alert"] button';
    expect(root.querySelector(retry)?.textContent).toContain('Erneut versuchen');
    empty = false;
    click(root, retry);
    answerList([instance('1', 'waiting_event')]);
    await settle(harness);
    click(root, '[data-history]');
    await settle(harness);
    empty = true;
    click(root, '[data-cancel-instance]');
    await settle(harness);
    click(root, '[data-confirm]');
    await settle(harness);
    expect(root.querySelector(retry)?.textContent).toContain('Erneut versuchen');
    expect(root.querySelector('[data-cancel-instance]')?.hasAttribute('aria-disabled')).toBe(false);
  });

  it('hält zwei Listen mit verschiedener API und eigenen Texten auseinander', async () => {
    const area = (apiBaseUrl: string, label: string) => [
      WorkflowApi,
      { provide: WF_CONFIG, useValue: resolveConfig({ apiBaseUrl }) },
      { provide: WF_MESSAGES, useValue: { ...MESSAGES_DE, 'instances.label': label } },
    ];
    @Component({
      selector: 'test-one',
      imports: [WfInstanceList],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/eins', 'Eins'),
      template: '<wf-instance-list />',
    })
    class One {}
    @Component({
      selector: 'test-two',
      imports: [WfInstanceList],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/zwei', 'Zwei'),
      template: '<wf-instance-list />',
    })
    class Two {}
    @Component({
      imports: [One, Two],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<test-one /><test-two />',
    })
    class Both {}
    const { harness, roots } = await setup('/', Both);
    answerList([instance('1', 'waiting_event')], undefined, '/eins');
    answerList([], undefined, '/zwei');
    http.expectOne('/eins/workflows');
    http.expectOne('/zwei/workflows');
    http.verify();
    await settle(harness);
    expect(roots.map((r) => r.querySelector('h2')?.textContent)).toEqual(['Eins', 'Zwei']);
    expect(roots.map((r) => r.querySelectorAll('[data-instance]').length)).toEqual([1, 0]);
  });
});
