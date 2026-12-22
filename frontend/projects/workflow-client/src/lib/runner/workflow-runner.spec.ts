import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { WfRunner } from '@apollo29/workflow-elements';
import type { CurrentStep } from '../api/models';
import { WorkflowApi } from '../api/workflow-api';
import { provideWorkflowAdmin, resolveConfig, WF_CONFIG, WfUploadFile } from '../config/config';
import { WF_MESSAGES } from '../i18n/i18n';
import { MESSAGES_DE } from '../i18n/messages.de';
import { RUNNER_POLL_MS } from './runner-model';
import { WfWorkflowRunner } from './workflow-runner';

const STEP: CurrentStep = {
  instanceId: 'i-1',
  status: 'waiting_event',
  step: 'pruefen',
  type: 'interactive',
  interactive: true,
  finished: false,
  ui: {
    title: 'Antrag prüfen',
    description: 'Bitte prüfen.',
    template: 'hinweis',
    fields: [
      { name: 'bemerkung', label: 'Bemerkung' },
      { name: 'ok', label: 'Geprüft', type: 'boolean' },
      { name: 'betrag', label: 'Betrag', type: 'display' },
      { name: 'art', label: 'Art', type: 'display', options: ['Reise', 'Material'] },
    ],
  },
  events: [
    { event: 'submit', label: 'Freigeben' },
    { event: 'ablehnen', label: 'Ablehnen' },
  ],
  canGoBack: false,
  context: { art: 1, betrag: 1250, name: '<i>Anna</i>' },
};

