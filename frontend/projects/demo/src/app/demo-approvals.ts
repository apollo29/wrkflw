import type {
  Approval,
  ApprovalDecision,
  ApprovalItem,
  SubmittedField,
} from '@apollo29/workflow-client';

/*
 * Freigaben im Ersatz-Backend: drei eingereichte Spesen mit den zwei Stufen des Ablaufs `spesen`.
 * Rolle und Vier-Augen-Prinzip stark vereinfacht; die echten Regeln stehen in `docs/freigaben.md`.
 */

const LEVELS = [
  { role: 'leitung', step: 'freigabe_leitung', title: 'Spesen: Freigabe Leitung' },
  { role: 'finanzen', step: 'freigabe_finanzen', title: 'Spesen: Freigabe Finanzen' },
] as const;
const NAMES: Readonly<Record<string, string>> = {
  leitung: 'Kim (Leitung)',
  finanzen: 'Robin (Finanzen)',
};

export interface StoredExpense {
  readonly number: number;
  readonly purpose: string;
  readonly amount: number;
  readonly submittedBy: string;
  readonly requestedAt: string;
  readonly dueAt: string;
  /** Ein Eintrag je entschiedener Stufe. */
  readonly decisions: ApprovalDecision[];
}

export function seedExpenses(): StoredExpense[] {
  const day = (n: number): string => new Date(Date.now() + n * 86_400_000).toISOString();
  const expense = (
    number: number,
    purpose: string,
    amount: number,
    submittedBy: string,
    due: number,
  ) => ({
    number,
    purpose,
    amount,
    submittedBy,
    requestedAt: day(due - 7),
    dueAt: day(due),
    decisions: [],
  });
  return [
    expense(1, 'Hotel Bern', 240, 'team', -1),
    expense(2, 'Fachbuch', 60, 'leitung', 3),
    expense(3, 'Bahnbillett', 84, 'team', 5),
  ];
}

interface Failure {
  readonly status: number;
  readonly code: string;
  readonly message: string;
}

const OPEN: ApprovalDecision = { state: 'open', decidedAt: null, decidedBy: null, comment: null };

const rejected = (e: StoredExpense): boolean => e.decisions.at(-1)?.state === 'rejected';
/** Stufe, die gerade wartet (ab 0), oder `null`, wenn der Durchlauf beendet ist. */
const openLevel = (e: StoredExpense): number | null =>
  rejected(e) || e.decisions.length >= LEVELS.length ? null : e.decisions.length;
const status = (e: StoredExpense) =>
  rejected(e) ? 'rejected' : openLevel(e) === null ? 'completed' : 'waiting_event';

function item(e: StoredExpense, level: number): ApprovalItem {
  return {
    id: e.number * 10 + level,
    instanceId: `demo-spesen-${e.number}`,
    definitionId: 'spesen',
    definitionName: 'Spesen',
    ...LEVELS[level]!,
    level: level + 1,
    subjectType: 'person',
    subjectId: e.submittedBy,
    requestedAt: e.requestedAt,
    dueAt: e.dueAt,
    overdue: openLevel(e) === level && new Date(e.dueAt).getTime() < Date.now(),
  };
}

function view(e: StoredExpense, level: number, person: string): Approval {
  const field = { step: 'formular', type: 'text' };
  const fields: SubmittedField[] = [
    { ...field, name: 'zweck', label: 'Zweck', value: e.purpose },
    { ...field, name: 'betrag', label: 'Betrag in Franken', type: 'number', value: e.amount },
    { ...field, name: 'iban', label: 'IBAN', hidden: true },
  ];
  const blockedReason =
    openLevel(e) !== level
      ? 'not_open'
      : LEVELS[level]!.role !== person
        ? 'role'
        : e.submittedBy === person
          ? 'submitter'
          : null;
  return {
    ...item(e, level),
    ...(e.decisions[level] ?? OPEN),
    instanceStatus: status(e),
    canDecide: blockedReason === null,
    blockedReason,
    fields,
    previous: e.decisions
      .slice(0, level)
      .map((d, i) => ({ ...d, ...LEVELS[i]!, id: e.number * 10 + i, level: i + 1 })),
  };
}

export function demoApprovals(
  expenses: StoredExpense[],
  person: string,
  path: readonly string[],
  method: string,
  comment: string | null,
): { readonly body: unknown } | Failure {
  if (path.length === 1) {
    const approvals = expenses
      .filter((e) => LEVELS[openLevel(e) ?? -1]?.role === person)
      .map((e) => item(e, openLevel(e)!));
    return { body: { approvals, total: approvals.length } };
  }
  const id = Number(path[1]);
  const level = id % 10;
  const expense = expenses.find((e) => e.number === Math.floor(id / 10));
  // Wie die Engine: ohne Rolle (und ohne Admin-Recht) gibt es die Freigabe nicht.
  if (
    !expense ||
    !LEVELS[level] ||
    level > expense.decisions.length ||
    (person !== '' && LEVELS[level].role !== person)
  ) {
    return { status: 404, code: 'not_found', message: 'Diese Freigabe gibt es nicht.' };
  }
  const approval = view(expense, level, person);
  if (method === 'GET') {
    return { body: approval };
  }
  if (!approval.canDecide) {
    return approval.blockedReason === 'not_open'
      ? { status: 409, code: 'invalid_state', message: 'Schon entschieden.' }
      : { status: 403, code: 'approval_denied', message: 'Hier ist kein Entscheid möglich.' };
  }
  expense.decisions.push({
    state: path[2] === 'approve' ? 'approved' : 'rejected',
    decidedAt: new Date().toISOString(),
    decidedBy: { id: person, name: NAMES[person] ?? person },
    comment,
  });
  return {
    body: { id: approval.instanceId, status: status(expense), currentStep: approval.step },
  };
}
