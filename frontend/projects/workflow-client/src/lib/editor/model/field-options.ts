/** Eine Zeile der Auswahl im Editor: der Eintrag, wie er gespeichert ist, samt unbekannten Angaben. */
export type OptionRow = Readonly<Record<string, unknown>>;

/**
 * Die Einträge einer Auswahl (`type: select`) zum Bearbeiten, auch leere und doppelte. Einfache Texte
 * und die Form Wert → Text erscheinen als `{value, label}`; so speichert der Editor sie nach der ersten
 * Änderung.
 */
export function optionRows(raw: unknown): readonly OptionRow[] {
  if (Array.isArray(raw)) {
    return (raw as unknown[]).flatMap((entry): OptionRow[] => {
      if (typeof entry === 'string') {
        return [{ value: entry, label: entry }];
      }
      return entry !== null && typeof entry === 'object' && !Array.isArray(entry)
        ? [entry as OptionRow]
        : [];
    });
  }
  return raw !== null && typeof raw === 'object'
    ? Object.entries(raw).flatMap(([value, label]): OptionRow[] =>
        typeof label === 'string' ? [{ value, label }] : [],
      )
    : [];
}

/** Wert oder Beschriftung als Text; was kein einzelner Wert ist, gilt als leer. */
export function optionText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? String(value)
    : '';
}

export type OptionProblem = 'option_empty' | 'option_duplicate';

/** Was mit dem Wert einer Zeile nicht stimmt; bei doppelten trifft es die späteren. */
export function optionProblem(rows: readonly OptionRow[], index: number): OptionProblem | null {
  const value = optionText(rows[index]?.['value']);
  if (value.trim() === '') {
    return 'option_empty';
  }
  return rows.slice(0, index).some((r) => optionText(r['value']) === value)
    ? 'option_duplicate'
    : null;
}
