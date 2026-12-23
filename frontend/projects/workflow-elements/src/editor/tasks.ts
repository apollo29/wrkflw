import { html, nothing, type TemplateResult } from 'lit';
import type { EditorStep } from '../../../workflow-client/src/lib/editor/model/definition-mapping';
import {
  taskKey,
  taskProblems,
  type TaskRow,
  taskRows,
  TASKS_MAX,
  taskText,
  withTasks,
} from '../../../workflow-client/src/lib/editor/model/tasks';
import { type Form, moved } from './form';
import { dueDaysField, roleField } from './role';

/** Aufgaben eines Schritts (#107): je Zeile Titel, Rolle, Frist und Schlüssel. */
export function renderTasks(f: Form, step: EditorStep): TemplateResult {
  const { store, t } = f;
  const rows = taskRows(step);
  const change = (update: (list: readonly TaskRow[]) => readonly TaskRow[]): void =>
    store.updateStep(step.name, (s) => withTasks(s, update(taskRows(s))));
  const id = (n: number): string => `task-${n}`;
  /** Eben hinzugefügt: Noch fehlt nichts, und der Schlüssel folgt dem ersten Titel. */
  const fresh = (key: string): string => `${step.name}|task|${key}`;

  const add = (): void => {
    const key = taskKey(
      '',
      rows.map((r) => taskText(r['key'])),
    );
    store.setChoice(fresh(key), 'new');
    change((list) => [...list, { key, title: '', role: '' }]);
  };

  const row = (task: TaskRow, i: number): TemplateResult => {
    const key = taskText(task['key']);
    const title = taskText(task['title']);
    const name = title.trim() || t('editor.tasks.item', { n: i + 1 });
    const isNew = store.choice(fresh(key)) !== undefined;
    const problems = taskProblems(rows, i);
    const error = (field: keyof typeof problems): string | null => {
      const problem = problems[field];
      return problem === undefined || (isNew && problem === 'empty')
        ? null
        : t(`editor.tasks.problem.${problem}`);
    };
    const set = (part: TaskRow): void =>
      change((list) => list.map((x, n) => (n === i ? { ...x, ...part } : x)));
    /** Danach bleibt der Schlüssel, auch wenn der Titel ändert: Er steht im Verlauf. */
    const settle = (): void => {
      if (isNew && title.trim() !== '') {
        store.setChoice(fresh(key), undefined);
        set({
          key: taskKey(
            title,
            rows.filter((_, n) => n !== i).map((r) => taskText(r['key'])),
          ),
        });
      }
    };
    return html`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${t('editor.tasks.item', { n: i + 1 })}
      data-task=${i}
      @focusout=${(e: FocusEvent) =>
        (e.target as HTMLElement).id === `${id(i)}-title` ? settle() : undefined}
    >
      ${f.text({
        id: `${id(i)}-title`,
        label: t('editor.tasks.title'),
        error: error('title'),
        value: title,
        set: (next) => set({ title: next }),
      })}
      ${roleField(f, {
        id: `${id(i)}-role`,
        value: taskText(task['role']),
        hint: i === 0 ? t('editor.tasks.role.hint') : null,
        error: error('role'),
        set: (role) => set({ role }),
      })}
      ${dueDaysField(f, {
        id: `${id(i)}-due`,
        value: task['dueDays'],
        hint: i === 0 ? t('editor.tasks.dueDays.hint') : null,
        error: error('dueDays'),
        set: (dueDays) =>
          change((list) =>
            list.map((x, n) => {
              const { dueDays: _, ...rest } = x;
              return n !== i ? x : dueDays === null ? rest : { ...rest, dueDays };
            }),
          ),
      })}
      ${f.text({
        id: `${id(i)}-key`,
        label: t('editor.tasks.key'),
        hint: i === 0 ? t('editor.tasks.key.hint') : null,
        error: error('key'),
        mono: true,
        value: key,
        set: (next) => set({ key: next }),
      })}
      <div class="tools wide">
        ${f.order(id, i, rows.length, name, (to) => change((list) => moved(list, i, to)))}
        ${f.remove(
          t('editor.tasks.remove', { name }),
          () => change((list) => list.filter((_, n) => n !== i)),
          'task-add',
        )}
      </div>
    </div>`;
  };

  return html`<section class="block" aria-labelledby="tasks-title">
    <h4 id="tasks-title" part="subtitle">${t('editor.tasks.heading')}</h4>
    ${f.hint(t(rows.length === 0 ? 'editor.tasks.empty' : 'editor.tasks.hint'))} ${rows.map(row)}
    ${
      rows.length < TASKS_MAX
        ? f.add('task-add', t('editor.tasks.add'), add, `${id(rows.length)}-title`)
        : nothing
    }
  </section>`;
}
