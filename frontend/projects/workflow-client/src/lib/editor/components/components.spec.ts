import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideWorkflowAdmin } from '../../config/config';
import { fromDefinition, toDefinition } from '../model/definition-mapping';
import { EditorStore } from '../state/editor-store';
import { WfActionFields } from './action-fields';
import { WfEditorSide } from './side-panel';
import { WfStepDetail } from './step-detail';

@Component({
  imports: [WfEditorSide, WfStepDetail],
  providers: [EditorStore],
  template: `<wf-editor-side /><wf-step-detail />`,
})
class Host {
  readonly store = inject(EditorStore);
}

function setup(definition: Record<string, unknown>, selected: string) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideWorkflowAdmin({ apiBaseUrl: '/api' }),
    ],
  });
  const fixture = TestBed.createComponent(Host);
  const store = fixture.componentInstance.store;
  store.model.set(fromDefinition(definition));
  store.selected.set(selected);
  return { fixture, store, el: fixture.nativeElement as HTMLElement };
}

function type(input: HTMLInputElement | HTMLSelectElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
}

const FLOW = {
  id: 'f',
  startStep: 'laden',
  steps: {
    laden: { action: 'check_data', transitions: [{ to: 'ja' }] },
    ja: { type: 'interactive', transitions: [{ to: 'ende', event: 'submit', label: 'Weiter' }] },
    ende: { action: 'send_email', transitions: [] },
  },
};

