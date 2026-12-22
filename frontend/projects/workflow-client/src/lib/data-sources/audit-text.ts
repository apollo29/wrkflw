import type { AuditEntry } from '../api/models';
import type { WfMessageParams } from '../i18n/format-message';

/** Liefert für einen unbekannten Schlüssel den Schlüssel selbst. */
export type AuditTranslate = (key: string, params?: WfMessageParams) => string;

/** «vor 2 Tagen» und Ähnliches für das Protokoll. */
export function relativeWhen(t: AuditTranslate, at: string, now = Date.now()): string {
  const minutes = Math.floor((now - new Date(at).getTime()) / 60_000);
  if (!(minutes >= 1)) {
    return t('sources.when.now');
  }
  if (minutes < 60) {
    return t('sources.when.minutes', { n: minutes });
  }
  const hours = Math.floor(minutes / 60);
  return hours < 24
    ? t('sources.when.hours', { n: hours })
    : t('sources.when.days', { n: Math.floor(hours / 24) });
}

/** Klartext einer Protokollzeile, ohne Geheimnisse (die stehen nie im Protokoll). */
export function auditText(t: AuditTranslate, e: AuditEntry, now = Date.now()): string {
  const key = `sources.audit.${e.action.split('.').at(-1) ?? e.action}`;
  const known = t(key);
  const changed = Array.isArray(e.detail['changed'])
    ? (e.detail['changed'] as unknown[]).filter((c) => typeof c === 'string')
    : [];
  const text = t('sources.audit.entry', {
    action: known !== key ? known : t('sources.audit.other', { action: e.action }),
    actor: e.actor.name || e.actor.id,
    when: relativeWhen(t, e.at, now),
  });
  return changed.length > 0
    ? text + t('sources.audit.changed', { fields: changed.join(', ') })
    : text;
}
