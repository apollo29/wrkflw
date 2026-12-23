import type { CurrentStep, JsonObject } from '../api/models';

export type RunnerFieldType =
  'text' | 'number' | 'date' | 'select' | 'boolean' | 'file' | 'display';

export interface RunnerField {
  readonly name: string;
  readonly label: string;
  readonly type: RunnerFieldType;
  /** Datei-Prüfung der Host-App (nur bei `file`). */
  readonly handler: string | null;
  /** Pflichtfeld (ADR 15); die Engine prüft, hier nur die Markierung. */
  readonly required: boolean;
  /** Bei `select` die Auswahl, sonst Beschriftungen zu Werten; fehlt, wenn das Feld keine hat. */
  readonly options?: readonly FieldOption[];
}

/** Eine Beschriftung aus `options`; `value` ist der Wert als Text. */
export interface FieldOption {
  readonly value: string;
  readonly label: string;
}

/** Abfrage, solange der Durchlauf im Hintergrund läuft. */
export const RUNNER_POLL_MS = 800;
export const RUNNER_POLL_LIMIT_MS = 120_000;

export interface StepUi {
  readonly title: string;
  readonly description: string;
  readonly template: string | null;
  readonly fields: readonly RunnerField[];
}

export type RunnerValues = Readonly<Record<string, string | boolean>>;

export type RunnerState = 'loading' | 'interactive' | 'running' | 'waiting' | 'finished';

const TYPES: readonly RunnerFieldType[] = [
  'text',
  'number',
  'date',
  'select',
  'boolean',
  'file',
  'display',
];

/** Ein Bestätigungscode darf mit 0 beginnen und bleibt darum immer Text. */
const OTP_CODE = 'otpCode';

const str = (value: unknown): string => (typeof value === 'string' ? value : '');

const isScalar = (value: unknown): value is string | number | boolean =>
  typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';

/**
 * `options` nach dem Vertrag (docs/schritt-ui.md): Wert → Text oder eine Liste. Ein einfacher
 * Text in der Liste gehört zum Wert seiner Position, denn die API gibt `{"0": …, "1": …}`
 * als Liste aus.
 */
export function parseOptions(raw: unknown): readonly FieldOption[] {
  if (Array.isArray(raw)) {
    return (raw as unknown[]).flatMap((entry, index): FieldOption[] => {
      if (typeof entry === 'string') {
        return [{ value: String(index), label: entry }];
      }
      const { value, label } = (entry ?? {}) as Record<string, unknown>;
      return isScalar(value) ? [{ value: String(value), label: str(label) || String(value) }] : [];
    });
  }
  return raw && typeof raw === 'object'
    ? Object.entries(raw).flatMap(([value, label]): FieldOption[] =>
        typeof label === 'string' ? [{ value, label }] : [],
      )
    : [];
}

/**
 * Was eine Auswahl (`type: select`) anbietet. Anders als bei {@link parseOptions} ist ein einfacher
 * Text in einer Liste hier selbst der Wert. Leere und doppelte Werte entfallen; ohne brauchbare
 * Einträge ist das Feld ein Textfeld.
 */
export function parseChoices(raw: unknown): readonly FieldOption[] {
  const all = parseOptions(
    Array.isArray(raw)
      ? (raw as unknown[]).map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
      : raw,
  );
  const seen = new Set(['']);
  return all.flatMap(({ value, label }) => {
    const key = value.trim() === '' ? '' : value;
    return seen.has(key) ? [] : (seen.add(key), [{ value, label: label || value }]);
  });
}

