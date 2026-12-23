import type { JsonObject } from '../../workflow-client/src/lib/api/models';
import type { WfApiError } from './api';
import type { ConfirmOptions } from './confirm';

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** Nutzlast von `wf-definition-deleted`. */
export interface WfDefinitionDeletedDetail {
  readonly definitionId: string;
  readonly name: string;
}

/** Rückfrage vor dem Löschen; sie sagt, was von den Durchläufen bleibt. */
export function deleteQuestion(t: Translate, name: string, runs: number): ConfirmOptions {
  return {
    title: t('workflow.delete.title', { name }),
    text: `${t('workflow.delete.text')}${runs === 0 ? '' : ` ${t(runs === 1 ? 'workflow.delete.run' : 'workflow.delete.runs', { n: runs })}`}`,
    confirm: t('workflow.delete'),
    cancel: t('action.cancel'),
  };
}

/** Warum es nicht ging; `null`, wenn es keine Ablehnung der Engine ist. */
export function deleteRefusal(t: Translate, { code, details }: WfApiError): string | null {
  if (code === 'stale') {
    return t('workflow.delete.stale');
  }
  const reason = code === 'not_deletable' ? details['reason'] : null;
  if (reason === 'active') {
    return t('workflow.delete.active');
  }
  if (reason === 'not_ready') {
    return t('workflow.delete.notReady');
  }
  if (reason === 'open_instances') {
    const open = (['running', 'failed'] as const)
      .filter((key) => Number(details[key]) > 0)
      .map((key) => t(`workflow.delete.open.${key}`, { n: Number(details[key]) }));
    return t('workflow.delete.open', { list: open.join(', ') });
  }
  if (reason === 'used') {
    const list = <T>(key: string): readonly T[] => (details[key] ?? []) as readonly T[];
    const used = [
      ...list<JsonObject>('workflows').map((w) =>
        t('workflow.delete.used.workflow', {
          id: String(w['definitionId']),
          version: Number(w['version']),
          step: String(w['step']),
        }),
      ),
      ...list<JsonObject>('triggers').map((x) =>
        t('workflow.delete.used.trigger', { name: String(x['name'] || x['id']) }),
      ),
      ...list<string>('publications').map((name) =>
        t('workflow.delete.used.publication', { name }),
      ),
    ];
    return t('workflow.delete.used', { list: used.join(', ') });
  }
  return null;
}
