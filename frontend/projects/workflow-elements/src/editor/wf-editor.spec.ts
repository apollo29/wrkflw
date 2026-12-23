import './index';
import type { DefinitionStatus, JsonObject } from '../../../workflow-client/src/lib/api/models';
import { WfApiError, type WfElementsApi } from '../api';
import type { WfElementsConfig } from '../config';
import type { WfDefinitionEventDetail, WfEditor } from './wf-editor';

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  if (this.open) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  }
};

/** Jede Schritt-Art, dazu auf jeder Ebene etwas, das der Editor nicht kennt. */
const ALLES: JsonObject = {
  id: 'alles',
  name: 'Alles <b>drin</b>',
  startStep: 'formular',
  'x-host': { farbe: 'blau' },
  inputs: [{ name: 'antrag_id', label: 'Antrag', required: true, beispiel: '7', 'x-art': 'zahl' }],
  steps: {
    formular: {
      type: 'interactive',
      'x-notiz': [1, null],
      ui: {
        title: 'Formular',
        description: 'Text',
        layout: { spalten: 2 },
        fields: [
          { name: 'iban', label: 'IBAN', type: 'text', sensitive: true, required: true },
          { name: 'art', label: 'Art', type: 'select', options: ['Neu', 'Alt'] },
          { name: 'stand', label: 'Stand', type: 'display', options: [{ value: 'a', label: 'A' }] },
          { name: 'beleg', label: 'Beleg', type: 'file', handler: 'weg' },
        ],
      },
      transitions: [
        {
          to: 'check',
          event: 'ja',
          when: "context['x'] == 'y'",
          label: 'Ja',
          skipRequired: true,
          'x-stil': 'primaer',
        },
        { to: 'warten', event: 'nein', when: "len(context['x']) > 2" },
      ],
    },
    check: {
      type: 'automatic',
      action: 'check_data',
      config: { entity: 'alt', id: 7, field: 'status', as: 'c', fields: ['weg'], 'x-c': true },
      transitions: [{ to: 'schreiben' }],
    },
    schreiben: {
      type: 'automatic',
      action: 'write_data',
      config: {
        entity: 'antraege',
        id: '{{antrag_id}}',
        values: {
          status: { wert: 'ok', wenn: "context['x'] == 1", 'x-w': 1 },
          weg: 5,
        },
      },
      transitions: [{ to: 'aufruf' }],
    },
    aufruf: {
      type: 'automatic',
      action: 'api_call',
      config: {
        endpoint: 'post',
        params: { id: 5, alt: 'x' },
        query: { q: 1 },
        payload: { betrag: { $literal: 5 }, liste: { items: [{ name: '{{iban}}' }] }, fremd: 'x' },
      },
      transitions: [{ to: 'kind' }],
    },
    kind: {
      type: 'automatic',
      action: 'start_workflow',
      config: { workflowId: 'gibt-es-nicht', inputs: { x: '{{iban}}' }, waitForCompletion: true },
      transitions: [{ to: 'mail' }],
    },
    mail: {
      type: 'automatic',
      action: 'send_email',
      config: { to: 'a@example.org', subject: 'S', body: '<p>Hallo</p>', unbekannt: 3 },
      transitions: [{ to: 'warten' }],
    },
    warten: { type: 'timer', until: "context['termin']", transitions: [{ to: 'freigabe' }] },
    freigabe: {
      type: 'approval',
      role: 'leitung',
      dueDays: 3,
      ui: { title: 'Bitte prüfen', symbol: 'haken' },
      transitions: [{ to: 'code' }],
    },
    code: {
      type: 'interactive',
      action: 'otp_request',
      config: { entity: 'antraege', field: 'nummer', emailField: 'email', validMinutes: 10 },
      ui: {
        title: 'Code',
        description: '',
        fields: [{ name: 'otpIdentifier', label: 'Nummer', type: 'text', required: true }],
      },
      transitions: [{ to: 'pruefen', event: 'submit' }],
    },
    pruefen: {
      type: 'interactive',
      action: 'otp_verify',
      config: { as: 'b', fields: ['status'], maxAttempts: 3 },
      ui: {
        title: 'Prüfen',
        description: '',
        fields: [{ name: 'code', label: 'Code', type: 'text', required: true }],
      },
      transitions: [],
    },
  },
};

function fakeApi() {
  let version = 3;
  const definition: JsonObject = structuredClone(ALLES) as JsonObject;
  const loaded = (v: number) => ({
    id: 'alles',
    version: v,
    status: 'active' as DefinitionStatus,
    readOnly: v < 3,
    updatedAt: '',
    definition,
  });
  return {
    definition: vi.fn((id: string) =>
      id === 'alles'
        ? Promise.resolve(loaded(3))
        : Promise.reject(new WfApiError(404, 'not_found', 'Fehlt.')),
    ),
    definitionVersion: vi.fn((_: string, v: number) => Promise.resolve(loaded(v))),
    saveDefinition: vi.fn<WfElementsApi['saveDefinition']>((id, { status }) =>
      Promise.resolve({ id, version: ++version, status, validation: [] } as never),
    ),
    validateDefinition: vi.fn(() => Promise.resolve({ valid: true, errors: [] })),
    definitions: vi.fn(() =>
      Promise.resolve({
        definitions: [
          {
            id: 'ziel',
            name: 'Ziel',
            structure: {
              inputs: [
                { name: 'antrag_id', label: 'Antrag', required: true },
                { name: 'grund', label: 'Grund', required: true },
              ],
            },
          },
        ],
      }),
    ),
    actions: vi.fn(() =>
      Promise.resolve({
        actions: [
          {
            key: 'send_email',
            label: 'E-Mail senden',
            fields: [
              { name: 'to', label: 'An', type: 'text' },
              { name: 'templateId', label: 'Vorlage', type: 'template-ref' },
              { name: 'subject', label: 'Betreff', type: 'text' },
              { name: 'body', label: 'Inhalt', type: 'html' },
            ],
          },
          ...['check_data', 'write_data', 'api_call', 'start_workflow'].map((key) => ({
            key,
            label: key,
            fields: [],
          })),
          ...['otp_request', 'otp_verify'].map((key) => ({ key, label: key, fields: [] })),
        ],
      }),
    ),
    dataModels: vi.fn(() =>
      Promise.resolve({
        models: [
          {
            name: 'antraege',
            label: 'Anträge',
            fields: ['status', 'nummer', 'email'].map((name) => ({
              name,
              label: name.toUpperCase(),
              type: 'text',
              writable: true,
            })),
          },
        ],
      }),
    ),
    uploadHandlers: vi.fn(() => Promise.resolve({ handlers: [{ key: 'pdf', label: 'PDF' }] })),
    templates: vi.fn((type: string) =>
      Promise.resolve({ templates: [{ id: `v-${type}`, name: type, type }] }),
    ),
    apiEndpoints: vi.fn(() =>
      Promise.resolve({
        endpoints: [
          {
            name: 'post',
            label: 'Senden',
            method: 'POST',
            path: '/a/{id}',
            connectionName: 'crm',
            pathParams: ['id'],
            responseFields: [],
            requestSchema: JSON.stringify({
              type: 'object',
              required: ['betrag'],
              properties: {
                betrag: { type: 'number' },
                liste: {
                  type: 'array',
                  items: { type: 'object', properties: { name: { type: 'string' } } },
                },
              },
            }),
          },
        ],
      }),
    ),
  };
}

