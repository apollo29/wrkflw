import type { TemplateResult } from 'lit';
import { asText, type Form } from './form';

interface Control<T> {
  readonly id: string;
  readonly hint?: string | null;
  readonly error?: string | null;
  readonly set: (value: T) => void;
}

/**
 * Rolle einer Freigabe oder Aufgabe: eine Auswahl, wenn die Host-App ihre Rollen liefert, sonst ein
 * Textfeld. Eine Rolle, die sie nicht mehr kennt, bleibt stehen; darauf weist `role_unknown` hin.
 */
export function roleField(
  f: Form,
  c: Control<string> & { readonly value: string },
): TemplateResult {
  const { t } = f;
  const { roles } = f.store.catalogs;
  const control = { ...c, label: t('editor.approval.role') };
  if (roles === null) {
    return f.text({ ...control, maxLength: 64 });
  }
  return f.select({
    ...control,
    hint: roles.length === 0 ? t('editor.role.empty') : c.hint,
    error:
      c.value !== '' && !roles.some((r) => r.key === c.value)
        ? t('validation.role_unknown')
        : c.error,
    none: t('editor.role.none'),
    options: roles.map((r) => ({ value: r.key, label: r.label })),
  });
}

/** Frist einer Freigabe oder Aufgabe in ganzen Tagen; `null`: keine. */
export function dueDaysField(
  f: Form,
  { set, value, ...c }: Control<number | null> & { readonly value: unknown },
): TemplateResult {
  return f.text({
    ...c,
    label: f.t('editor.approval.dueDays'),
    type: 'number',
    min: 0,
    max: 365,
    value: asText(value),
    set: (raw) => {
      const days = Math.round(Number(raw));
      set(raw.trim() === '' || !Number.isFinite(days) ? null : days);
    },
  });
}
