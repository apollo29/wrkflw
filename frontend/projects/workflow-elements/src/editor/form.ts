import { Fields, type Option } from '../form/fields';
import type { EditorStore, Translate } from './store';

export { type Html, moved, type Option, syncSelects } from '../form/fields';

/** Bedienelemente des Editors; ältere Versionen sind schreibgeschützt. */
export class Form extends Fields {
  constructor(
    readonly store: EditorStore,
    t: Translate,
    focus: (...selectors: readonly string[]) => void,
  ) {
    super(t, focus);
  }

  override get readOnly(): boolean {
    return this.store.readOnly;
  }
}

/** Ein Wert aus `config` als Text; Zahlen und Ja/Nein erscheinen, wie sie dastehen. */
export function asText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? String(value)
    : '';
}

export function asRecord(value: unknown): Readonly<Record<string, unknown>> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export const asList = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

export const token = (name: string): string => `{{${name}}}`;

export const named = (items: readonly { readonly name: string; readonly label: string }[]) =>
  items.map((i): Option => ({ value: i.name, label: `${i.label} (${i.name})` }));

export const byId = (items: readonly { readonly id: string; readonly name: string }[]) =>
  items.map((i): Option => ({ value: i.id, label: `${i.name} (${i.id})` }));
