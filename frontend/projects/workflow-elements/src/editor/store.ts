import type {
  ActionInfo,
  ApiEndpointInfo,
  DefinitionStatus,
  DefinitionSummary,
  DefinitionVersion,
  JsonObject,
  ModelInfo,
  RoleInfo,
  SavedDefinition,
  TemplateSummary,
  UploadHandler,
  ValidationError,
} from '../../../workflow-client/src/lib/api/models';
import {
  activeVersionOf,
  startInputsOf,
} from '../../../workflow-client/src/lib/api/active-version';
import {
  contextVariables,
  type ContextVariable,
} from '../../../workflow-client/src/lib/editor/model/context-vars';
import {
  type EditorModel,
  type EditorStep,
  emptyModel,
  emptyStep,
  fromDefinition,
  orderedStepNames,
  removalMessages,
  removeStep,
  toDefinition,
} from '../../../workflow-client/src/lib/editor/model/definition-mapping';
import { flowSections } from '../../../workflow-client/src/lib/editor/model/flow';
import { localChecks } from '../../../workflow-client/src/lib/editor/model/local-checks';
import {
  addStep,
  nameError,
  nextStepName,
  renameStep,
  requiredActions,
  setKind,
  stepKind,
  updateStep,
} from '../../../workflow-client/src/lib/editor/model/operations';
import { withTasks } from '../../../workflow-client/src/lib/editor/model/tasks';
import type { StepKind } from '../../../workflow-client/src/lib/ui/step-kinds';
import { WfApiError, type WfEditorApi } from '../api';
import { deleteRefusal } from '../delete-workflow';
import type { Translate } from '../form/fields';

/** Prüfung beim Server, nach der letzten Änderung (ms). */
export const VALIDATE_DEBOUNCE_MS = 400;

/** Der Angular-Client kennt Freigabe und Aufgaben nicht als Art. */
export type EditorKind = StepKind | 'approval' | 'tasks';

export const kindOf = (step: EditorStep): EditorKind =>
  step.type === 'approval' || step.type === 'tasks' ? step.type : stepKind(step);

export type { Translate };

export interface EditorIssue {
  readonly code: string;
  readonly step: string | null;
  readonly message: string;
  readonly severity: 'error' | 'hint';
}

export interface EditorMessage {
  readonly ok: boolean;
  readonly text: string;
  /** Macht rückgängig, was die Meldung nennt; bis zur nächsten Änderung. */
  readonly undo?: () => void;
}

/** Auswahllisten; `complete: false`, solange eine fehlt. Dann entfällt, was sie voraussetzt. */
export interface EditorCatalogs {
  readonly complete: boolean;
  /**
   * Ob `/actions` da ist, unabhängig von den anderen Listen; `null`, solange sie lädt. Ohne sie gilt
   * keine Aktion als abgeschaltet.
   */
  readonly actionsLoaded: boolean | null;
  readonly actions: readonly ActionInfo[];
  readonly models: readonly ModelInfo[];
  readonly writableModels: readonly ModelInfo[];
  readonly uploadHandlers: readonly UploadHandler[];
  readonly templates: readonly TemplateSummary[];
  readonly definitions: readonly DefinitionSummary[];
  readonly endpoints: readonly ApiEndpointInfo[];
  /** `null`: Die Host-App liefert keine Liste, die Rolle ist ein Textfeld. */
  readonly roles: readonly RoleInfo[] | null;
  /** Der Server nimmt nur Entwürfe an. */
  readonly draftsOnly: boolean;
  /** Die Host-App hat Aufgaben eingerichtet (#107). */
  readonly tasks: boolean;
}

export const EMPTY_CATALOGS: EditorCatalogs = {
  complete: false,
  actionsLoaded: null,
  actions: [],
  models: [],
  writableModels: [],
  uploadHandlers: [],
  templates: [],
  definitions: [],
  endpoints: [],
  roles: null,
  draftsOnly: false,
  tasks: false,
};

/**
 * Lädt alle Listen; eine fehlende bleibt leer. `early` bekommt die Aktionen, sobald sie da sind: Von
 * ihnen hängen die Karten ab, und eine andere Liste kann langsam sein.
 */