describe('editor components', () => {
  it('«Bedingung…» opens the assistant, which builds the expression (9.14, E-26)', async () => {
    const { fixture, store, el } = setup(FLOW, 'laden');
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="transition-else"]')).not.toBeNull();
    const button = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Bedingung…'),
    )!;
    button.click();
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="transition-card"]')).not.toBeNull();
    type(el.querySelector<HTMLInputElement>('[data-testid="condition-field"]')!, 'antrag_betrag');
    type(el.querySelector<HTMLSelectElement>('select[aria-label="Vergleich"]')!, '>');
    type(el.querySelector<HTMLInputElement>('[data-testid="condition-value"]')!, '1000');
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="condition-expression"]')?.textContent?.trim()).toBe(
      "context['antrag_betrag'] > 1000",
    );
    expect(store.model().steps[0]?.transitions[0]?.condition).toEqual({
      field: 'antrag_betrag',
      op: '>',
      value: '1000',
    });
  });

  /**
   * Die Sonst-Zeile ergab sich aus dem leeren Feld; nur Karten, die per «Bedingung…»
   * geöffnet wurden, standen auf einer Ausnahmeliste der Komponente. Jede andere Karte
   * fiel beim Leeren des Felds oder bei «Assistent» zurück (9.14).
   */
  describe('transition card and «Sonst» line (9.14)', () => {
    const MIXED = {
      id: 'm',
      startStep: 'a',
      steps: {
        a: {
          transitions: [
            { to: 'b', when: "context['status'] == 'offen'" },
            { to: 'c', when: "context['a'] in ['x', 'y']" },
          ],
        },
        b: { transitions: [] },
        c: { transitions: [] },
      },
    };

    const cards = (el: HTMLElement) => [...el.querySelectorAll('[data-testid="transition-card"]')];
    const elseLines = (el: HTMLElement) => el.querySelectorAll('[data-testid="transition-else"]');

    function mode(el: HTMLElement, card: number, label: 'Assistent' | 'Erweitert'): void {
      const button = [
        ...cards(el)[card].querySelectorAll<HTMLButtonElement>('button[role="radio"]'),
      ].find((b) => b.textContent?.trim() === label);
      if (!button) {
        throw new Error(`Karte ${card} hat keinen Knopf «${label}».`);
      }
      button.click();
    }

    function addCondition(el: HTMLElement): void {
      [...el.querySelectorAll('button')]
        .find((b) => b.textContent?.includes('Bedingung…'))!
        .click();
    }

    it('stays a card when its field is emptied', async () => {
      const { fixture, el } = setup(MIXED, 'a');
      await fixture.whenStable();

      type(el.querySelector<HTMLInputElement>('[data-testid="condition-field"]')!, '');
      await fixture.whenStable();

      expect(cards(el).length).toBe(2);
      expect(elseLines(el).length).toBe(0);
    });

    it('stays a card when «Assistent» finds no field', async () => {
      const { fixture, el } = setup(MIXED, 'a');
      await fixture.whenStable();

      mode(el, 1, 'Assistent');
      await fixture.whenStable();

      expect(cards(el).length).toBe(2);
    });

    it('keeps an expression an empty assistant cannot show', async () => {
      const { fixture, store, el } = setup(MIXED, 'a');
      await fixture.whenStable();

      mode(el, 1, 'Assistent');
      await fixture.whenStable();
      mode(el, 1, 'Erweitert');
      await fixture.whenStable();

      expect(store.model().steps[0].transitions[1].raw).toBe("context['a'] in ['x', 'y']");
    });

    it('takes a fitting expression into the assistant', async () => {
      const { fixture, store, el } = setup(MIXED, 'a');
      await fixture.whenStable();

      type(cards(el)[1].querySelector<HTMLInputElement>('input.wf-mono')!, "context['n'] > 5");
      await fixture.whenStable();
      mode(el, 1, 'Assistent');
      await fixture.whenStable();

      expect(store.model().steps[0].transitions[1].condition).toEqual({
        field: 'n',
        op: '>',
        value: '5',
      });
    });

    it('keeps an opened card when the step is renamed', async () => {
      const { fixture, store, el } = setup(FLOW, 'laden');
      await fixture.whenStable();
      addCondition(el);
      await fixture.whenStable();

      store.rename('laden', 'daten_laden');
      await fixture.whenStable();

      expect(cards(el).length).toBe(1);
      expect(elseLines(el).length).toBe(0);
    });

    it('saves an empty card as unconditional', async () => {
      const { fixture, store, el } = setup(FLOW, 'laden');
      await fixture.whenStable();
      addCondition(el);
      await fixture.whenStable();

      const steps = toDefinition(store.model())['steps'] as Record<
        string,
        { transitions: object[] }
      >;
      expect(steps['laden'].transitions[0]).toEqual({ to: 'ja' });
    });
  });

  /**
   * Die Freigabe heikler Felder (`ui.showSensitive`) ist bisher nur von Hand in
   * der Definition einzutragen gewesen — und verschwand beim nächsten Speichern
   * im Editor wieder, weil `toDefinition` das `ui` neu aufbaut. Hier steht sie
   * als Feld.
   */
  describe('release of sensitive fields', () => {
    function feld(el: HTMLElement): HTMLInputElement {
      const input = el.querySelector<HTMLInputElement>('[data-testid="step-sensitive"]');
      if (input === null) {
        throw new Error('Das Feld für die Freigabe fehlt am Eingabe-Schritt.');
      }
      return input;
    }

    it('writes the typed keys into the definition', async () => {
      const { fixture, store, el } = setup(FLOW, 'ja');
      await fixture.whenStable();

      type(feld(el), 'p_iban, p_ahv_nummer');
      await fixture.whenStable();

      const steps = toDefinition(store.model())['steps'] as Record<
        string,
        { ui?: Record<string, unknown> }
      >;
      expect(steps['ja'].ui?.['showSensitive']).toEqual(['p_iban', 'p_ahv_nummer']);
    });

    /**
     * Beim Tippen darf die Anzeige nicht gegen die Hand des Schreibenden
     * arbeiten: nach dem Komma steht noch kein zweiter Schlüssel, und das Feld
     * darf es trotzdem nicht wegnehmen.
     */
    it('keeps a half-typed list in the box', async () => {
      const { fixture, el } = setup(FLOW, 'ja');
      await fixture.whenStable();

      type(feld(el), 'p_iban, ');
      await fixture.whenStable();

      expect(feld(el).value).toBe('p_iban, ');
    });

    it('shows the keys of the selected step, not of the one before', async () => {
      const { fixture, store, el } = setup(FLOW, 'ja');
      await fixture.whenStable();

      type(feld(el), 'p_iban, ');
      await fixture.whenStable();
      store.selected.set('ende');
      await fixture.whenStable();
      store.selected.set('ja');
      await fixture.whenStable();

      expect(feld(el).value).toBe('p_iban');
    });

    it('is not offered at a background step that stays hidden', async () => {
      const { fixture, el } = setup(FLOW, 'ende');
      await fixture.whenStable();

      expect(el.querySelector('[data-testid="step-sensitive"]')).toBeNull();
    });
  });

  it('shows button fields and the button preview at interactive steps (E-29)', async () => {
    const { fixture, el } = setup(FLOW, 'ja');
    await fixture.whenStable();
    expect(el.querySelector<HTMLInputElement>('input[aria-label="Ereignis"]')?.value).toBe(
      'submit',
    );
    expect(el.querySelector('.wf-ed-preview-btn')?.textContent?.trim()).toBe('Weiter');
  });

  it('marks a field as required and offers «ohne Pflichtprüfung» at the buttons (ADR 15)', async () => {
    const { fixture, store, el } = setup(
      {
        id: 'f',
        startStep: 'ja',
        steps: {
          ja: {
            type: 'interactive',
            ui: { fields: [{ name: 'ok', label: 'Einverstanden', type: 'boolean' }] },
            transitions: [
              { to: 'ende', event: 'weiter', label: 'Weiter' },
              { to: 'ende', event: 'abbrechen', label: 'Abbrechen' },
            ],
          },
          ende: { action: 'send_email', transitions: [] },
        },
      },
      'ja',
    );
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="transition-skip-required"]')).toBeNull();

    el.querySelector<HTMLInputElement>('[data-testid="field-required"] input')!.click();
    await fixture.whenStable();
    expect(store.model().steps[0]?.fields[0]?.required).toBe(true);

    const skips = el.querySelectorAll<HTMLInputElement>(
      '[data-testid="transition-skip-required"] input',
    );
    expect(skips.length).toBe(2);
    skips[1].click();
    await fixture.whenStable();

    const ja = (toDefinition(store.model())['steps'] as Record<string, Record<string, unknown>>)[
      'ja'
    ];
    const fields = (ja['ui'] as Record<string, unknown>)['fields'] as Record<string, unknown>[];
    expect(fields[0]['required']).toBe(true);
    const transitions = ja['transitions'] as Record<string, unknown>[];
    expect(transitions.map((t) => t['skipRequired'])).toEqual([undefined, true]);
  });

  it('selects steps with the arrow keys and deletes with Delete (9.14)', async () => {
    const { fixture, store, el } = setup(FLOW, 'laden');
    await fixture.whenStable();
    const list = el.querySelector<HTMLElement>('[data-testid="step-list"]')!;
    expect(
      [...list.querySelectorAll('[role="option"]')].map((o) => o.getAttribute('data-step')),
    ).toEqual(['laden', 'ja', 'ende']);

    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(store.selected()).toBe('ja');
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(store.selected()).toBe('laden');
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' }));
    expect(store.steps().map((s) => s.name)).toEqual(['ja', 'ende']);
  });

  it('renames on blur and rejects duplicate names at the field', async () => {
    const { fixture, store, el } = setup(FLOW, 'ja');
    await fixture.whenStable();
    const name = el.querySelector<HTMLInputElement>('[data-testid="step-name"]')!;
    type(name, 'ende');
    name.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Diesen Namen hat schon ein anderer Schritt.',
    );
    expect(name.getAttribute('aria-invalid')).toBe('true');

    type(name, 'pruefen');
    name.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(store.model().steps[0]?.transitions[0]?.to).toBe('pruefen');
  });

  it('renders action fields by type and hides subject/body when a template is chosen', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api' }),
        EditorStore,
      ],
    });
    const store = TestBed.inject(EditorStore);
    store.model.set(fromDefinition(FLOW));
    store.catalogs.set({
      ...store.catalogs(),
      actions: [
        {
          key: 'send_email',
          label: 'E-Mail senden',
          fields: [
            { name: 'templateId', label: 'Vorlage (optional)', type: 'template-ref' },
            { name: 'to', label: 'An', type: 'text' },
            { name: 'subject', label: 'Betreff', type: 'text' },
            { name: 'body', label: 'Inhalt (HTML)', type: 'html' },
            { name: 'copy', label: 'Kopie an mich', type: 'boolean' },
          ],
        },
      ],
      templates: [
        { id: 'eingang', name: 'Eingang', type: 'email' },
        { id: 'seite', name: 'Seite', type: 'page' },
      ],
    });
    const fixture = TestBed.createComponent(WfActionFields);
    fixture.componentRef.setInput('step', store.model().steps[2]);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(
      [...el.querySelectorAll('label, .wf-field-label')].map((l) => l.textContent?.trim()),
    ).toEqual(
      expect.arrayContaining([
        'Vorlage (optional)',
        'An',
        'Betreff',
        'Inhalt (HTML)',
        'Kopie an mich',
      ]),
    );
    expect([...el.querySelectorAll('select option')].map((o) => o.textContent?.trim())).toEqual([
      '— eigenes (inline) —',
      'Eingang (eingang)',
    ]);

    type(el.querySelector('select')!, 'eingang');
    fixture.componentRef.setInput('step', store.model().steps[2]);
    await fixture.whenStable();
    expect(store.model().steps[2]?.config).toEqual({ templateId: 'eingang' });
    const labels = [...el.querySelectorAll('label, .wf-field-label')].map((l) =>
      l.textContent?.trim(),
    );
    expect(labels).not.toContain('Betreff');
    expect(labels).not.toContain('Inhalt (HTML)');
    expect(el.textContent).toContain('Die Vorlage überschreibt Betreff und Inhalt beim Versand.');
  });
});
