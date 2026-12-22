import '../admin/index';
import type {
  AuditEntry,
  Connection,
  ConnectionInput,
  DefinitionSummary,
  DefinitionVersion,
  FieldType,
  ModelInfo,
  ModelUsage,
  RestEndpoint,
  RestModel,
  Trigger,
} from '../../../workflow-client/src/lib/api/models';
import { fetchApi, WfApiError, type WfDataSourcesApi } from '../api';
import type { WfSourceManager } from './wf-source-manager';

const API: Connection = {
  id: 'antrag-api',
  name: 'Antrag <b>API</b>',
  baseUrl: 'https://api.example.org',
  authType: 'bearer',
  authHeader: null,
  secretStored: true,
};
const OFFEN: Connection = {
  ...API,
  id: 'offen',
  name: 'Offen',
  authType: 'none',
  secretStored: false,
};
const KONTAKT: RestEndpoint = {
  name: 'kontakt',
  label: 'Kontakt anlegen',
  connection: 'antrag-api',
  method: 'POST',
  path: '/kunden/{kundeId}/kontakte',
  requestSchema: '{"type":"object"}',
  responseFields: [{ name: 'id', path: 'data.id' }],
};
const ANTRAG: RestModel = {
  name: 'antrag',
  label: 'Anträge <b>',
  connection: 'antrag-api',
  idField: 'id',
  listPath: 'data',
  subset: { mandant: '1' },
  operations: {
    load: { method: 'GET', path: '/antraege/{id}' },
    find: { method: 'GET', path: '/a' },
  },
  fields: [
    { name: 'id', label: 'ID', type: 'text', path: 'data.id' },
    { name: 'status', label: 'Status', type: 'text', path: 'data.status' },
    { name: 'betrag', label: 'Betrag', type: 'number', path: 'data.betrag' },
  ],
};
const INFO = (name: string, find: boolean): ModelInfo => ({
  name,
  label: name,
  idField: 'id',
  fields: (['id:text', 'betrag:number', 'neu:bool'] as const).map((f) => {
    const [field, type] = f.split(':') as [string, FieldType];
    return { name: field, label: field, type, writable: false };
  }),
  operations: { load: true, find, update: false, create: false },
});
const OFFENE: Trigger = {
  id: 'offene',
  name: 'Offene',
  model: 'antrag',
  conditions: [{ field: 'betrag', operator: '>', value: 1000 }],
  definitionId: 'pruefung',
  inputs: { antrag_id: 'id' },
  intervalMinutes: 120,
  lockDays: 7,
  active: true,
};
const WORKFLOWS = [
  { id: 'pruefung', name: 'Prüfung', version: 3, status: 'active' },
  { id: 'alt', name: 'Alt', version: 1, status: 'inactive' },
] as DefinitionSummary[];
const VERSION = {
  id: 'pruefung',
  version: 3,
  definition: {
    startStep: 'a',
    inputs: [
      { name: 'antrag_id', label: 'Antrag <i>', required: true },
      { name: 'notiz', label: 'Notiz' },
    ],
    steps: {},
  },
} as unknown as DefinitionVersion;
const LOG: AuditEntry = {
  at: '2026-11-03T11:00:00Z',
  action: 'connection.secret_replaced',
  objectType: 'connection',
  objectId: 'antrag-api',
  actor: { id: 'u1', name: 'Anna <i>' },
  detail: { changed: ['name'], secretReplaced: true },
};
const SECRET = 'streng-geheim-4711';

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  if (this.open) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  }
};