describe('WfWorkflowRunner', () => {
  let http: HttpTestingController;

  function setup(upload?: WfUploadFile) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api', ...(upload ? { uploadFile: upload } : {}) }),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(WfWorkflowRunner);
    fixture.componentRef.setInput('instanceId', 'i-1');
    return {
      fixture,
      /** Der Inhalt steht im Shadow DOM von `<wf-runner>`. */
      get el(): ShadowRoot {
        return runner(fixture).shadowRoot!;
      },
    };
  }

  const runner = (fixture: { nativeElement: HTMLElement }): WfRunner =>
    fixture.nativeElement.querySelector('wf-runner')!;

  /** Lädt das Element nach und lässt Angular und Lit fertig zeichnen. */
  async function settle(fixture: {
    nativeElement: HTMLElement;
    whenStable(): Promise<unknown>;
  }): Promise<void> {
    for (let i = 0; i < 3; i++) {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    await runner(fixture).updateComplete;
  }

  async function answerStep(
    fixture: { nativeElement: HTMLElement; whenStable(): Promise<unknown> },
    step: CurrentStep,
    template = true,
  ): Promise<void> {
    await settle(fixture);
    http.expectOne('/api/instances/i-1/current-step').flush(step);
    await settle(fixture);
    if (template && step.interactive && step.ui['template']) {
      http.expectOne('/api/templates/hinweis').flush({
        id: 'hinweis',
        name: 'H',
        type: 'page',
        subject: '',
        body: '<p>Hallo {{name}}</p>',
      });
    }
    await settle(fixture);
  }

  const button = (el: ParentNode, event: string) =>
    el.querySelector<HTMLButtonElement>(`[data-event="${event}"]`)!;

  it('renders title, escaped page template, fields and one button per event (F-50 to F-53)', async () => {
    const view = setup();
    const { fixture } = view;
    await answerStep(fixture, STEP);
    expect(view.el.querySelector('h2')?.textContent).toContain('Antrag prüfen');
    expect(view.el.querySelector('[part="page"]')?.textContent).toBe('Hallo <i>Anna</i>');
    expect(view.el.querySelector('[part="page"] i')).toBeNull();
    expect(view.el.querySelector('[part="value"]')?.textContent).toBe('1250');
    expect(view.el.querySelectorAll('[part="value"]')[1]?.textContent).toBe('Material');
    expect(button(view.el, 'submit').textContent?.trim()).toBe('Freigeben');
    expect(button(view.el, 'submit').getAttribute('type')).toBe('submit');
    expect(view.el.querySelector('[part~="button-back"]')).toBeNull();
  });

  it('sends input fields only, with an idempotency key, and loads the next step', async () => {
    const view = setup();
    const { fixture } = view;
    await answerStep(fixture, STEP);
    const input = view.el.querySelector<HTMLInputElement>('[data-field="bemerkung"]')!;
    input.value = 'passt';
    input.dispatchEvent(new Event('input'));
    button(view.el, 'submit').click();
    button(view.el, 'submit').click(); // Doppelklick: nur ein Ereignis
    const req = http.expectOne('/api/instances/i-1/events');
    expect(req.request.body).toEqual({
      event: 'submit',
      payload: { bemerkung: 'passt', ok: false },
    });
    expect(req.request.headers.get('Idempotency-Key')).toMatch(/.{8,}/);
    req.flush({ id: 'i-1', status: 'completed', currentStep: 'ende' });
    const finished = vi.fn();
    fixture.componentInstance.finished.subscribe(finished);
    await answerStep(fixture, {
      ...STEP,
      status: 'completed',
      finished: true,
      interactive: false,
      step: 'ende',
      ui: {},
    });
    expect(view.el.querySelector('[data-state]')?.textContent).toContain(
      'Der Ablauf ist abgeschlossen.',
    );
    expect(finished).toHaveBeenCalled();
  });

  it('retries with the same key after a network error (Q-04)', async () => {
    const view = setup();
    const { fixture } = view;
    await answerStep(fixture, STEP);
    button(view.el, 'ablehnen').click();
    const first = http.expectOne('/api/instances/i-1/events');
    const key = first.request.headers.get('Idempotency-Key');
    first.error(new ProgressEvent('error'));
    await settle(fixture);
    expect(view.el.querySelector('[part="banner"]')).not.toBeNull();

    [...view.el.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Erneut versuchen'))!
      .click();
    const second = http.expectOne('/api/instances/i-1/events');
    expect(second.request.headers.get('Idempotency-Key')).toBe(key);
    expect(second.request.body).toMatchObject({ event: 'ablehnen' });
  });

  it('offers «Ein Schritt zurück» only when possible (F-56)', async () => {
    const view = setup();
    const { fixture } = view;
    await answerStep(fixture, { ...STEP, step: 'zwei', canGoBack: true, ui: { title: 'Zwei' } });
    view.el.querySelector<HTMLButtonElement>('[part~="button-back"]')!.click();
    http
      .expectOne((r) => r.method === 'POST' && r.url === '/api/instances/i-1/back')
      .flush({ id: 'i-1', status: 'waiting_event', currentStep: 'pruefen' });
    await answerStep(fixture, STEP);
    expect(view.el.querySelector('h2')?.textContent).toContain('Antrag prüfen');
  });

  it('polls while running and shows waiting states (F-22, F-23)', async () => {
    const view = setup();
    const { fixture } = view;
    await answerStep(fixture, { ...STEP, status: 'running', interactive: false, ui: {} });
    expect(view.el.querySelector('[data-state]')?.textContent).toContain('Läuft im Hintergrund');
    await new Promise((resolve) => setTimeout(resolve, RUNNER_POLL_MS + 50));
    await answerStep(fixture, {
      ...STEP,
      status: 'waiting_timer',
      interactive: false,
      type: 'timer',
      ui: {},
    });
    expect(view.el.querySelector('[data-state]')?.textContent).toContain(
      'Wartet auf den nächsten Termin',
    );
    await new Promise((resolve) => setTimeout(resolve, RUNNER_POLL_MS + 50));
    http.expectNone('/api/instances/i-1/current-step');
  });

  it('uploads files through the host and shows a rejection at the field (F-54)', async () => {
    const upload = vi
      .fn<WfUploadFile>()
      .mockResolvedValueOnce({ rejected: 'Nur PDF bis 5 MB.' })
      .mockResolvedValueOnce({ value: 'datei-7' });
    const view = setup(upload);
    const { fixture } = view;
    const fileStep = {
      ...STEP,
      ui: { fields: [{ name: 'beleg', label: 'Beleg', type: 'file', handler: 'pdf' }] },
    };
    await answerStep(fixture, fileStep);

    const input = view.el.querySelector<HTMLInputElement>('[data-field="beleg"]')!;
    Object.defineProperty(input, 'files', {
      value: [new File(['x'], 'bild.png')],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(upload).toHaveBeenCalledWith(expect.any(File), {
      handler: 'pdf',
      instanceId: 'i-1',
      step: 'pruefen',
      field: 'beleg',
    });
    expect(view.el.textContent).toContain('Nur PDF bis 5 MB.');

    Object.defineProperty(input, 'files', {
      value: [new File(['x'], 'beleg.pdf')],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(view.el.textContent).toContain('Hochgeladen: beleg.pdf');
    button(view.el, 'submit').click();
    expect(http.expectOne('/api/instances/i-1/events').request.body).toEqual({
      event: 'submit',
      payload: { beleg: 'datei-7' },
    });
  });

  it('explains file fields without an upload function', async () => {
    const view = setup();
    const { fixture } = view;
    await answerStep(fixture, { ...STEP, ui: { fields: [{ name: 'beleg', type: 'file' }] } });
    expect(view.el.textContent).toContain('Datei-Upload nur über die Seite der Anwendung.');
    expect(view.el.querySelector<HTMLInputElement>('[data-field="beleg"]')!.disabled).toBe(true);
  });

  it('shows an error with retry when loading fails', async () => {
    const view = setup();
    const { fixture } = view;
    await settle(fixture);
    http
      .expectOne('/api/instances/i-1/current-step')
      .flush(
        { error: { code: 'not_found', message: 'weg' } },
        { status: 404, statusText: 'Not Found' },
      );
    await settle(fixture);
    expect(view.el.querySelector('[part="banner"]')?.textContent).toContain('Nicht gefunden.');
  });

  it('shows a rejected code at the field and keeps the step (ADR 13)', async () => {
    const view = setup();
    const { fixture } = view;
    const otp: CurrentStep = {
      ...STEP,
      step: 'code',
      ui: { title: 'Code eingeben', fields: [{ name: 'otpCode', label: 'Code' }] },
      events: [{ event: 'bestaetigen', label: 'Bestätigen' }],
      context: {},
    };
    await answerStep(fixture, otp);
    const input = view.el.querySelector<HTMLInputElement>('[data-field="otpCode"]')!;
    expect(input.getAttribute('autocomplete')).toBe('one-time-code');
    expect(input.getAttribute('inputmode')).toBe('numeric');
    input.value = '000000';
    input.dispatchEvent(new Event('input'));
    await settle(fixture);
    button(view.el, 'bestaetigen').click();
    http.expectOne('/api/instances/i-1/events').flush(
      {
        error: {
          code: 'input_rejected',
          message: 'Bitte die markierten Angaben prüfen.',
          details: { fields: { otpCode: ['Der Code stimmt nicht.'] } },
        },
      },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await settle(fixture);
    expect(view.el.textContent).toContain('Der Code stimmt nicht.');
    expect(view.el.querySelector('[part="banner"]')).toBeNull();
    expect(view.el.querySelector<HTMLInputElement>('[data-field="otpCode"]')!.value).toBe('');
  });

  it('folgt mit «Zurück» aus einem Unter-Ablauf in den Eltern-Ablauf', async () => {
    const view = setup();
    const { fixture } = view;
    const changes: string[] = [];
    fixture.componentInstance.instanceChange.subscribe((id) => changes.push(id));
    await answerStep(fixture, { ...STEP, ui: {}, canGoBack: true });
    view.el.querySelector<HTMLButtonElement>('[part~="button-back"]')!.click();
    const req = http.expectOne('/api/instances/i-1/back');
    expect(req.request.headers.get('Idempotency-Key')).toBeTruthy();
    req.flush({ id: 'eltern', status: 'waiting_event', currentStep: 'frage' });
    await settle(fixture);
    http
      .expectOne('/api/instances/eltern/current-step')
      .flush({ ...STEP, instanceId: 'eltern', step: 'frage', ui: { title: 'Frage' } });
    await settle(fixture);
    expect(view.el.querySelector('h2')?.textContent).toBe('Frage');
    expect(changes).toEqual(['eltern']);

    // Die Host-App zieht nach: nichts lädt nochmals.
    fixture.componentRef.setInput('instanceId', 'eltern');
    await settle(fixture);
    http.verify();
  });

  it('wiederholt «Zurück» nach verlorener Antwort mit demselben Schlüssel', async () => {
    const view = setup();
    const { fixture } = view;
    await answerStep(fixture, { ...STEP, ui: {}, canGoBack: true });
    view.el.querySelector<HTMLButtonElement>('[part~="button-back"]')!.click();
    const first = http.expectOne('/api/instances/i-1/back');
    first.error(new ProgressEvent('error'));
    await settle(fixture);
    view.el.querySelector<HTMLButtonElement>('[part="banner"] button')!.click();
    const second = http.expectOne('/api/instances/i-1/back');
    expect(second.request.headers.get('Idempotency-Key')).toBe(
      first.request.headers.get('Idempotency-Key'),
    );
    second.flush({ id: 'i-1', status: 'waiting_event', currentStep: 'vorher' });
    await answerStep(fixture, { ...STEP, step: 'vorher', ui: { title: 'Vorher' } });
    expect(view.el.querySelector('h2')?.textContent).toBe('Vorher');
  });

  it('marks a required checkbox and shows the rejection next to it (ADR 15)', async () => {
    const view = setup();
    const { fixture } = view;
    const step: CurrentStep = {
      ...STEP,
      step: 'zustimmen',
      ui: {
        title: 'Bedingungen',
        fields: [{ name: 'ok', label: 'Einverstanden', type: 'boolean', required: true }],
      },
      events: [{ event: 'weiter', label: 'Weiter' }],
      context: {},
    };
    await answerStep(fixture, step);
    expect(view.el.textContent).toContain('Einverstanden *');
    button(view.el, 'weiter').click();
    http.expectOne('/api/instances/i-1/events').flush(
      {
        error: {
          code: 'input_rejected',
          message: 'Bitte die markierten Angaben prüfen.',
          details: { fields: { ok: ['Bitte bestätigen.'] } },
        },
      },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await settle(fixture);
    expect(view.el.querySelector('[part="error"]')?.textContent).toContain('Bitte bestätigen.');
    expect(view.el.querySelector('[data-field="ok"]')?.getAttribute('aria-invalid')).toBe('true');
    expect(view.el.querySelector('[part="banner"]')).toBeNull();
  });

  it('hält zwei Runner mit verschiedener API auf einer Seite auseinander', async () => {
    const area = (apiBaseUrl: string, apiKey: string) => [
      WorkflowApi,
      { provide: WF_CONFIG, useValue: resolveConfig({ apiBaseUrl, apiKey }) },
    ];
    @Component({
      selector: 'test-one',
      imports: [WfWorkflowRunner],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/eins', 'a'),
      template: '<wf-workflow-runner instanceId="i-1" />',
    })
    class One {}
    @Component({
      selector: 'test-two',
      imports: [WfWorkflowRunner],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: area('/zwei', 'b'),
      template: '<wf-workflow-runner instanceId="i-1" />',
    })
    class Two {}
    @Component({
      imports: [One, Two],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: '<test-one /><test-two />',
    })
    class Both {}
    setup();
    const fixture = TestBed.createComponent(Both);
    await settle(fixture);
    for (const [base, token] of [
      ['/eins', 'a'],
      ['/zwei', 'b'],
    ]) {
      const { request } = http.expectOne(`${base}/instances/i-1/current-step`);
      expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    }
    http.verify();
  });

  it('nimmt Einstellungen einer Route oder Komponente vor denen der Anwendung', async () => {
    @Component({
      imports: [WfWorkflowRunner],
      changeDetection: ChangeDetectionStrategy.OnPush,
      providers: [
        WorkflowApi,
        { provide: WF_CONFIG, useValue: resolveConfig({ apiBaseUrl: '/api/zwei' }) },
        { provide: WF_MESSAGES, useValue: { ...MESSAGES_DE, 'runner.back': 'Retour' } },
      ],
      template: '<wf-workflow-runner instanceId="i-1" />',
    })
    class Area {}
    setup();
    const fixture = TestBed.createComponent(Area);
    await settle(fixture);
    http
      .expectOne('/api/zwei/instances/i-1/current-step')
      .flush({ ...STEP, ui: {}, canGoBack: true });
    await settle(fixture);
    expect(
      runner(fixture).shadowRoot?.querySelector('[part~="button-back"]')?.textContent?.trim(),
    ).toBe('Retour');
  });
});