/** `JJJJ-MM-TT` und ein Tag, den es gibt? */
export function isDate(value: string): boolean {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(`${value}T00:00:00Z`) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

/** Beschriftung eines Werts oder `null`, wenn es keine gibt. */
export function optionLabel(
  options: readonly FieldOption[] | undefined,
  value: unknown,
): string | null {
  if (!isScalar(value)) {
    return null;
  }
  return options?.find((o) => o.value === String(value))?.label || null;
}

/** Die Oberfläche, die ein Schritt selbst beschreibt (F-50); fremde Formen werden übergangen. */
export function parseStepUi(ui: JsonObject | null | undefined): StepUi {
  const data = ui && typeof ui === 'object' ? ui : {};
  const raw = Array.isArray(data['fields']) ? (data['fields'] as unknown[]) : [];
  const fields: RunnerField[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    const f = entry as Record<string, unknown>;
    const name = str(f['name']).trim();
    if (name === '' || name.startsWith('__')) {
      continue;
    }
    const known = TYPES.includes(f['type'] as RunnerFieldType)
      ? (f['type'] as RunnerFieldType)
      : 'text';
    const choices = known === 'select' ? parseChoices(f['options']) : [];
    const type =
      (known === 'select' && choices.length === 0) ||
      (name === OTP_CODE && ['number', 'date', 'select'].includes(known))
        ? 'text'
        : known;
    const options = type === 'select' ? choices : parseOptions(f['options']);
    fields.push({
      name,
      label: str(f['label']).trim() || name,
      type,
      handler: type === 'file' ? str(f['handler']) || null : null,
      required: f['required'] === true && type !== 'display',
      ...(options.length > 0 ? { options } : {}),
    });
  }
  return {
    title: str(data['title']),
    description: str(data['description']),
    template: str(data['template']) || str(data['templateId']) || null,
    fields,
  };
}

function truthy(value: unknown): boolean {
  if (typeof value === 'string') {
    return ['1', 'true', 'ja', 'wahr', 'yes'].includes(value.trim().toLowerCase());
  }
  return value === true || value === 1;
}

/** Vorbelegung aus dem Kontext, damit «zurück» die Eingaben behält. */
export function initialValues(
  fields: readonly RunnerField[],
  context: JsonObject,
): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (const f of fields) {
    const value = context[f.name];
    if (f.type === 'display' || value === undefined || value === null) {
      continue;
    }
    if (f.type === 'boolean') {
      out[f.name] = truthy(value);
    } else if (typeof value === 'number') {
      // 1e-7 nähme ein Zahlenfeld nicht wieder an.
      const text = String(value);
      out[f.name] = text.includes('e-') ? value.toFixed(15).replace(/0+$/, '') : text;
    } else if (typeof value === 'string' || (f.type === 'select' && typeof value === 'boolean')) {
      out[f.name] = String(value);
    }
  }
  return out;
}

/** Was mit dem Ereignis geht: nur Eingabefelder (F-51); Datei-Felder nur mit Wert. */
export function payloadFor(
  fields: readonly RunnerField[],
  values: RunnerValues,
): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (const f of fields) {
    const value = values[f.name];
    switch (f.type) {
      case 'display':
        break;
      case 'boolean':
        out[f.name] = value === true;
        break;
      case 'file':
        if (typeof value === 'string' && value !== '') {
          out[f.name] = value;
        }
        break;
      default:
        out[f.name] = typeof value === 'string' ? value : '';
    }
  }
  return out;
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
}

/** Seitenvorlage mit Platzhaltern; Werte werden escaped (F-53). */
export function renderTemplate(html: string, context: JsonObject): string {
  return html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) => {
    const value = context[key];
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
      ? escapeHtml(String(value))
      : '';
  });
}

/** Anzeige-Feld: Text, Zahl oder Ja/Nein; sonst nichts (Objekte nicht roh zeigen). */
export function displayValue(value: unknown): string | boolean | null {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    return String(value);
  }
  return typeof value === 'string' && value !== '' ? value : null;
}

/** Zustand für die Anzeige (F-22, F-23). */
export function runnerState(step: CurrentStep | null): RunnerState {
  if (step === null) {
    return 'loading';
  }
  if (step.finished) {
    return 'finished';
  }
  if (step.interactive && step.status === 'waiting_event') {
    return 'interactive';
  }
  return step.status === 'running' ? 'running' : 'waiting';
}

/** Schlüssel des Texts für einen Schritt ohne Formular. */
export function stateMessageKey(step: CurrentStep, stillRunning = false): string {
  if (step.finished) {
    return `status.instance.finishedText.${step.status}`;
  }
  if (step.status === 'running' && stillRunning) {
    return 'runner.stillRunning';
  }
  if (step.status === 'waiting_event' && !step.interactive) {
    switch (step.type) {
      case 'approval':
        return 'runner.waitingApproval';
      case 'tasks':
        return 'runner.waitingTasks';
      default:
        return 'runner.waitingSub';
    }
  }
  return `status.instance.waitingText.${step.status}`;
}

/** Schlüssel für ein Ereignis (Q-04). */
export function newEventKey(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  return `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