export async function loadCatalogs(
  api: WfEditorApi,
  signal: AbortSignal,
  early?: (part: Pick<EditorCatalogs, 'actions' | 'actionsLoaded'>) => void,
): Promise<EditorCatalogs> {
  let complete = true;
  let actionsLoaded = false;
  const list = async <T>(load: () => Promise<readonly T[]>): Promise<readonly T[]> => {
    try {
      return await load();
    } catch {
      complete = false;
      return [];
    }
  };
  /** Ältere Engines und Anbindungen kennen das nicht; dann gilt, was bisher galt. */
  const settings = async (): Promise<Pick<EditorCatalogs, 'roles' | 'draftsOnly' | 'tasks'>> => {
    const on = await api.capabilities?.(signal).catch(() => null);
    const roles =
      on?.roles === true && api.roles !== undefined
        ? await api.roles(signal).then(
            (r) => r.roles,
            () => {
              complete = false;
              return null;
            },
          )
        : null;
    return { roles, draftsOnly: on?.draftsOnly === true, tasks: on?.tasks === true };
  };
  const [
    actions,
    models,
    writableModels,
    uploadHandlers,
    email,
    page,
    definitions,
    endpoints,
    host,
  ] = await Promise.all([
    list(async () => {
      const { actions } = await api.actions(signal);
      actionsLoaded = true;
      early?.({ actions, actionsLoaded });
      return actions;
    }),
    list(async () => (await api.dataModels(false, signal)).models),
    list(async () => (await api.dataModels(true, signal)).models),
    list(async () => (await api.uploadHandlers(signal)).handlers),
    list(async () => (await api.templates('email', signal)).templates),
    list(async () => (await api.templates('page', signal)).templates),
    list(async () => (await api.definitions(signal)).definitions),
    list(async () => (await api.apiEndpoints(signal)).endpoints),
    settings(),
  ]);
  return {
    complete,
    actionsLoaded,
    actions,
    models,
    writableModels,
    uploadHandlers,
    templates: [...email, ...page],
    definitions,
    endpoints,
    ...host,
  };
}

/** Rechnet erst neu, wenn sich eine Angabe geändert hat. */
function memo<D extends readonly unknown[], R>(compute: (...deps: D) => R): (...deps: D) => R {
  let last: { readonly deps: D; readonly result: R } | null = null;
  return (...deps) => {
    if (last === null || deps.some((d, i) => d !== last!.deps[i])) {
      last = { deps, result: compute(...deps) };
    }
    return last.result;
  };
}

const canonical = (definition: JsonObject, status: DefinitionStatus): string =>
  JSON.stringify({ definition, status });

/**
 * Ein geöffneter Workflow mit allem, was daran noch nicht gespeichert ist. Jede Öffnung bekommt
 * ihren eigenen Zustand: Späte Antworten treffen so nie den nächsten Workflow.
 */
export class EditorStore {
  model: EditorModel;
  status: DefinitionStatus;
  #selected: string | null;
  /** Steigt mit jeder Auswahl, nicht beim Umbenennen: Dabei bleibt die Anzeige samt Fokus stehen. */
  selection = 0;
  view: 'visual' | 'json' = 'visual';
  jsonText = '';
  message: EditorMessage | null = null;
  saving = false;
  /** ID und Fassung auf dem Server; `null` bei einem neuen Workflow. */
  savedId: string | null;
  version: number | null;
  /** Name der gespeicherten Fassung, nicht der eben getippte. */
  savedName: string;
  /** Status der gespeicherten Fassung; {@link status} ist die Wahl für die nächste. */
  savedStatus: DefinitionStatus | null;
  /**
   * Womit neue Durchläufe starten; `null`: ausgeschaltet oder noch nie gespeichert. `undefined`
   * bei einer älteren Fassung, wenn die Engine (vor 4.1) es nicht sagt.
   */
  activeVersion: number | null | undefined;
  #revision: string | undefined;
  #discardable: boolean;
  #deletable: boolean;
  /** Durchläufe über alle Versionen; ohne die Angabe 0. */
  totalInstances: number;
  /** Ältere Version; nur die neueste lässt sich bearbeiten. */
  readonly archived: boolean;
  /** Die Host-App zeigt den Editor nur zum Lesen. */
  locked = false;
  /** Die Host-App veröffentlicht selbst; siehe {@link draftsOnly}. */
  onlyDrafts = false;

  #catalogs = EMPTY_CATALOGS;
  #api: WfEditorApi | null = null;
  #serverErrors: readonly ValidationError[] = [];
  /** Stand, zu dem {@link #serverErrors} gehört. */
  #checked: EditorModel | null = null;
  #snapshot: string;
  #timer: ReturnType<typeof setTimeout> | undefined;
  /** Was nur die Anzeige betrifft, etwa ein geöffneter, noch leerer «eigener Wert». */
  readonly #choices = new Map<string, string>();

