import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { WfApprovalEventDetail } from '@apollo29/workflow-elements';
import type { Approval, ApprovalItem } from '../api/models';
import { provideWorkflowAdmin, WorkflowAdminConfig } from '../config/config';
import { stubDialog } from '../elements/jsdom-dialog.testing';
import { workflowApprovalRoutes } from '../shell/routes';
import { WfApprovalDetail } from './approval-detail';
import { WfMyApprovals } from './my-approvals';

const ITEM: ApprovalItem = {
  id: 7,
  instanceId: 'i-1',
  definitionId: 'spesen',
  definitionName: 'Spesen',
  step: 'freigabe',
  title: 'Freigabe Leitung',
  role: 'leitung',
  level: 1,
  subjectType: null,
  subjectId: null,
  requestedAt: '2026-01-02T08:00:00+00:00',
  dueAt: null,
  overdue: false,
};
const APPROVAL: Approval = {
  ...ITEM,
  state: 'open',
  decidedAt: null,
  decidedBy: null,
  comment: null,
  instanceStatus: 'waiting_event',
  canDecide: true,
  blockedReason: null,
  fields: [{ name: 'beleg', step: 'formular', label: 'Beleg', type: 'file', value: 'datei-1' }],
  previous: [],
};
const LIST = '/api/approvals?limit=20&offset=0';

describe('Freigaben', () => {
  let http: HttpTestingController;
  beforeAll(stubDialog);

  async function setup(
    url: string,
    config: Partial<WorkflowAdminConfig> = {},
    component?: unknown,
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api', ...config }),
        provideRouter(
          [
            { path: 'freigaben', children: workflowApprovalRoutes },
            { path: 'start', component: (component ?? WfMyApprovals) as typeof WfMyApprovals },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create(url);
    await settle(harness);
    const root = (tag: string): ShadowRoot =>
      (harness.fixture.nativeElement as HTMLElement).querySelector(tag)!.shadowRoot!;
    return { harness, root };
  }

  /** Lädt das Element nach und lässt Angular und Lit fertig zeichnen. */
  async function settle(harness: RouterTestingHarness): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await harness.fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  it('führt von der Liste über den Router zur Freigabe und zurück', async () => {
    const { harness, root } = await setup('/freigaben');
    http.expectOne(LIST).flush({ approvals: [ITEM], total: 1 });
    await settle(harness);
    const link = root('wf-approvals').querySelector<HTMLAnchorElement>('[data-approval="7"]')!;
    expect(link.getAttribute('href')).toBe('/freigaben/7');
    link.click();
    await settle(harness);
    expect(TestBed.inject(Router).url).toBe('/freigaben/7');
    http.expectOne('/api/approvals/7').flush(APPROVAL);
    await settle(harness);
    expect(root('wf-approval').querySelector('h2')?.textContent).toContain('Freigabe Leitung');

    const back = harness.fixture.nativeElement.querySelector('a') as HTMLAnchorElement;
    expect(back.textContent?.trim()).toBe('Zurück zur Liste');
    expect(back.getAttribute('href')).toBe('/freigaben');
  });

  it('schickt den Entscheid über die API des Clients und meldet ihn', async () => {
    const decided: WfApprovalEventDetail[] = [];
    @Component({
      imports: [WfApprovalDetail],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<wf-approval-detail [approvalId]="id()" (decided)="on($event)" />',
    })
    class Host {
      protected readonly id = signal(7);
      protected on(event: WfApprovalEventDetail): void {
        decided.push(event);
      }
    }
    const { harness, root } = await setup(
      '/start',
      { apiKey: 'geheim', messages: { 'approval.reject': 'Zurückweisen' } },
      Host,
    );
    http.expectOne('/api/approvals/7').flush(APPROVAL);
    await settle(harness);
    const button = (text: string, scope = ''): HTMLButtonElement =>
      [...root('wf-approval').querySelectorAll<HTMLButtonElement>(`${scope} button`)].find(
        (b) => b.textContent?.trim() === text,
      )!;
    button('Zurückweisen').click();
    await settle(harness);
    const comment = root('wf-approval').querySelector<HTMLTextAreaElement>('dialog textarea')!;
    comment.value = 'Privat';
    comment.dispatchEvent(new Event('input'));
    button('Zurückweisen', 'dialog').click();
    await settle(harness);
    const sent = http.expectOne({ method: 'POST', url: '/api/approvals/7/reject' });
    expect(sent.request.body).toEqual({ comment: 'Privat' });
    expect(sent.request.headers.get('Authorization')).toBe('Bearer geheim');
    sent.flush({ id: 'i-1', status: 'rejected', currentStep: 'freigabe' });
    await settle(harness);
    expect(decided).toEqual([
      { approvalId: 7, instanceId: 'i-1', decision: 'reject', status: 'rejected' },
    ]);
  });

  it('verlinkt eingereichte Dateien mit der Adresse der Host-App', async () => {
    const fileUrl = vi.fn(() => 'https://example.org/datei-1');
    const { harness, root } = await setup('/freigaben/7', {
      fileUrl,
      fileOrigins: ['https://example.org'],
    });
    http.expectOne('/api/approvals/7').flush(APPROVAL);
    await settle(harness);
    expect(root('wf-approval').querySelector('a')?.getAttribute('href')).toBe(
      'https://example.org/datei-1',
    );
    expect(fileUrl).toHaveBeenCalledWith({
      approvalId: 7,
      instanceId: 'i-1',
      step: 'formular',
      field: 'beleg',
      value: 'datei-1',
    });
  });

  it('überlässt Links auf eine andere Herkunft dem Browser', async () => {
    @Component({
      imports: [WfMyApprovals],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<wf-my-approvals detailUrl="https://andere.test/f/{id}" />',
    })
    class Host {}
    const { harness, root } = await setup('/start', {}, Host);
    http.expectOne(LIST).flush({ approvals: [ITEM], total: 1 });
    await settle(harness);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    let prevented: boolean | undefined;
    const stop = (event: Event): void => {
      prevented = event.defaultPrevented;
      event.preventDefault(); // jsdom kann nicht wegnavigieren.
    };
    document.addEventListener('click', stop, { once: true });
    root('wf-approvals').querySelector<HTMLAnchorElement>('[data-approval="7"]')!.click();
    expect(prevented).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('öffnet die Freigabe ohne eigene Adresse an Ort und Stelle', async () => {
    @Component({
      imports: [WfMyApprovals],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<wf-my-approvals [detailUrl]="null" />',
    })
    class Host {}
    const { harness, root } = await setup('/start', {}, Host);
    http.expectOne(LIST).flush({ approvals: [ITEM], total: 1 });
    await settle(harness);
    root('wf-approvals').querySelector<HTMLButtonElement>('button[data-approval="7"]')!.click();
    await settle(harness);
    http.expectOne('/api/approvals/7').flush(APPROVAL);
    expect(TestBed.inject(Router).url).toBe('/start');
  });
});
