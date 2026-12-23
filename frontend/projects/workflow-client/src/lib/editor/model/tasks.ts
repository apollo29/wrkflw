import type { EditorStep } from './definition-mapping';

/** Eine Aufgabe, wie sie gespeichert ist, samt Angaben, die der Editor nicht kennt. */
export type TaskRow = Readonly<Record<string, unknown>>;

/** Grenzen der Engine (`TaskSteps`). */
export const TASKS_MAX = 50;
const LIMITS = { key: 64, title: 255, role: 64 } as const;
const DUE_DAYS_MAX = 365;

/** Die Aufgaben eines Schritts der Art `tasks` (#107); sie stehen im Modell unverändert unter `extra`. */
export function taskRows(step: EditorStep): readonly TaskRow[] {
  const raw = step.extra?.['tasks'];
  return Array.isArray(raw)
    ? (raw as unknown[]).filter(
        (entry): entry is TaskRow =>
          entry !== null && typeof entry === 'object' && !Array.isArray(entry),
      )
    : [];
}

export function withTasks(step: EditorStep, tasks: readonly TaskRow[]): EditorStep {
  return { ...step, extra: { ...step.extra, tasks } };
}

export const taskText = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Schlüssel aus dem Titel: nur Kleinbuchstaben, Ziffern und `_`, eindeutig neben `taken`. */
export function taskKey(title: string, taken: readonly string[]): string {
  const base =
    title
      .toLowerCase()
      .replace(/[äöüß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[c] ?? c)
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, LIMITS.key) || 'aufgabe';
  let key = base;
  for (let n = 2; taken.includes(key); n++) {
    const suffix = `_${n}`;
    key = base.slice(0, LIMITS.key - suffix.length) + suffix;
  }
  return key;
}

export type TaskProblem = 'empty' | 'long' | 'duplicate' | 'placeholder' | 'range';

/** Was an einer Aufgabe nicht stimmt, je Feld; dieselben Regeln prüft die Engine. */
export function taskProblems(
  rows: readonly TaskRow[],
  index: number,
): Readonly<Partial<Record<'key' | 'title' | 'role' | 'dueDays', TaskProblem>>> {
  const row = rows[index] ?? {};
  const out: Partial<Record<'key' | 'title' | 'role' | 'dueDays', TaskProblem>> = {};
  for (const name of ['key', 'title', 'role'] as const) {
    const value = taskText(row[name]).trim();
    if (value === '') {
      out[name] = 'empty';
    } else if ([...value].length > LIMITS[name]) {
      out[name] = 'long';
    } else if (name === 'title' && value.includes('{{')) {
      out[name] = 'placeholder';
    } else if (
      name === 'key' &&
      rows.slice(0, index).some((r) => taskText(r['key']).trim() === value)
    ) {
      out[name] = 'duplicate';
    }
  }
  const days = row['dueDays'];
  if (typeof days === 'number' && (days < 0 || days > DUE_DAYS_MAX)) {
    out.dueDays = 'range';
  }
  return out;
}
