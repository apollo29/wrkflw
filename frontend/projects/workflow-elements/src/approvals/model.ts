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

/** Nur Web-Adressen: Der Wert dahinter stammt aus einer Eingabe. */
export function safeUrl(url: string | null): string | null {
  if (url === null || url === '') {
    return null;
  }
  try {
    return ['http:', 'https:'].includes(new URL(url, document.baseURI).protocol) ? url : null;
  } catch {
    return null;
  }
}
