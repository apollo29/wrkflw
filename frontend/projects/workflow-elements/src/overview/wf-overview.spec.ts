import '../index';
import type {
  DefinitionSummary,
  DefinitionVersion,
  VersionSummary,
} from '../../../workflow-client/src/lib/api/models';
import { WfApiError, type WfElementsApi } from '../api';
import type { WfOverview } from './wf-overview';

const summary = (id: string, over: Partial<DefinitionSummary> = {}): DefinitionSummary => ({
  id,
  name: `Ablauf ${id}`,
  version: 3,
  status: 'active',
  updatedAt: '2026-01-02T08:00:00+00:00',
  runningInstances: 1,
  totalInstances: 4,
  olderVersions: 0,
  structure: {
    startStep: 'a',
    steps: [
      {
        name: 'a',
        kind: 'interactive',
        transitions: [{ to: 'b', conditional: false, event: 'x' }],
      },
      { name: 'b', kind: 'automatic', transitions: [] },
    ],
  },
  ...over,
});
const version = (n: number, over: Partial<VersionSummary> = {}): VersionSummary => ({
  version: n,
  name: 'Ablauf',
  status: 'active',
  createdAt: '2026-01-01T08:00:00+00:00',
  updatedAt: '2026-01-01T08:00:00+00:00',
  runningInstances: 0,
  totalInstances: 0,
  deletable: true,
  deleteBlockedBy: null,
  ...over,
});

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  if (this.open) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  }
};