const settle = (ms = 5): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(() => document.body.replaceChildren());

describe('<wf-editor>', () => {
  let el: WfEditor;
  let api: ReturnType<typeof fakeApi>;
  let events: WfDefinitionEventDetail[];

  const $ = <T extends Element = HTMLElement>(selector: string): T => {
    const found = el.renderRoot.querySelector<T>(selector);
    if (found === null) {
      throw new Error(`Fehlt: ${selector}`);
    }
    return found;
  };
  const has = (selector: string): boolean => el.renderRoot.querySelector(selector) !== null;
  const text = (): string =>
    [...el.renderRoot.children]
      .filter((e) => e.localName !== 'style')
      .map((e) => e.textContent)
      .join(' ')
      .replace(/\s+/g, ' ');
  const set = async (id: string, value: string): Promise<void> => {
    const input = $<HTMLInputElement>(`[id="${id}"]`);
    input.value = value;
    input.dispatchEvent(new Event(input.localName === 'select' ? 'change' : 'input'));
    await el.updateComplete;
  };
  const click = async (selector: string): Promise<void> => {
    $(selector).click();
    await settle();
  };
  const open = (step: string): Promise<void> => click(`[data-step="${step}"] .open`);
  const saved = (): JsonObject => api.saveDefinition.mock.lastCall![1].definition;
  const savedStep = async (name: string): Promise<Record<string, unknown>> => {
    await set('definition-status', 'draft');
    expect(await el.save()).toBe(true);
    return (saved()['steps'] as Record<string, Record<string, unknown>>)[name]!;
  };

  async function mount(attributes: Record<string, string> = { 'definition-id': 'alles' }) {
    el = document.createElement('wf-editor');
    el.config = { api: api as unknown as WfElementsApi } satisfies WfElementsConfig;
    Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
    document.body.append(el);
    await settle();
  }

  beforeEach(() => {
    localStorage.clear();
    api = fakeApi();
    events = [];
  });

  document.body.addEventListener('wf-definition-saved', (e) =>
    events.push((e as CustomEvent<WfDefinitionEventDetail>).detail),
  );

  it('verliert nichts: jeden Schritt ansehen und ein Feld ändern, der Rest bleibt', async () => {
    await mount({ 'definition-id': 'alles', 'overview-url': '/alle' });
    expect(text()).toContain('Alles <b>drin</b>');
    for (const step of Object.keys(ALLES['steps'] as object)) {
      await open(step);
      expect($('#step-name')).toHaveProperty('value', step);
      // Ein fehlender Text erschiene als sein Schlüssel.
      expect(text()).not.toMatch(
        /\b(editor|nav|action|state|step|status|validation|runner)\.[a-z]/i,
      );
    }
    expect(el.dirty).toBe(false);

    await set('definition-name', 'Neu');
    await set('definition-status', 'draft');
    expect(await el.save()).toBe(true);
    expect(saved()).toEqual({ ...ALLES, name: 'Neu' });
    expect(el.dirty).toBe(false);
    expect(events).toEqual([
      { definitionId: 'alles', version: 4, status: 'draft', created: false },
    ]);
  });

  it('nennt neben dem Entwurf die aktive Version, auch nach dem Speichern', async () => {
    const state = (): string => $('[data-state]').textContent.replace(/\s+/g, ' ').trim();
    await mount();
    expect(state()).toBe('Aktiv Neue Durchläufe nutzen diese Version.');

    api.saveDefinition.mockImplementation((id, { status }) =>
      Promise.resolve({
        id,
        version: 4,
        status,
        activeVersion: status === 'draft' ? 3 : null,
        validation: [],
      } as never),
    );
    await set('definition-status', 'draft');
    expect($('#definition-status-hint').textContent).toContain('bleibt daneben in Betrieb');
    expect(state()).toContain('Neue Durchläufe nutzen diese Version.');
    await el.save();
    await settle();
    expect(state()).toBe('Entwurf Aktiv ist v3: Damit starten neue Durchläufe.');
    await set('definition-status', 'inactive');
    expect($('#definition-status-hint').textContent).toContain(
      'auch die aktive v3. Gespeichert wird der Inhalt dieses Entwurfs',
    );
    await el.save();
    await settle();
    expect($('#definition-status-hint').textContent).toContain('früheren aktiven Versionen');
    expect(state()).toContain('Inaktiv Keine Version ist aktiv');
  });

  describe('Entwurf verwerfen', () => {
    const draft = (more: object = {}) => ({
      id: 'alles',
      version: 4,
      status: 'draft' as DefinitionStatus,
      readOnly: false,
      updatedAt: '',
      revision: 'r4',
      activeVersion: 3,
      discardable: true,
      definition: ALLES,
      ...more,
    });
    const discardDraft = vi.fn();
    const button = () => (el.renderRoot as ShadowRoot).querySelector('[data-discard]');
    let discarded: unknown[];

    const open = async (more: object = {}, offered = true): Promise<void> => {
      discarded = [];
      discardDraft
        .mockReset()
        .mockResolvedValue(
          draft({ version: 3, status: 'active', revision: 'r3', discardable: false }),
        );
      Object.assign(api, { discardDraft: offered ? discardDraft : undefined });
      api.definition.mockImplementation(() => Promise.resolve(draft(more)) as never);
      await mount();
      el.addEventListener('wf-definition-discarded', (e) =>
        discarded.push((e as CustomEvent<unknown>).detail),
      );
    };

    it('fragt nach, öffnet die Version darunter und meldet es', async () => {
      await open();
      await set('definition-name', 'Vertan');
      await click('[data-discard]');
      expect($('dialog').textContent).toContain('Entwurf v4 verwerfen?');
      expect($('dialog').textContent).toContain('starten weiterhin mit v3');
      await click('dialog [data-cancel]');
      expect(discardDraft).not.toHaveBeenCalled();
      expect(el.dirty).toBe(true);

      await click('[data-discard]');
      await click('dialog [data-confirm]');
      await settle();
      expect(discardDraft).toHaveBeenCalledExactlyOnceWith('alles', 'r4');
      expect(el.dirty).toBe(false);
      expect($('#definition-name')).toHaveProperty('value', ALLES['name']);
      expect($('h2').textContent).toContain('v3');
      expect($('.message [role=status]').textContent).toContain(
        'Entwurf v4 verworfen. Offen ist jetzt v3.',
      );
      expect((el.renderRoot as ShadowRoot).activeElement?.id).toBe('title');
      expect(button()).toBeNull();
      expect(discarded).toEqual([{ definitionId: 'alles', version: 3, status: 'active' }]);
    });

    it('sagt, wenn der Workflow ausgeschaltet bleibt', async () => {
      await open({ activeVersion: null });
      await click('[data-discard]');
      expect($('dialog').textContent).toContain('bleibt ausgeschaltet');
    });

    it('verwirft nichts, wenn jemand anders gespeichert hat', async () => {
      await open();
      discardDraft.mockRejectedValueOnce(new WfApiError(409, 'stale'));
      await click('[data-discard]');
      await click('dialog [data-confirm]');
      await settle();
      expect($('[role=alert]').textContent).toContain('Nicht verworfen: Jemand hat');
      expect($('h2').textContent).toContain('v4');
      expect(discarded).toEqual([]);
    });

    it('sagt nach einer verlorenen Antwort, dass der Entwurf schon weg ist', async () => {
      await open();
      discardDraft.mockRejectedValueOnce(new WfApiError(409, 'stale'));
      api.definition.mockResolvedValueOnce(
        draft({ version: 3, status: 'active', discardable: false }) as never,
      );
      await click('[data-discard]');
      await click('dialog [data-confirm]');
      await settle();
      expect($('.message [role=status]').textContent).toContain(
        'Entwurf v4 ist schon verworfen. Offen ist jetzt v3.',
      );
      expect($('h2').textContent).toContain('v3');
      expect(discarded).toEqual([{ definitionId: 'alles', version: 3, status: 'active' }]);
    });

    it('steht nur da, wo Engine und Anbindung es können', async () => {
      await open({ discardable: false });
      expect(button()).toBeNull();
      await open({ discardable: undefined });
      expect(button()).toBeNull();
      await open({}, false);
      expect(button()).toBeNull();
    });

    it('erscheint nach dem Speichern eines Entwurfs', async () => {
      await open({ version: 3, status: 'active', discardable: false });
      api.saveDefinition.mockResolvedValueOnce({
        id: 'alles',
        version: 4,
        status: 'draft',
        revision: 'neu',
        activeVersion: 3,
        discardable: true,
        validation: [],
      } as never);
      await set('definition-status', 'draft');
      await el.save();
      await settle();
      await click('[data-discard]');
      await click('dialog [data-confirm]');
      expect(discardDraft).toHaveBeenCalledWith('alles', 'neu');
    });
  });

  describe('Workflow löschen', () => {
    const off = (more: object = {}) => ({
      id: 'alles',
      version: 4,
      status: 'inactive',
      readOnly: false,
      updatedAt: '2026-01-02T08:00:00+00:00',
      revision: 'r4',
      activeVersion: null,
      deletable: true,
      totalInstances: 1,
      definition: ALLES,
      ...more,
    });
    const deleteDefinition = vi.fn();
    const button = () => (el.renderRoot as ShadowRoot).querySelector('[data-delete]');
    let deleted: unknown[];

    const open = async (more: object = {}, offered = true): Promise<void> => {
      deleted = [];
      deleteDefinition.mockReset().mockResolvedValue(undefined);
      Object.assign(api, { deleteDefinition: offered ? deleteDefinition : undefined });
      api.definition.mockImplementation(() => Promise.resolve(off(more)) as never);
      await mount();
      el.addEventListener('wf-definition-deleted', (e) =>
        deleted.push((e as CustomEvent<unknown>).detail),
      );
    };

    it('fragt nach, löscht und lässt nur den Weg zur Übersicht', async () => {
      await open();
      el.overviewUrl = '/workflows';
      await click('[data-delete]');
      expect($('dialog').textContent).toContain('Sein Durchlauf bleibt samt Verlauf');
      await click('dialog [data-cancel]');
      expect(deleteDefinition).not.toHaveBeenCalled();

      await set('definition-name', 'Vertan');
      await click('[data-delete]');
      expect($('dialog').textContent).toContain('«Alles <b>drin</b>» löschen?');
      await click('dialog [data-confirm]');
      await settle();
      expect(deleteDefinition).toHaveBeenCalledExactlyOnceWith('alles', 'r4');
      expect(el.dirty).toBe(false);
      expect($('h2').textContent).toContain('«Alles <b>drin</b>» gelöscht.');
      expect((el.renderRoot as ShadowRoot).activeElement?.id).toBe('title');
      expect($('a[href="/workflows"]')).not.toBeNull();
      expect((el.renderRoot as ShadowRoot).querySelector('[data-save]')).toBeNull();
      expect(deleted).toEqual([{ definitionId: 'alles', name: 'Alles <b>drin</b>' }]);
    });

    it('behält alles, wenn es nicht geht', async () => {
      await open();
      deleteDefinition.mockRejectedValueOnce(new WfApiError(409, 'stale'));
      await click('[data-delete]');
      await click('dialog [data-confirm]');
      await settle();
      expect($('[role=alert]').textContent).toContain('Nicht gelöscht: Jemand hat');
      expect(button()).not.toBeNull();
      expect(deleted).toEqual([]);
    });

    it('gilt nach einer verlorenen Antwort als gelöscht', async () => {
      await open();
      deleteDefinition.mockRejectedValueOnce(new WfApiError(404, 'not_found'));
      await click('[data-delete]');
      await click('dialog [data-confirm]');
      await settle();
      expect(deleted).toEqual([{ definitionId: 'alles', name: 'Alles <b>drin</b>' }]);
    });

    it('steht nur da, wo Engine, Anbindung und Host es wollen', async () => {
      await open({ deletable: false });
      expect(button()).toBeNull();
      await open({ readOnly: true });
      expect(button()).toBeNull();
      await open({}, false);
      expect(button()).toBeNull();
      await open();
      expect(button()).not.toBeNull();
      el.hideDelete = true;
      await el.updateComplete;
      expect(button()).toBeNull();
    });
  });

  describe('was die Host-App vorgibt (#109)', () => {
    const cards = (): string[] =>
      [...el.renderRoot.querySelectorAll<HTMLElement>('.add-step')].map((c) => c.dataset['kind']!);
    const options = (id: string): string[] =>
      [...$<HTMLSelectElement>(id).options].map((o) => o.value);
    const actions = (...keys: string[]): void => {
      api.actions.mockResolvedValue({
        actions: keys.map((key) => ({ key, label: key, fields: [] })),
      });
    };

    it('bietet nur an, wofür es eine Aktion gibt; Vorhandenes bleibt lesbar', async () => {
      actions('send_email', 'start_workflow', 'otp_request');
      await mount({ 'definition-id': 'alles' });
      expect(cards()).toEqual(['automatic', 'interactive', 'timer', 'workflow', 'approval']);
      await click('[data-step="aufruf"] .open');
      expect($<HTMLSelectElement>('#step-kind').value).toBe('api-call');
      expect(options('#step-kind')).toEqual([
        'automatic',
        'interactive',
        'timer',
        'workflow',
        'api-call',
      ]);
      expect($('.detail .issues').textContent).toContain('Diese Aktion ist nicht verfügbar.');
    });

    it('zeigt alle Karten, solange die Liste der Aktionen fehlt', async () => {
      api.actions.mockRejectedValue(new WfApiError(500, 'internal_error'));
      await mount({ 'definition-id': 'alles' });
      expect(cards()).toHaveLength(9);
    });

    it('bietet Abgeschaltetes auch dann nicht an, wenn eine andere Liste fehlt', async () => {
      actions('send_email');
      api.uploadHandlers.mockRejectedValue(new WfApiError(403, 'forbidden'));
      await mount({ 'definition-id': 'alles' });
      expect(text()).toContain('Einige Auswahllisten liessen sich nicht laden.');
      expect(cards()).toEqual(['automatic', 'interactive', 'timer', 'approval']);
      await click('[data-step="aufruf"] .open');
      expect($('.detail .issues').textContent).toContain('Diese Aktion ist nicht verfügbar.');
      expect($('.detail .issues').textContent).not.toContain('Endpunkt');
    });

    it('zeigt während des Ladens nur Karten, die sicher bleiben', async () => {
      let answer = (_: { actions: never[] }): void => undefined;
      api.actions.mockReturnValue(new Promise((resolve) => (answer = resolve)));
      await mount({ 'definition-id': 'alles' });
      const safe = ['automatic', 'interactive', 'timer', 'approval'];
      expect(cards()).toEqual(safe);
      await click('[data-step="aufruf"] .open');
      expect(text()).not.toContain('Diese Aktion ist nicht verfügbar.');
      answer({ actions: [] });
      await settle();
      expect(cards()).toEqual(safe);
      expect(text()).toContain('Diese Aktion ist nicht verfügbar.');
    });

    it('wartet dafür nicht auf langsame andere Listen', async () => {
      actions('send_email');
      let answer = (_: { handlers: never[] }): void => undefined;
      api.uploadHandlers.mockReturnValue(new Promise((resolve) => (answer = resolve)));
      await mount({ 'definition-id': 'alles' });
      expect(cards()).toEqual(['automatic', 'interactive', 'timer', 'approval']);
      answer({ handlers: [] });
      await settle();
      expect(text()).not.toContain('Einige Auswahllisten');
      expect(cards()).toHaveLength(4);
    });

    it('macht aus einer Einstellung mit Optionen eine Auswahl', async () => {
      api.actions.mockResolvedValue({
        actions: [
          {
            key: 'send_email',
            label: 'Mail',
            fields: [
              {
                name: 'unbekannt',
                label: 'Liste',
                type: 'select',
                options: [{ value: 'a', label: 'Liste A' }],
              },
            ],
          },
        ],
      } as never);
      await mount({ 'definition-id': 'alles' });
      await click('[data-step="mail"] .open');
      const select = $<HTMLSelectElement>('#config-unbekannt');
      expect(select.value).toBe('3');
      expect(options('#config-unbekannt')).toEqual(['', 'a', '3']);
      expect(select.getAttribute('aria-invalid')).toBe('true');
      expect($('.detail .issues').textContent).toContain('nicht mehr gibt');
      select.value = 'a';
      select.dispatchEvent(new Event('change'));
      await el.updateComplete;
      expect($('#config-unbekannt').getAttribute('aria-invalid')).toBeNull();
      expect(options('#config-unbekannt')).toEqual(['', 'a']);
    });

    describe('Rollen', () => {
      const roles = vi.fn();
      beforeEach(() => {
        Object.assign(api, {
          capabilities: vi.fn(() => Promise.resolve({ dataSources: false, roles: true })),
          roles,
        });
        roles.mockResolvedValue({ roles: [{ key: 'finanzen', label: 'Finanzen' }] });
      });

      it('stehen zur Auswahl; eine unbekannte bleibt sichtbar und wird gemeldet', async () => {
        await mount({ 'definition-id': 'alles' });
        await click('[data-step="freigabe"] .open');
        expect($('#role').localName).toBe('select');
        expect($<HTMLSelectElement>('#role').value).toBe('leitung');
        expect(options('#role')).toEqual(['', 'finanzen', 'leitung']);
        expect($('.detail .issues').textContent).toContain('Diese Rolle kennt die Anwendung nicht');
      });

      it('ohne Liste bleibt es ein Textfeld', async () => {
        Object.assign(api, { capabilities: () => Promise.resolve({ dataSources: false }) });
        await mount({ 'definition-id': 'alles' });
        await click('[data-step="freigabe"] .open');
        expect($('#role').localName).toBe('input');
      });

      it('ein Fehler beim Laden ist zu sehen, und nichts gilt als unbekannt', async () => {
        roles.mockRejectedValue(new WfApiError(500, 'internal_error'));
        await mount({ 'definition-id': 'alles' });
        expect(has('.banner')).toBe(true);
        await click('[data-step="freigabe"] .open');
        expect($('#role').localName).toBe('input');
      });
    });

    it('speichert nur Entwürfe, wenn Server oder Seite es so wollen', async () => {
      Object.assign(api, {
        capabilities: () => Promise.resolve({ dataSources: false, draftsOnly: true }),
      });
      await mount({ 'definition-id': 'alles' });
      expect(has('#definition-status')).toBe(false);
      expect(el.dirty).toBe(false);
      expect(text()).toContain('Speichern legt einen Entwurf ab');
      await set('definition-name', 'Neu');
      await el.save();
      expect(api.saveDefinition.mock.lastCall?.[1].status).toBe('draft');
      expect(el.dirty).toBe(false);

      Object.assign(api, { capabilities: undefined });
      await mount({ 'definition-id': 'alles', 'drafts-only': '' });
      expect(has('#definition-status')).toBe(false);
      await mount({ 'definition-id': 'alles' });
      expect(has('#definition-status')).toBe(true);
    });

    it('speichert einen Entwurf auch mit offenen Hinweisen', async () => {
      actions('send_email');
      await mount({ 'definition-id': 'alles', 'drafts-only': '' });
      expect(text()).not.toContain('Mit Status «Aktiv»');
      expect(await el.save()).toBe(true);
    });

    it('zeigt auch die neueste Version schreibgeschützt', async () => {
      await mount({ 'definition-id': 'alles', readonly: '' });
      expect(text()).toContain('Schreibgeschützt. Neue Durchläufe nutzen diese Version.');
      for (const gone of ['[data-save]', '#definition-status', '#definition-name', '.add-step']) {
        expect(has(gone)).toBe(false);
      }
      expect($<HTMLInputElement>('#step-name').readOnly).toBe(true);
      expect(await el.save()).toBe(false);
      expect(api.validateDefinition).not.toHaveBeenCalled();

      el.readOnly = false;
      await el.updateComplete;
      expect(has('[data-save]')).toBe(true);
    });

    it('verliert nichts, wenn der Schutz mitten im Bearbeiten kommt', async () => {
      await mount({ 'definition-id': 'alles' });
      await set('definition-name', 'Geändert');
      el.readOnly = true;
      await el.updateComplete;
      expect(has('[data-save]')).toBe(false);
      expect(el.dirty).toBe(true);
      el.readOnly = false;
      await el.updateComplete;
      expect($<HTMLInputElement>('#definition-name').value).toBe('Geändert');
    });
  });

  it('nennt in einer schreibgeschützten Fassung, ob sie die aktive ist', async () => {
    api.definitionVersion.mockImplementation((_, version) =>
      Promise.resolve({
        id: 'alles',
        version,
        status: 'active' as DefinitionStatus,
        readOnly: true,
        updatedAt: '',
        activeVersion: 2,
        definition: ALLES,
      }),
    );
    await mount({ 'definition-id': 'alles', version: '2' });
    expect(text()).toContain('Aktive Version – schreibgeschützt.');
    el.version = '1';
    await settle();
    expect(text()).toContain('Ältere Version – schreibgeschützt. Aktiv ist v2');
  });

  it('zeigt auch Werte, die keine Liste (mehr) kennt', async () => {
    await mount();
    expect($('#field-1-type')).toHaveProperty('value', 'select');
    expect($('#field-3-handler')).toHaveProperty('value', 'weg');
    await open('check');
    expect($('#entity')).toHaveProperty('value', 'alt');
    expect($('#field')).toHaveProperty('value', 'status');
    expect($('#fields-weg')).toHaveProperty('checked', true);
    await open('kind');
    expect($('#workflowId')).toHaveProperty('value', 'gibt-es-nicht');
  });

  it('Datenschreiben ändert nur die eine Spalte', async () => {
    await mount();
    await open('schreiben');
    await set('write-status-value', 'neu');
    await set('write-status-else', 'alt');
    await click('#write-email');
    const config = (await savedStep('schreiben'))['config'] as JsonObject;
    expect(config['values']).toEqual({
      status: { wert: 'neu', wenn: "context['x'] == 1", 'x-w': 1, sonst: 'alt' },
      weg: 5,
      email: '',
    });
  });

  it('Freigabe: Rolle und Frist, Art bleibt fest', async () => {
    await mount();
    await open('freigabe');
    expect($('#role')).toHaveProperty('value', 'leitung');
    expect($('#step-kind')).toHaveProperty('disabled', true);
    await set('role', 'vorstand');
    await set('due-days', '');
    const step = await savedStep('freigabe');
    expect(step).toMatchObject({ type: 'approval', role: 'vorstand' });
    expect(step).not.toHaveProperty('dueDays');
    await click('.add-step[data-kind=approval]');
    expect($('#role')).toHaveProperty('value', '');
  });

  it('Freigabe: eigener Weg nach einer Ablehnung (#116)', async () => {
    await mount();
    await open('freigabe');
    const rejection = () => $('[data-rejection]');
    expect($('#rejection-to')).toHaveProperty('value', '');
    expect(rejection().querySelectorAll('[data-transition]')).toHaveLength(0);
    await set('rejection-to', 'mail');
    expect($('#t1-to')).toHaveProperty('value', 'mail');
    expect(rejection().querySelectorAll('[data-transition]')).toHaveLength(1);
    expect(text()).toContain('{{rejection.comment}}');

    await click('#transition-add');
    await set('t2-to', 'warten');
    await click('#rejection-add');
    await set('t3-to', 'kind');
    await click('#t3-up');
    const transitions = async () => (await savedStep('freigabe'))['transitions'];
    expect(await transitions()).toEqual([
      { to: 'code' },
      { to: 'kind', event: 'reject' },
      { to: 'mail', event: 'reject' },
      { to: 'warten' },
    ]);
    await click('[data-rejection] [part~=button-remove]');
    await click('[data-rejection] [part~=button-remove]');
    expect($('#rejection-to')).toHaveProperty('value', '');
    expect(await transitions()).toEqual([{ to: 'code' }, { to: 'warten' }]);
  });

  it('Aufgaben: anlegen, der Schlüssel folgt nur dem ersten Titel (#107)', async () => {
    Object.assign(api, {
      capabilities: () => Promise.resolve({ dataSources: false, tasks: true }),
    });
    await mount();
    await click('.add-step[data-kind=tasks]');
    expect($('#step-kind')).toHaveProperty('disabled', true);
    expect($('.detail').textContent).toContain('braucht mindestens eine');
    const name = $<HTMLInputElement>('#step-name').value;
    const title = async (i: number, text: string) => {
      await set(`task-${i}-title`, text);
      $(`#task-${i}-title`).dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      await el.updateComplete;
    };

    await click('#task-add');
    expect($('[data-task="0"]').textContent).not.toContain('Bitte ausfüllen.');
    await title(0, 'Schlüssel übergeben');
    expect($('#task-0-key')).toHaveProperty('value', 'schluessel_uebergeben');
    expect($('[data-task="0"]').textContent).toContain('Bitte ausfüllen.');
    await set('task-0-role', 'empfang');
    await title(0, 'Schlüssel und Badge');
    expect($('#task-0-key')).toHaveProperty('value', 'schluessel_uebergeben');

    await click('#task-add');
    await title(1, 'Konto');
    await set('task-1-role', 'it');
    await set('task-1-due', '3');
    await click('#task-1-up');
    expect(await savedStep(name)).toMatchObject({
      type: 'tasks',
      tasks: [
        { key: 'konto', title: 'Konto', role: 'it', dueDays: 3 },
        { key: 'schluessel_uebergeben', title: 'Schlüssel und Badge', role: 'empfang' },
      ],
    });
    await set('task-0-due', '');
    await click('[data-task="1"] [part~=button-remove]');
    expect((await savedStep(name))['tasks']).toEqual([
      { key: 'konto', title: 'Konto', role: 'it' },
    ]);
  });

  it('heikles Feld und Beschriftungen samt Hinweis zur Position', async () => {
    await mount();
    expect($('#field-0-sensitive')).toHaveProperty('checked', true);
    const notes = [...el.renderRoot.querySelectorAll('[data-options]')].map((n) => n.textContent);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toContain('a → A');
    expect(notes[0]).not.toContain('Position');
    await set('field-1-type', 'display');
    const [list] = [...el.renderRoot.querySelectorAll('[data-options]')].map((n) => n.textContent);
    expect(list).toContain('0 → Neu, 1 → Alt');
    expect(list).toContain('Position');
    await click('#field-0-sensitive');
    const { ui } = (await savedStep('formular')) as { ui: { fields: object[] } };
    expect(ui.fields[0]).not.toHaveProperty('sensitive');
  });

  it('Auswahl: Optionen anlegen, ändern, sortieren und entfernen (#106)', async () => {
    const options = async (): Promise<unknown> =>
      ((await savedStep('formular')) as { ui: { fields: { options?: unknown }[] } }).ui.fields[1]!
        .options;
    await mount();
    expect($('[data-choices]').textContent).toContain('einfache Texte');
    expect(await options()).toEqual(['Neu', 'Alt']);

    await set('field-1-option-1-value', 'alt');
    await click('#field-1-option-1-up');
    await click('#field-1-option-add');
    expect(el.shadowRoot!.activeElement!.id).toBe('field-1-option-2-value');
    expect($('#field-1-option-2-value-error').textContent).toContain('Ohne Wert');
    await set('field-1-option-2-value', 'Neu');
    expect($('#field-1-option-2-value-error').textContent).toContain('gibt es schon');
    expect(text()).toContain('denselben Wert mehrmals');
    await set('field-1-option-2-value', 'weg');
    await set('field-1-option-2-label', 'Weg');
    expect(el.renderRoot.querySelector('[data-choices] .error')).toBeNull();
    expect(await options()).toEqual([
      { value: 'alt', label: 'Alt' },
      { value: 'Neu', label: 'Neu' },
      { value: 'weg', label: 'Weg' },
    ]);

    await click('[data-option="0"] .remove');
    await click('[data-option="0"] .remove');
    await click('[data-option="0"] .remove');
    expect(text()).toContain('bleibt das Feld ein Textfeld');
    expect(await options()).toEqual([]);
  });

  it('Timer mit Ausdruck: erst eine Wartezeit ersetzt ihn', async () => {
    await mount();
    await open('warten');
    expect(text()).toContain("Wartet bis «context['termin']»");
    await set('timer-amount', '2');
    await set('timer-unit', '86400');
    const step = await savedStep('warten');
    expect(step).toMatchObject({ delaySeconds: 172800 });
    expect(step).not.toHaveProperty('until');
  });

  it('Bedingung: Assistent und Ausdruck, der Wechsel verliert nichts', async () => {
    await mount();
    expect($('[data-transition] [data-expression]').textContent).toBe("context['x'] == 'y'");
    expect($('#t1-raw')).toHaveProperty('value', "len(context['x']) > 2");
    await set('t1-mode', 'assistant');
    await set('t1-mode', 'raw');
    expect($('#t1-raw')).toHaveProperty('value', "len(context['x']) > 2");
    await set('t0-op', '!=');
    const { transitions } = await savedStep('formular');
    expect(transitions).toMatchObject([{ when: "context['x'] != 'y'", 'x-stil': 'primaer' }, {}]);
  });

  it('Startkontext: Variable, eigener Wert, fehlende Pflicht', async () => {
    await mount();
    await open('kind');
    await set('workflowId', 'ziel');
    expect(text()).toContain('Wird aus {{antrag_id}} übernommen.');
    expect(text()).toContain('Pflichtfeld: bitte zuordnen.');
    await set('inputs-grund', '__custom__');
    // Auch ein Text, der gerade einer Variable gleicht, bleibt beim Tippen ein eigener Wert.
    await set('inputs-grund-custom', '{{iban}}');
    expect(has('#inputs-grund-custom')).toBe(true);
    await set('inputs-grund-custom', '{{iban}} geprüft');
    expect((await savedStep('kind'))['config']).toEqual({
      workflowId: 'ziel',
      inputs: { grund: '{{iban}} geprüft' },
      waitForCompletion: true,
    });
  });

  it('API-Aufruf: unbekannte Parameter und Payload-Felder bleiben', async () => {
    await mount();
    await open('aufruf');
    expect(text()).toContain('nicht im Schema (wird nicht gesendet): fremd');
    expect($('#params-id-custom')).toHaveProperty('value', '5');
    await set('params-id', 'antrag_id');
    await click('[id="payload-liste-add"]');
    const config = (await savedStep('aufruf'))['config'] as JsonObject;
    expect(config['params']).toEqual({ id: '{{antrag_id}}', alt: 'x' });
    expect(config['payload']).toMatchObject({
      betrag: { $literal: 5 },
      liste: { items: [{ name: '{{iban}}' }, {}] },
      fremd: 'x',
    });
  });

  it('Code anfordern: die Vorgabe steht nur als Platzhalter da, Leeren springt nicht zurück', async () => {
    await mount();
    await open('code');
    await set('validMinutes', '');
    expect($('#validMinutes')).toMatchObject({ value: '', placeholder: '10' });
    await set('validMinutes', '5');
    await set('otp-label', 'Mitglied');
    const step = (await savedStep('code')) as { config: object; ui: { fields: object[] } };
    expect(step.config).toMatchObject({ validMinutes: 5 });
    expect(step.ui.fields).toEqual([
      { name: 'otpIdentifier', label: 'Mitglied', type: 'text', required: true },
    ]);
  });

  it('Umbenennen beim Verlassen, mit Meldung bei einem vergebenen Namen', async () => {
    await mount();
    const leave = () =>
      $('#step-name').dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    await set('step-name', 'check');
    leave();
    await settle();
    expect($('#step-name').getAttribute('aria-invalid')).toBe('true');
    expect($('#step-name-error').textContent).toContain('schon ein anderer Schritt');
    const input = $('#step-name');
    await set('step-name', 'anfang');
    leave();
    await settle();
    expect($('#step-name')).toBe(input);
    expect($('#start-step')).toHaveProperty('value', 'anfang');
    expect(has('[data-step=anfang]')).toBe(true);
  });

  it('Löschen mit «Rückgängig» und nachgeführtem Fokus', async () => {
    await mount();
    await click('[data-step=check] .remove');
    expect(has('[data-step=check]')).toBe(false);
    expect(el.renderRoot.querySelector('[role=status]')).not.toBeNull();
    expect((el.renderRoot as ShadowRoot).activeElement?.id).toBe('steps-title');
    await click('[data-undo]');
    expect(has('[data-step=check]')).toBe(true);
    expect(el.dirty).toBe(false);
  });

  it('neuer Workflow: speichern setzt die ID am Element, ohne neu zu laden', async () => {
    await mount({});
    expect(text()).toContain('Neuer Workflow');
    await click('[data-save]');
    expect($('[role=alert]').textContent).toContain('Bitte eine ID');
    await set('definition-id', 'frisch');
    await click('.add-step[data-kind=interactive]');
    expect((el.renderRoot as ShadowRoot).activeElement?.id).toBe('step-name');
    await set('definition-status', 'draft');
    await click('[data-save]');
    expect(el.getAttribute('definition-id')).toBe('frisch');
    expect(events).toMatchObject([{ definitionId: 'frisch', created: true }]);
    expect(api.definition).not.toHaveBeenCalled();
    expect(has('#definition-id')).toBe(false);
  });

  it('führt den Fokus nach Hinzufügen und Löschen nach', async () => {
    await mount();
    const focused = (): string | undefined => (el.renderRoot as ShadowRoot).activeElement?.id;
    await click('#input-add');
    expect(focused()).toBe('input-1-name');
    await click('[data-input="1"] .remove');
    expect(focused()).toBe('input-add');

    await click('#field-add');
    expect(focused()).toBe('field-4-name');
    await click('[data-field="4"] .remove');
    expect(focused()).toBe('field-add');

    await click('#transition-add');
    expect(focused()).toBe('t2-event');
    await click('[data-condition]');
    expect(focused()).toBe('t2-field');
    await click('[role=group][data-transition]:last-of-type .remove');
    expect(focused()).toBe('transition-add');

    await open('aufruf');
    await click('#query-add');
    expect(focused()).toBe('query-1-name');
    await click('fieldset .box:last-of-type .remove');
    expect(focused()).toBe('query-add');
  });

  it('ordnet Felder und Übergänge um, verliert dabei nichts und behält den Fokus', async () => {
    await mount();
    const focused = (): string | undefined => (el.renderRoot as ShadowRoot).activeElement?.id;
    const { ui, transitions } = (ALLES['steps'] as Record<string, any>)['formular'];
    expect($('#field-0-up')).toHaveProperty('disabled', true);
    expect($('#field-3-down')).toHaveProperty('disabled', true);
    expect($('#field-1-up').getAttribute('aria-label')).toBe('Feld Art nach oben');

    await click('#field-2-up');
    expect(focused()).toBe('field-1-up');
    await click('#field-1-up');
    expect(focused()).toBe('field-0-down');
    await click('#t0-down');
    expect(focused()).toBe('t1-up');

    const step = await savedStep('formular');
    expect((step['ui'] as JsonObject)['fields']).toEqual([2, 0, 1, 3].map((n) => ui.fields[n]));
    expect(step['transitions']).toEqual([transitions[1], transitions[0]]);
  });

  it('nennt zu lange Angaben beim Namen', async () => {
    await mount();
    await set('definition-status', 'draft');
    api.saveDefinition.mockRejectedValueOnce(
      new WfApiError(422, 'validation_failed', 'x', { name: ['Höchstens 255 Zeichen.'] }),
    );
    expect(await el.save()).toBe(false);
    expect($('[role=alert]').textContent).toContain('Anzeigename: Höchstens 255 Zeichen.');
  });

  it('fragt, bevor es eine fremde Änderung ersetzt', async () => {
    await mount();
    await set('definition-status', 'draft');
    api.saveDefinition.mockRejectedValueOnce(new WfApiError(409, 'stale'));
    const first = el.save();
    await settle();
    expect($('dialog').textContent).toContain('inzwischen geändert');
    await click('dialog .danger, dialog [part~=button-danger]');
    expect(await first).toBe(true);
    expect(api.saveDefinition).toHaveBeenCalledTimes(2);
  });

  it('fragt vor einem Wechsel, solange etwas offen ist', async () => {
    await mount();
    await set('definition-name', 'Offen');
    el.definitionId = 'anderes';
    await settle();
    await click('dialog button:not([part~=button-danger]):not(.danger)');
    expect(el.definitionId).toBe('alles');
    expect($('#definition-name')).toHaveProperty('value', 'Offen');
  });

  it('öffnet nach «Verwerfen», was der Host inzwischen gewählt hat', async () => {
    await mount();
    await set('definition-name', 'Offen');
    el.definitionId = 'erstes';
    await settle();
    el.definitionId = 'zweites';
    await settle();
    await click('dialog .danger, dialog [part~=button-danger]');
    expect(el.definitionId).toBe('zweites');
    expect(api.definition).toHaveBeenLastCalledWith('zweites', expect.anything());
  });

  it('behält offene Änderungen beim Umhängen im Dokument', async () => {
    await mount();
    await set('definition-name', 'Offen');
    const box = document.createElement('div');
    document.body.append(box);
    box.append(el);
    await settle();
    expect($('#definition-name')).toHaveProperty('value', 'Offen');
    expect(api.definition).toHaveBeenCalledTimes(1);
  });

  it('alte Version: alles sichtbar, nichts änderbar', async () => {
    await mount({ 'definition-id': 'alles', version: '2' });
    expect(api.definitionVersion).toHaveBeenCalledWith('alles', 2, expect.anything());
    expect(text()).toContain('schreibgeschützt');
    for (const step of Object.keys(ALLES['steps'] as object)) {
      await open(step);
      const free = [...el.renderRoot.querySelectorAll<HTMLInputElement>('input, textarea, select')]
        .filter((x) => !x.disabled && !x.readOnly)
        .map((x) => x.id);
      expect(free).toEqual([]);
    }
    for (const selector of ['[data-save]', '.add', '.remove', '.add-step', '#definition-status']) {
      expect(has(selector)).toBe(false);
    }
  });

  it('nennt fehlende Auswahllisten und lädt sie auf Wunsch neu', async () => {
    api.actions.mockRejectedValueOnce(new WfApiError(500, 'internal_error'));
    await mount();
    expect($('[role=alert]').textContent).toContain('Auswahllisten');
    await click('[role=alert] button');
    expect(has('[role=alert]')).toBe(false);
  });

  it('unbekannter Workflow: Fehler statt leerem Editor', async () => {
    await mount({ 'definition-id': 'weg', 'overview-url': '/alle' });
    expect(has('[role=alert]')).toBe(true);
    expect(has('[data-save]')).toBe(false);
    expect($<HTMLAnchorElement>('a').getAttribute('href')).toBe('/alle');
  });

  it('schickt offene Änderungen nie an eine andere API und sagt, dass sie weg sind', async () => {
    await mount();
    await set('definition-name', 'Hier geändert');
    const other = fakeApi();
    el.config = { api: other as unknown as WfElementsApi };
    await settle();
    expect($('[data-discarded]').textContent).toContain('verworfen');
    expect($('#definition-name')).not.toHaveProperty('value', 'Hier geändert');
    expect(el.dirty).toBe(false);
    await set('definition-status', 'draft');
    expect(await el.save()).toBe(true);
    expect(other.saveDefinition.mock.lastCall![1].name).not.toBe('Hier geändert');
    expect(api.saveDefinition).not.toHaveBeenCalled();
  });

  it('behält offene Änderungen, wenn sich nur Texte ändern', async () => {
    await mount();
    await set('definition-name', 'Offen');
    el.config = { ...el.config, messages: { 'action.save': 'Sichern' } };
    await settle();
    expect($('#definition-name')).toHaveProperty('value', 'Offen');
    expect(has('[data-discarded]')).toBe(false);
  });

  it('lässt einen Wechsel auf das laufende Speichern warten, ohne «Verwerfen» anzubieten', async () => {
    await mount({});
    await set('definition-id', 'frisch');
    await click('.add-step[data-kind=interactive]');
    await set('definition-status', 'draft');
    const answer = api.saveDefinition.getMockImplementation()!;
    let done!: () => void;
    api.saveDefinition.mockImplementationOnce(
      (...args) => new Promise((resolve) => (done = () => resolve(answer(...args)))),
    );
    const saving = el.save();
    await settle();
    el.definitionId = 'alles';
    await settle();
    expect(has('dialog')).toBe(false);
    done();
    expect(await saving).toBe(true);
    await settle();
    // Der Host hat gewählt; die neue ID drängt sich nicht dazwischen.
    expect(el.definitionId).toBe('alles');
    expect(api.definition).toHaveBeenLastCalledWith('alles', expect.anything());
  });

  it('schliesst eine offene Rückfrage, wenn die API wechselt', async () => {
    await mount();
    await set('definition-name', 'Geändert');
    el.definitionId = 'frisch';
    await settle();
    expect(has('dialog')).toBe(true);
    el.config = { api: fakeApi() as unknown as WfElementsApi };
    await settle();
    expect(has('dialog')).toBe(false);
    expect(api.saveDefinition).not.toHaveBeenCalled();
  });

  it('schliesst die Rückfrage, wenn der Host zum offenen Workflow zurückkehrt', async () => {
    await mount();
    await set('definition-name', 'Geändert');
    el.definitionId = 'frisch';
    await settle();
    expect(has('dialog')).toBe(true);
    el.definitionId = 'alles';
    await settle();
    expect(has('dialog')).toBe(false);
    expect(el.dirty).toBe(true);
  });

  it('lässt eine Rückfrage offen, die nicht vom Host kommt', async () => {
    await mount();
    await set('definition-name', 'Geändert');
    document.dispatchEvent(
      new CustomEvent('turbo:before-visit', { cancelable: true, detail: { url: '/weg' } }),
    );
    await settle();
    expect(has('dialog')).toBe(true);
    el.requestUpdate();
    await settle();
    expect(has('dialog')).toBe(true);
  });
});
