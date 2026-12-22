import type { ApprovalItem } from '../../../workflow-client/src/lib/api/models';

export type {
  Approval,
  ApprovalDecision,
  ApprovalItem,
  ApprovalList,
  PreviousApproval,
  SubmittedField,
} from '../../../workflow-client/src/lib/api/models';

export type Decision = 'approve' | 'reject';

/** «spesen 42» oder leer, wenn der Durchlauf keinen Bezug hat. */
export function subjectText(item: ApprovalItem): string {
  return [item.subjectType, item.subjectId].filter(Boolean).join(' ');
}

/**
 * Nur Web-Adressen der eigenen Herkunft oder einer aus `origins`: Der Wert dahinter stammt aus einer
 * Eingabe und könnte sonst auf eine fremde Seite führen.
 */
export function safeUrl(url: string | null, origins: readonly string[] = []): string | null {
  if (url === null || url === '') {
    return null;
  }
  try {
    const { protocol, origin } = new URL(url, document.baseURI);
    const allowed = origin === location.origin || origins.some((o) => originOf(o) === origin);
    return ['http:', 'https:'].includes(protocol) && allowed ? url : null;
  } catch {
    return null;
  }
}

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