function fakeApi(definitions: DefinitionSummary[], versions: VersionSummary[] = []) {
  return {
    definitions: vi.fn<WfElementsApi['definitions']>(() => Promise.resolve({ definitions })),
    versions: vi.fn<WfElementsApi['versions']>(() => Promise.resolve({ versions })),
    deleteVersion: vi.fn<WfElementsApi['deleteVersion']>(() => Promise.resolve()),
  };
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

afterEach(() => document.body.replaceChildren());

describe('<wf-overview>', () => {
  let el: WfOverview;
  const $ = <T extends Element = HTMLElement>(selector: string): T =>
    el.renderRoot.querySelector<T>(selector)!;
  const text = (): string => (el.renderRoot.textContent ?? '').replace(/\s+/g, ' ');
  const items = (): (string | null)[] =>
    [...el.renderRoot.querySelectorAll('[data-workflow]')].map((e) =>
      e.getAttribute('data-workflow'),
    );

  async function mount(
    api: Partial<WfElementsApi>,
    attributes: Record<string, string> = {},
  ): Promise<void> {
    el = document.createElement('wf-overview');
    Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
    el.config = { api };
    document.body.append(el);
    await settle();
  }

  it('zeigt Abläufe als Text; ohne Adressen des Hosts gibt es keine Links', async () => {
    await mount(
      fakeApi([
        summary('a', { name: '<img src=x>', olderRunning: [{ version: 2, running: 5 }] }),
        summary('b', { status: 'draft', totalInstances: 0, structure: null }),
      ]),
    );
    expect($('[data-workflow="a"] strong').textContent).toBe('<img src=x>');
    expect(text()).toContain('1 laufend · 4 gesamt');
    expect(text()).toContain('5 laufend auf v2');
    expect(text()).toContain('keine Durchläufe');
    expect(text()).toMatch(/2 Schritte · geändert \d{1,2}\.\S* ?\S* ?2026(?!,)/);
    expect(text()).toContain('2 Workflows.');
    expect($('svg').getAttribute('aria-label')).toBe('2 Schritte, keine Verzweigung');
    expect(el.renderRoot.querySelectorAll('rect')).toHaveLength(2);
    expect($('rect').namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(el.renderRoot.querySelector('a, img')).toBeNull();
  });

  it('zeigt das Datum in der Sprache der Texte, nicht in der der Seite', async () => {
    document.documentElement.lang = 'en';
    try {
      await mount(fakeApi([summary('a')]));
      expect(text()).toContain('geändert 02.01.2026');
      el.config = { ...el.config, locale: 'en-US' };
      await settle();
      expect(text()).toContain('geändert Jan 2, 2026');
      el.config = { ...el.config, locale: 'gibt_es_nicht' };
      await settle();
      expect(text()).toContain('geändert 02.01.2026');
    } finally {
      document.documentElement.lang = '';
    }
  });

  it('verknüpft ältere Versionen auch bei einer ID mit Leerzeichen gültig', async () => {
    await mount(fakeApi([summary('a b', { olderVersions: 1 })], [version(1)]));
    $('[data-toggle]').click();
    await settle();
    const id = $('[data-toggle]').getAttribute('aria-controls')!;
    expect(id).not.toContain(' ');
    expect($('.older').id).toBe(id);
  });

  it('verlinkt Editor, Version und «Neu»; ein Klick auf die Zeile folgt dem Link', async () => {
    await mount(fakeApi([summary('a/b', { olderVersions: 1 })], [version(1)]), {
      'editor-url': '/w/{id}',
      'version-url': '/w/{id}/v/{version}',
      'new-url': '/w/neu',
    });
    const link = $<HTMLAnchorElement>('[data-workflow] a.open');
    expect(link.getAttribute('href')).toBe('/w/a%2Fb');
    expect($('.new').getAttribute('href')).toBe('/w/neu');
    const clicked = vi.fn((e: Event) => e.preventDefault());
    link.addEventListener('click', clicked);
    $('svg').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clicked).toHaveBeenCalledTimes(1);
    $('[data-toggle]').click();
    await settle();
    expect($('[data-version="1"] a').getAttribute('href')).toBe('/w/a%2Fb/v/1');
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('sucht nach Name und ID und filtert nach Status', async () => {
    await mount(fakeApi([summary('eins'), summary('zwei', { status: 'draft', name: 'Spesen' })]));
    const query = $<HTMLInputElement>('#query');
    query.value = 'SPES';
    query.dispatchEvent(new Event('input'));
    await el.updateComplete;
    expect(items()).toEqual(['zwei']);
    query.value = '';
    query.dispatchEvent(new Event('input'));
    const filter = $<HTMLSelectElement>('#filter');
    filter.value = 'active';
    filter.dispatchEvent(new Event('change'));
    await el.updateComplete;
    expect(items()).toEqual(['eins']);
    query.value = 'nichts';
    query.dispatchEvent(new Event('input'));
    await el.updateComplete;
    expect($('[role=status]').textContent.trim()).toBe('Keine Workflows gefunden.');
  });

  it('zeigt neben einem Entwurf die aktive Version', async () => {
    const draft = { status: 'draft', olderVersions: 2 } as const;
    await mount(
      fakeApi(
        [
          summary('neben', { ...draft, activeVersion: 2 }),
          summary('aus', { ...draft, activeVersion: null }),
        ],
        [
          version(3, { deletable: false, deleteBlockedBy: 'latest', status: 'draft' }),
          version(2, { deletable: false, deleteBlockedBy: 'current' }),
          version(1, { deletable: false, deleteBlockedBy: 'current', status: 'inactive' }),
        ],
      ),
    );
    expect($('[data-workflow="neben"] [data-active-version]').textContent).toBe('v2 aktiv');
    expect(el.renderRoot.querySelector('[data-workflow="aus"] [data-active-version]')).toBeNull();
    $('[data-toggle="neben"]').click();
    await settle();
    expect($('[data-version="2"] .pill.active').textContent).toBe('Aktiv');
    expect($('[data-version="2"]').textContent).toContain('Neue Durchläufe nutzen diese Version.');
    expect($('[data-version="1"]').textContent).toContain('schaltet den Workflow aus');
    expect(el.renderRoot.querySelector('[data-remove]')).toBeNull();

    for (const [value, ids] of [
      ['active', ['neben']],
      ['draft', ['neben', 'aus']],
    ] as const) {
      const filter = $<HTMLSelectElement>('#filter');
      filter.value = value;
      filter.dispatchEvent(new Event('change'));
      await el.updateComplete;
      expect(items()).toEqual(ids);
    }
  });

  it('entfernt eine ältere Version erst nach der Rückfrage', async () => {
    const api = fakeApi(
      [summary('a', { olderVersions: 2 })],
      [
        version(3, { deletable: false, deleteBlockedBy: 'latest' }),
        version(2, { deletable: false, deleteBlockedBy: 'referenced', totalInstances: 2 }),
        version(1),
      ],
    );
    await mount(api);
    $('[data-toggle]').click();
    await settle();
    expect(el.renderRoot.querySelector('[data-version="3"]')).toBeNull();
    expect($('[data-version="2"]').textContent).toContain('abgeschlossener Durchlauf verweist');
    expect(el.renderRoot.querySelectorAll('[data-remove]')).toHaveLength(1);

    $('[data-remove]').click();
    await el.updateComplete;
    expect($('dialog').textContent).toContain('Die Version a v1 wird endgültig entfernt.');
    $('[data-cancel]').click();
    await settle();
    expect(api.deleteVersion).not.toHaveBeenCalled();
    expect(el.renderRoot.querySelector('dialog')).toBeNull();

    $('[data-remove]').click();
    await el.updateComplete;
    $('[data-confirm]').click();
    await settle();
    expect(api.deleteVersion).toHaveBeenCalledExactlyOnceWith('a', 1);
    expect($('[part=notice]').textContent).toBe('a v1 entfernt.');
    expect(api.definitions).toHaveBeenCalledTimes(2);
    expect(api.versions).toHaveBeenCalledTimes(2);
  });

  it('nennt den Grund, wenn das Entfernen abgelehnt wird', async () => {
    const api = fakeApi([summary('a', { olderVersions: 1 })], [version(1)]);
    api.deleteVersion.mockRejectedValue(new WfApiError(409, 'in_use', 'Wird noch gebraucht.'));
    await mount(api);
    $('[data-toggle]').click();
    await settle();
    $('[data-remove]').click();
    await el.updateComplete;
    $('[data-confirm]').click();
    await settle();
    expect($('[role=alert]').textContent).toBe('Wird noch gebraucht.');
  });

  describe('Workflow löschen', () => {
    const aus = summary('a', { status: 'inactive', runningInstances: 0, deletable: true });
    const deletable = (row = aus) => {
      const deleteDefinition = vi.fn<NonNullable<WfElementsApi['deleteDefinition']>>(() =>
        Promise.resolve(),
      );
      const definition = vi.fn<WfElementsApi['definition']>(() =>
        Promise.resolve({ revision: 'r3', totalInstances: 4 } as DefinitionVersion),
      );
      return { ...fakeApi([row, summary('b')]), deleteDefinition, definition };
    };

    it('fragt nach, löscht den Stand von jetzt und meldet es', async () => {
      const api = deletable();
      await mount(api);
      const deleted: unknown[] = [];
      el.addEventListener('wf-definition-deleted', (e) =>
        deleted.push((e as CustomEvent<unknown>).detail),
      );
      expect(el.renderRoot.querySelectorAll('[data-delete]')).toHaveLength(1);
      expect($('[data-delete]').getAttribute('aria-label')).toBe('Ablauf a: Workflow löschen');
      $('[data-delete]').click();
      await settle();
      expect($('dialog').textContent).toContain('«Ablauf a» löschen?');
      expect($('dialog').textContent).toContain('4 Durchläufe bleiben samt Verlauf');
      $('[data-cancel]').click();
      await settle();
      expect(api.deleteDefinition).not.toHaveBeenCalled();

      $('[data-delete]').click();
      await settle();
      api.definitions.mockResolvedValueOnce({ definitions: [summary('b')] });
      $('[data-confirm]').click();
      await settle();
      expect(api.deleteDefinition).toHaveBeenCalledExactlyOnceWith('a', 'r3');
      expect($('[part=notice]').textContent).toBe('«Ablauf a» gelöscht.');
      expect(items()).toEqual(['b']);
      expect(deleted).toEqual([{ definitionId: 'a', name: 'Ablauf a' }]);
    });

    it.each([
      [{ reason: 'active' }, 'Der Workflow ist aktiv.'],
      [
        { reason: 'open_instances', running: 2, failed: 1 },
        'Es gibt noch offene Durchläufe: 2 laufend oder wartend, 1 fehlgeschlagen (fortsetzen oder abbrechen).',
      ],
      [
        {
          reason: 'used',
          workflows: [{ definitionId: 'eltern', version: 3, step: 'kind' }],
          triggers: [{ id: 't1', name: 'Neue Anträge' }],
          publications: ['anmeldung'],
        },
        'wird noch verwendet: Workflow eltern v3, Schritt kind, Trigger «Neue Anträge», Veröffentlichung anmeldung.',
      ],
    ])('nennt, was dagegen spricht: %j', async (details, expected) => {
      const api = deletable();
      api.deleteDefinition.mockRejectedValue(
        new WfApiError(409, 'not_deletable', 'Server', {}, [], details),
      );
      await mount(api);
      $('[data-delete]').click();
      await settle();
      $('[data-confirm]').click();
      await settle();
      expect($('[role=alert]').textContent).toContain(expected);
      expect(items()).toEqual(['a', 'b']);
    });

    it('steht nur da, wo Engine, Anbindung und Host es wollen', async () => {
      const none = () => expect(el.renderRoot.querySelector('[data-delete]')).toBeNull();
      await mount(deletable({ ...aus, deletable: undefined }));
      none();
      await mount({ ...deletable(), deleteDefinition: undefined });
      none();
      await mount(deletable());
      el.hideDelete = true;
      await el.updateComplete;
      none();
      el.hideDelete = false;
      el.config = { ...el.config, hideDelete: true };
      await settle();
      none();
    });
  });

  it('meldet einen Fehler beim Laden und versucht es erneut', async () => {
    const api = fakeApi([]);
    api.definitions.mockRejectedValueOnce(new WfApiError(403, 'forbidden'));
    await mount(api);
    expect($('[role=alert]').textContent).toContain('Dafür fehlt das Recht.');
    $('[role=alert] button').click();
    await settle();
    expect(text()).toContain('Noch keine Workflows.');
    expect(el.renderRoot.querySelector('[role=alert]')).toBeNull();
  });

  it('bricht beim Trennen ab und lädt beim Einhängen neu; eine offene Rückfrage gilt als Nein', async () => {
    const api = fakeApi([summary('a', { olderVersions: 1 })], [version(1)]);
    await mount(api);
    $('[data-toggle]').click();
    await settle();
    $('[data-remove]').click();
    await el.updateComplete;
    el.remove();
    expect(api.definitions.mock.calls[0]?.[0].aborted).toBe(true);
    document.body.append(el);
    await settle();
    expect(api.deleteVersion).not.toHaveBeenCalled();
    expect(api.definitions).toHaveBeenCalledTimes(2);
    expect(api.versions).toHaveBeenCalledTimes(2);
    expect($('[data-version="1"]')).not.toBeNull();
  });

  it('zeigt nach einem Wechsel der API nichts mehr von der vorigen', async () => {
    const api = fakeApi([summary('a')]);
    await mount(api);
    api.definitions.mockReturnValue(new Promise(() => undefined));
    el.apiBase = '/andere';
    await settle();
    expect(items()).toEqual([]);
  });

  it('schliesst eine offene Rückfrage, wenn die API wechselt', async () => {
    const api = fakeApi([summary('a', { olderVersions: 1 })], [version(1)]);
    await mount(api);
    $('[data-toggle]').click();
    await settle();
    $('[data-remove]').click();
    await settle();
    expect(el.renderRoot.querySelector('dialog')).not.toBeNull();
    el.config = { api: fakeApi([summary('a')]) };
    await settle();
    expect(el.renderRoot.querySelector('dialog')).toBeNull();
    expect(api.deleteVersion).not.toHaveBeenCalled();
  });
});