  constructor(
    loaded: DefinitionVersion | null,
    private readonly t: Translate,
    private readonly errorText: (error: WfApiError) => string,
    private readonly changed: () => void,
  ) {
    this.model =
      loaded === null ? emptyModel() : fromDefinition({ ...loaded.definition, id: loaded.id });
    this.status = loaded?.status ?? 'active';
    this.savedId = loaded?.id ?? null;
    this.version = loaded?.version ?? null;
    this.savedName = this.model.name;
    this.savedStatus = loaded?.status ?? null;
    this.activeVersion =
      loaded === null ? null : loaded.readOnly ? loaded.activeVersion : activeVersionOf(loaded);
    this.#revision = loaded?.revision;
    this.#discardable = loaded?.discardable ?? false;
    this.#deletable = loaded?.deletable ?? false;
    this.totalInstances = loaded?.totalInstances ?? 0;
    this.archived = loaded?.readOnly ?? false;
    this.#selected = orderedStepNames(this.model)[0] ?? null;
    this.#snapshot = canonical(toDefinition(this.model), this.status);
  }

  /** Verbindet mit der API; `null` beendet die laufende Prüfung. */
  connect(api: WfEditorApi | null): void {
    this.#api = api;
    this.#scheduleValidation();
  }

  get catalogs(): EditorCatalogs {
    return this.#catalogs;
  }

  set catalogs(catalogs: EditorCatalogs) {
    this.#catalogs = catalogs;
    this.changed();
  }

  // ------------------------------------------------------------ Abgeleitet

  get readOnly(): boolean {
    return this.archived || this.locked;
  }

  get draftsOnly(): boolean {
    return this.onlyDrafts || this.catalogs.draftsOnly;
  }

  /** Als was gespeichert wird. */
  get target(): DefinitionStatus {
    return this.draftsOnly ? 'draft' : this.status;
  }

  /**
   * Lässt sich eine Art anlegen? Scheitert die Liste der Aktionen, jede ausser Aufgaben; solange sie
   * lädt, nur was keine Aktion braucht.
   */
  offers(kind: EditorKind): boolean {
    if (kind === 'tasks') {
      return this.catalogs.tasks;
    }
    const { actionsLoaded, actions } = this.catalogs;
    return (
      actionsLoaded === false ||
      kind === 'approval' ||
      requiredActions(kind).every((key) => actions.some((a) => a.key === key))
    );
  }

  get isNew(): boolean {
    return this.savedId === null;
  }

  get discardable(): boolean {
    return (
      this.#discardable &&
      !this.readOnly &&
      this.#revision !== undefined &&
      this.#api?.discardDraft !== undefined
    );
  }

  get deletable(): boolean {
    return (
      this.#deletable &&
      !this.readOnly &&
      this.#revision !== undefined &&
      this.#api?.deleteDefinition !== undefined
    );
  }

  get selected(): string | null {
    return this.#selected;
  }

  set selected(name: string | null) {
    this.#selected = name;
    this.selection++;
  }

  get step(): EditorStep | null {
    return this.model.steps.find((s) => s.name === this.selected) ?? null;
  }

  endpoint(name: string): ApiEndpointInfo | undefined {
    return this.catalogs.endpoints.find((e) => e.name === name);
  }

  readonly #order = memo((model: EditorModel) => orderedStepNames(model));
  get order(): readonly string[] {
    return this.#order(this.model);
  }

  readonly #sections = memo((model: EditorModel) => flowSections(model));
  get sections(): ReturnType<typeof flowSections> {
    return this.#sections(this.model);
  }

  get unreachable(): readonly string[] {
    const last = this.sections.at(-1);
    return last?.kind === 'unreachable' ? last.steps : [];
  }

