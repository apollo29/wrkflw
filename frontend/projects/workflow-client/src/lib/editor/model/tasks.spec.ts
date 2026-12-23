import { emptyStep, fromDefinition, toDefinition } from './definition-mapping';
import { localChecks } from './local-checks';
import { taskKey, taskProblems, taskRows, withTasks } from './tasks';

describe('Aufgaben eines Schritts (#107)', () => {
  const definition = {
    id: 'eintritt',
    name: 'Eintritt',
    startStep: 'vorbereiten',
    steps: {
      vorbereiten: {
        type: 'tasks',
        ui: { title: 'Vorbereiten' },
        tasks: [
          { key: 'konto', title: 'Konto anlegen', role: 'it', dueDays: 3, 'x-host': 1 },
          { key: 'badge', title: 'Badge', role: 'weg' },
        ],
        transitions: [],
      },
    },
  };

  it('liest und schreibt sie, ohne Unbekanntes zu verlieren', () => {
    const model = fromDefinition(definition);
    const step = model.steps[0]!;
    expect(taskRows(step)).toEqual(definition.steps.vorbereiten.tasks);
    const rows = taskRows(step).map((r, i) => (i === 0 ? { ...r, title: 'Konto' } : r));
    const saved = toDefinition({ ...model, steps: [withTasks(step, rows)] }) as typeof definition;
    expect(saved.steps.vorbereiten).toEqual({
      ...definition.steps.vorbereiten,
      tasks: [
        { ...definition.steps.vorbereiten.tasks[0], title: 'Konto' },
        definition.steps.vorbereiten.tasks[1],
      ],
    });
  });

  it('verträgt fehlende und kaputte Listen', () => {
    expect(taskRows(emptyStep('a', 'tasks'))).toEqual([]);
    expect(taskRows({ ...emptyStep('a', 'tasks'), extra: { tasks: ['x', { key: 'k' }] } })).toEqual(
      [{ key: 'k' }],
    );
  });

  it('bildet den Schlüssel aus dem Titel, eindeutig und kurz', () => {
    expect(taskKey('Schlüssel & Badge übergeben', [])).toBe('schluessel_badge_uebergeben');
    expect(taskKey('Café', ['cafe', 'cafe_2'])).toBe('cafe_3');
    expect(taskKey('???', [])).toBe('aufgabe');
    const long = 'a'.repeat(80);
    expect(taskKey(long, [])).toHaveLength(64);
    expect(taskKey(long, ['a'.repeat(64)])).toBe(`${'a'.repeat(62)}_2`);
  });

  it('nennt je Feld, was nicht stimmt', () => {
    const rows = [
      { key: 'a', title: 'A {{ name }}', role: 'it', dueDays: 400 },
      { key: 'a', title: ' ', role: '' },
      { key: '', title: 'x'.repeat(256), role: 'x'.repeat(65), dueDays: 0 },
      { key: 'ok', title: 'Gut', role: 'it' },
    ];
    expect(rows.map((_, i) => taskProblems(rows, i))).toEqual([
      { title: 'placeholder', dueDays: 'range' },
      { key: 'duplicate', title: 'empty', role: 'empty' },
      { key: 'empty', title: 'long', role: 'long' },
      {},
    ]);
  });

  it('weist auf Rollen hin, die die Host-App nicht kennt', () => {
    const model = fromDefinition(definition);
    const context = { hasAction: () => true };
    expect(localChecks(model, context)).toEqual([]);
    expect(localChecks(model, { ...context, hasRole: (r) => r === 'it' })).toEqual([
      { code: 'role_unknown', step: 'vorbereiten', severity: 'hint' },
    ]);
  });
});