/** Wie der Server: Zugangsdaten nimmt er an, nennt sie aber nie. */
function fakeApi() {
  const connections = new Map([API, OFFEN].map((c) => [c.id, c]));
  const endpoints = new Map([[KONTAKT.name, KONTAKT]]);
  const missing = () => Promise.reject(new WfApiError(404, 'not_found', 'Fehlt.'));
  const put = (id: string, { secret, ...c }: ConnectionInput): Promise<Connection> => {
    const secretStored =
      c.authType !== 'none' && (!!secret || (connections.get(id)?.secretStored ?? false));
    connections.set(id, { authHeader: null, ...c, id, secretStored });
    return Promise.resolve(connections.get(id)!);
  };
  const putEndpoint = (e: RestEndpoint): Promise<RestEndpoint> => {
    endpoints.set(e.name, e);
    return Promise.resolve(e);
  };
  const models = new Map([[ANTRAG.name, ANTRAG]]);
  const triggers = new Map([[OFFENE.id, OFFENE]]);
  const store =
    <T>(map: Map<string, T>) =>
    (key: string, value: T): Promise<T> => {
      map.set(key, value);
      return Promise.resolve(value);
    };
  const from =
    <T>(map: Map<string, T>) =>
    (key: string): Promise<T> =>
      map.has(key) ? Promise.resolve(map.get(key)!) : missing();
  return {
    restModels: vi.fn<WfDataSourcesApi['restModels']>(() =>
      Promise.resolve({ models: [...models.values()] }),
    ),
    restModel: vi.fn<WfDataSourcesApi['restModel']>(from(models)),
    createModel: vi.fn<WfDataSourcesApi['createModel']>((m) => store(models)(m.name, m)),
    updateModel: vi.fn<WfDataSourcesApi['updateModel']>(store(models)),
    deleteModel: vi.fn<WfDataSourcesApi['deleteModel']>(() => Promise.resolve()),
    modelUsage: vi.fn<WfDataSourcesApi['modelUsage']>((name) =>
      Promise.resolve({ name, definitions: [], triggers: [] } as ModelUsage),
    ),
    sampleModel: vi.fn<WfDataSourcesApi['sampleModel']>(() =>
      Promise.resolve({
        status: 200,
        tree: { data: { id: 'A-1', kontakt: { mail: '<img src=x>' }, posten: [1, 2] } },
        paths: [{ path: 'data.kontakt.mail', type: 'text', sample: '<img src=x>' }],
      }),
    ),
    triggers: vi.fn<WfDataSourcesApi['triggers']>(() =>
      Promise.resolve({ triggers: [...triggers.values()] }),
    ),
    trigger: vi.fn<WfDataSourcesApi['trigger']>(from(triggers)),
    createTrigger: vi.fn<WfDataSourcesApi['createTrigger']>((t) => store(triggers)(t.id, t)),
    updateTrigger: vi.fn<WfDataSourcesApi['updateTrigger']>((id, t) =>
      store(triggers)(id, { ...t, id }),
    ),
    deleteTrigger: vi.fn<WfDataSourcesApi['deleteTrigger']>(() => Promise.resolve()),
    checkTrigger: vi.fn<WfDataSourcesApi['checkTrigger']>(() => Promise.resolve({ matches: 3 })),
    dataModels: vi.fn<WfDataSourcesApi['dataModels']>(() =>
      Promise.resolve({ models: [INFO('antrag', true), INFO('ohne', false)] }),
    ),
    definitions: vi.fn<WfDataSourcesApi['definitions']>(() =>
      Promise.resolve({ definitions: WORKFLOWS }),
    ),
    definitionVersion: vi.fn<WfDataSourcesApi['definitionVersion']>(() => Promise.resolve(VERSION)),
    capabilities: vi.fn<WfDataSourcesApi['capabilities']>(() =>
      Promise.resolve({ dataSources: true }),
    ),
    connections: vi.fn<WfDataSourcesApi['connections']>(() =>
      Promise.resolve({ connections: [...connections.values()] }),
    ),
    connection: vi.fn<WfDataSourcesApi['connection']>((id) =>
      connections.has(id) ? Promise.resolve(connections.get(id)!) : missing(),
    ),
    createConnection: vi.fn<WfDataSourcesApi['createConnection']>((c) =>
      connections.has(c.id) ? Promise.reject(new WfApiError(409, 'exists')) : put(c.id, c),
    ),
    updateConnection: vi.fn<WfDataSourcesApi['updateConnection']>((id, c) => put(id, c)),
    replaceSecret: vi.fn<WfDataSourcesApi['replaceSecret']>((id, secret) =>
      put(id, { ...connections.get(id)!, secret } as ConnectionInput),
    ),
    deleteConnection: vi.fn<WfDataSourcesApi['deleteConnection']>((id) => {
      connections.delete(id);
      return Promise.resolve();
    }),
    testConnection: vi.fn<WfDataSourcesApi['testConnection']>(() =>
      Promise.resolve({ ok: true, status: 200, durationMs: 42, message: null }),
    ),
    connectionUsage: vi.fn<WfDataSourcesApi['connectionUsage']>((id) =>
      Promise.resolve(
        id === 'antrag-api'
          ? { models: ['antrag'], endpoints: ['kontakt'] }
          : { models: [], endpoints: [] },
      ),
    ),
    endpoints: vi.fn<WfDataSourcesApi['endpoints']>(() =>
      Promise.resolve({ endpoints: [...endpoints.values()] }),
    ),
    endpoint: vi.fn<WfDataSourcesApi['endpoint']>((name) =>
      endpoints.has(name) ? Promise.resolve(endpoints.get(name)!) : missing(),
    ),
    createEndpoint: vi.fn<WfDataSourcesApi['createEndpoint']>((e) => putEndpoint(e)),
    updateEndpoint: vi.fn<WfDataSourcesApi['updateEndpoint']>((_, e) => putEndpoint(e)),
    deleteEndpoint: vi.fn<WfDataSourcesApi['deleteEndpoint']>((name) => {
      endpoints.delete(name);
      return Promise.resolve();
    }),
    sourceAudit: vi.fn<WfDataSourcesApi['sourceAudit']>(() => Promise.resolve({ entries: [LOG] })),
  };
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('<wf-source-manager>', () => {
  let el: WfSourceManager;
  let events: unknown[];
  const $ = <T extends Element = HTMLElement>(selector: string): T =>
    el.renderRoot.querySelector<T>(selector)!;
  const input = (id: string): HTMLInputElement => $<HTMLInputElement>(`#${id}`);
  const text = (node: Element | ShadowRoot = el.renderRoot as ShadowRoot): string =>
    (node.textContent ?? '').replace(/\s+/g, ' ').trim();
  const below = (id: string): string => text($(`#${id}`).closest('.field')!);
  const alert = (): string => text($('[role=alert]'));

  /** Alles, was von aussen zu sehen ist: Baum, Attribute, Feldwerte und Ereignisse. */
  const visible = (): string =>
    [
      el.outerHTML,
      (el.renderRoot as ShadowRoot).innerHTML,
      ...Array.from(el.renderRoot.querySelectorAll('input'), (i) => i.value),
      JSON.stringify(events),
      JSON.stringify({ ...localStorage, ...sessionStorage }),
      location.href,
    ].join('\n');

  async function mount(
    api: Partial<WfDataSourcesApi>,
    attributes: Record<string, string> = {},
  ): Promise<void> {
    events = [];
    el = document.createElement('wf-source-manager');
    for (const [name, value] of Object.entries(attributes)) {
      el.setAttribute(name, value);
    }
    el.config = { api };
    el.addEventListener('wf-source-change', (e) => events.push((e as CustomEvent).detail));
    document.body.append(el);
    await settle();
  }
  async function type(id: string, value: string): Promise<void> {
    const target = $<HTMLInputElement>(`#${id}`);
    target.value = value;
    target.dispatchEvent(new Event(target.tagName === 'SELECT' ? 'change' : 'input'));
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
  const open = (id: string) => ({ 'source-id': id });

  it('sagt ohne Datenquellen, was fehlt, und ruft nichts weiter auf', async () => {
    const api = fakeApi();
    api.capabilities.mockResolvedValue({ dataSources: false });
    await mount(api, open('antrag-api'));
    expect(text($('[data-unavailable]'))).toBe('Datenquellen sind nicht verfügbar.');
    expect(text()).toContain('braucht der Server einen Schlüssel');
    expect(api.connections).not.toHaveBeenCalled();
    expect(api.connection).not.toHaveBeenCalled();
  });

  it('zeigt 403 beim Laden mit neuem Versuch', async () => {
    const api = fakeApi();
    api.capabilities.mockRejectedValueOnce(new WfApiError(403, 'forbidden'));
    await mount(api);
    expect(alert()).toContain('Dafür fehlt das Recht.');
    expect(text()).not.toContain('nicht eingeschaltet');
    await click('[role=alert] button');
    expect($('[role=alert]')).toBeNull();
    expect(text($('[data-source="antrag-api"]'))).toBe('Antrag <b>API</b>');
  });

  it('legt eine Verbindung an; die Zugangsdaten gehen einmal an die API und sind danach weg', async () => {
    const api = fakeApi();
    await mount(api);
    await click('[data-new]');
    await type('connection-id', 'Kurs API');
    await type('connection-auth', 'bearer');
    await type('connection-secret', SECRET);
    await save();
    expect(api.createConnection).not.toHaveBeenCalled();
    expect(below('connection-id')).toContain('besteht aus Kleinbuchstaben');
    expect(below('connection-url')).toContain('mit https:// beginnen');
    expect(input('connection-secret').type).toBe('password');
    expect(input('connection-secret').autocomplete).toBe('new-password');
    // Attribute landen in Kopien der Seite; der Wert steht nur im Feld.
    expect((el.renderRoot as ShadowRoot).innerHTML).not.toContain(SECRET);

    await type('connection-id', 'kurs-api');
    await type('connection-name', 'Kurse');
    await type('connection-url', 'https://kurse.example.org');
    await save();
    expect(api.createConnection).toHaveBeenCalledExactlyOnceWith({
      id: 'kurs-api',
      name: 'Kurse',
      baseUrl: 'https://kurse.example.org',
      authType: 'bearer',
      secret: SECRET,
    });
    expect(text()).toContain('Gespeichert: kurs-api.');
    expect(text($('[data-stored]'))).toBe('Hinterlegt');
    expect(input('connection-id').readOnly).toBe(true);
    expect(el.dirty).toBe(false);
    expect(visible()).not.toContain(SECRET);
    expect(events).toEqual([
      { area: 'connections', sourceId: null },
      { area: 'connections', sourceId: 'kurs-api' },
    ]);
  });

  it('ändert ohne Zugangsdaten; Ersetzen ist ein eigener Aufruf', async () => {
    const api = fakeApi();
    await mount(api, open('antrag-api'));
    await type('connection-name', 'Anträge');
    expect(el.dirty).toBe(true);
    await click('[data-replace]');
    await type('connection-secret', SECRET);
    // Nicht übernommene Zugangsdaten sähen sonst aus wie gespeichert.
    await save();
    expect(api.updateConnection).not.toHaveBeenCalled();
    expect(below('connection-secret')).toContain('Bitte zuerst die neuen Zugangsdaten übernehmen');

    await click('[data-replace-apply]');
    expect(api.replaceSecret).toHaveBeenCalledExactlyOnceWith('antrag-api', SECRET);
    expect(text()).toContain('Zugangsdaten ersetzt.');
    expect(input('connection-secret')).toBeNull();
    expect(input('connection-name').value).toBe('Anträge');
    expect(visible()).not.toContain(SECRET);

    await save();
    expect(api.updateConnection).toHaveBeenCalledExactlyOnceWith('antrag-api', {
      id: 'antrag-api',
      name: 'Anträge',
      baseUrl: 'https://api.example.org',
      authType: 'bearer',
    });
    expect(el.dirty).toBe(false);
  });

  it('vergisst Zugangsdaten beim Abbrechen, bei anderer Anmeldung, beim Wechsel und beim Trennen', async () => {
    const api = fakeApi();
    await mount(api, open('antrag-api'));
    const enter = async (): Promise<void> => {
      await click('[data-replace]');
      await type('connection-secret', SECRET);
      expect(input('connection-secret').value).toBe(SECRET);
    };
    await enter();
    await click('[data-replace-cancel]');
    await click('[data-replace]');
    expect(input('connection-secret').value).toBe('');
    await click('[data-replace-cancel]');

    await enter();
    await type('connection-auth', 'basic');
    expect(input('connection-user').value + input('connection-password').value).toBe('');
    await type('connection-user', 'anna');
    await type('connection-password', SECRET);
    await type('connection-auth', 'bearer');
    expect(input('connection-secret').value).toBe('');

    await type('connection-secret', SECRET);
    await click('[data-source="offen"]');
    await click('[data-source="antrag-api"]');
    expect(input('connection-secret')).toBeNull();

    await enter();
    const field = input('connection-secret');
    await type('connection-name', 'Offene Eingabe');
    el.remove();
    await settle();
    expect(field.isConnected && field.value).toBeFalsy();
    expect(input('connection-secret')).toBeNull();
    document.body.append(el);
    await settle();
    expect(input('connection-name').value).toBe('Offene Eingabe');
    await click('[data-replace]');
    expect(input('connection-secret').value).toBe('');
    expect(api.replaceSecret).not.toHaveBeenCalled();
  });

  it('nennt Zugangsdaten auch dann nicht, wenn das Ersetzen scheitert', async () => {
    const api = fakeApi();
    api.replaceSecret.mockRejectedValueOnce(
      new WfApiError(422, 'invalid', '', { secret: ['Zu kurz.'] }),
    );
    await mount(api, open('antrag-api'));
    await click('[data-replace]');
    await click('[data-replace-apply]');
    expect(api.replaceSecret).not.toHaveBeenCalled();
    expect(below('connection-secret')).toContain('Bitte die neuen Zugangsdaten angeben.');
    await type('connection-secret', SECRET);
    await click('[data-replace-apply]');
    expect(below('connection-secret')).toContain('Zu kurz.');
    expect((el.renderRoot as ShadowRoot).innerHTML).not.toContain(SECRET);
    api.replaceSecret.mockRejectedValueOnce(new WfApiError(0, 'canceled'));
    await click('[data-replace-apply]');
    expect(alert()).not.toBe('');
    expect($('[data-replace-apply]').getAttribute('aria-disabled')).toBeNull();
    // Die Eingabetaste übernimmt, statt das Formular zu speichern.
    input('connection-secret').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    await settle();
    expect(text()).toContain('Zugangsdaten ersetzt.');
    expect(api.updateConnection).not.toHaveBeenCalled();
  });

  it('testet die gespeicherte Verbindung; eine Änderung verwirft das Ergebnis', async () => {
    const api = fakeApi();
    await mount(api, open('antrag-api'));
    await click('[data-test]');
    expect(text($('[data-test-result]'))).toBe('200 · 42 ms');
    await type('connection-url', 'https://anders.example.org');
    expect($('[data-test-result]')).toBeNull();
    api.testConnection.mockResolvedValueOnce({
      ok: false,
      status: null,
      durationMs: 7,
      message: 'Gesperrt <b>',
    });
    await click('[data-test]');
    expect(text($('[data-test-result]'))).toBe('Keine Antwort · 7 ms');
    expect(text()).toContain('Gesperrt <b>');
  });

  it('sperrt Löschen, solange etwas die Verbindung verwendet, und führt dorthin', async () => {
    const api = fakeApi();
    await mount(api, open('antrag-api'));
    expect(text($('[data-usage]'))).toContain('Verwendet von 1 Datenmodell(en): antrag');
    expect($('[data-delete]').getAttribute('aria-disabled')).toBe('true');
    await click('[data-delete]');
    expect($('dialog[open]')).toBeNull();
    await click('[data-usage] p:last-child button');
    expect(input('endpoint-name').value).toBe('kontakt');
    expect(events).toEqual([{ area: 'endpoints', sourceId: 'kontakt' }]);
    expect(el.getAttribute('area')).toBe('endpoints');
    expect($('[data-area=endpoints]').getAttribute('aria-pressed')).toBe('true');
  });

  it('löscht nach der Rückfrage; lehnt der Server ab, steht der Grund da', async () => {
    const api = fakeApi();
    api.deleteConnection.mockRejectedValueOnce(
      new WfApiError(422, 'invalid', '', { connection: ['Die Verbindung wird verwendet von: x.'] }),
    );
    await mount(api, open('offen'));
    expect(text($('[data-usage]'))).toBe('Wird von keinem Datenmodell verwendet.');
    const remove = async (): Promise<void> => {
      await click('[data-delete]');
      await click('dialog [data-confirm]');
    };
    await remove();
    expect(alert()).toBe('Die Verbindung wird verwendet von: x.');
    await remove();
    expect(text()).toContain('Gelöscht: offen.');
    expect($('[data-source="offen"]')).toBeNull();
    expect(events).toEqual([{ area: 'connections', sourceId: null }]);
  });

  it('zeigt Protokoll als Text und bei einem Fehler einen neuen Versuch', async () => {
    const api = fakeApi();
    api.sourceAudit.mockRejectedValueOnce(new WfApiError(500, 'internal'));
    await mount(api, open('antrag-api'));
    await click('[data-audit] button');
    expect(text($('[data-audit]'))).toContain('Zugangsdaten ersetzt von Anna <i>');
    expect(api.sourceAudit).toHaveBeenLastCalledWith(
      'connection',
      'antrag-api',
      5,
      expect.anything(),
    );
  });

  it('meldet einen vergebenen Namen am Feld und gibt nach einem Fehler die Knöpfe frei', async () => {
    const api = fakeApi();
    await mount(api);
    await click('[data-new]');
    await type('connection-id', 'offen');
    await type('connection-name', 'Offen');
    await type('connection-url', 'https://x.example.org');
    await save();
    expect(below('connection-id')).toContain('Diese ID gibt es schon.');
    // Ein Interceptor mit EMPTY kommt als `canceled` an.
    api.createConnection.mockRejectedValueOnce(new WfApiError(0, 'canceled'));
    await save();
    expect(alert()).not.toBe('');
    expect($('[data-save]').getAttribute('aria-disabled')).toBeNull();
    api.createConnection.mockRejectedValueOnce(
      new WfApiError(422, 'invalid', '', { baseUrl: ['Internes Netz.'], fremd: ['Unbekannt.'] }),
    );
    await save();
    expect(below('connection-url')).toContain('Internes Netz.');
    expect(alert()).toBe('Bitte die markierten Angaben prüfen. Unbekannt.');
  });

  it('legt einen Endpunkt an, mit Meldungen an der Zeile', async () => {
    const api = fakeApi();
    await mount(api, { area: 'endpoints' });
    expect(text($('ul'))).toContain('POST /kunden/{kundeId}/kontakte · antrag-api');
    await click('[data-new]');
    await type('endpoint-name', 'kunde');
    await type('endpoint-label', 'Kunde');
    await type('endpoint-connection', 'antrag-api');
    await type('endpoint-method', 'POST');
    await type('endpoint-path', '/kunden/{nr}');
    expect(below('endpoint-path')).toContain('nr');
    await type('endpoint-schema', '{');
    await click('#response-add');
    await type('response-0-name', 'ok nicht');
    await save();
    expect(api.createEndpoint).not.toHaveBeenCalled();
    expect(input('endpoint-schema').getAttribute('aria-invalid')).toBe('true');
    expect(input('response-0-name').getAttribute('aria-invalid')).toBe('true');
    await type('endpoint-schema', '{"type":"object"}');
    await type('response-0-name', 'kundeId');
    await type('response-0-path', 'data.id');
    api.createEndpoint.mockRejectedValueOnce(
      new WfApiError(422, 'invalid', '', { 'responseFields.kundeId': ['Pfad fehlt.'] }),
    );
    await save();
    expect(below('response-0-name')).toContain('Pfad fehlt.');
    await save();
    expect(api.createEndpoint).toHaveBeenLastCalledWith({
      name: 'kunde',
      label: 'Kunde',
      connection: 'antrag-api',
      method: 'POST',
      path: '/kunden/{nr}',
      requestSchema: '{"type":"object"}',
      responseFields: [{ name: 'kundeId', path: 'data.id' }],
    });
    expect(events.at(-1)).toEqual({ area: 'endpoints', sourceId: 'kunde' });
    await click('.remove');
    expect(input('response-0-name')).toBeNull();
    expect(el.dirty).toBe(true);
  });

  describe('Datenmodelle', () => {
    const model = { area: 'models', 'source-id': 'antrag' };
    const usage: ModelUsage = {
      name: 'antrag',
      definitions: [
        { definitionId: 'pruefung', version: 3, step: 'laden', fields: ['status'] },
        { definitionId: 'pruefung', version: 3, step: 'pruefen', fields: ['status'] },
      ],
      triggers: ['offene'],
    };

    it('sperrt verwendete Felder und das ID-Feld mit Begründung und führt zum Trigger', async () => {
      const api = fakeApi();
      api.modelUsage.mockResolvedValue(usage);
      await mount(api, model);
      const remove = (name: string): HTMLElement => $(`[data-field="${name}"] .remove`);
      expect(remove('id').title).toBe('Das ID-Feld lässt sich nicht entfernen.');
      expect(remove('status').title).toBe('Verwendet in pruefung v3 · laden, pruefen');
      expect(text($('[data-field="status"]'))).toContain('Verwendet in pruefung v3');
      expect(remove('status').getAttribute('aria-label')).toBe('status entfernen – gesperrt');
      remove('status').click();
      await settle();
      expect($('[data-field="status"]')).not.toBeNull();
      expect(el.dirty).toBe(false);
      remove('betrag').click();
      await settle();
      expect($('[data-field="betrag"]')).toBeNull();
      expect(text($('[data-usage]'))).toContain('Verwendet in 2 Schritt(en): pruefung v3');
      expect($('[data-delete]').getAttribute('aria-disabled')).toBe('true');
      await click('[data-usage] button');
      await click('dialog [data-confirm]');
      expect(events).toEqual([{ area: 'triggers', sourceId: 'offene' }]);
      expect(input('trigger-id').value).toBe('offene');
    });

    it('«schreibbar» braucht «Ändern» oder «Anlegen»; Pfad und ID-Feld folgen dem Namen', async () => {
      const api = fakeApi();
      await mount(api, { area: 'models' });
      await click('[data-new]');
      expect(input('field-0-writable').disabled).toBe(true);
      await type('model-name', 'kurs');
      await type('model-label', 'Kurse');
      await type('model-connection', 'antrag-api');
      await type('op-update-path', '/kurse');
      await type('field-0-name', 'nr');
      expect(input('field-0-path').value).toBe('nr');
      await click('#field-add');
      await type('field-1-name', 'nr');
      await click('#subset-add');
      await type('subset-0-key', 'mandant');
      await type('subset-0-value', '7');
      await save();
      expect(api.createModel).not.toHaveBeenCalled();
      expect(below('op-update-path')).toContain('braucht den Platzhalter {id}');
      expect(below('field-1-name')).toContain('Diesen Namen gibt es schon.');
      await type('op-update-path', '/kurse/{id}');
      await type('field-1-name', 'titel');
      await type('field-1-path', 'a b');
      await save();
      expect(input('field-1-path').getAttribute('aria-invalid')).toBe('true');
      expect(input('field-1-name').getAttribute('aria-invalid')).not.toBe('true');
      await type('field-1-path', 'titel');
      await click('#field-1-writable');
      await save();
      expect(api.createModel).toHaveBeenCalledExactlyOnceWith({
        name: 'kurs',
        label: 'Kurse',
        connection: 'antrag-api',
        idField: 'nr',
        listPath: '',
        subset: { mandant: '7' },
        operations: { update: { method: 'PATCH', path: '/kurse/{id}' } },
        fields: [
          { name: 'nr', label: 'ID', type: 'text', path: 'nr', writable: false },
          { name: 'titel', label: 'titel', type: 'text', path: 'titel', writable: true },
        ],
      });
      expect(events.at(-1)).toEqual({ area: 'models', sourceId: 'kurs' });
    });

    it('ordnet Meldungen des Servers dem Feld zu, auch einem entfernten', async () => {
      const api = fakeApi();
      await mount(api, model);
      api.updateModel.mockRejectedValueOnce(
        new WfApiError(422, 'invalid', '', {
          'fields.betrag': ['Noch verwendet.'],
          'fields.weg': ['Das Feld wird noch verwendet in a v1 (s).'],
          model: ['Passt nicht.'],
        }),
      );
      await save();
      expect(below('field-2-name')).toContain('Noch verwendet.');
      expect(text($('[data-fields] > .error'))).toContain('Das Feld wird noch verwendet');
      expect(alert()).toBe('Bitte die markierten Angaben prüfen. Passt nicht.');
    });

    it('zeigt das Beispiel als Text, übernimmt einen Wert und vergisst es beim Wechsel', async () => {
      const api = fakeApi();
      await mount(api, model);
      expect($<HTMLButtonElement>('[data-sample-fetch]').disabled).toBe(true);
      await type('sample-id', 'A-1');
      // `false`: Die Eingabetaste schickt nicht zusätzlich das Formular ab.
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      expect(input('sample-id').dispatchEvent(enter)).toBe(false);
      await settle();
      expect(api.sampleModel.mock.calls[0]!.slice(0, 2)).toEqual([
        expect.objectContaining({ name: 'antrag' }),
        'A-1',
      ]);
      expect(api.updateModel).not.toHaveBeenCalled();
      expect(text($('[data-sample-result]'))).toMatch(/^200 · \d+ ms$/);
      expect(text($('[data-tree]'))).toContain('mail: "<img src=x>"');
      expect(text($('[data-tree]'))).toContain('Liste mit 2 Einträgen');
      expect($('[data-path="data.id"]').getAttribute('aria-disabled')).toBe('true');
      await click('[data-path="data.id"]');
      expect(el.dirty).toBe(false);
      await click('[data-path="data.kontakt.mail"]');
      expect(input('field-3-name').value).toBe('mail');
      expect(input('field-3-path').value).toBe('data.kontakt.mail');
      expect($('[data-path="data.kontakt.mail"]').getAttribute('aria-disabled')).toBe('true');
      expect(JSON.stringify(events)).not.toContain('img');

      // Umhängen: offene Eingaben bleiben, das Beispiel nicht.
      el.remove();
      document.body.append(el);
      await settle();
      expect(input('field-3-name').value).toBe('mail');
      expect($('[data-tree]')).toBeNull();
      expect(input('sample-id').value).toBe('');
    });

    it('bricht ein offenes Beispiel ab und verwirft eine späte Antwort', async () => {
      const api = fakeApi();
      let late!: (v: Awaited<ReturnType<WfDataSourcesApi['sampleModel']>>) => void;
      api.sampleModel.mockReturnValueOnce(new Promise((resolve) => (late = resolve)));
      await mount(api, model);
      await type('sample-id', 'A-1');
      await click('[data-sample-fetch]');
      await click('[data-sample-fetch]');
      expect(api.sampleModel).toHaveBeenCalledTimes(1);
      el.remove();
      expect(api.sampleModel.mock.calls[0]![2].aborted).toBe(true);
      document.body.append(el);
      late({ status: 200, tree: { a: 'fremd' }, paths: [] });
      await settle();
      expect(text()).not.toContain('fremd');
      api.sampleModel.mockRejectedValueOnce(new WfApiError(0, 'canceled'));
      await type('sample-id', 'A-1');
      await click('[data-sample-fetch]');
      expect(alert()).not.toBe('');
      expect($('[data-sample-fetch]').getAttribute('aria-disabled')).toBeNull();
    });
  });

  it('lässt das ID-Feld in seiner Zeile, egal in welcher Reihenfolge die Felder stehen', async () => {
    const [id, status, betrag] = ANTRAG.fields;
    const api = fakeApi();
    api.restModel.mockResolvedValue({ ...ANTRAG, fields: [betrag!, status!, id!] });
    await mount(api, { area: 'models', 'source-id': 'antrag' });
    const sent = (): unknown => api.updateModel.mock.lastCall![1].idField;
    await type('field-1-name', 'id');
    await type('field-1-name', 'id2');
    await save();
    expect(sent()).toBe('id');
    // Entfällt eine Zeile davor, rückt das ID-Feld nach; umbenennen lässt es sich weiterhin.
    await click('[data-field=betrag] .remove');
    await type('field-0-name', 'id');
    await type('field-0-name', 'id3');
    await save();
    expect(sent()).toBe('id');
    await type('field-1-name', 'nr');
    await save();
    expect(sent()).toBe('nr');
  });

  describe('Trigger', () => {
    it('legt an: suchbare Modelle, aktive Abläufe, Startkontext und Bedingungen', async () => {
      const api = fakeApi();
      await mount(api, { area: 'triggers' });
      expect(text($('ul'))).toContain('antrag → pruefung');
      await click('[data-new]');
      const values = (id: string): string[] =>
        [...$<HTMLSelectElement>(`#${id}`).options].map((o) => o.value);
      expect(values('trigger-model')).toEqual(['', 'antrag']);
      expect(values('trigger-workflow')).toEqual(['', 'pruefung']);
      expect($('#condition-add')).toBeNull();
      await type('trigger-id', 'neu');
      await type('trigger-model', 'antrag');
      await type('trigger-workflow', 'pruefung');
      expect(below('input-0')).toContain('Antrag <i> (Pflicht)');
      await click('#condition-add');
      await type('condition-0-field', 'betrag');
      await type('condition-0-operator', '>=');
      expect(input('condition-0-value').type).toBe('number');
      await type('condition-0-value', '10.5');
      await click('#condition-add');
      await type('condition-1-field', 'neu');
      await type('condition-1-value', 'true');
      await click('#condition-add');
      await type('condition-2-operator', 'empty');
      expect(input('condition-2-value')).toBeNull();
      // Ein geleertes Feld bleibt leer, statt zu 0 zu werden.
      await type('trigger-every', '');
      expect(input('trigger-every').value).toBe('');
      await save();
      expect(below('trigger-every')).toContain('Mindestens 5 Minuten.');
      expect(below('input-0')).toContain('Die Pflichtangabe braucht ein Feld.');
      await type('trigger-every', '2');
      await type('trigger-unit', 'h');
      await type('input-0', 'id');
      await save();
      expect(api.createTrigger).toHaveBeenCalledExactlyOnceWith({
        id: 'neu',
        name: 'neu',
        model: 'antrag',
        conditions: [
          { field: 'betrag', operator: '>=', value: 10.5 },
          { field: 'neu', operator: '=', value: true },
          { field: 'id', operator: 'empty', value: null },
        ],
        definitionId: 'pruefung',
        inputs: { antrag_id: 'id' },
        intervalMinutes: 120,
        lockDays: 7,
        active: false,
      });
    });

    it('zählt auf Wunsch, startet nichts und verwirft das Ergebnis bei einer Änderung', async () => {
      const api = fakeApi();
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      await click('[data-check]');
      expect(text($('[data-check-result]'))).toBe(
        '3 Datensätze treffen aktuell zu. Gestartet wird nichts.',
      );
      await type('trigger-model', '');
      expect(text($('[data-check-result]'))).toBe('');
      expect($('[data-condition]')).toBeNull();
      api.checkTrigger.mockRejectedValueOnce(new WfApiError(0, 'canceled'));
      await click('[data-check]');
      expect(alert()).not.toBe('');
      expect($('[data-check]').getAttribute('aria-disabled')).toBeNull();
    });

    it('meldet einen fehlenden Startkontext und versucht es erneut', async () => {
      const api = fakeApi();
      api.definitionVersion.mockRejectedValueOnce(new WfApiError(500, 'internal'));
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      expect(text($('[data-inputs]'))).toContain('liess sich nicht laden');
      expect(text($('[data-inputs]'))).not.toContain('keine Eingaben');
      await click('[data-inputs] button');
      expect($<HTMLSelectElement>('#input-0').value).toBe('id');
    });

    it('lässt Bedingungen ohne geladene Modelle, wie sie waren', async () => {
      const api = fakeApi();
      api.dataModels.mockRejectedValue(new WfApiError(500, 'internal'));
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      await type('trigger-name', 'Neu');
      await save();
      const { id: _, ...rest } = OFFENE;
      expect(api.updateTrigger).toHaveBeenCalledExactlyOnceWith('offene', { ...rest, name: 'Neu' });
      // Auch ein geänderter Wert bleibt eine Zahl.
      await type('condition-0-value', '2000');
      await save();
      expect(api.updateTrigger.mock.lastCall![1].conditions).toEqual([
        { field: 'betrag', operator: '>', value: 2000 },
      ]);
    });

    it('lässt Ja/Nein ohne geladene Modelle Ja/Nein', async () => {
      const api = fakeApi();
      api.dataModels.mockRejectedValue(new WfApiError(500, 'internal'));
      const conditions = [{ field: 'neu', operator: '=', value: true }];
      api.trigger.mockResolvedValue({ ...OFFENE, conditions });
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      await type('condition-0-value', 'false');
      await save();
      expect(api.updateTrigger.mock.lastCall![1].conditions).toEqual([
        { field: 'neu', operator: '=', value: false },
      ]);
    });

    it('lädt den Startkontext für eine neue Fassung des Ablaufs neu', async () => {
      const api = fakeApi();
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      await el.refresh();
      expect(api.definitionVersion).toHaveBeenCalledTimes(1);
      api.definitions.mockResolvedValue({ definitions: [{ ...WORKFLOWS[0]!, version: 4 }] });
      await el.refresh();
      await settle();
      expect(api.definitionVersion).toHaveBeenLastCalledWith('pruefung', 4, expect.anything());
    });

    it('richtet sich nach der aktiven Version, nicht nach einem neueren Entwurf', async () => {
      const api = fakeApi();
      api.definitions.mockResolvedValue({
        definitions: [
          { ...WORKFLOWS[0]!, version: 5, status: 'draft', activeVersion: 3 },
          { ...WORKFLOWS[1]!, version: 2, status: 'draft', activeVersion: null },
        ],
      });
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      await settle();
      expect(api.definitionVersion).toHaveBeenLastCalledWith('pruefung', 3, expect.anything());
      const options = [...$<HTMLSelectElement>('#trigger-workflow').options].map((o) => o.value);
      expect(options).toEqual(['', 'pruefung']);
    });

    it('sagt beim Startkontext, wenn die Listen fehlen, und zeigt ihn nach dem neuen Versuch', async () => {
      const api = fakeApi();
      api.definitions.mockRejectedValueOnce(new WfApiError(500, 'internal'));
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      expect(text($('[data-inputs]'))).toContain('liess sich nicht laden');
      expect(text($('[data-inputs]'))).not.toContain('Wird geladen');
      await el.refresh();
      await settle();
      expect($<HTMLSelectElement>('#input-0').value).toBe('id');
    });

    it('zählt bei einem Doppelklick nur einmal', async () => {
      const api = fakeApi();
      let counted!: (r: { matches: number }) => void;
      api.checkTrigger.mockReturnValueOnce(new Promise((resolve) => (counted = resolve)));
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      await click('[data-check]');
      await click('[data-check]');
      expect(api.checkTrigger).toHaveBeenCalledTimes(1);
      counted({ matches: 1 });
      await settle();
      expect(text($('[data-check-result]'))).toContain('1 ');
    });

    it('bietet den gewählten Ablauf auch inaktiv an und verwirft späte Startangaben des vorigen', async () => {
      const api = fakeApi();
      api.trigger.mockResolvedValue({ ...OFFENE, definitionId: 'alt' });
      let late!: (v: DefinitionVersion) => void;
      api.definitionVersion.mockReturnValueOnce(new Promise((resolve) => (late = resolve)));
      await mount(api, { area: 'triggers', 'source-id': 'offene' });
      const [chosen] = $<HTMLSelectElement>('#trigger-workflow').selectedOptions;
      expect(text(chosen)).toBe('Alt (alt)');
      await type('trigger-workflow', 'pruefung');
      const inputs = [{ name: 'fremd', label: 'Fremd' }];
      late({ ...VERSION, definition: { ...VERSION.definition, inputs } } as DefinitionVersion);
      await settle();
      expect($('[data-input=antrag_id]')).not.toBeNull();
      expect($('[data-input=fremd]')).toBeNull();
    });
  });

  it('ordnet späte Antworten dem offenen Eintrag zu', async () => {
    const api = fakeApi();
    let late!: (c: Connection) => void;
    await mount(api);
    api.connection.mockReturnValueOnce(new Promise((resolve) => (late = resolve)));
    await click('[data-source="antrag-api"]');
    await click('[data-source="offen"]');
    late(API);
    await settle();
    expect(input('connection-id').value).toBe('offen');

    let saved!: (c: Connection) => void;
    api.updateConnection.mockReturnValueOnce(new Promise((resolve) => (saved = resolve)));
    await type('connection-name', 'Neu');
    await save();
    el.setAttribute('area', 'endpoints');
    el.removeAttribute('source-id');
    await settle();
    // Was unterwegs ist, lässt sich nicht verwerfen: keine Rückfrage, der Wechsel wartet.
    expect($('dialog')).toBeNull();
    saved({ ...OFFEN, name: 'Neu' });
    await settle();
    expect($('form')).toBeNull();
    expect(text()).not.toContain('Gespeichert');
  });

  it('fragt vor jedem Wechsel und meldet dem Host, wenn seiner abgelehnt wird', async () => {
    const api = fakeApi();
    await mount(api, open('antrag-api'));
    await type('connection-name', 'Offen lassen');
    await click('[data-area=endpoints]');
    await click('dialog [data-cancel]');
    expect(events).toEqual([]);
    expect(el.getAttribute('source-id')).toBe('antrag-api');

    el.setAttribute('area', 'endpoints');
    el.removeAttribute('source-id');
    await settle();
    await click('dialog [data-cancel]');
    expect(events).toEqual([{ area: 'connections', sourceId: 'antrag-api' }]);
    expect(el.getAttribute('area')).toBe('connections');
    expect(input('connection-name').value).toBe('Offen lassen');

    await el.refresh();
    await settle();
    expect(input('connection-name').value).toBe('Offen lassen');
    await expect(el.save()).resolves.toBe(true);
    expect(el.dirty).toBe(false);
  });

  it('nimmt einen unbekannten Bereich als «Verbindungen»', async () => {
    await mount(fakeApi(), { area: 'quatsch' });
    expect($('[data-area=connections]').getAttribute('aria-pressed')).toBe('true');
    expect($('[data-source="antrag-api"]')).not.toBeNull();
  });

  it('zeigt nach einem Wechsel der API nichts mehr von der vorigen', async () => {
    const api = fakeApi();
    await mount(api, open('antrag-api'));
    api.capabilities.mockReturnValue(new Promise(() => undefined));
    el.apiBase = '/andere';
    await settle();
    expect(text()).not.toContain('Antrag');
    expect($('form')).toBeNull();
  });

  it('bringt jede Anfrage über fetch an ihre Adresse; Zugangsdaten nur im Körper zweier Aufrufe', async () => {
    const sent: [string, string, string][] = [];
    const doFetch = vi.fn<typeof fetch>((url, init) => {
      sent.push([init?.method ?? 'GET', String(url), String(init?.body ?? '')]);
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
    vi.stubGlobal('fetch', doFetch);
    const api = fetchApi('/api', {});
    const { signal } = new AbortController();
    const body: ConnectionInput & { id: string } = {
      id: 'a b',
      name: 'A',
      baseUrl: 'https://a',
      authType: 'bearer',
    };
    await api.connections(signal);
    await api.connection('a b', signal);
    await api.createConnection({ ...body, secret: SECRET });
    await api.updateConnection('a b', body);
    await api.replaceSecret('a b', SECRET);
    await api.deleteConnection('a b');
    await api.testConnection('a b');
    await api.connectionUsage('a b', signal);
    await api.endpoints(signal);
    await api.endpoint('k/1', signal);
    await api.createEndpoint(KONTAKT);
    await api.updateEndpoint('k/1', KONTAKT);
    await api.deleteEndpoint('k/1');
    await api.sourceAudit('connection', 'a&b', 5, signal);
    await api.restModels(signal);
    await api.restModel('m/1', signal);
    await api.createModel(ANTRAG);
    await api.updateModel('m/1', ANTRAG);
    await api.deleteModel('m/1');
    await api.modelUsage('m/1', signal);
    await api.sampleModel(ANTRAG, 'A 1', signal);
    await api.triggers(signal);
    await api.trigger('t', signal);
    await api.createTrigger(OFFENE);
    await api.updateTrigger('t', OFFENE);
    await api.deleteTrigger('t');
    await api.checkTrigger('t');
    expect(sent.map(([method, url]) => `${method} ${url}`)).toEqual([
      'GET /api/data-sources/connections',
      'GET /api/data-sources/connections/a%20b',
      'POST /api/data-sources/connections',
      'PUT /api/data-sources/connections/a%20b',
      'PUT /api/data-sources/connections/a%20b/secret',
      'DELETE /api/data-sources/connections/a%20b',
      'POST /api/data-sources/connections/a%20b/test',
      'GET /api/data-sources/connections/a%20b/usage',
      'GET /api/data-sources/endpoints',
      'GET /api/data-sources/endpoints/k%2F1',
      'POST /api/data-sources/endpoints',
      'PUT /api/data-sources/endpoints/k%2F1',
      'DELETE /api/data-sources/endpoints/k%2F1',
      'GET /api/data-sources/audit?type=connection&id=a%26b&limit=5',
      'GET /api/data-sources/models',
      'GET /api/data-sources/models/m%2F1',
      'POST /api/data-sources/models',
      'PUT /api/data-sources/models/m%2F1',
      'DELETE /api/data-sources/models/m%2F1',
      'GET /api/data-sources/models/m%2F1/usage',
      'POST /api/data-sources/models/sample',
      'GET /api/data-sources/triggers',
      'GET /api/data-sources/triggers/t',
      'POST /api/data-sources/triggers',
      'PUT /api/data-sources/triggers/t',
      'DELETE /api/data-sources/triggers/t',
      'POST /api/data-sources/triggers/t/check-now',
    ]);
    expect(sent.filter(([, , b]) => b.includes(SECRET)).map(([, url]) => url)).toEqual([
      '/api/data-sources/connections',
      '/api/data-sources/connections/a%20b/secret',
    ]);
  });

  it('schickt offene Änderungen und Zugangsdaten nie an eine andere API', async () => {
    const api = fakeApi();
    const other = fakeApi();
    await mount(api);
    await click('[data-new]');
    await type('connection-id', 'neu');
    await type('connection-name', 'Neu');
    await type('connection-url', 'https://neu.example.org');
    await type('connection-auth', 'bearer');
    await type('connection-secret', 'ganz-geheim');
    el.config = { api: other };
    await settle();
    expect(text($('[data-discarded]'))).toContain('verworfen');
    expect($('form')).toBeNull();
    expect(visible()).not.toContain('ganz-geheim');
    expect(await el.save()).toBe(false);

    await click('[data-source="antrag-api"]');
    await click('[data-replace]');
    await type('connection-secret', 'ganz-geheim');
    el.config = { api };
    await settle();
    expect($('#connection-secret')).toBeNull();
    expect(visible()).not.toContain('ganz-geheim');
    for (const { createConnection, updateConnection, replaceSecret } of [api, other]) {
      expect(createConnection).not.toHaveBeenCalled();
      expect(updateConnection).not.toHaveBeenCalled();
      expect(replaceSecret).not.toHaveBeenCalled();
    }
  });

  it('speichert nie doppelt und wartet mit einem Wechsel auf das Ersetzen', async () => {
    const api = fakeApi();
    await mount(api, open('antrag-api'));
    let saved!: (c: Connection) => void;
    api.updateConnection.mockReturnValueOnce(new Promise((resolve) => (saved = resolve)));
    await type('connection-name', 'Neu');
    await save();
    await save();
    expect(api.updateConnection).toHaveBeenCalledTimes(1);
    saved({ ...API, name: 'Neu' });
    await settle();
    expect(el.dirty).toBe(false);

    let replaced!: (r: { secretStored: boolean }) => void;
    api.replaceSecret.mockReturnValueOnce(
      new Promise((resolve) => (replaced = resolve as typeof replaced)),
    );
    await click('[data-replace]');
    await type('connection-secret', 'ganz-geheim');
    await click('[data-replace-apply]');
    await click('[data-source="offen"]');
    expect($('dialog')).toBeNull();
    replaced({ secretStored: true });
    await settle();
    expect(input('connection-id').value).toBe('offen');
    expect($('dialog')).toBeNull();
  });

  it('öffnet nach «Verwerfen», was der Host inzwischen gewählt hat', async () => {
    await mount(fakeApi(), open('antrag-api'));
    await type('connection-name', 'Anders');
    el.sourceId = null;
    await settle();
    el.sourceId = 'offen';
    await settle();
    await click('dialog [data-confirm]');
    expect(input('connection-id').value).toBe('offen');
  });

  it('schliesst eine offene Rückfrage zum Löschen, wenn die API wechselt', async () => {
    const api = fakeApi();
    await mount(api, open('offen'));
    $<HTMLButtonElement>('[data-delete]').click();
    await settle();
    expect($('dialog')).not.toBeNull();
    el.config = { api: fakeApi() };
    await settle();
    expect($('dialog')).toBeNull();
    expect(api.deleteConnection).not.toHaveBeenCalled();
  });

  it('zeigt späte Listen und Meldungen nicht beim inzwischen offenen Bereich', async () => {
    const api = fakeApi();
    await mount(api, open('offen'));
    let fail!: (e: unknown) => void;
    api.deleteConnection.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    await click('[data-delete]');
    await click('dialog [data-confirm]');
    let late!: () => void;
    const lists = api.connections.getMockImplementation()!;
    api.connections.mockImplementationOnce(
      (...args) => new Promise((resolve) => (late = () => resolve(lists(...args)))),
    );
    void el.refresh();
    await settle();
    await click('[data-area=triggers]');
    late();
    fail(new WfApiError(403, 'forbidden'));
    await settle();
    expect($('[role=alert]')).toBeNull();
    expect($('[data-source="offene"]')).not.toBeNull();
    expect($('[data-source="antrag-api"]')).toBeNull();
  });

  it('räumt die Fehler der Zeilen weg, wenn eine Zeile entfällt', async () => {
    await mount(fakeApi(), { area: 'endpoints' });
    await click('[data-new]');
    await click('#response-add');
    await click('#response-add');
    await type('response-0-name', 'falscher name');
    await type('response-1-name', 'gut');
    await type('response-1-path', 'data.gut');
    await save();
    expect(input('response-0-name').getAttribute('aria-invalid')).toBe('true');
    await click('[data-row="0"] .remove');
    expect(input('response-0-name').value).toBe('gut');
    expect(input('response-0-name').getAttribute('aria-invalid')).not.toBe('true');

    await click('[data-area=models]');
    await click('dialog [data-confirm]');
    await click('[data-new]');
    await click('#field-add');
    await type('field-0-name', 'falscher name');
    await type('field-1-name', 'gut');
    await save();
    expect(input('field-0-name').getAttribute('aria-invalid')).toBe('true');
    await click('[data-fields] .row .remove');
    expect(input('field-0-name').value).toBe('gut');
    expect(input('field-0-name').getAttribute('aria-invalid')).not.toBe('true');
  });

  it('folgt dem Host, der während des Speicherns eines neuen Eintrags wechselt', async () => {
    const api = fakeApi();
    await mount(api);
    await click('[data-new]');
    await type('connection-id', 'neu');
    await type('connection-name', 'Neu');
    await type('connection-url', 'https://neu.example.org');
    let saved!: (c: Connection) => void;
    api.createConnection.mockReturnValueOnce(new Promise((resolve) => (saved = resolve)));
    await save();
    events.length = 0;
    el.sourceId = 'antrag-api';
    await settle();
    saved({ ...OFFEN, id: 'neu' });
    await settle();
    expect(el.sourceId).toBe('antrag-api');
    expect(input('connection-id').value).toBe('antrag-api');
    expect(events).toEqual([]);
  });

  it('Zugangsdaten: nach «Übernehmen» leer, einmal gesendet, Passwort verdeckt', async () => {
    const api = fakeApi();
    await mount(api, open('antrag-api'));
    let replaced!: (r: { secretStored: boolean }) => void;
    api.replaceSecret.mockReturnValueOnce(
      new Promise((resolve) => (replaced = resolve as typeof replaced)),
    );
    await click('[data-replace]');
    await type('connection-secret', SECRET);
    await click('[data-replace-apply]');
    await click('[data-replace-apply]');
    expect(api.replaceSecret).toHaveBeenCalledTimes(1);
    replaced({ secretStored: true });
    await settle();
    await click('[data-replace]');
    expect(input('connection-secret').value).toBe('');

    // Auch wenn nur Zugangsdaten offen waren, sagt das Element, dass sie weg sind.
    await type('connection-secret', SECRET);
    el.config = { api: fakeApi() };
    await settle();
    expect(text($('[data-discarded]'))).toContain('verworfen');
    expect(visible()).not.toContain(SECRET);

    await click('[data-new]');
    await type('connection-auth', 'basic');
    expect(input('connection-password').type).toBe('password');
    expect(input('connection-password').autocomplete).toBe('new-password');
  });

  it('schliesst die Rückfrage, wenn der Host zum offenen Eintrag zurückkehrt', async () => {
    await mount(fakeApi(), open('offen'));
    await type('connection-name', 'Geändert');
    el.sourceId = 'antrag-api';
    await settle();
    expect($('dialog')).not.toBeNull();
    el.sourceId = 'offen';
    await settle();
    expect($('dialog')).toBeNull();
    expect(input('connection-name').value).toBe('Geändert');
    // Die Rückfrage nach einem Klick im Element bleibt stehen.
    await click('[data-source="antrag-api"]');
    await el.refresh();
    await settle();
    expect($('dialog')).not.toBeNull();
  });
});
