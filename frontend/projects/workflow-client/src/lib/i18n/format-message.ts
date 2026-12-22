export type WfMessageParams = Readonly<Record<string, string | number>>;

/** Setzt `{name}`-Platzhalter ein; unbekannte bleiben stehen, damit Fehler auffallen. */
export function formatMessage(text: string, params?: WfMessageParams): string {
  if (!params) {
    return text;
  }
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
