import '../index';
import { WfApiError, type WfElementsApi } from '../api';
import type { WfElementsConfig } from '../config';
import type { Approval, ApprovalItem } from './model';
import { safeUrl } from './model';
import type { WfApproval, WfApprovalEventDetail } from './wf-approval';
import type { WfApprovals } from './wf-approvals';

const ITEM: ApprovalItem = {
  id: 7,
  instanceId: 'i-1',
  definitionId: 'spesen',
  definitionName: 'Spesen',
  step: 'freigabe_1',
  title: 'Freigabe <b>Leitung</b>',
  role: 'leitung',
  level: 1,
  subjectType: 'spesen',
  subjectId: '42',
  requestedAt: '2026-01-02T08:00:00+00:00',
  dueAt: '2026-01-09T08:00:00+00:00',
  overdue: true,
};
const field = (name: string, value: unknown, more = {}) => ({
  name,
  step: 'formular',
  label: name,
  type: 'text',
  value,
  ...more,
});
const OPEN: Approval = {
  ...ITEM,
  state: 'open',
  decidedAt: null,
  decidedBy: null,
  comment: null,
  instanceStatus: 'waiting_event',
  canDecide: true,
  blockedReason: null,
  fields: [
    field('art', 'r', { options: { r: 'Reise' } }),
    field('text', '<img src=x>\nzwei'),
    field('leer', null),
    field('ok', false),
    field('mehrere', ['r', 's'], { options: { r: 'Rot' } }),
    field('gruppe', { a: 1 }),
    field('geburt', '1990-02-03', { type: 'date' }),
    field('termin', 'im März', { type: 'date' }),
    field('stand', 'Alt', { type: 'select', options: ['Neu', 'Alt'] }),
    field('wahl', 7, { type: 'select', options: [{ value: 7, label: 'Sieben' }] }),
    field('beleg', 'datei-1', { type: 'file' }),
    { name: 'iban', step: 'formular', label: 'IBAN', type: 'text', hidden: true },
  ],
  previous: [],
};
const APPROVED: Approval = {
  ...OPEN,
  state: 'approved',
  canDecide: false,
  blockedReason: 'not_open',
  decidedAt: '2026-01-03T08:00:00+00:00',
  decidedBy: { id: 'lea', name: 'Lea' },
  comment: 'Gut',
};

// jsdom kennt showModal() nicht; Fokusfalle und Escape prüft e2e/elements.spec.ts.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  if (this.open) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  }
};

