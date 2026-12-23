import '../index';
import type { CurrentStep } from '../../../workflow-client/src/lib/api/models';
import { WfApiError, type WfRunnerApi } from '../api';
import { configureWorkflowElements, type WfUploadFile } from '../config';
import type { WfRunner, WfStepEventDetail } from './wf-runner';

const STEP: CurrentStep = {
  instanceId: 'i-1',
  status: 'waiting_event',
  step: 'pruefen',
  type: 'interactive',
  interactive: true,
  finished: false,
  ui: {
    title: 'Antrag prüfen',
    fields: [
      { name: 'bemerkung', label: 'Bemerkung', required: true },
      { name: 'ok', label: 'Geprüft', type: 'boolean' },
      { name: 'art', label: 'Art', type: 'display', options: ['Reise', 'Material'] },
    ],
  },
  events: [
    { event: 'submit', label: 'Freigeben' },
    { event: 'ablehnen', label: 'Ablehnen' },
  ],
  canGoBack: false,
  context: { art: 1 },
};
const DONE: CurrentStep = {
  ...STEP,
  step: 'ende',
  status: 'completed',
  finished: true,
  interactive: false,
  ui: {},
  events: [],
};

function fakeApi(...steps: CurrentStep[]) {
  let last = steps[0];
  return {
    currentStep: vi.fn<WfRunnerApi['currentStep']>(() =>
      Promise.resolve((last = steps.shift() ?? last)),
    ),
    sendEvent: vi.fn<WfRunnerApi['sendEvent']>(() => Promise.resolve({})),
    back: vi.fn<WfRunnerApi['back']>((id) => Promise.resolve({ id })),
    template: vi.fn<WfRunnerApi['template']>(() => Promise.resolve({ body: '<p>Hallo</p>' })),
  };
}

