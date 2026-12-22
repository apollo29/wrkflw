import type { InstanceStatus } from '../../../workflow-client/src/lib/api/models';

export type Decision = 'approve' | 'reject';

/** Eine Zeile in «Meine Freigaben» (`docs/schema/step-ui.v1.json`, `approvalItem`). */
export interface ApprovalItem {
  readonly id: number;
  readonly instanceId: string;
  readonly definitionId: string;
  readonly definitionName: string;
  readonly step: string;
  readonly title: string;
  readonly role: string;
  readonly level: number;
  readonly subjectType: string | null;
  readonly subjectId: string | null;
  readonly requestedAt: string;
  readonly dueAt: string | null;
  readonly overdue: boolean;
}

export interface ApprovalList {
  readonly approvals: readonly ApprovalItem[];
  readonly total: number;
}

export interface ApprovalDecision {
  readonly state: 'open' | 'approved' | 'rejected' | 'skipped';
  readonly decidedAt: string | null;
  readonly decidedBy: { readonly id: string; readonly name: string } | null;
  readonly comment: string | null;
}

/** Eine eingereichte Angabe; bei `hidden` gibt der Server den Wert nicht aus. */
export interface SubmittedField {
  readonly name: string;
  readonly step: string;
  readonly label: string;
  readonly type: string;
  readonly options?: unknown;
  readonly value?: unknown;
  readonly hidden?: true;
}

export interface PreviousApproval extends ApprovalDecision {
  readonly id: number;
  readonly step: string;
  readonly title: string;
  readonly role: string;
  readonly level: number;
}

/** Freigabe mit allem, was es zum Entscheiden braucht. */
export interface Approval extends ApprovalItem, ApprovalDecision {
  readonly instanceStatus: InstanceStatus;
  readonly canDecide: boolean;
  readonly blockedReason: 'role' | 'submitter' | 'other_level' | 'not_open' | null;
  readonly fields: readonly SubmittedField[];
  readonly previous: readonly PreviousApproval[];
}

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
