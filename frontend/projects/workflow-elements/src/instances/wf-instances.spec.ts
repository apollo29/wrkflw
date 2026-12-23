import '../admin/index';
import type {
  HistoryEntry,
  InstanceStatus,
  InstanceSummary,
} from '../../../workflow-client/src/lib/api/models';
import { fetchApi, WfApiError, type WfInstancesApi } from '../api';
import type { WfInstances } from './wf-instances';

const instance = (
  id: string,
  status: InstanceStatus = 'waiting_event',
  over: Partial<InstanceSummary> = {},
): InstanceSummary => ({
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
  createdAt: '2026-10-30T10:00:00',
  updatedAt: '2026-10-31T08:12:00',
  ...over,
});
const COUNTS = {
  running: 1,
  waiting_event: 1,
  waiting_timer: 1,
  completed: 4,
  failed: 1,
  cancelled: 0,
  rejected: 0,
};
const START: HistoryEntry = {
  kind: 'start',
  step: 'a',
  detail: { contextKeys: ['antrag_id'] },
  at: '2026-10-30T16:31:00',
};

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  if (this.open) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  }
};

/** Antwortet wie der Server: filtert nach Status und blättert. */
function fakeApi(all: InstanceSummary[], history: HistoryEntry[] = [START]) {
  return {
    instances: vi.fn<WfInstancesApi['instances']>((status, limit, offset) =>
      Promise.resolve({
        instances: all
          .filter((i) => status === null || i.status === status)
          .slice(offset, offset + limit),
        counts: COUNTS,
      }),
    ),
    instanceHistory: vi.fn<WfInstancesApi['instanceHistory']>(() => Promise.resolve({ history })),
    cancelInstance: vi.fn<WfInstancesApi['cancelInstance']>((id) => {
      const i = all.findIndex((x) => x.id === id);
      all[i] = { ...all[i], status: 'cancelled' };
      return Promise.resolve();
    }),
    resumeInstance: vi.fn<NonNullable<WfInstancesApi['resumeInstance']>>((id) => {
      const i = all.findIndex((x) => x.id === id);
      all[i] = { ...all[i], status: 'completed', resumable: false };
      return Promise.resolve({ id, status: 'completed' as const, currentStep: 'ende' });
    }),
    definitions: vi.fn<WfInstancesApi['definitions']>(() => Promise.resolve({ definitions: [] })),
  };
}

