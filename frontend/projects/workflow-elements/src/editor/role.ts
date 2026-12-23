import type { TemplateResult } from 'lit';
import type { Form } from './form';

/**
 * Rolle einer Freigabe oder Aufgabe: eine Auswahl, wenn die Host-App ihre Rollen liefert, sonst ein
 * Textfeld. Eine Rolle, die sie nicht mehr kennt, bleibt stehen; darauf weist `role_unknown` hin.
 */
export function roleField(
  f: Form,
  c: {
    readonly id: string;
    readonly value: string;
    readonly set: (role: string) => void;
    readonly hint?: string;
  },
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
      c.value !== '' && !roles.some((r) => r.key === c.value) ? t('validation.role_unknown') : null,
    none: t('editor.role.none'),
    options: roles.map((r) => ({ value: r.key, label: r.label })),
  });
}
