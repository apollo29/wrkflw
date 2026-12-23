import type { DefinitionVersion, JsonObject } from '../../../workflow-client/src/lib/api/models';
import { WfApiError, type WfEditorApi } from '../api';
import {
  type EditorCatalogs,
  EditorStore,
  EMPTY_CATALOGS,
  loadCatalogs,
  VALIDATE_DEBOUNCE_MS,
} from './store';

const DEFINITION: JsonObject = {
  id: 'antrag',
  name: 'Antrag',
  startStep: 'a',
  inputs: [],
  steps: {
    a: { type: 'automatic', action: 'log', transitions: [{ to: 'b' }] },
    b: { type: 'automatic', action: 'log', transitions: [] },
  },
};
const LOADED: DefinitionVersion = {
  id: 'antrag',
  version: 3,
  status: 'active',
  readOnly: false,
  updatedAt: '',
  definition: DEFINITION,
};
const CATALOGS: EditorCatalogs = {
  ...EMPTY_CATALOGS,
  complete: true,
  actionsLoaded: true,
  actions: [{ key: 'log', label: 'Log', fields: [] }],
};

function fakeApi() {
  return {
    validateDefinition: vi.fn(() => Promise.resolve({ valid: true, errors: [] })),
    saveDefinition: vi.fn((id: string, { status }: { status: string }) =>
      Promise.resolve({ id, version: 4, status, validation: [] }),
    ),
  };
}