/** Eine Antwort, die der Test selbst freigibt. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => ([resolve, reject] = [yes, no]));
  return { promise, resolve, reject };
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

afterEach(() => document.body.replaceChildren());

describe('<wf-instances>', () => {
  let el: WfInstances;
  let events: unknown[];
  const all = (selector: string): HTMLElement[] => [
    ...el.renderRoot.querySelectorAll<HTMLElement>(selector),
  ];
  const $ = (selector: string): HTMLElement => all(selector)[0];
  const text = (node: Node = el.renderRoot): string =>
    (node.textContent ?? '').replace(/\s+/g, ' ').trim();
  const rows = (): (string | undefined)[] =>
    all('[data-instance]').map((r) => r.dataset['instance']);

  async function mount(
    api: Partial<WfInstancesApi>,
    attributes: Record<string, string> = {},
  ): Promise<void> {
    el = document.createElement('wf-instances');
    Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
    el.config = { api };
    events = [];
    el.addEventListener('wf-instances-change', (e) => events.push((e as CustomEvent).detail));
    document.body.append(el);
    await settle();
  }

  async function click(selector: string): Promise<void> {
    $(selector).click();
    await settle();
  }

  it('zeigt Status, Fehlertext, Farbe und Zähler; Texte bleiben Text', async () => {
    const api = fakeApi([
      instance('1', 'waiting_event', { definitionName: '<img src=x>' }),
      instance('2', 'failed', { lastError: 'Mailversand: <b>Zeitüberschreitung</b>.' }),
      instance('3', 'cancelled', { lastError: 'alt', subjectId: null }),
    ]);
    api.definitions.mockResolvedValue({
      definitions: [
        {
          id: 'antrag',
          structure: {
            startStep: 'pruefen',
            steps: [{ name: 'pruefen', kind: 'interactive', transitions: [] }],
          },
        } as never,
      ],
    });
    await mount(api);
    expect(api.instances).toHaveBeenCalledExactlyOnceWith(null, 50, 0, expect.anything());
    expect($('[data-instance="1"] strong').textContent).toBe('<img src=x>');
    expect(all('[data-error]').map((e) => e.textContent)).toEqual([
      'Mailversand: <b>Zeitüberschreitung</b>.',
    ]);
    expect(el.renderRoot.querySelector('img, b')).toBeNull();
    expect($('.square').dataset['kind']).toBe('interactive');
    expect(text()).toContain('8 Durchläufe, davon 3 laufend.');
    expect(text($('[data-instance="1"]'))).toContain('Aktualisiert 31.10.2026, 08:12');
  });

  it('zeigt die Liste auch, wenn die Abläufe gesperrt sind', async () => {
    const api = fakeApi([instance('1')]);
    api.definitions.mockRejectedValue(new WfApiError(403, 'forbidden'));
    await mount(api);
    expect(rows()).toEqual(['1']);
    expect(all('[role=alert]')).toHaveLength(0);
  });

  it('verlinkt «Bearbeiten» nur bei wartenden Durchläufen und nur mit einer Adresse', async () => {
    const api = fakeApi([instance('a/b'), instance('2', 'waiting_timer')]);
    await mount(api);
    expect(all('a')).toHaveLength(0);
    el.setAttribute('instance-url', '/durchlauf/{id}?status=x');
    await settle();
    expect(all('a').map((a) => a.getAttribute('href'))).toEqual(['/durchlauf/a%2Fb?status=x']);
  });

  it('filtert, führt `status` nach und meldet den Wechsel', async () => {
    const api = fakeApi([instance('1'), instance('2', 'failed')]);
    await mount(api, { status: 'failed' });
    expect(rows()).toEqual(['2']);
    expect($('[aria-pressed=true]').dataset['status']).toBe('failed');
    await click('[data-status=completed]');
    expect(text()).toContain('Keine Durchläufe mit diesem Status.');
    expect(el.getAttribute('status')).toBe('completed');
    await click('[data-status=completed]');
    await click('[data-status=all]');
    expect(rows()).toEqual(['1', '2']);
    expect(el.hasAttribute('status')).toBe(false);
    expect(events).toEqual([{ status: 'completed' }, { status: null }]);
    expect(api.instances).toHaveBeenCalledTimes(3);
  });

  it('übernimmt einen Wechsel des Hosts ohne Meldung; Unbekanntes heisst «alle»', async () => {
    const api = fakeApi([instance('1'), instance('2', 'failed')]);
    await mount(api, { status: 'quatsch' });
    expect(rows()).toEqual(['1', '2']);
    el.status = 'failed';
    await settle();
    expect(rows()).toEqual(['2']);
    expect(events).toEqual([]);
    expect(api.instances).toHaveBeenCalledTimes(2);
  });

  it('verwirft die späte Antwort des vorigen Filters', async () => {
    const api = fakeApi([instance('1')]);
    const late = deferred<Awaited<ReturnType<WfInstancesApi['instances']>>>();
    api.instances.mockReturnValueOnce(late.promise);
    await mount(api);
    await click('[data-status=waiting_event]');
    late.resolve({ instances: [instance('alt')], counts: COUNTS });
    await settle();
    expect(rows()).toEqual(['1']);
    expect(api.instances.mock.calls[0][3].aborted).toBe(true);
  });

  it('lädt Seiten zu 50 nach, ohne eine verschobene Zeile doppelt zu zeigen', async () => {
    const list = Array.from({ length: 120 }, (_, i) => instance(String(i), 'completed'));
    const api = fakeApi(list);
    await mount(api);
    expect(rows()).toHaveLength(50);
    list.unshift(instance('neu')); // rückt alles um eins nach hinten
    await click('[data-more]');
    expect(rows()).toHaveLength(99);
    await click('[data-more]');
    expect(rows()).toHaveLength(120);
    expect(new Set(rows()).size).toBe(120);
    expect(all('[data-more]')).toHaveLength(0);
    expect(api.instances.mock.calls.map((c) => c[2])).toEqual([0, 50, 100]);
  });

  it('behält bei einem Fehler beim Nachladen die Zeilen und versucht dieselbe Seite nochmals', async () => {
    const api = fakeApi(Array.from({ length: 60 }, (_, i) => instance(String(i))));
    await mount(api);
    api.instances.mockRejectedValueOnce(new WfApiError(0, 'network'));
    await click('[data-more]');
    expect(rows()).toHaveLength(50);
    expect($('[data-more]').hasAttribute('aria-disabled')).toBe(false);
    await click('[role=alert] button');
    expect(rows()).toHaveLength(60);
    expect(all('[role=alert]')).toHaveLength(0);
  });

  it.each([401, 403])('meldet %i und versucht es erneut', async (status) => {
    const api = fakeApi([instance('1')]);
    api.instances.mockRejectedValueOnce(
      new WfApiError(status, status === 401 ? 'unauthorized' : 'forbidden'),
    );
    await mount(api);
    expect(text($('[role=alert]'))).toContain(
      status === 401 ? 'Bitte anmelden.' : 'Dafür fehlt das Recht.',
    );
    expect(text()).not.toContain('Wird geladen');
    await click('[role=alert] button');
    expect(rows()).toEqual(['1']);
  });

  it('zeigt den Verlauf mit Namen statt Werten und klappt ihn wieder zu', async () => {
    await mount(
      fakeApi(
        [instance('a b')],
        [
          START,
          {
            kind: 'event',
            step: 'pruefen',
            detail: { event: 'submit', payloadKeys: ['bemerkung'], geheim: 'WERT' },
            at: '2026-10-30T16:40:00',
          },
        ],
      ),
    );
    await click('[data-history]');
    expect(all('.history li').map((li) => text(li))).toEqual([
      '30.10.2026, 16:31 Gestartet · Startkontext: antrag_id',
      '30.10.2026, 16:40 Ereignis submit in pruefen · Felder: bemerkung',
    ]);
    expect(text()).not.toContain('WERT');
    const id = $('[data-history]').getAttribute('aria-controls')!;
    expect(id).not.toContain(' ');
    expect($('.history-row').id).toBe(id);
    await click('[data-history]');
    expect(all('.history')).toHaveLength(0);
  });

  it('ordnet eine späte Antwort dem Verlauf zu, für den sie angefragt wurde', async () => {
    const api = fakeApi([instance('1'), instance('2')]);
    const [first, second] = [
      deferred<{ history: HistoryEntry[] }>(),
      deferred<{ history: HistoryEntry[] }>(),
    ];
    api.instanceHistory
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(first.promise);
    await mount(api);
    await click('[data-instance="1"] [data-history]');
    await click('[data-instance="2"] [data-history]');
    first.reject(new WfApiError(500, 'internal_error'));
    await settle();
    expect(text($('.history'))).toContain('Verlauf wird geladen …');
    second.resolve({ history: [] });
    await settle();
    expect(text($('.history'))).toContain('Kein Verlauf.');
  });

  it('meldet einen Fehler im Verlauf und versucht es erneut', async () => {
    const api = fakeApi([instance('1')]);
    api.instanceHistory.mockRejectedValueOnce(new WfApiError(0, 'network'));
    await mount(api);
    await click('[data-history]');
    await click('.history [role=alert] button');
    expect(all('.history li')).toHaveLength(1);
  });

  it('bricht erst nach der Rückfrage ab und zeigt danach den neuen Stand', async () => {
    const finished = (['completed', 'failed', 'cancelled', 'rejected'] as const).map((status) =>
      instance(status, status),
    );
    const api = fakeApi([instance('1'), ...finished]);
    await mount(api);
    for (const { id } of finished) {
      await click(`[data-instance="${id}"] [data-history]`);
      expect(all('.history')).toHaveLength(1);
      expect(all('[data-cancel-instance]')).toHaveLength(0);
    }
    api.instanceHistory.mockClear();
    await click('[data-instance="1"] [data-history]');
    await click('[data-cancel-instance]');
    expect(text($('dialog'))).toContain('Der Durchlauf A-1 wird beendet');
    await click('[data-cancel]');
    expect(api.cancelInstance).not.toHaveBeenCalled();
    await click('[data-cancel-instance]');
    await click('[data-confirm]');
    expect(api.cancelInstance).toHaveBeenCalledExactlyOnceWith('1');
    expect($('[part=notice]').textContent).toBe('Durchlauf abgebrochen.');
    expect(text($('[data-instance="1"] .pill'))).toBe('Abgebrochen');
    expect(all('[data-cancel-instance]')).toHaveLength(0);
    // Der offene Verlauf ist auch neu.
    expect(api.instanceHistory).toHaveBeenCalledTimes(2);
  });

  it('setzt einen fehlgeschlagenen erst nach der Rückfrage fort und sagt, was nochmals läuft', async () => {
    const api = fakeApi([
      instance('1', 'failed', { resumable: true, currentStep: 'mail' }),
      instance('2', 'failed'),
    ]);
    await mount(api);
    await click('[data-instance="2"] [data-history]');
    expect(all('[data-resume-instance], [data-cancel-instance]')).toHaveLength(0);

    await click('[data-instance="1"] [data-history]');
    await click('[data-resume-instance]');
    expect(text($('dialog'))).toContain('Der Durchlauf A-1 geht am Schritt mail weiter.');
    expect(text($('dialog'))).toContain('geschieht das ein zweites Mal');
    await click('[data-cancel]');
    expect(api.resumeInstance).not.toHaveBeenCalled();
    await click('[data-resume-instance]');
    await click('[data-confirm]');
    expect(api.resumeInstance).toHaveBeenCalledExactlyOnceWith('1');
    expect($('[part=notice]').textContent).toBe('Durchlauf fortgesetzt.');
    expect(text($('[data-instance="1"] .pill'))).toBe('Abgeschlossen');
    expect(all('[data-resume-instance]')).toHaveLength(0);
  });

  it('sagt, wenn der Schritt nach dem Fortsetzen wieder scheitert, und nennt den Grund beim Durchlauf', async () => {
    const list = [instance('1', 'failed', { resumable: true, lastError: 'alt' })];
    const api = fakeApi(list);
    api.resumeInstance.mockImplementation((id) => {
      list[0] = { ...list[0], lastError: 'neu' };
      return Promise.resolve({ id, status: 'failed', currentStep: 'mail' });
    });
    await mount(api);
    await click('[data-history]');
    await click('[data-resume-instance]');
    await click('[data-confirm]');
    expect($('[part=notice]').textContent).toContain('wieder fehlgeschlagen');
    expect($('[data-error]').textContent).toBe('neu');
    expect(all('[data-resume-instance]')).toHaveLength(1);
  });

  it('bricht auch einen fehlgeschlagenen ab; ohne resumeInstance() fehlt nur «Fortsetzen»', async () => {
    const { resumeInstance: _, ...api } = fakeApi([instance('1', 'failed', { resumable: true })]);
    await mount(api as never);
    await click('[data-history]');
    expect(all('[data-resume-instance]')).toHaveLength(0);
    await click('[data-cancel-instance]');
    expect(text($('[data-cancel]'))).toBe('So lassen');
    await click('[data-confirm]');
    expect(text($('.pill'))).toBe('Abgebrochen');
  });

  it('nennt den Stand der Aufgaben', async () => {
    await mount(fakeApi([instance('1', 'waiting_event', { tasks: { done: 1, total: 3 } })]));
    expect(text($('[data-tasks]'))).toBe('1 von 3 Aufgaben erledigt');
  });

  it('nennt, seit wann sich ein Inhalt nicht lesen lässt', async () => {
    await mount(fakeApi([instance('1', 'running', { blockedSince: '2026-10-31T08:12:00' })]));
    expect(text($('[data-blocked]'))).toBe(
      'Inhalt nicht lesbar seit 31.10.2026, 08:12. Näheres steht im Log.',
    );
  });

  it('gibt den Knopf nach einem Fehler beim Abbrechen frei; «Erneut versuchen» fragt nicht nochmals', async () => {
    const api = fakeApi([instance('1')]);
    api.cancelInstance.mockRejectedValueOnce(new WfApiError(0, 'unknown'));
    await mount(api);
    await click('[data-history]');
    await click('[data-cancel-instance]');
    await click('[data-confirm]');
    expect($('[data-cancel-instance]').hasAttribute('aria-disabled')).toBe(false);
    await click('[role=alert] button');
    expect(api.cancelInstance).toHaveBeenCalledTimes(2);
    expect($('[part=notice]').textContent).toBe('Durchlauf abgebrochen.');
  });

  it('holt nach einem Konflikt den neuen Stand und nennt den Grund', async () => {
    const list = [instance('1')];
    const api = fakeApi(list);
    await mount(api);
    await click('[data-history]');
    await click('[data-cancel-instance]');
    list[0] = instance('1', 'completed');
    api.cancelInstance.mockRejectedValueOnce(
      new WfApiError(409, 'invalid_state', 'Der Durchlauf ist bereits beendet.'),
    );
    await click('[data-confirm]');
    expect(text($('[role=alert]'))).toContain('Der Durchlauf ist bereits beendet.');
    expect(text($('.pill'))).toBe('Abgeschlossen');
    // Nochmals abbrechen hülfe nicht; «Aktualisieren» räumt die Meldung weg.
    expect(all('[role=alert] button')).toHaveLength(0);
    await click('[data-refresh]');
    expect(all('[role=alert]')).toHaveLength(0);
  });

  it('zeigt nach einem Wechsel der API nichts mehr von der vorigen', async () => {
    const api = fakeApi([instance('1')]);
    await mount(api);
    await click('[data-history]');
    api.instances.mockRejectedValue(new WfApiError(403, 'forbidden'));
    el.setAttribute('api-base', '/andere');
    await settle();
    expect(text($('[role=alert]'))).toContain('Dafür fehlt das Recht.');
    expect(rows()).toEqual([]);
    expect(all('.history')).toHaveLength(0);
    expect(text()).not.toContain('Durchläufe, davon');
  });

  it('refresh() behält Filter und offenen Verlauf', async () => {
    const api = fakeApi([instance('1'), instance('2', 'failed')]);
    await mount(api, { status: 'failed' });
    await click('[data-history]');
    await el.refresh();
    await settle();
    expect(rows()).toEqual(['2']);
    expect(all('.history li')).toHaveLength(1);
  });

  it('bricht beim Trennen ab, lädt beim Einhängen neu; eine offene Rückfrage gilt als Nein', async () => {
    const api = fakeApi([instance('1')]);
    await mount(api);
    await click('[data-history]');
    await click('[data-cancel-instance]');
    const pending = deferred<never>();
    api.instances.mockReturnValueOnce(pending.promise);
    void el.refresh();
    el.remove();
    expect(api.instances.mock.calls[1][3].aborted).toBe(true);
    expect(api.instanceHistory.mock.calls[0][1].aborted).toBe(true);
    expect(api.definitions.mock.calls[0][0].aborted).toBe(true);
    document.body.append(el);
    await settle();
    expect(api.cancelInstance).not.toHaveBeenCalled();
    expect(api.instances).toHaveBeenCalledTimes(3);
    expect(all('dialog')).toHaveLength(0);
    expect(all('.history')).toHaveLength(1);
  });

  it('bringt jede Anfrage über fetch an ihre Adresse', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(new Response('{}')));
    vi.stubGlobal('fetch', fetchMock);
    try {
      const api = fetchApi('/api', {});
      const { signal } = new AbortController();
      await api.instances(null, 50, 0, signal);
      await api.instances('failed', 50, 100, signal);
      await api.instanceHistory('a/b', signal);
      await api.cancelInstance('a/b');
      expect(fetchMock.mock.calls.map(([url, init]) => [init?.method, url])).toEqual([
        ['GET', '/api/instances?limit=50&offset=0'],
        ['GET', '/api/instances?status=failed&limit=50&offset=100'],
        ['GET', '/api/instances/a%2Fb/history'],
        ['POST', '/api/instances/a%2Fb/cancel'],
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('schliesst eine offene Rückfrage, wenn die API wechselt', async () => {
    const api = fakeApi([instance('1')]);
    await mount(api);
    await click('[data-instance="1"] [data-history]');
    await click('[data-cancel-instance]');
    expect(all('dialog')).toHaveLength(1);
    el.config = { api: fakeApi([instance('1')]) };
    await settle();
    expect(all('dialog')).toHaveLength(0);
    expect(api.cancelInstance).not.toHaveBeenCalled();
  });
});