describe('<wf-runner>', () => {
  let el: WfRunner;

  async function settle(): Promise<void> {
    await vi.advanceTimersByTimeAsync(0);
    await el.updateComplete;
  }
  async function mount(api: WfRunnerApi, uploadFile?: WfUploadFile): Promise<void> {
    el = document.createElement('wf-runner');
    el.instanceId = 'i-1';
    el.config = { api, ...(uploadFile ? { uploadFile } : {}) };
    document.body.append(el);
    await settle();
  }
  const $ = <T extends Element = HTMLElement>(selector: string): T =>
    el.renderRoot.querySelector<T>(selector)!;
  const field = (name: string) => $<HTMLInputElement>(`input[data-field="${name}"]`);
  const click = async (event: string): Promise<void> => {
    $(`[data-event="${event}"]`).click();
    await settle();
  };
  const type = (name: string, value: string): void => {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
  };
  const text = (): string => el.renderRoot.textContent ?? '';

  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    el.remove();
    vi.useRealTimers();
  });

  it('zeigt Felder, Pflicht, Beschriftung eines Werts und je Ereignis einen Knopf', async () => {
    await mount(fakeApi(STEP));
    expect($('h2').textContent).toBe('Antrag prüfen');
    expect($('label[for="f0"]').textContent).toBe('Bemerkung *');
    expect(field('bemerkung').getAttribute('aria-required')).toBe('true');
    expect($('[part="value"]').textContent).toBe('Material');
    expect(
      [...el.renderRoot.querySelectorAll('[data-event]')].map((b) => b.textContent.trim()),
    ).toEqual(['Freigeben', 'Ablehnen']);
  });

  it('Datum, Zahl und Auswahl: Eingabe, Vorbelegung und eine Ablehnung', async () => {
    const api = fakeApi({
      ...STEP,
      ui: {
        fields: [
          { name: 'geburt', label: 'Geburtsdatum', type: 'date' },
          { name: 'betrag', label: 'Betrag', type: 'number' },
          {
            name: 'art',
            label: 'Art',
            type: 'select',
            required: true,
            options: ['Reise', '<b>x</b>'],
          },
          { name: 'alt', label: 'Alt', type: 'date' },
        ],
      },
      context: { geburt: '1990-02-03', betrag: 12.5, alt: 'im März' },
    });
    await mount(api);
    expect(field('geburt')).toMatchObject({ type: 'date', value: '1990-02-03' });
    expect(field('betrag')).toMatchObject({ type: 'text', inputMode: 'decimal', value: '12.5' });
    expect(field('alt')).toMatchObject({ type: 'text', value: 'im März' });
    const select = $<HTMLSelectElement>('select[data-field="art"]');
    expect([...select.options].map((o) => o.textContent.trim())).toEqual([
      '— Bitte wählen —',
      'Reise',
      '<b>x</b>',
    ]);
    expect(select.value).toBe('');
    expect($('label[for="f2"]').textContent).toBe('Art *');

    select.value = 'Reise';
    select.dispatchEvent(new Event('change'));
    type('betrag', "1'000");
    api.sendEvent.mockRejectedValueOnce(
      new WfApiError(422, 'input_rejected', '', { betrag: ['Bitte eine Zahl.'] }),
    );
    await click('submit');
    expect(api.sendEvent.mock.lastCall![2]).toEqual({
      geburt: '1990-02-03',
      betrag: "1'000",
      art: 'Reise',
      alt: 'im März',
    });
    expect(field('betrag').value).toBe("1'000");
    expect(field('betrag').getAttribute('aria-invalid')).toBe('true');
    expect(select.value).toBe('Reise');
  });

  it('sendet ein halb ausgefülltes Datum nicht als leer', async () => {
    const api = fakeApi({ ...STEP, ui: { fields: [{ name: 'geburt', type: 'date' }] } });
    await mount(api);
    Object.defineProperty(field('geburt'), 'validity', { value: { badInput: true } });
    await click('submit');
    expect(api.sendEvent.mock.lastCall![2]).toEqual({ geburt: 'unvollständig' });
    expect(field('geburt').type).toBe('date');
  });

  it('zeigt einen nicht mehr angebotenen Wert', async () => {
    const ui = { fields: [{ name: 'art', type: 'select', options: { a: 'A' } }] };
    await mount(fakeApi({ ...STEP, ui, context: { art: 'weg' } }));
    expect($<HTMLSelectElement>('select').value).toBe('weg');
  });

  it('setzt fremde Texte nie als HTML ein', async () => {
    const evil = '"><img src=x onerror=x()>';
    await mount(
      fakeApi({
        ...STEP,
        step: evil,
        ui: {
          title: evil,
          description: evil,
          fields: ['text', 'boolean', 'file', 'display'].map((t) => ({
            name: `${evil}${t}`,
            label: evil,
            type: t,
          })),
        },
        events: [{ event: evil, label: evil }],
        context: Object.fromEntries(
          ['text', 'boolean', 'file', 'display'].map((t) => [`${evil}${t}`, evil]),
        ),
      }),
    );
    expect(el.renderRoot.querySelector('img')).toBeNull();
    expect($('h2').textContent).toBe(evil);
    expect($<HTMLInputElement>('input[type="text"]').value).toBe(evil);
  });

  it('sendet nur Eingaben, einmal je Doppelklick, und meldet Schritt und Ende ohne Kontext', async () => {
    const api = fakeApi(STEP, DONE);
    const seen: [string, WfStepEventDetail][] = [];
    const listener = (e: Event) =>
      seen.push([e.type, (e as CustomEvent<WfStepEventDetail>).detail]);
    document.addEventListener('wf-step-change', listener);
    document.addEventListener('wf-finished', listener);
    await mount(api);
    type('bemerkung', 'passt');
    $('[data-event="ablehnen"]').click();
    await click('ablehnen');
    expect(api.sendEvent.mock.calls).toEqual([
      ['i-1', 'ablehnen', { bemerkung: 'passt', ok: false }, expect.stringMatching(/.{8,}/)],
    ]);
    await settle();
    expect(text()).toContain('Der Ablauf ist abgeschlossen.');
    const detail = { instanceId: 'i-1', step: 'ende', status: 'completed', finished: true };
    expect(seen).toEqual([
      [
        'wf-step-change',
        { instanceId: 'i-1', step: 'pruefen', status: 'waiting_event', finished: false },
      ],
      ['wf-step-change', detail],
      ['wf-finished', detail],
    ]);
    document.removeEventListener('wf-step-change', listener);
    document.removeEventListener('wf-finished', listener);
  });

  it('die Eingabetaste sendet das erste Ereignis', async () => {
    const api = fakeApi(STEP);
    await mount(api);
    $('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect(api.sendEvent.mock.calls[0]?.[1]).toBe('submit');
  });

  it('wiederholt nach einem Netzfehler mit demselben Schlüssel, nach einer Ablehnung mit neuem', async () => {
    const api = fakeApi(STEP);
    await mount(api);
    api.sendEvent.mockRejectedValueOnce(new WfApiError(0, 'network'));
    await click('submit');
    expect($('[role="alert"]').textContent).toContain('Der Server ist nicht erreichbar');
    api.sendEvent.mockRejectedValueOnce(new WfApiError(409, 'invalid_state', 'Geht nicht.'));
    $('.banner button').click();
    await settle();
    expect(text()).toContain('Geht nicht.');
    await click('submit');
    const keys = api.sendEvent.mock.calls.map((c) => c[3]);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[1]);
  });

  it('zeigt eine abgelehnte Eingabe am Feld, setzt den Fokus dorthin und behält die Eingaben', async () => {
    const api = fakeApi(STEP);
    await mount(api);
    type('bemerkung', ' ');
    $('[data-event="submit"]').focus();
    api.sendEvent.mockRejectedValueOnce(
      new WfApiError(422, 'input_rejected', 'x', { bemerkung: ['Bitte ausfüllen.'] }),
    );
    await click('submit');
    const input = field('bemerkung');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect($(`#${input.getAttribute('aria-describedby')}`).textContent).toBe('Bitte ausfüllen.');
    expect(input.value).toBe(' ');
    expect((el.renderRoot as ShadowRoot).activeElement).toBe(input);
    expect($('.banner')).toBeNull();
  });

  it('nimmt den Fokus beim Laden nicht weg, nach einer Handlung geht er auf den Titel', async () => {
    const outside = document.body.appendChild(document.createElement('input'));
    outside.focus();
    await mount(fakeApi(STEP, { ...STEP, step: 'zwei' }));
    expect(document.activeElement).toBe(outside);
    $('[data-event="submit"]').focus();
    await click('submit');
    expect((el.renderRoot as ShadowRoot).activeElement).toBe($('h2'));
    outside.remove();
  });

  it('fragt ab, solange der Durchlauf läuft, und hört beim Trennen damit auf (Turbo)', async () => {
    const api = fakeApi({ ...DONE, status: 'running', finished: false });
    await mount(api);
    await vi.advanceTimersByTimeAsync(1700);
    expect(api.currentStep).toHaveBeenCalledTimes(3);

    el.remove();
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.currentStep).toHaveBeenCalledTimes(3);
    configureWorkflowElements({});
    expect(vi.getTimerCount()).toBe(0);

    document.body.append(el);
    await settle();
    expect(api.currentStep).toHaveBeenCalledTimes(4);
  });

  it('bricht beim Trennen eine laufende Abfrage ab und übergeht ihre Antwort', async () => {
    const api = fakeApi(STEP);
    let answer!: (step: CurrentStep) => void;
    api.currentStep.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    await mount(api);
    el.remove();
    expect(api.currentStep.mock.calls[0]?.[1].aborted).toBe(true);
    answer(STEP);
    await vi.advanceTimersByTimeAsync(0);
    expect(el.currentStep).toBeNull();
  });

  it('umgehängt während des Sendens: Eingaben bleiben, danach lädt der neue Stand', async () => {
    const api = fakeApi(STEP, STEP, DONE);
    let sent!: () => void;
    api.sendEvent.mockImplementationOnce(() => new Promise<void>((resolve) => (sent = resolve)));
    await mount(api);
    type('bemerkung', 'bleibt');
    await click('submit');
    const box = document.body.appendChild(document.createElement('div'));
    box.append(el);
    await settle();
    expect(field('bemerkung').value).toBe('bleibt');
    sent();
    await settle();
    expect(text()).toContain('abgeschlossen');
    box.remove();
  });

  it('lässt nach dem Senden kein altes Formular stehen, wenn das Laden scheitert', async () => {
    const api = fakeApi(STEP, DONE);
    await mount(api);
    const next = api.currentStep.getMockImplementation()!;
    api.currentStep.mockImplementationOnce(() => Promise.reject(new WfApiError(0, 'network')));
    await click('submit');
    expect($('form')).toBeNull();
    api.currentStep.mockImplementation(next);
    $('.banner button').click();
    await settle();
    expect(api.sendEvent).toHaveBeenCalledTimes(1);
    expect(text()).toContain('abgeschlossen');
  });

  const gone = (status: number) => new WfApiError(status, 'not_found', 'Nicht gefunden');

  it.each([403, 404])(
    'bestätigt nach dem Senden, wenn die Person den Durchlauf nicht mehr sehen darf (%i)',
    async (status) => {
      const api = fakeApi(STEP);
      await mount(api);
      api.currentStep.mockRejectedValue(gone(status));
      await click('submit');
      await settle();
      expect($('h2').textContent).toBe('Gespeichert');
      expect(text()).toContain('Hier gibt es nichts mehr zu tun.');
      expect($('[aria-live]').textContent).toBe('Gespeichert');
      expect(text()).not.toContain('Antrag prüfen');
      expect(el.renderRoot.querySelector('[role="alert"], button, form')).toBeNull();
      expect(el.shadowRoot?.activeElement).toBe($('h2'));

      // Nur direkt danach; später gilt wieder die Antwort der API.
      await el.refresh();
      await settle();
      expect($('[role="alert"]').textContent).toContain('Nicht gefunden');
      expect(text()).not.toContain('Gespeichert');
    },
  );

  it('bestätigt auch, wenn der Schritt der anderen Person erst nach dem Hintergrundlauf kommt', async () => {
    const running: CurrentStep = { ...DONE, status: 'running', finished: false };
    const api = fakeApi(STEP, running);
    await mount(api);
    await click('submit');
    await settle();
    api.currentStep.mockRejectedValue(gone(404));
    await vi.advanceTimersByTimeAsync(2100);
    await el.updateComplete;
    expect($('h2').textContent).toBe('Gespeichert');
  });

  it('bestätigt nichts, was nicht gesendet wurde oder abgelehnt ist', async () => {
    const api = fakeApi(STEP);
    api.currentStep.mockRejectedValue(gone(404));
    await mount(api);
    expect(text()).toContain('Nicht gefunden');

    el.remove();
    const other = fakeApi(STEP);
    other.sendEvent.mockRejectedValue(gone(404));
    await mount(other);
    await click('submit');
    expect(text()).toContain('Nicht gefunden');
    expect(text()).not.toContain('Gespeichert');

    // Ein Schritt weiter als das eigene Absenden: Das nächste 404 hat damit nichts mehr zu tun.
    el.remove();
    const third = fakeApi(STEP, { ...STEP, step: 'zwei' });
    await mount(third);
    await click('submit');
    await settle();
    third.currentStep.mockRejectedValue(gone(404));
    await el.refresh();
    await settle();
    expect(text()).toContain('Nicht gefunden');
    expect(text()).not.toContain('Gespeichert');
  });

  it('bestätigt nach einem Wechsel der instance-id nichts zum neuen Durchlauf', async () => {
    const other = async (api: ReturnType<typeof fakeApi>): Promise<void> => {
      let fail!: (error: unknown) => void;
      api.currentStep.mockImplementationOnce(() => new Promise((_, reject) => (fail = reject)));
      el.instanceId = 'i-2';
      await settle();
      // Schon solange er lädt.
      expect(text()).not.toContain('Gespeichert');
      fail(gone(404));
      await settle();
      expect(text()).toContain('Nicht gefunden');
      expect(text()).not.toContain('Gespeichert');
    };

    // Bestätigt, dann gewechselt.
    const confirmed = fakeApi(STEP);
    await mount(confirmed);
    confirmed.currentStep.mockRejectedValueOnce(gone(404));
    await click('submit');
    await settle();
    expect(text()).toContain('Gespeichert');
    await other(confirmed);

    // Gesendet, aber noch nicht bestätigt, dann gewechselt.
    el.remove();
    const sent = fakeApi(STEP, { ...DONE, status: 'running', finished: false });
    await mount(sent);
    await click('submit');
    await settle();
    await other(sent);
  });

  it('eine neue instance-id zeigt den anderen Durchlauf', async () => {
    const api = fakeApi(STEP, { ...STEP, instanceId: 'i-2' });
    await mount(api);
    type('bemerkung', 'nur für i-1');
    el.setAttribute('instance-id', 'i-2');
    await el.updateComplete;
    await settle();
    expect(api.currentStep.mock.lastCall?.[0]).toBe('i-2');
    expect(field('bemerkung').value).toBe('');
  });

  it('lässt sich vom Host bedienen: send(), back() und focus()', async () => {
    const api = fakeApi(STEP, { ...STEP, step: 'zwei', canGoBack: true }, STEP);
    await mount(api);
    el.focus();
    expect(el.shadowRoot?.activeElement).toBe($('h2'));
    await el.back(); // hier nicht möglich
    expect(api.back).not.toHaveBeenCalled();
    await Promise.all([el.send('submit'), el.send('submit')]);
    expect(api.sendEvent).toHaveBeenCalledOnce();
    await el.back();
    expect(api.back).toHaveBeenCalledOnce();
    expect(el.currentStep?.step).toBe('pruefen');
  });

  it('folgt mit «Zurück» aus einem Unter-Ablauf in den Eltern-Ablauf', async () => {
    const parent = { ...STEP, instanceId: 'eltern', step: 'frage', ui: { title: 'Frage' } };
    const api = fakeApi({ ...STEP, canGoBack: true }, parent);
    api.back.mockResolvedValueOnce({ id: 'eltern' });
    await mount(api);
    $('.back').focus();
    $('.back').click();
    await settle();
    await settle();
    expect(api.back.mock.calls[0]).toEqual(['i-1', expect.stringMatching(/.{8,}/)]);
    expect(el.getAttribute('instance-id')).toBe('eltern');
    expect(api.currentStep.mock.lastCall?.[0]).toBe('eltern');
    expect($('h2').textContent).toBe('Frage');
    expect((el.renderRoot as ShadowRoot).activeElement).toBe($('h2'));
  });

  it('wiederholt «Zurück» nach verlorener Antwort mit demselben Schlüssel', async () => {
    const parent = { ...STEP, instanceId: 'eltern', step: 'frage', ui: { title: 'Frage' } };
    const api = fakeApi({ ...STEP, canGoBack: true }, parent);
    api.back
      .mockRejectedValueOnce(new WfApiError(0, 'network'))
      .mockResolvedValueOnce({ id: 'eltern' });
    await mount(api);
    $('.back').click();
    await settle();
    $('[role="alert"] button').click();
    await settle();
    await settle();
    const [first, second] = api.back.mock.calls;
    expect(second).toEqual(first);
    expect(api.sendEvent).not.toHaveBeenCalled();
    expect($('h2').textContent).toBe('Frage');
  });

  it('wartet auf Einstellungen, die erst nach dem Einhängen kommen', async () => {
    el = document.createElement('wf-runner');
    el.setAttribute('instance-id', 'i-1');
    document.body.append(el);
    await settle();
    expect(text()).toContain('Wird geladen');
    configureWorkflowElements({ api: fakeApi(STEP), messages: { 'runner.interactive': 'Los!' } });
    await settle();
    expect($('.label').textContent).toBe('Los!');
    configureWorkflowElements({ api: undefined, messages: {} });
  });

  it('lädt Dateien über den Host hoch und zeigt eine Ablehnung am Feld (F-54)', async () => {
    const upload = vi
      .fn<WfUploadFile>()
      .mockResolvedValueOnce({ rejected: 'Nur PDF.' })
      .mockResolvedValueOnce({ value: 'datei-7' });
    const api = fakeApi({
      ...STEP,
      ui: { fields: [{ name: 'beleg', type: 'file', handler: 'pdf' }] },
    });
    await mount(api, upload);
    const choose = async (name: string): Promise<void> => {
      Object.defineProperty(field('beleg'), 'files', {
        value: [new File(['x'], name)],
        configurable: true,
      });
      field('beleg').dispatchEvent(new Event('change'));
      await settle();
    };
    await choose('bild.png');
    expect($('[part="error"]').textContent).toBe('Nur PDF.');
    await choose('beleg.pdf');
    expect(upload.mock.lastCall?.[1]).toEqual({
      handler: 'pdf',
      instanceId: 'i-1',
      step: 'pruefen',
      field: 'beleg',
    });
    expect(text()).toContain('Hochgeladen: beleg.pdf');
    await click('submit');
    expect(api.sendEvent.mock.calls[0]?.[2]).toEqual({ beleg: 'datei-7' });
  });

  it('zeigt die Seitenvorlage auch, wenn während ihres Ladens der Stand neu geholt wird', async () => {
    const api = fakeApi({ ...STEP, ui: { template: 'hinweis' } });
    api.template.mockImplementationOnce(
      (_, signal) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () => reject(new WfApiError(0, 'network'))),
        ),
    );
    await mount(api);
    expect($('.page')).toBeNull();
    await el.refresh();
    await settle();
    expect($('.page').textContent).toBe('Hallo');
  });

  it('nennt an einer Freigabe den Grund des Wartens', async () => {
    await mount(fakeApi({ ...STEP, type: 'approval', interactive: false, events: [] }));
    expect(text()).toContain('Wartet auf eine Freigabe');
    expect($('form')).toBeNull();
  });

  it('nennt an einem Schritt mit Aufgaben den Grund des Wartens', async () => {
    const tasks = { done: 1, total: 3 };
    await mount(fakeApi({ ...STEP, type: 'tasks', interactive: false, events: [], tasks }));
    expect(text()).toContain('Wartet auf Aufgaben');
    expect($('form')).toBeNull();
  });

  it('verwirft Eingaben, wenn die API wechselt: dieselbe ID meint dort einen anderen Durchlauf', async () => {
    const api = fakeApi(STEP);
    await mount(api);
    api.currentStep.mockReturnValue(new Promise(() => undefined));
    el.apiBase = '/andere';
    await settle();
    expect($('input')).toBeNull();
    expect($('[data-event]')).toBeNull();
  });
});
