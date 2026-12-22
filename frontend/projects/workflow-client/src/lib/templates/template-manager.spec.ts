import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { WfTemplates } from '@apollo29/workflow-elements/templates';
import { EMPTY } from 'rxjs';
import { WorkflowApi } from '../api/workflow-api';
import { provideWorkflowAdmin, resolveConfig, WF_CONFIG } from '../config/config';
import { stubDialog } from '../elements/jsdom-dialog.testing';
import { WfTemplateManager } from './template-manager';

const TEMPLATE = {
  id: 'antrag-ok',
  name: 'Antrag bestätigt',
  type: 'email',
  subject: 'Antrag {{antrag_id}}',
  body: '<p>Hallo {{name}}</p>',
  revision: 'r1',
};

describe('WfTemplateManager', () => {
  let http: HttpTestingController;

  beforeAll(stubDialog);

  async function setup(
    url = '/admin/vorlagen',
    component: unknown = WfTemplateManager,
    interceptor: HttpInterceptorFn = (req, next) => next(req),
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([interceptor])),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api', uploadImage: async () => '/bild.png' }),
        provideRouter([
          {
            path: 'admin',
            children: [
              { path: 'vorlagen', component: component as typeof WfTemplateManager },
              { path: 'workflows', children: [{ path: '**', children: [] }] },
            ],
          },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(url);
    await settle(harness);
    const elements = [
      ...harness.fixture.nativeElement.querySelectorAll('wf-templates'),
    ] as WfTemplates[];
    const root = elements[0]!.shadowRoot!;
    const manager = harness.routeDebugElement!.componentInstance as WfTemplateManager;
    return { harness, elements, root, manager, url: () => TestBed.inject(Router).url };
  }

  /** Lädt das Element nach und lässt Angular und Lit fertig zeichnen. */
  async function settle(harness: RouterTestingHarness): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  const list = (type: string) =>
    http.expectOne(`/api/templates?type=${type}`).flush({ templates: [TEMPLATE] });

  async function answer(harness: RouterTestingHarness, template = TEMPLATE): Promise<void> {
    http.expectOne(`/api/templates/${template.id}`).flush(template);
    await settle(harness);
    http.expectOne(`/api/templates/${template.id}/usage`).flush({
      templateId: template.id,
      usage: [{ definitionId: 'antrag', version: 3, step: 'mail' }],
    });
    http
      .expectOne('/api/workflows')
      .flush({ definitions: [{ id: 'antrag', name: 'Antrag prüfen', version: 3 }] });
    await settle(harness);
    http
      .expectOne('/api/workflows/antrag/versions/3')
      .flush({ id: 'antrag', version: 3, definition: {} });
    await settle(harness);
  }

  function rename(root: ShadowRoot, value: string): void {
    const input = root.querySelector<HTMLInputElement>('#template-name')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('öffnet die Vorlage aus der Adresse; die Verwendung führt über den Router zum Ablauf', async () => {
    const { harness, root, url } = await setup('/admin/vorlagen?id=antrag-ok');
    list('email');
    await answer(harness);
    expect(root.querySelector<HTMLInputElement>('#template-name')!.value).toBe('Antrag bestätigt');
    expect(
      root.querySelector('wf-html-field')!.shadowRoot!.querySelector('input[type=file]'),
    ).not.toBeNull();
    const link = root.querySelector<HTMLAnchorElement>('.usage a')!;
    expect(link.getAttribute('href')).toBe('/admin/workflows/antrag');
    link.click();
    await settle(harness);
    expect(url()).toBe('/admin/workflows/antrag');
  });

  it('führt Auswahl und Art in der Adresse nach', async () => {
    const { harness, root, url } = await setup();
    list('email');
    await settle(harness);
    root.querySelector<HTMLButtonElement>('[data-template]')!.click();
    await settle(harness);
    expect(url()).toBe('/admin/vorlagen?type=email&id=antrag-ok');
    await answer(harness);

    const type = root.querySelector<HTMLSelectElement>('#type')!;
    type.value = 'page';
    type.dispatchEvent(new Event('change'));
    await settle(harness);
    expect(url()).toBe('/admin/vorlagen?type=page');
    list('page');
    http.verify();
  });

  it('fragt bei offenen Änderungen, auch wenn die Adresse wechselt', async () => {
    const { harness, root, manager, url } = await setup('/admin/vorlagen?id=antrag-ok');
    list('email');
    await answer(harness);
    expect(manager.hasUnsavedChanges()).toBe(false);
    rename(root, 'Meine');
    expect(manager.hasUnsavedChanges()).toBe(true);

    await harness.navigateByUrl('/admin/vorlagen?id=andere');
    await settle(harness);
    http.expectNone('/api/templates/andere');
    root.querySelector<HTMLButtonElement>('[data-cancel]')!.click();
    await settle(harness);
    expect(url()).toBe('/admin/vorlagen?type=email&id=antrag-ok');
    expect(root.querySelector<HTMLInputElement>('#template-name')!.value).toBe('Meine');

    const saved = manager.save();
    http
      .expectOne({ method: 'POST', url: '/api/templates/antrag-ok' })
      .flush({ ...TEMPLATE, name: 'Meine', revision: 'r2' });
    await expect(saved).resolves.toBe(true);
    list('email');
    expect(manager.hasUnsavedChanges()).toBe(false);
  });

  it('bietet einen neuen Versuch an, wenn ein Interceptor ohne Antwort endet', async () => {
    const { root } = await setup('/admin/vorlagen', WfTemplateManager, () => EMPTY);
    expect(root.querySelector('[role="alert"] button')?.textContent).toContain('Erneut versuchen');
  });

  it('hält zwei Bereiche mit verschiedener API auseinander', async () => {
    const area = (apiBaseUrl: string) => [
      WorkflowApi,
      { provide: WF_CONFIG, useValue: resolveConfig({ apiBaseUrl }) },
    ];
    @Component({
      selector: 'test-one',
      imports: [WfTemplateManager],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/eins'),
      template: '<wf-template-manager />',
    })
    class One {}
    @Component({
      selector: 'test-two',
      imports: [WfTemplateManager],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/zwei'),
      template: '<wf-template-manager />',
    })
    class Two {}
    @Component({
      imports: [One, Two],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<test-one /><test-two />',
    })
    class Both {}
    const { harness, elements } = await setup('/admin/vorlagen', Both);
    http.expectOne('/eins/templates?type=email').flush({ templates: [TEMPLATE] });
    http.expectOne('/zwei/templates?type=email').flush({ templates: [] });
    http.verify();
    await settle(harness);
    expect(elements.map((e) => e.shadowRoot!.querySelectorAll('[data-template]').length)).toEqual([
      1, 0,
    ]);
  });
});
