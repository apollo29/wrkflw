import '../admin/index';
import type {
  DefinitionSummary,
  DefinitionVersion,
  Publication,
} from '../../../workflow-client/src/lib/api/models';
import { fetchApi, WfApiError, type WfPublicationsApi } from '../api';
import type { WfPublicationManager } from './wf-publication-manager';

const SAISON: Publication = {
  name: 'anmeldung',
  definitionId: 'anmeldung',
  title: 'Anmeldung <b>neu</b>',
  description: '',
  active: true,
  validUntil: null,
  fixedInputs: { saison: '2026/27' },
  urlInputs: ['team'],
  starts: 12,
  updatedAt: null,
  url: 'https://coach.example.org/w/anmeldung',
};
const KONTAKT: Publication = {
  ...SAISON,
  name: 'kontakt',
  definitionId: 'kontakt',
  title: '',
  active: false,
  fixedInputs: {},
  urlInputs: [],
  url: 'https://coach.example.org/w/kontakt',
};
const WORKFLOWS = [
  { id: 'anmeldung', name: 'Anmeldung Saison', version: 2, status: 'active' },
  { id: 'kontakt', name: 'Kontakt', version: 1, status: 'active' },
  { id: 'alt', name: 'Alt', version: 1, status: 'inactive' },
] as DefinitionSummary[];
const DEFINITIONS: Record<string, unknown> = {
  anmeldung: {
    inputs: [
      { name: 'team', label: 'Team <i>', required: true, beispiel: 'Da' },
      { name: 'saison', label: 'Saison', required: true },
      { name: 'notiz' },
    ],
    steps: { erfassen: { type: 'interactive' }, ablegen: { action: 'write_data' } },
  },
  kontakt: { inputs: [], steps: {} },
  alt: { inputs: [], steps: {} },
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

function fakeApi(publications: Publication[] = [SAISON, KONTAKT]) {
  const store = new Map(publications.map((p) => [p.name, p]));
  const put = (body: Partial<Publication>): Promise<Publication> => {
    const saved = { ...KONTAKT, starts: 0, ...body } as Publication;
    store.set(saved.name, { ...saved, url: `https://coach.example.org/w/${saved.name}` });
    return Promise.resolve(store.get(saved.name)!);
  };
  return {
    capabilities: vi.fn<WfPublicationsApi['capabilities']>(() =>
      Promise.resolve({ dataSources: false, publications: true }),
    ),
    publications: vi.fn<WfPublicationsApi['publications']>(() =>
      Promise.resolve({ publications: [...store.values()] }),
    ),
    publication: vi.fn<WfPublicationsApi['publication']>((name) =>
      store.has(name)
        ? Promise.resolve(store.get(name)!)
        : Promise.reject(new WfApiError(404, 'not_found', 'Fehlt.')),
    ),
    createPublication: vi.fn<WfPublicationsApi['createPublication']>((p) =>
      store.has(p.name) ? Promise.reject(new WfApiError(409, 'exists')) : put(p),
    ),
    updatePublication: vi.fn<WfPublicationsApi['updatePublication']>((_, p) => put(p)),
    deletePublication: vi.fn<WfPublicationsApi['deletePublication']>((name) => {
      store.delete(name);
      return Promise.resolve();
    }),
    definitions: vi.fn<WfPublicationsApi['definitions']>(() =>
      Promise.resolve({ definitions: WORKFLOWS }),
    ),
    definitionVersion: vi.fn<WfPublicationsApi['definitionVersion']>((id) =>
      Promise.resolve({ definition: DEFINITIONS[id] } as DefinitionVersion),
    ),
  };
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

afterEach(() => document.body.replaceChildren());

describe('<wf-publication-manager>', () => {
  let el: WfPublicationManager;
  let events: unknown[];
  const $ = <T extends Element = HTMLElement>(selector: string): T =>
    el.renderRoot.querySelector<T>(selector)!;
  const text = (node: Element | ShadowRoot = el.renderRoot as ShadowRoot): string =>
    (node.textContent ?? '').replace(/\s+/g, ' ').trim();
  const below = (id: string): string => text($(`#${id}`).closest('.field')!);

  async function mount(
    api: Partial<WfPublicationsApi>,
    publication: string | null = null,
  ): Promise<void> {
    events = [];
    el = document.createElement('wf-publication-manager');
    if (publication !== null) {
      el.setAttribute('publication', publication);
    }
    el.config = { api };
    el.addEventListener('wf-publication-change', (e) => events.push((e as CustomEvent).detail));
    document.body.append(el);
    await settle();
  }

  async function type(selector: string, value: string): Promise<void> {
    const input = $<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
    await settle();
  }
  async function click(selector: string): Promise<void> {
    $(selector).click();
    await settle();
  }
  async function save(): Promise<void> {
    $('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
  }

  it('ruft ohne eingerichtete Adressen nichts weiter auf und sagt, was fehlt', async () => {
    const api = fakeApi();
    api.capabilities.mockResolvedValue({ dataSources: true });
    await mount(api, 'anmeldung');
    expect(text($('[data-unavailable]'))).toBe('Veröffentlichungen sind nicht verfügbar.');
    expect(text()).toContain('braucht sie einen Präfix');
    expect(api.publications).not.toHaveBeenCalled();
    expect(api.publication).not.toHaveBeenCalled();
  });

  it('zeigt, wenn die Angaben nicht zu lesen sind, einen Hinweis und versucht es erneut', async () => {
    const api = fakeApi();
    api.capabilities.mockRejectedValueOnce(new WfApiError(403, 'forbidden'));
    await mount(api, 'anmeldung');
    expect($('[data-unavailable]')).not.toBeNull();
    expect(text()).not.toContain('Präfix');
    expect($('form')).toBeNull();
    await click('[role=alert] button');
    expect($('[role=alert]')).toBeNull();
    expect($<HTMLInputElement>('#publication-name').value).toBe('anmeldung');
  });

  it('listet Workflow, Status und Starts; Texte bleiben Text', async () => {
    await mount(
      fakeApi([SAISON, KONTAKT, { ...SAISON, name: 'frueher', validUntil: '2020-06-30' }]),
    );
    const items = [...el.renderRoot.querySelectorAll('li')].map((li) => text(li));
    expect(items).toEqual([
      'anmeldung Anmeldung Saison aktiv 12 Start(s)',
      'kontakt Kontakt aus 12 Start(s)',
      'frueher Anmeldung Saison abgelaufen 12 Start(s)',
    ]);
    await click('[data-publication=anmeldung]');
    expect(events).toEqual([{ publication: 'anmeldung' }]);
    expect(el.getAttribute('publication')).toBe('anmeldung');
    expect($<HTMLInputElement>('#publication-heading').value).toBe('Anmeldung <b>neu</b>');
    expect(text($('[data-input=team] legend'))).toBe('Team <i> team Pflicht');
    expect($('[data-writes]').textContent).toContain('ablegen');
    expect($<HTMLInputElement>('#publication-name').readOnly).toBe(true);
    expect($<HTMLInputElement>('#publication-url').value).toBe(SAISON.url);
    expect(text($('[data-example]'))).toContain(`${SAISON.url}?team=…`);
    expect(el.dirty).toBe(false);
  });

  it('legt an: prüft zuerst selbst, dann ist der Name fest und die Adresse da', async () => {
    const api = fakeApi([]);
    await mount(api);
    expect(text()).toContain('Noch keine Veröffentlichungen.');
    await click('[data-new]');
    expect($<HTMLInputElement>('#publication-active').checked).toBe(false);
    expect(text()).toContain('Die Adresse erscheint nach dem Speichern.');
    expect([...$<HTMLSelectElement>('#publication-workflow').options].map((o) => o.value)).toEqual([
      '',
      'anmeldung',
      'kontakt',
    ]);
    await type('#publication-name', 'Anmeldung 2026');
    await type('#publication-workflow', 'anmeldung');
    await save();
    expect(api.createPublication).not.toHaveBeenCalled();
    expect(below('publication-name')).toContain('Nur Kleinbuchstaben');
    expect(below('input-0-fixed')).toContain('Fester Wert oder aus der Adresse erlauben.');
    expect((el.renderRoot as ShadowRoot).activeElement?.id).toBe('publication-name');

    await type('#publication-name', 'neu');
    await type('#input-0-fixed', 'Da');
    await click('#input-0-url');
    expect($<HTMLInputElement>('#input-0-fixed').value).toBe('');
    await click('#input-1-url');
    await type('#input-1-fixed', '2026/27');
    expect($<HTMLInputElement>('#input-1-url').checked).toBe(false);
    await click('#publication-active');
    await type('#publication-valid-until', '2027-07-31');
    expect(el.dirty).toBe(true);
    await save();
    expect(api.createPublication).toHaveBeenCalledExactlyOnceWith({
      name: 'neu',
      definitionId: 'anmeldung',
      title: '',
      description: '',
      active: true,
      validUntil: '2027-07-31',
      fixedInputs: { saison: '2026/27' },
      urlInputs: ['team'],
    });
    expect(events).toEqual([{ publication: null }, { publication: 'neu' }]);
    expect(text($('[part=notice]'))).toBe('Gespeichert: neu.');
    expect(el.dirty).toBe(false);
    expect($<HTMLInputElement>('#publication-name').readOnly).toBe(true);
    expect($<HTMLInputElement>('#publication-url').value).toBe('https://coach.example.org/w/neu');
    expect($('[data-publication=neu]').getAttribute('aria-current')).toBe('true');
  });

  it('nimmt ein angefangenes Datum nicht als «unbefristet»', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    Object.defineProperty($('#publication-valid-until'), 'validity', { value: { badInput: true } });
    await save();
    expect(api.updatePublication).not.toHaveBeenCalled();
    expect(below('publication-valid-until')).toContain('Bitte ein gültiges Datum.');
  });

  it('zeigt Meldungen des Servers am Feld, bei den Startangaben oder oben', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    api.updatePublication.mockRejectedValueOnce(
      new WfApiError(422, 'validation_error', '', {
        title: ['Höchstens 255 Zeichen.'],
        urlInputs: ["'team' darf nicht aus der Adresse kommen."],
        anderes: ['Etwas anderes.'],
      }),
    );
    expect(await el.save()).toBe(false);
    await settle();
    expect(below('publication-heading')).toContain('Höchstens 255 Zeichen.');
    expect(text($('.inputs'))).toContain("'team' darf nicht aus der Adresse kommen.");
    expect(text($('[role=alert]'))).toBe('Bitte die markierten Angaben prüfen. Etwas anderes.');

    await click('[data-new]');
    await type('#publication-name', 'kontakt');
    await type('#publication-workflow', 'kontakt');
    expect(text()).toContain('Der Workflow erwartet keine Startangaben.');
    await save();
    expect(below('publication-name')).toContain('Diesen Namen gibt es schon.');
  });

  it('gibt nach einem Fehler beim Speichern die Knöpfe frei', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    await type('#publication-heading', 'Neu');
    api.updatePublication.mockRejectedValueOnce(new Error('Keine Antwort'));
    await save();
    expect($('[role=alert]')).not.toBeNull();
    expect($('[data-save]').hasAttribute('aria-disabled')).toBe(false);
    expect(el.dirty).toBe(true);
    await save();
    expect(el.dirty).toBe(false);
  });

  it('behält, was während des Speicherns dazukommt', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    let answer!: (p: Publication) => void;
    api.updatePublication.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const saved = el.save();
    await type('#publication-heading', 'Später');
    answer(SAISON);
    expect(await saved).toBe(true);
    await settle();
    expect($<HTMLInputElement>('#publication-heading').value).toBe('Später');
    expect(el.dirty).toBe(true);
  });

  it('ordnet späte Antworten der gewählten Veröffentlichung und ihrem Workflow zu', async () => {
    const api = fakeApi();
    let late!: (p: Publication) => void;
    api.publication.mockReturnValueOnce(new Promise((resolve) => (late = resolve)));
    await mount(api, 'anmeldung');
    await click('[data-publication=kontakt]');
    late(SAISON);
    await settle();
    expect($<HTMLInputElement>('#publication-name').value).toBe('kontakt');

    let facts!: (d: DefinitionVersion) => void;
    api.definitionVersion.mockReturnValueOnce(new Promise((resolve) => (facts = resolve)));
    await type('#publication-workflow', 'anmeldung');
    await type('#publication-workflow', 'kontakt');
    facts({ definition: DEFINITIONS['anmeldung'] } as DefinitionVersion);
    await settle();
    expect($('[data-writes]')).toBeNull();
    expect($('[data-input]')).toBeNull();
  });

  it('meldet fehlende Startangaben, statt den Hinweis auf schreibende Schritte wegzulassen', async () => {
    const api = fakeApi();
    api.definitionVersion.mockRejectedValue(new WfApiError(500, 'internal_error'));
    await mount(api, 'anmeldung');
    api.definitionVersion.mockImplementation((id) =>
      Promise.resolve({ definition: DEFINITIONS[id] } as DefinitionVersion),
    );
    await click('form [role=alert] button');
    expect($('[data-writes]')).not.toBeNull();
  });

  it('zeigt nach einem Wechsel der API nichts mehr von der vorigen', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    api.capabilities.mockRejectedValue(new WfApiError(403, 'forbidden'));
    el.setAttribute('api-base', '/andere');
    await settle();
    expect(text($('[role=alert]'))).toContain('Dafür fehlt das Recht.');
    expect($('[data-publication]')).toBeNull();
    expect($('form')).toBeNull();
  });

  it('löscht nach der Rückfrage', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    await click('[data-delete]');
    expect(text($('dialog'))).toContain('Laufende Durchläufe');
    await click('[data-cancel]');
    expect(api.deletePublication).not.toHaveBeenCalled();
    await click('[data-delete]');
    await click('[data-confirm]');
    expect(api.deletePublication).toHaveBeenCalledExactlyOnceWith('anmeldung');
    expect(events).toEqual([{ publication: null }]);
    expect(text($('[part=notice]'))).toBe('Gelöscht: anmeldung.');
    expect($('form')).toBeNull();
    expect($('[data-publication=anmeldung]')).toBeNull();
  });

  it('fragt vor einem Wechsel und meldet dem Host, wenn seiner abgelehnt wird', async () => {
    await mount(fakeApi(), 'anmeldung');
    await type('#publication-description', 'Anders');
    await click('[data-publication=kontakt]');
    await click('[data-cancel]');
    expect(events).toEqual([]);
    expect($<HTMLInputElement>('#publication-name').value).toBe('anmeldung');

    el.publication = null; // «Zurück» …
    await settle();
    el.publication = 'kontakt'; // … und «Vorwärts», während die Rückfrage offen ist.
    await settle();
    await click('[data-cancel]');
    expect(el.publication).toBe('anmeldung');
    expect(events).toEqual([{ publication: 'anmeldung' }]);

    el.publication = 'kontakt';
    await settle();
    await click('[data-confirm]');
    expect($<HTMLInputElement>('#publication-name').value).toBe('kontakt');
    expect(events).toHaveLength(1);
  });

  it('kopiert die Adresse; ohne Zwischenablage ist sie markiert', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    try {
      await mount(fakeApi(), 'anmeldung');
      await click('[data-copy]');
      expect(writeText).toHaveBeenCalledExactlyOnceWith(SAISON.url);
      expect(text($('[part=notice]'))).toBe('Adresse kopiert.');
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
    await click('[data-copy]');
    const input = $<HTMLInputElement>('#publication-url');
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, SAISON.url.length]);
  });

  it('bricht beim Trennen ab; beim Umhängen bleiben offene Eingaben', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    await type('#publication-heading', 'Offen');
    api.publications.mockReturnValueOnce(new Promise(() => undefined));
    void el.refresh();
    await settle();
    const signal = api.publications.mock.calls.at(-1)![0];
    el.remove();
    expect(signal.aborted).toBe(true);
    document.body.append(el);
    await settle();
    expect($<HTMLInputElement>('#publication-heading').value).toBe('Offen');
    expect(api.publication).toHaveBeenCalledTimes(1);
    expect($('[data-writes]')).not.toBeNull();
  });

  it('bringt jede Anfrage über fetch an ihre Adresse', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(new Response('{}')));
    vi.stubGlobal('fetch', fetchMock);
    try {
      const api = fetchApi('/api', {});
      const { signal } = new AbortController();
      await api.capabilities(signal);
      await api.publications(signal);
      await api.publication('a/b', signal);
      await api.createPublication(SAISON);
      await api.updatePublication('a/b', SAISON);
      await api.deletePublication('a/b');
      expect(fetchMock.mock.calls.map(([url, init]) => [init?.method, url])).toEqual([
        ['GET', '/api/capabilities'],
        ['GET', '/api/publications'],
        ['GET', '/api/publications/a%2Fb'],
        ['POST', '/api/publications'],
        ['PUT', '/api/publications/a%2Fb'],
        ['DELETE', '/api/publications/a%2Fb'],
      ]);
      const put = fetchMock.mock.calls[4][1]!;
      expect(JSON.parse(put.body as string)).toMatchObject({ name: 'anmeldung' });
      expect(put.headers).toMatchObject({ 'Content-Type': 'application/json' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('schickt offene Änderungen nie an eine andere API und sagt, dass sie weg sind', async () => {
    const api = fakeApi();
    const other = fakeApi([{ ...SAISON, title: 'Dort' }]);
    await mount(api, 'anmeldung');
    await type('#publication-heading', 'Hier geändert');
    el.config = { api: other };
    await settle();
    expect($<HTMLInputElement>('#publication-heading').value).toBe('Dort');
    expect(text($('[data-discarded]'))).toContain('verworfen');
    await save();
    expect(other.updatePublication.mock.lastCall![1].title).toBe('Dort');
    expect(api.updatePublication).not.toHaveBeenCalled();
    await click('[data-discarded] button');
    expect($('[data-discarded]')).toBeNull();
  });

  it('speichert nie doppelt', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    let answer!: (p: Publication) => void;
    api.updatePublication.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    await type('#publication-heading', 'Eins');
    const first = el.save();
    await click('[data-save]');
    const second = el.save();
    expect(api.updatePublication).toHaveBeenCalledExactlyOnceWith('anmeldung', expect.anything());
    answer({ ...SAISON, title: 'Eins' });
    expect(await Promise.all([first, second])).toEqual([true, true]);
    await el.save();
    expect(api.updatePublication).toHaveBeenCalledTimes(2);
  });

  it('lässt einen Wechsel auf das Speichern warten und fragt nur, wenn es scheitert', async () => {
    const api = fakeApi();
    await mount(api);
    await click('[data-new]');
    await type('#publication-name', 'neu');
    await type('#publication-workflow', 'kontakt');
    events.length = 0;
    let answer!: (p: Publication) => void;
    api.createPublication.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    await save();
    await click('[data-publication=kontakt]');
    expect($('dialog')).toBeNull();
    answer({ ...KONTAKT, name: 'neu' });
    await settle();
    expect($('dialog')).toBeNull();
    expect($<HTMLInputElement>('#publication-name').value).toBe('kontakt');
    expect(events).toEqual([{ publication: 'kontakt' }]);
    expect(text()).not.toContain('Gespeichert');

    let fail!: (e: unknown) => void;
    api.updatePublication.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    await type('#publication-heading', 'Anders');
    await save();
    await click('[data-publication=anmeldung]');
    fail(new WfApiError(500, 'internal_error'));
    await settle();
    expect(text($('dialog'))).toContain('noch nicht gespeichert');
    await click('[data-cancel]');
    expect($<HTMLInputElement>('#publication-heading').value).toBe('Anders');
  });

  it('öffnet nach «Verwerfen», was der Host inzwischen gewählt hat', async () => {
    await mount(fakeApi(), 'anmeldung');
    await type('#publication-heading', 'Anders');
    el.publication = null;
    await settle();
    el.publication = 'kontakt';
    await settle();
    await click('[data-confirm]');
    expect($<HTMLInputElement>('#publication-name').value).toBe('kontakt');
  });

  it('nennt den Grund, wenn das Löschen scheitert', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    api.deletePublication.mockRejectedValueOnce(new WfApiError(403, 'forbidden'));
    await click('[data-delete]');
    await click('[data-confirm]');
    expect(text($('[role=alert]'))).toContain('Dafür fehlt das Recht.');
    expect($('form')).not.toBeNull();
  });

  it('bietet einen gewählten, inzwischen inaktiven Workflow weiter an', async () => {
    await mount(fakeApi([{ ...KONTAKT, definitionId: 'alt' }]), 'kontakt');
    const select = $<HTMLSelectElement>('#publication-workflow');
    expect(select.value).toBe('alt');
    expect(text(select.selectedOptions[0]!)).toContain('Alt');
  });

  it('schliesst eine offene Rückfrage zum Löschen, wenn die API wechselt', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    $<HTMLButtonElement>('[data-delete]').click();
    await settle();
    expect($('dialog')).not.toBeNull();
    el.config = { api: fakeApi() };
    await settle();
    expect($('dialog')).toBeNull();
    expect(api.deletePublication).not.toHaveBeenCalled();
  });

  it('zeigt eine späte Meldung nicht beim inzwischen offenen Eintrag', async () => {
    const api = fakeApi();
    await mount(api, 'anmeldung');
    let fail!: (e: unknown) => void;
    api.deletePublication.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    await click('[data-delete]');
    await click('[data-confirm]');
    await click('[data-publication=kontakt]');
    fail(new WfApiError(403, 'forbidden'));
    await settle();
    expect($('[role=alert]')).toBeNull();
  });

  it('schliesst die Rückfrage, wenn der Host zum offenen Eintrag zurückkehrt', async () => {
    await mount(fakeApi(), 'anmeldung');
    await type('#publication-heading', 'Geändert');
    el.publication = 'kontakt';
    await settle();
    expect($('dialog')).not.toBeNull();
    el.publication = 'anmeldung';
    await settle();
    expect($('dialog')).toBeNull();
    expect(el.dirty).toBe(true);
  });
});