  readonly #variables = memo((model: EditorModel, _catalogs: EditorCatalogs) =>
    contextVariables(model, (name) => this.endpoint(name)),
  );
  get variables(): readonly ContextVariable[] {
    return this.#variables(this.model, this.catalogs);
  }

  /** Ohne die, die der Schritt selbst erst setzt. */
  variablesBefore(step: EditorStep): readonly string[] {
    return this.variables
      .filter((v) => v.origin.kind === 'input' || v.origin.step !== step.name)
      .map((v) => v.name);
  }

  readonly #issues = memo(
    (
      model: EditorModel,
      catalogs: EditorCatalogs,
      serverErrors: readonly ValidationError[],
    ): readonly EditorIssue[] => {
      const { complete, actionsLoaded, actions, definitions, roles } = catalogs;
      const local = localChecks(model, {
        hasAction: (key) => !actionsLoaded || actions.some((a) => a.key === key),
        ...(complete
          ? {
              actionFields: (key: string) => actions.find((a) => a.key === key)?.fields ?? [],
              startInputs: (id: string) =>
                startInputsOf(definitions.find((d) => d.id === id)) ?? [],
              endpoint: (name: string) => this.endpoint(name),
            }
          : {}),
        ...(roles === null ? {} : { hasRole: (role: string) => roles.some((r) => r.key === role) }),
      });
      const key = (e: { code: string; step: string | null; transition?: number | null }): string =>
        `${e.code}|${e.step}|${e.transition ?? ''}`;
      const seen = new Set(local.map(key));
      return [
        ...local.map((c) => ({ ...c, message: this.t(`validation.${c.code}`) })),
        ...serverErrors
          .filter((e) => !seen.has(key(e)))
          .map((e) => ({ ...e, severity: 'error' as const })),
      ];
    },
  );
  get issues(): readonly EditorIssue[] {
    return this.#issues(this.model, this.catalogs, this.#serverErrors);
  }

  get errors(): readonly EditorIssue[] {
    return this.issues.filter((i) => i.severity === 'error');
  }

  /** Der JSON-Text oder das Formular; `null`, wenn der Text kein JSON-Objekt ist. */
  readonly #current = memo(
    (model: EditorModel, status: DefinitionStatus, json: string | null): string | null => {
      const definition = json === null ? toDefinition(model) : parseObject(json);
      return definition === null ? null : canonical(definition, status);
    },
  );
  get dirty(): boolean {
    const json = this.view === 'json' ? this.jsonText : null;
    // Auch wenn die Host-App erst mitten im Bearbeiten sperrt, geht nichts still verloren.
    return !this.archived && this.#current(this.model, this.status, json) !== this.#snapshot;
  }

  // ------------------------------------------------------------ Ändern

  /** Jede Änderung blendet Meldungen aus (E-38). */
  update(change: (model: EditorModel) => EditorModel): void {
    if (this.readOnly) {
      return;
    }
    this.message = null;
    this.model = change(this.model);
    this.#scheduleValidation();
    this.changed();
  }

  updateStep(name: string, change: (step: EditorStep) => EditorStep): void {
    this.update((m) => updateStep(m, name, change));
  }

  /** Leeres, `false` und leere Listen stehen nicht in `config`. */
  setConfig(step: EditorStep, key: string, value: unknown): void {
    this.updateStep(step.name, (s) => {
      const { [key]: _, ...config } = s.config;
      const empty =
        value === '' ||
        value === false ||
        value === undefined ||
        (Array.isArray(value) && value.length === 0);
      return { ...s, config: empty ? config : { ...config, [key]: value } };
    });
  }

  select(name: string): void {
    this.message = null;
    this.selected = name;
    this.changed();
  }

  setStatus(status: DefinitionStatus): void {
    this.message = null;
    this.status = status;
    this.changed();
  }

  add(kind: EditorKind): void {
    if (this.readOnly) {
      return;
    }
    if (kind === 'approval' || kind === 'tasks') {
      const name = nextStepName(this.model);
      const step = emptyStep(name, kind);
      this.update((m) => ({
        ...m,
        steps: [...m.steps, kind === 'tasks' ? withTasks(step, []) : { ...step, role: '' }],
        startStep: m.steps.some((s) => s.name === m.startStep) ? m.startStep : name,
      }));
      this.selected = name;
    } else {
      const text = (key: string): string => this.t(`otp.default.${key}`);
      const { model, name } = addStep(this.model, kind, {
        requestTitle: text('requestTitle'),
        requestDescription: text('requestDescription'),
        identifierLabel: text('identifierLabel'),
        sendLabel: text('sendLabel'),
        verifyTitle: text('verifyTitle'),
        verifyDescription: text('verifyDescription'),
        codeLabel: text('codeLabel'),
        confirmLabel: text('confirmLabel'),
        renewLabel: text('renewLabel'),
      });
      this.update(() => model);
      this.selected = name;
    }
    this.changed();
  }

  setKind(name: string, kind: StepKind): void {
    this.update((m) => setKind(m, name, kind));
  }

  /** @returns Meldung für das Feld oder `null`, wenn umbenannt. */
  rename(from: string, to: string): string | null {
    const error = nameError(this.model, from, to);
    if (error !== null) {
      return this.t(`editor.step.nameError.${error}`);
    }
    this.update((m) => renameStep(m, from, to));
    if (this.selected === from) {
      this.#selected = to.trim();
      this.changed();
    }
    return null;
  }

  /** Löschen mit «Rückgängig» (9.14). */
  remove(name: string): void {
    const { model, selected } = this;
    this.update((m) =>
      removeStep(
        m,
        m.steps.findIndex((s) => s.name === name),
      ),
    );
    if (this.model === model) {
      return;
    }
    if (selected === name) {
      this.selected = this.order[0] ?? null;
    }
    this.message = {
      ok: true,
      text: removalMessages(model, this.model, name)
        .map(({ key, params }) => this.t(key, params))
        .join(' '),
      undo: () => {
        this.update(() => model);
        this.selected = selected;
        this.changed();
      },
    };
    this.changed();
  }

  choice(key: string): string | undefined {
    return this.#choices.get(key);
  }

  setChoice(key: string, value: string | undefined): void {
    if (value === undefined) {
      this.#choices.delete(key);
    } else {
      this.#choices.set(key, value);
    }
    this.changed();
  }

  // ------------------------------------------------------------ JSON

  setView(view: 'visual' | 'json'): void {
    if (view === this.view) {
      return;
    }
    if (view === 'json') {
      this.jsonText = JSON.stringify(toDefinition(this.model), null, 2);
      this.message = null;
      this.view = 'json';
      this.changed();
    } else {
      this.#applyJson();
    }
  }

  setJson(text: string): void {
    this.message = null;
    this.jsonText = text;
    this.changed();
  }

  /** Ungültiges JSON bleibt stehen (E-36). */
  #applyJson(): void {
    const definition = parseObject(this.jsonText);
    if (definition === null) {
      this.#fail(this.t('editor.message.jsonInvalidSwitch'));
      return;
    }
    if (!this.archived) {
      this.model = fromDefinition(definition);
    }
    if (this.step === null) {
      this.selected = this.order[0] ?? null;
    }
    this.message = null;
    this.view = 'visual';
    this.#scheduleValidation();
    this.changed();
  }

  // ------------------------------------------------------------ Prüfen und Speichern

  #scheduleValidation(): void {
    clearTimeout(this.#timer);
    const { model } = this;
    if (this.#api === null || this.readOnly || model.steps.length === 0) {
      return;
    }
    this.#timer = setTimeout(() => {
      const definition = toDefinition({ ...model, id: model.id.trim() || 'neu' });
      this.#api?.validateDefinition(definition).then(
        ({ errors }) => {
          if (this.model === model) {
            this.#serverErrors = errors;
            this.#checked = model;
            this.changed();
          }
        },
        () => undefined, // Eine Hilfe; ohne Server bleibt die lokale Prüfung.
      );
    }, VALIDATE_DEBOUNCE_MS);
  }

  #fail(text: string): null {
    this.message = { ok: false, text };
    this.changed();
    return null;
  }

  /**
   * Speichert, was die offene Ansicht zeigt (E-37). `null`, wenn es nicht geklappt hat, `'stale'`,
   * wenn jemand anders den Workflow inzwischen geändert hat; `overwrite` ersetzt ihn dann.
   */
  async save(overwrite = false): Promise<SavedDefinition | 'stale' | null> {
    const api = this.#api;
    if (api === null || this.readOnly || this.saving) {
      return null;
    }
    const { model, target: status, view, jsonText } = this;
    const definition = view === 'json' ? parseObject(jsonText) : toDefinition(model);
    if (definition === null) {
      return this.#fail(this.t('editor.message.jsonInvalid'));
    }
    const text = (key: string): string =>
      typeof definition[key] === 'string' ? definition[key].trim() : '';
    const id = text('id');
    const name = text('name') || id;
    if (id === '') {
      return this.#fail(this.t('editor.message.idMissing'));
    }
    // Ein Ergebnis zu einem früheren Stand zählt nicht; dann entscheidet der Server.
    const known = this.#issues(
      model,
      this.catalogs,
      this.#checked === model ? this.#serverErrors : [],
    );
    if (view === 'visual' && status === 'active' && known.some((i) => i.severity === 'error')) {
      return this.#fail(this.t('editor.issues.activeBlocked'));
    }

    this.saving = true;
    this.message = null;
    this.changed();
    try {
      const saved = await api.saveDefinition(id, {
        definition,
        name,
        status,
        ...(id !== this.savedId
          ? { create: true }
          : overwrite || this.#revision === undefined
            ? {}
            : { revision: this.#revision }),
      });
      const stored =
        view === 'json' ? fromDefinition({ ...definition, id, name }) : { ...model, id, name };
      this.#snapshot = canonical(toDefinition(stored), saved.status);
      // Was inzwischen dazukam, bleibt stehen und gilt als ungespeichert.
      if (view === 'json' && this.view === 'json' && this.jsonText === jsonText) {
        this.model = stored;
        this.jsonText = JSON.stringify(toDefinition(stored), null, 2);
      } else if (view === 'visual') {
        this.model = {
          ...this.model,
          id,
          name: this.model.name === model.name ? name : this.model.name,
        };
      }
      if (this.status === status || this.draftsOnly) {
        this.status = saved.status;
      }
      this.savedId = saved.id;
      this.version = saved.version;
      this.savedName = name;
      this.savedStatus = saved.status;
      this.activeVersion = activeVersionOf(saved);
      this.#revision = saved.revision;
      this.#discardable = saved.discardable ?? false;
      this.#deletable = saved.deletable ?? false;
      this.totalInstances = saved.totalInstances ?? 0;
      if (this.model.steps === model.steps || view === 'json') {
        this.#serverErrors = saved.validation;
        this.#checked = this.model;
      }
      this.message = {
        ok: true,
        text: this.t('editor.message.saved', {
          id,
          version: saved.version,
          status: this.t(`status.definition.${saved.status}`).toLocaleLowerCase('de'),
        }),
      };
      return saved;
    } catch (e) {
      const error = WfApiError.from(e);
      if (error.code === 'exists') {
        return this.#fail(this.t('editor.message.idTaken', { id }));
      }
      if (error.code === 'stale') {
        this.#fail(this.t('editor.message.stale'));
        return 'stale';
      }
      const tooLong = (['id', 'name'] as const).flatMap((key) =>
        (error.fields[key] ?? []).map((reason) => `${this.t(`editor.${key}`)}: ${reason}`),
      );
      if (tooLong.length > 0) {
        return this.#fail(tooLong.join(' '));
      }
      if (error.errors.length === 0) {
        return this.#fail(this.errorText(error));
      }
      if (this.model === model) {
        this.#serverErrors = error.errors;
        this.#checked = model;
      }
      return this.#fail(error.errors.map((x) => x.message).join('; '));
    } finally {
      this.saving = false;
      this.changed();
    }
  }

  /** Löscht den Workflow mit allen Versionen. */
  async delete(): Promise<boolean> {
    const api = this.#api;
    const id = this.savedId;
    if (!this.deletable || this.saving || api?.deleteDefinition === undefined || id === null) {
      return false;
    }
    this.saving = true;
    this.message = null;
    this.changed();
    try {
      await api.deleteDefinition(id, this.#revision ?? '');
      return true;
    } catch (e) {
      const error = WfApiError.from(e);
      if (error.status === 404) {
        return true; // Schon weg, etwa weil die Antwort eines ersten Versuchs verloren ging.
      }
      this.#fail(deleteRefusal(this.t, error) ?? this.errorText(error));
      return false;
    } finally {
      this.saving = false;
      this.changed();
    }
  }

  /**
   * Verwirft den gespeicherten Entwurf und liefert die Fassung darunter. `gone`: Er war schon weg,
   * etwa weil die Antwort eines ersten Versuchs verloren ging.
   */
  async discard(): Promise<{ readonly below: DefinitionVersion; readonly gone: boolean } | null> {
    const api = this.#api;
    const id = this.savedId;
    if (!this.discardable || this.saving || api?.discardDraft === undefined || id === null) {
      return null;
    }
    this.saving = true;
    this.message = null;
    this.changed();
    try {
      return { below: await api.discardDraft(id, this.#revision ?? ''), gone: false };
    } catch (e) {
      const error = WfApiError.from(e);
      if (error.code !== 'stale') {
        return this.#fail(this.errorText(error));
      }
      const latest = await api.definition(id, new AbortController().signal).catch(() => null);
      return latest !== null && latest.version < (this.version ?? 0)
        ? { below: latest, gone: true }
        : this.#fail(this.t('editor.discard.stale'));
    } finally {
      this.saving = false;
      this.changed();
    }
  }
}

function parseObject(text: string): JsonObject | null {
  try {
    const value: unknown = JSON.parse(text);
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? (value as JsonObject)
      : null;
  } catch {
    return null;
  }
}