function fakeApi(...states: Approval[]) {
  let last = states[0] ?? OPEN;
  return {
    approval: vi.fn<WfElementsApi['approval']>(() =>
      Promise.resolve((last = states.shift() ?? last)),
    ),
    approvals: vi.fn<WfElementsApi['approvals']>(() =>
      Promise.resolve({ approvals: [ITEM], total: 1 }),
    ),
    decide: vi.fn<WfElementsApi['decide']>(() => Promise.resolve({ status: 'running' })),
  };
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

afterEach(() => document.body.replaceChildren());

describe('<wf-approval>', () => {
  let el: WfApproval;
  const $ = <T extends Element = HTMLElement>(selector: string): T =>
    el.renderRoot.querySelector<T>(selector)!;
  const value = (name: string) => $(`[data-field="${name}"]`).textContent.trim();
  const text = (): string => el.renderRoot.textContent ?? '';

  async function mount(config: WfElementsConfig): Promise<void> {
    el = document.createElement('wf-approval');
    el.setAttribute('approval-id', '7');
    el.config = config;
    document.body.append(el);
    await settle();
  }
  async function decide(decision: string, comment = ''): Promise<void> {
    $(`[data-decision="${decision}"]`).click();
    await settle();
    const area = $<HTMLTextAreaElement>('textarea');
    area.value = comment;
    area.dispatchEvent(new Event('input'));
    $('[data-confirm]').click();
    await settle();
  }

  it('zeigt Angaben beschriftet und escapt, heikle nur als verborgen', async () => {
    await mount({ api: fakeApi() });
    expect($('h2').textContent).toBe('Freigabe <b>Leitung</b>');
    expect(el.renderRoot.querySelector('img, b')).toBeNull();
    expect(value('art')).toBe('Reise');
    expect(value('text')).toBe('<img src=x>\nzwei');
    expect(value('leer')).toBe('—');
    expect(value('ok')).toBe('Nein');
    expect(value('mehrere')).toBe('Rot, s');
    expect(value('gruppe')).toBe('Nicht darstellbar');
    expect(['geburt', 'termin', 'stand', 'wahl'].map(value)).toEqual([
      '3.2.1990',
      'im März',
      'Alt',
      'Sieben',
    ]);
    expect(value('iban')).toBe('Verborgen');
    expect(text()).toContain('Überfällig');
    // Der gespeicherte Wert einer Datei ist eine interne Angabe des Hosts.
    expect(value('beleg')).toBe('Datei vorhanden');
    expect(text()).not.toContain('datei-1');
  });

  it('verlinkt Dateien nur über den Host und nur mit einer Web-Adresse', async () => {
    const fileUrl = vi.fn<NonNullable<WfElementsConfig['fileUrl']>>((f) => `/dateien/${f.value}`);
    await mount({ api: fakeApi(), fileUrl });
    expect($('[data-field="beleg"] a').getAttribute('href')).toBe('/dateien/datei-1');
    expect(fileUrl.mock.lastCall?.[0]).toEqual({
      approvalId: 7,
      instanceId: 'i-1',
      step: 'formular',
      field: 'beleg',
      value: 'datei-1',
    });
    expect(safeUrl('javascript:x()')).toBeNull();
    expect(safeUrl('data:text/html,x')).toBeNull();
    expect(safeUrl(`${location.origin}/a`)).toBe(`${location.origin}/a`);
  });

  it('verlinkt eine fremde Herkunft nur mit Erlaubnis des Hosts', async () => {
    const link = () => el.renderRoot.querySelector('[data-field="beleg"] a')?.getAttribute('href');
    // Wer einreicht, bestimmt den Wert; ein Host, der ihn ungeprüft weitergibt, darf nicht hereinfallen.
    for (const foreign of ['https://boese.test/x', '//boese.test/x', '/\\boese.test/x']) {
      await mount({ api: fakeApi(), fileUrl: () => foreign });
      expect(link(), foreign).toBeUndefined();
      expect(value('beleg')).toBe('Datei vorhanden');
      await mount({
        api: fakeApi(),
        fileUrl: () => foreign,
        fileOrigins: ['https://dateien.test'],
      });
      expect(link(), foreign).toBeUndefined();
    }
    const fileOrigins = ['kaputt', 'https://dateien.test/'];
    await mount({ api: fakeApi(), fileUrl: () => 'https://dateien.test/7', fileOrigins });
    expect(link()).toBe('https://dateien.test/7');
    // Anderer Port, anderes Protokoll, Name davor oder als Benutzer: nicht dieselbe Herkunft.
    for (const url of [
      'https://dateien.test:8443/7',
      'http://dateien.test/7',
      'https://dateien.test.boese.test/7',
      'https://dateien.test@boese.test/7',
    ]) {
      expect(safeUrl(url, fileOrigins), url).toBeNull();
    }
    expect(safeUrl('javascript:x()', ['javascript:x()', 'null'])).toBeNull();
  });

  it('bleibt bedienbar, wenn fileUrl einen Fehler wirft', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fileUrl = (): string => {
      throw new Error('kaputt');
    };
    await mount({ api: fakeApi(), fileUrl });
    expect(value('beleg')).toBe('Datei vorhanden');
    expect($('[data-decision="approve"]')).not.toBeNull();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('fragt nach, sendet einmal und zeigt danach den Entscheid', async () => {
    const api = fakeApi(OPEN, APPROVED);
    await mount({ api });
    const events: WfApprovalEventDetail[] = [];
    document.body.addEventListener(
      'wf-approval-decided',
      (e) => events.push((e as CustomEvent<WfApprovalEventDetail>).detail),
      { once: true },
    );
    $('[data-decision="approve"]').click();
    await settle();
    expect(api.decide).not.toHaveBeenCalled();
    expect($<HTMLDialogElement>('dialog').open).toBe(true);
    const area = $<HTMLTextAreaElement>('textarea');
    area.value = ' Gut ';
    area.dispatchEvent(new Event('input'));
    $('[data-confirm]').click();
    $('[data-confirm]').click();
    await settle();
    expect(api.decide.mock.calls).toEqual([['7', 'approve', 'Gut']]);
    expect(events).toEqual([
      { approvalId: 7, instanceId: 'i-1', decision: 'approve', status: 'running' },
    ]);
    expect(el.renderRoot.querySelector('dialog, [data-decision]')).toBeNull();
    expect(text()).toContain('Freigegeben von Lea');
    expect((el.renderRoot as ShadowRoot).activeElement).toBe($('h2'));
  });

  it('bricht ohne Wirkung ab', async () => {
    const api = fakeApi();
    await mount({ api });
    $('[data-decision="reject"]').click();
    await settle();
    expect($('dialog').textContent).toContain('Der Ablauf endet damit.');
    $('[data-cancel]').click();
    await settle();
    expect(el.renderRoot.querySelector('dialog')).toBeNull();
    expect(api.decide).not.toHaveBeenCalled();
  });

  it('sagt vor dem Ablehnen, wenn es dafür einen eigenen Weg gibt', async () => {
    await mount({ api: fakeApi({ ...OPEN, rejectContinues: true }) });
    $('[data-decision="reject"]').click();
    await settle();
    expect($('dialog').textContent).toContain('einen eigenen Weg');
    expect($('dialog').textContent).not.toContain('endet damit');
  });

  it.each([
    ['submitter', 'Wer Angaben eingereicht hat'],
    ['other_level', 'andere Stufe'],
    ['role', '«leitung»'],
    ['neu', 'kein Entscheid möglich'],
  ])('ohne Recht keine Knöpfe, sondern der Grund: %s', async (reason, expected) => {
    const blockedReason = reason as Approval['blockedReason'];
    await mount({ api: fakeApi({ ...OPEN, canDecide: false, blockedReason }) });
    expect(el.renderRoot.querySelector('[data-decision]')).toBeNull();
    expect($('[data-blocked]').textContent).toContain(expected);
  });

  it('zeigt einen abgelehnten Kommentar am Feld, ein Netzfehler behält ihn', async () => {
    const api = fakeApi();
    api.decide
      .mockRejectedValueOnce(new WfApiError(422, 'input_rejected', '', { comment: ['Zu lang.'] }))
      .mockRejectedValueOnce(new WfApiError(0, 'network'));
    await mount({ api });
    await decide('approve', 'x');
    expect($('#comment-error').textContent).toBe('Zu lang.');
    expect($('textarea').getAttribute('aria-describedby')).toBe('comment-error');
    $('[data-confirm]').click();
    await settle();
    expect($('dialog [role="alert"]').textContent).toContain('nicht erreichbar');
    expect($<HTMLTextAreaElement>('textarea').value).toBe('x');
    $('[data-confirm]').click();
    await settle();
    expect(api.decide).toHaveBeenCalledTimes(3);
    expect(el.renderRoot.querySelector('dialog')).toBeNull();
  });

  it('lädt neu, wenn der Server den Entscheid verweigert', async () => {
    const blocked: Approval = { ...OPEN, canDecide: false, blockedReason: 'submitter' };
    const api = fakeApi(OPEN, blocked);
    api.decide.mockRejectedValueOnce(new WfApiError(403, 'approval_denied'));
    await mount({ api });
    await decide('approve');
    expect(el.renderRoot.querySelector('dialog, [data-decision], [role="alert"]')).toBeNull();
    expect($('[data-blocked]').getAttribute('data-blocked')).toBe('submitter');
  });

  it('lässt keine alten Knöpfe stehen, wenn das Laden danach fehlschlägt', async () => {
    const api = fakeApi();
    await mount({ api });
    api.approval.mockRejectedValueOnce(new WfApiError(404, 'not_found'));
    await decide('approve');
    expect(el.renderRoot.querySelector('[data-decision]')).toBeNull();
    expect($('[role="alert"]').textContent).toContain('Nicht gefunden.');
  });

  it('räumt beim Trennen auf und lädt beim Einhängen neu (Turbo)', async () => {
    const api = fakeApi();
    await mount({ api });
    $('[data-decision="approve"]').click();
    await settle();
    el.remove();
    await settle();
    document.body.append(el);
    await settle();
    expect(el.renderRoot.querySelector('dialog')).toBeNull();
    expect(api.approval).toHaveBeenCalledTimes(2);
  });
});

describe('<wf-approvals>', () => {
  let el: WfApprovals;
  const $ = <T extends Element = HTMLElement>(selector: string): T =>
    el.renderRoot.querySelector<T>(selector)!;

  async function mount(api: Partial<WfElementsApi>, detailUrl?: string): Promise<void> {
    el = document.createElement('wf-approvals');
    el.config = { api };
    if (detailUrl) {
      el.setAttribute('detail-url', detailUrl);
    }
    document.body.append(el);
    await settle();
  }

  it('öffnet eine Freigabe an Ort und Stelle und lädt die Liste danach neu', async () => {
    const api = fakeApi();
    await mount(api);
    expect($('li').textContent).toContain('spesen 42');
    expect($('li').textContent).toContain('Überfällig');
    expect(el.renderRoot.querySelector('li b')).toBeNull();
    $('[data-approval="7"]').click();
    await settle();
    await settle();
    const detail = $<WfApproval>('wf-approval');
    expect(api.approval.mock.lastCall?.[0]).toBe('7');
    expect((detail.renderRoot as ShadowRoot).activeElement?.id).toBe('title');

    api.approvals.mockResolvedValueOnce({ approvals: [], total: 0 });
    $('[part~="button-back"]').click();
    await settle();
    expect($('[part="text"]').textContent).toBe('Zurzeit wartet nichts auf eine Freigabe.');
    expect((el.renderRoot as ShadowRoot).activeElement).toBe($('h2'));
  });

  it('verlinkt mit detail-url die Seite des Hosts', async () => {
    await mount(fakeApi(), '/freigaben/{id}');
    expect($('a[data-approval]').getAttribute('href')).toBe('/freigaben/7');
  });

  it('blättert und geht von einer leeren Seite auf die letzte mit Inhalt', async () => {
    const api = fakeApi();
    const pageOf = (n: number, from = 0) =>
      Array.from({ length: n }, (_, i) => ({ ...ITEM, id: from + i }));
    api.approvals.mockResolvedValueOnce({ approvals: pageOf(20), total: 21 });
    await mount(api);
    expect($('nav').textContent).toContain('1–20 von 21');
    const [previous, next] = $('nav').querySelectorAll('button');
    expect(previous.disabled).toBe(true);
    api.approvals
      .mockResolvedValueOnce({ approvals: [], total: 20 })
      .mockResolvedValueOnce({ approvals: pageOf(20), total: 20 });
    next.click();
    await settle();
    expect(api.approvals.mock.calls.map(([, offset]) => offset)).toEqual([0, 20, 0]);
    expect(el.renderRoot.querySelectorAll('li').length).toBe(20);
    expect(el.renderRoot.querySelector('nav')).toBeNull();
  });

  it('meldet einen Fehler und versucht es erneut', async () => {
    const api = fakeApi();
    api.approvals.mockRejectedValueOnce(new WfApiError(401, 'unauthorized'));
    await mount(api);
    expect($('[role="alert"]').textContent).toContain('Bitte anmelden.');
    $('[role="alert"] button').click();
    await settle();
    expect(el.renderRoot.querySelectorAll('li').length).toBe(1);
  });

  it('zeigt nach einem Wechsel der API nichts mehr von der vorigen', async () => {
    const api = fakeApi();
    await mount(api);
    api.approvals.mockReturnValue(new Promise(() => undefined));
    el.apiBase = '/andere';
    await settle();
    expect(el.renderRoot.querySelector('li')).toBeNull();

    const detail = document.createElement('wf-approval');
    detail.setAttribute('approval-id', '7');
    detail.config = { api };
    document.body.append(detail);
    await settle();
    expect(detail.renderRoot.querySelector('[data-decision]')).not.toBeNull();
    api.approval.mockReturnValue(new Promise(() => undefined));
    detail.apiBase = '/andere';
    await settle();
    expect(detail.renderRoot.querySelector('[data-decision]')).toBeNull();
  });
});
