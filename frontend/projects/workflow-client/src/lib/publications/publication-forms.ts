import type { DefinitionVersion, JsonObject, Publication, PublicationInput } from '../api/models';
import type { FormErrors } from '../data-sources/data-source-forms';

/** Eine Startangabe des Workflows, wie das Formular sie zeigt. */
export interface StartInput {
  readonly name: string;
  readonly label: string;
  readonly required: boolean;
  readonly example: string;
}

/** Was eine Veröffentlichung aus der Definition braucht. */
export interface PublicationFacts {
  readonly inputs: readonly StartInput[];
  /** Schritte, die Daten schreiben: Über die Adresse lösen sie jetzt auch Unbekannte aus. */
  readonly writeSteps: readonly string[];
}

/** Bearbeitbarer Stand; `validUntil` leer heisst unbefristet. */
export interface PublicationDraft {
  readonly name: string;
  readonly definitionId: string;
  readonly title: string;
  readonly description: string;
  readonly active: boolean;
  readonly validUntil: string;
  readonly fixedInputs: Readonly<Record<string, string>>;
  readonly urlInputs: readonly string[];
}

export type PublicationStatus = 'active' | 'off' | 'expired';

/** Wie in der Engine: Kleinbuchstaben und Ziffern, einzelne Bindestriche dazwischen. */
const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NAME_MAX = 64;

/** Ein neuer Eintrag startet ausgeschaltet: Er soll erst nach dem Prüfen live gehen. */
export function publicationDraft(p: Publication | null): PublicationDraft {
  return {
    name: p?.name ?? '',
    definitionId: p?.definitionId ?? '',
    title: p?.title ?? '',
    description: p?.description ?? '',
    active: p?.active ?? false,
    validUntil: p?.validUntil ?? '',
    fixedInputs: { ...(p?.fixedInputs ?? {}) },
    urlInputs: [...(p?.urlInputs ?? [])],
  };
}

/** «Aus Adresse erlaubt» an: Ein fester Wert für dieselbe Angabe fällt weg. */
export function setFromUrl(d: PublicationDraft, input: string, on: boolean): PublicationDraft {
  const fixedInputs = { ...d.fixedInputs };
  if (on) {
    delete fixedInputs[input];
  }
  const urlInputs = d.urlInputs.filter((i) => i !== input);
  return { ...d, fixedInputs, urlInputs: on ? [...urlInputs, input] : urlInputs };
}

/** Ein fester Wert schliesst «aus Adresse» aus; ein leerer Wert gilt als nicht gesetzt. */
export function setFixedValue(d: PublicationDraft, input: string, value: string): PublicationDraft {
  const fixedInputs = { ...d.fixedInputs };
  if (value === '') {
    delete fixedInputs[input];
    return { ...d, fixedInputs };
  }
  fixedInputs[input] = value;
  return { ...d, fixedInputs, urlInputs: d.urlInputs.filter((i) => i !== input) };
}

/** Vergleichbarer Stand für «ungespeichert», unabhängig von der Reihenfolge. */
export function draftKey(d: PublicationDraft): string {
  const fixed = Object.keys(d.fixedInputs)
    .sort()
    .map((k) => [k, d.fixedInputs[k]]);
  return JSON.stringify({ ...d, fixedInputs: fixed, urlInputs: [...d.urlInputs].sort() });
}

/**
 * Was an die Engine geht: getrimmt, ohne leere Werte. Sind die Startangaben bekannt,
 * fallen auch Werte für Angaben weg, die der Workflow nicht (mehr) hat.
 */
export function toPublicationInput(
  d: PublicationDraft,
  declared: readonly string[] | null,
): PublicationInput {
  const known = (input: string): boolean => declared === null || declared.includes(input);
  const fixedInputs: Record<string, string> = {};
  for (const [input, value] of Object.entries(d.fixedInputs)) {
    const text = value.trim();
    if (text !== '' && known(input)) {
      fixedInputs[input] = text;
    }
  }
  const validUntil = d.validUntil.trim();
  return {
    name: d.name.trim(),
    definitionId: d.definitionId,
    title: d.title.trim(),
    description: d.description.trim(),
    active: d.active,
    validUntil: validUntil === '' ? null : validUntil,
    fixedInputs,
    urlInputs: d.urlInputs.filter(known),
  };
}

/** Dieselben Regeln wie die Engine; Feld → Schlüssel des Nachrichtenkatalogs. */
export function validatePublication(
  d: PublicationDraft,
  inputs: readonly StartInput[] | null,
): FormErrors {
  const errors: FormErrors = {};
  const name = d.name.trim();
  if (name.length > NAME_MAX || !NAME_PATTERN.test(name)) {
    errors['name'] = 'publications.name.invalid';
  }
  if (d.definitionId === '') {
    errors['definitionId'] = 'publications.workflow.missing';
  }
  if (d.validUntil.trim() !== '' && !isDate(d.validUntil.trim())) {
    errors['validUntil'] = 'publications.validUntil.invalid';
  }
  for (const input of inputs ?? []) {
    const fixed = (d.fixedInputs[input.name] ?? '').trim() !== '';
    if (input.required && !fixed && !d.urlInputs.includes(input.name)) {
      errors[`inputs.${input.name}`] = 'publications.inputs.uncovered';
    }
  }
  return errors;
}

/** Aus hat Vorrang vor abgelaufen; der letzte gültige Tag zählt noch. */
export function publicationStatus(
  p: Pick<Publication, 'active' | 'validUntil'>,
  today: string,
): PublicationStatus {
  if (!p.active) {
    return 'off';
  }
  return p.validUntil !== null && p.validUntil < today ? 'expired' : 'active';
}

/** Datum im Format `YYYY-MM-DD`, in der Zeitzone des Browsers. */
export function localDate(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Beispiel mit den Angaben, die aus der Adresse kommen dürfen; null ohne solche. */
export function exampleUrl(url: string, urlInputs: readonly string[]): string | null {
  if (urlInputs.length === 0) {
    return null;
  }
  return `${url}?${urlInputs.map((i) => `${encodeURIComponent(i)}=…`).join('&')}`;
}

/** Startangaben und schreibende Schritte aus der neuesten Fassung des Workflows. */
export function publicationFacts(version: DefinitionVersion): PublicationFacts {
  const definition = version.definition;
  const inputs: StartInput[] = [];
  for (const raw of Array.isArray(definition['inputs']) ? definition['inputs'] : []) {
    const input = asObject(raw);
    const name = text(input['name']);
    if (name === '') {
      continue;
    }
    inputs.push({
      name,
      label: text(input['label']) || name,
      required: input['required'] === true,
      example: text(input['beispiel']),
    });
  }
  const writeSteps = Object.entries(asObject(definition['steps']))
    .filter(([, step]) => asObject(step)['action'] === 'write_data')
    .map(([name]) => name);
  return { inputs, writeSteps };
}

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function asObject(value: unknown): JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}