describe('EditorStore', () => {
  let api: ReturnType<typeof fakeApi>;
  let changed: ReturnType<typeof vi.fn<() => void>>;

  function open(loaded: DefinitionVersion | null = LOADED): EditorStore {
    const store = new EditorStore(
      loaded,
      (key, params) => (params ? `${key} ${JSON.stringify(params)}` : key),
      (error) => error.code,
      changed,
    );
    store.catalogs = CATALOGS;
    store.connect(api as unknown as WfEditorApi);
    return store;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    api = fakeApi();
    changed = vi.fn<() => void>();
  });
  afterEach(() => vi.useRealTimers());

  it('gilt erst nach einer Änderung als offen und nicht mehr, wenn sie zurückgenommen ist', () => {
    const store = open();
    expect(store.dirty).toBe(false);
    store.update((m) => ({ ...m, name: 'Neu' }));
    expect(store.dirty).toBe(true);
    store.update((m) => ({ ...m, name: 'Antrag' }));
    expect(store.dirty).toBe(false);
    store.setStatus('draft');
    expect(store.dirty).toBe(true);
  });

  it('meldet nichts über Aktionen, solange die Listen fehlen', () => {
    const store = open();
    store.catalogs = { ...EMPTY_CATALOGS };
    expect(store.errors).toEqual([]);
    store.catalogs = { ...EMPTY_CATALOGS, complete: true, actionsLoaded: true };
    expect(store.errors.map((e) => e.code)).toEqual(['action_unknown', 'action_unknown']);
  });

  it('sagt beim Löschen, was dadurch offen bleibt oder wegfällt (ADR 29)', () => {
    const store = open({
      ...LOADED,
      definition: {
        ...DEFINITION,
        steps: {
          a: { type: 'automatic', action: 'log', transitions: [{ to: 'chef' }] },
          chef: {
            type: 'approval',
            approval: { stages: [] },
            transitions: [{ event: 'reject', to: 'absage' }],
          },
          absage: { type: 'automatic', action: 'log', transitions: [] },
        },
      },
    });

    store.remove('absage');
    expect(store.message?.text).toBe(
      'editor.step.deleted {"name":"absage"} editor.step.deleted.rejection {"steps":"«chef»"}',
    );
    store.message!.undo!();

    store.remove('chef');
    expect(store.message?.text).toBe(
      'editor.step.deleted {"name":"chef"} editor.step.deleted.open {"steps":"«a»"}',
    );
    expect(store.model.steps[0]!.transitions).toEqual([]);
  });

  it('löscht mit «Rückgängig», samt Auswahl', () => {
    const store = open();
    store.remove('a');
    expect(store.order).toEqual(['b']);
    expect(store.selected).toBe('b');
    expect(store.message?.text).toContain('editor.step.deleted');
    store.message!.undo!();
    expect(store.order).toEqual(['a', 'b']);
    expect(store.selected).toBe('a');
    expect(store.dirty).toBe(false);
  });

  it('nimmt «Rückgängig» mit der nächsten Änderung weg', () => {
    const store = open();
    store.remove('a');
    store.update((m) => ({ ...m, name: 'x' }));
    expect(store.message).toBeNull();
  });

  it('legt eine Freigabe mit leerer Rolle an', () => {
    const store = open(null);
    store.add('approval');
    expect(store.step).toMatchObject({ type: 'approval', role: '' });
    expect(store.model.startStep).toBe(store.step!.name);
  });

  it('prüft nach einer Pause beim Server und wertet nur die Antwort zum aktuellen Stand', async () => {
    const error = {
      code: 'eigen',
      step: 'a',
      transition: null,
      message: 'Nein',
      severity: 'error',
    };
    api.validateDefinition.mockResolvedValue({ valid: false, errors: [error] } as never);
    const store = open();
    store.update((m) => ({ ...m, name: 'x' }));
    store.update((m) => ({ ...m, name: 'y' }));
    await vi.advanceTimersByTimeAsync(VALIDATE_DEBOUNCE_MS);
    expect(api.validateDefinition).toHaveBeenCalledTimes(1);
    expect(store.errors.map((e) => e.message)).toEqual(['Nein']);

    api.validateDefinition.mockImplementation(() => {
      store.update((m) => ({ ...m, name: 'später' }));
      return Promise.resolve({ valid: true, errors: [] });
    });
    store.update((m) => ({ ...m, name: 'z' }));
    await vi.advanceTimersByTimeAsync(VALIDATE_DEBOUNCE_MS);
    expect(store.errors).toHaveLength(1);
    store.connect(null);
  });

  it('speichert und führt ID, Version und Stand nach', async () => {
    const store = open(null);
    store.add('automatic');
    store.update((m) => ({
      ...m,
      id: ' neu ',
      steps: m.steps.map((s) => ({ ...s, action: 'log' })),
    }));
    expect(await store.save()).toMatchObject({ id: 'neu', version: 4 });
    expect(api.saveDefinition).toHaveBeenCalledWith(
      'neu',
      expect.objectContaining({ name: 'neu', status: 'active' }),
    );
    expect(store).toMatchObject({ isNew: false, savedId: 'neu', version: 4, dirty: false });
    expect(store.message).toMatchObject({ ok: true });
  });

  it('legt mit neuer ID nur an, auch über die JSON-Ansicht', async () => {
    api.saveDefinition.mockRejectedValue(new WfApiError(409, 'exists'));
    const store = open();
    store.setView('json');
    store.setJson(JSON.stringify({ ...DEFINITION, id: 'belegt' }));
    expect(await store.save()).toBeNull();
    expect(store.message).toMatchObject({ ok: false });
    expect(store.message!.text).toContain('idTaken');
    expect(api.saveDefinition).toHaveBeenCalledWith(
      'belegt',
      expect.objectContaining({ create: true }),
    );
    expect(store.saving).toBe(false);
  });

  it('ersetzt nur den gelesenen Stand und führt ihn nach', async () => {
    const store = open({ ...LOADED, revision: 'r1' });
    api.saveDefinition.mockImplementation((id, { status }) =>
      Promise.resolve({ id, version: 4, status, validation: [], revision: 'r2' }),
    );
    await store.save();
    await store.save();
    api.saveDefinition.mockRejectedValueOnce(new WfApiError(409, 'stale'));
    store.update((m) => ({ ...m, name: 'Meine' }));
    expect(await store.save()).toBe('stale');
    expect(store).toMatchObject({ dirty: true, saving: false, message: { ok: false } });
    await store.save(true);
    expect(
      api.saveDefinition.mock.calls.map(([, r]) => (r as { revision?: string }).revision),
    ).toEqual(['r1', 'r2', 'r2', undefined]);
    store.connect(null);
  });

  it('behält, was während des Speicherns dazukommt, als offen', async () => {
    const store = open();
    store.update((m) => ({ ...m, name: 'Eins' }));
    api.saveDefinition.mockImplementation((id, { status }) => {
      store.update((m) => ({ ...m, name: 'Zwei' }));
      return Promise.resolve({ id, version: 4, status, validation: [] });
    });
    await store.save();
    expect(store.model.name).toBe('Zwei');
    expect(store.dirty).toBe(true);
    store.update((m) => ({ ...m, name: 'Eins' }));
    expect(store.dirty).toBe(false);
    store.connect(null);
  });

  it('speichert aktiv nur ohne Fehler, als Entwurf immer', async () => {
    const store = open();
    store.updateStep('a', (s) => ({ ...s, action: null }));
    expect(await store.save()).toBeNull();
    expect(store.message!.text).toBe('editor.issues.activeBlocked');
    store.setStatus('draft');
    expect(await store.save()).not.toBeNull();
  });

  it('weist nicht wegen eines Prüfergebnisses ab, das einen früheren Stand betrifft', async () => {
    const store = open();
    const error = { code: 'x', step: 'a', message: 'Nein', transition: null };
    api.validateDefinition.mockResolvedValueOnce({ valid: false, errors: [error] } as never);
    store.update((m) => ({ ...m, name: 'falsch' }));
    await vi.advanceTimersByTimeAsync(VALIDATE_DEBOUNCE_MS);
    expect(await store.save()).toBeNull();
    expect(api.saveDefinition).not.toHaveBeenCalled();

    // Behoben und gleich gespeichert, noch bevor die nächste Prüfung läuft; jetzt entscheidet der Server.
    store.update((m) => ({ ...m, name: 'richtig' }));
    expect(await store.save()).toMatchObject({ version: 4 });
  });

  it('zeigt den Prüfbericht einer Ablehnung am Schritt', async () => {
    api.saveDefinition.mockRejectedValue(
      new WfApiError(422, 'invalid_definition', '', {}, [
        { code: 'eigen', step: 'b', transition: null, message: 'Geht nicht' },
      ] as never),
    );
    const store = open();
    expect(await store.save()).toBeNull();
    expect(store.message).toMatchObject({ ok: false, text: 'Geht nicht' });
    expect(store.errors.map((e) => e.step)).toEqual(['b']);
  });

  it('bleibt bei ungültigem JSON in der Ansicht, ohne etwas zu verlieren', async () => {
    const store = open();
    store.setView('json');
    expect(store.dirty).toBe(false);
    store.setJson('{');
    store.setView('visual');
    expect(store).toMatchObject({ view: 'json', jsonText: '{', dirty: true });
    expect(await store.save()).toBeNull();
    store.setJson(JSON.stringify({ ...DEFINITION, name: 'Aus JSON' }));
    store.setView('visual');
    expect(store).toMatchObject({ view: 'visual', dirty: true });
    expect(store.model.name).toBe('Aus JSON');
  });

  it('ändert an einer alten Version nichts', async () => {
    const store = open({ ...LOADED, readOnly: true });
    store.update((m) => ({ ...m, name: 'x' }));
    store.remove('a');
    store.add('timer');
    store.setView('json');
    store.setView('visual');
    expect(store.order).toEqual(['a', 'b']);
    expect(store.dirty).toBe(false);
    expect(await store.save()).toBeNull();
    expect(api.saveDefinition).not.toHaveBeenCalled();
  });

  it('Umbenennen lässt die Anzeige stehen, Auswählen nicht', () => {
    const store = open();
    const before = store.selection;
    expect(store.rename('a', 'b')).toContain('duplicate');
    expect(store.rename('a', 'c')).toBeNull();
    expect(store).toMatchObject({ selected: 'c', selection: before });
    store.select('b');
    expect(store.selection).toBe(before + 1);
  });
});

it('loadCatalogs lässt eine fehlende Liste leer und meldet sie', async () => {
  const ok = (value: object) => () => Promise.resolve(value);
  const api = {
    actions: () => Promise.reject(new WfApiError(500, 'internal_error')),
    dataModels: ok({ models: [{ name: 'm' }] }),
    uploadHandlers: ok({ handlers: [] }),
    templates: (type: string) => Promise.resolve({ templates: [{ id: type }] }),
    definitions: ok({ definitions: [] }),
    apiEndpoints: ok({ endpoints: [] }),
  } as unknown as WfEditorApi;
  const catalogs = await loadCatalogs(api, new AbortController().signal);
  expect(catalogs).toMatchObject({
    complete: false,
    actionsLoaded: false,
    actions: [],
    models: [{ name: 'm' }],
  });
  expect(catalogs.templates.map((t) => t.id)).toEqual(['email', 'page']);
});
