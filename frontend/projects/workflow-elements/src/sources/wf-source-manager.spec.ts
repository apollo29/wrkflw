import '../admin/index';
import type {
  AuditEntry,
  Connection,
  ConnectionInput,
  RestEndpoint,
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
  return {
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
    await click('[data-usage] button');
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
});
