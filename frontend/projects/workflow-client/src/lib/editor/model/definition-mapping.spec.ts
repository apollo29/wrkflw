import {
  EditorModel,
  compileCondition,
  emptyStep,
  fromDefinition,
  orderedStepNames,
  parseCondition,
  PreviewNode,
  previewFlow,
  removalMessages,
  removeStep,
  toDefinition,
} from './definition-mapping';
import { renameStep, setDelay, setKind, updateStep } from './operations';
import contract from '../../../../../../../docs/schema/step-ui.v1.json';

describe('definition-mapping', () => {
  describe('compileCondition', () => {
    it('quotes string values', () => {
      expect(compileCondition({ field: 'plan', op: '==', value: 'enterprise' })).toBe(
        "context['plan'] == 'enterprise'",
      );
    });

    it('maps Ja/Nein and true/false to booleans', () => {
      expect(compileCondition({ field: 'acceptedTerms', op: '==', value: 'Ja' })).toBe(
        "context['acceptedTerms'] == true",
      );
      expect(compileCondition({ field: 'x', op: '!=', value: 'false' })).toBe(
        "context['x'] != false",
      );
    });

    it('keeps numbers bare and returns true for empty field', () => {
      expect(compileCondition({ field: 'amount', op: '>', value: '1000' })).toBe(
        "context['amount'] > 1000",
      );
      expect(compileCondition({ field: '', op: '==', value: 'x' })).toBe('true');
    });
  });

  describe('parseCondition', () => {
    it('parses string, boolean and number expressions', () => {
      expect(parseCondition("context['plan'] == 'enterprise'")).toEqual({
        field: 'plan',
        op: '==',
        value: 'enterprise',
      });
      expect(parseCondition("context['acceptedTerms'] == true")).toEqual({
        field: 'acceptedTerms',
        op: '==',
        value: 'true',
      });
      expect(parseCondition("context['amount'] > 1000")).toEqual({
        field: 'amount',
        op: '>',
        value: '1000',
      });
    });

    it('returns null for non-matching expressions', () => {
      expect(parseCondition("context['a'] and context['b']")).toBeNull();
      expect(parseCondition('true')).toBeNull();
    });

    it('reads a quoted value with an escaped quote and rebuilds it unchanged', () => {
      const when = "context['name'] == 'D\\'Ascoli'";
      expect(parseCondition(when)).toEqual({ field: 'name', op: '==', value: "D'Ascoli" });
      expect(compileCondition(parseCondition(when)!)).toBe(when);
    });

    // Gefunden an einem Ablauf der Coach-Admin: der Wert verschluckte den Rest des
    // Ausdrucks, der Assistent zeigte `== 'true and …'` und schrieb es beim Speichern so.
    it('leaves combined or unusual expressions to the raw mode', () => {
      for (const when of [
        "context['auszug_eingereicht'] == true and context['kodex_unterschrieben'] == true",
        "context['a'] == 1 or context['b'] == 2",
        "context['a'] == context['b']",
        "context['a'] == 'x' ~ 'y'",
        "context['a'] == 'offen",
      ]) {
        expect(parseCondition(when), when).toBeNull();
      }
    });
  });

  /**
   * Laden und unverändert Speichern darf keine Bedingung ändern. Der Assistent liest
   * `ja`, `true` und Zahlen als Boolean bzw. Zahl (E-27) — ein Text-Vergleich mit
   * `'ja'` oder `'5'` wurde so still zu einem anderen Ausdruck.
   */
  describe('conditions across load and save', () => {
    function loaded(when: string): EditorModel {
      return fromDefinition({
        id: 'x',
        startStep: 'a',
        steps: { a: { transitions: [{ to: 'b', when }] }, b: { transitions: [] } },
      });
    }

    function saved(when: string): unknown {
      const steps = toDefinition(loaded(when))['steps'] as Record<
        string,
        { transitions: { when?: string }[] }
      >;
      return steps['a'].transitions[0].when;
    }

    for (const when of [
      "context['a'] == 'ja'",
      "context['a'] != 'nein'",
      "context['a'] == 'true'",
      "context['a'] == '5'",
      "context['a'] > '-1.5'",
      "context['a']==1",
    ]) {
      it(`keeps ${when}`, () => {
        expect(saved(when)).toBe(when);
        expect(loaded(when).steps[0].transitions[0].mode).toBe('raw');
      });
    }

    it('still opens what the assistant writes back unchanged', () => {
      for (const when of [
        "context['status'] == 'offen'",
        "context['n'] > 5",
        "context['ok'] == true",
        "context['name'] == 'O\\'Brien'",
      ]) {
        expect(loaded(when).steps[0].transitions[0].mode, when).toBe('assistant');
        expect(saved(when), when).toBe(when);
      }
    });

    it('loads a transition without condition as the «Sonst» line', () => {
      for (const t of [{ to: 'b' }, { to: 'b', when: 'true' }]) {
        const model = fromDefinition({
          id: 'x',
          startStep: 'a',
          steps: { a: { transitions: [t] }, b: { transitions: [] } },
        });
        expect(model.steps[0].transitions[0].mode).toBe('else');
      }
    });
  });

  it('round-trips a model through toDefinition/fromDefinition', () => {
    const model: EditorModel = {
      id: 'flow',
      name: 'Flow',
      startStep: 'ask',
      inputs: [],
      steps: [
        {
          name: 'ask',
          type: 'interactive',
          action: null,
          config: {},
          title: 'Frage',
          description: 'Bitte ausfüllen',
          fields: [{ name: 'ok', label: 'OK', type: 'boolean' }],
          pageTemplateId: '',
          backAllowed: false,
          publicVisible: null,
          sensitiveKeys: [],
          delaySeconds: null,
          actionOn: null,
          transitions: [
            {
              to: 'done',
              event: 'submit',
              mode: 'assistant',
              condition: { field: 'ok', op: '==', value: 'Ja' },
              raw: 'true',
              label: '',
            },
          ],
        },
        {
          name: 'done',
          type: 'automatic',
          action: null,
          config: {},
          title: '',
          description: '',
          fields: [],
          pageTemplateId: '',
          backAllowed: false,
          publicVisible: null,
          sensitiveKeys: [],
          delaySeconds: null,
          actionOn: null,
          transitions: [],
        },
      ],
    };

    const json = toDefinition(model);
    const steps = json['steps'] as Record<string, Record<string, unknown>>;
    expect((steps['ask']['transitions'] as Record<string, unknown>[])[0]).toEqual({
      to: 'done',
      event: 'submit',
      when: "context['ok'] == true",
    });
    // v3: Ereignisse ergeben sich aus den Übergängen, `ui.events` schreibt der Editor nicht mehr.
    expect('events' in (steps['ask']['ui'] as Record<string, unknown>)).toBe(false);

    const restored = fromDefinition(json);
    expect(restored.startStep).toBe('ask');
    const t = restored.steps[0].transitions[0];
    expect(t.mode).toBe('assistant');
    expect(t.condition).toEqual({ field: 'ok', op: '==', value: 'true' });
  });

  it('reads the page template from ui.template and writes it there', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'ask',
      steps: { ask: { type: 'interactive', ui: { template: 'neu' }, transitions: [] } },
    });
    expect(model.steps[0].pageTemplateId).toBe('neu');
  });

  it('reads the 2.x key ui.templateId and writes ui.template', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'ask',
      steps: {
        ask: {
          type: 'interactive',
          ui: { title: 'Hi', events: ['submit'], templateId: 'welcome-page' },
          transitions: [{ to: 'ask', event: 'submit' }],
        },
      },
    });
    expect(model.steps[0].pageTemplateId).toBe('welcome-page');

    const ui = (toDefinition(model)['steps'] as Record<string, Record<string, unknown>>)['ask'][
      'ui'
    ] as Record<string, unknown>;
    expect(ui['template']).toBe('welcome-page');
    expect('templateId' in ui).toBe(false);
  });

  it('omits ui.template when no page template is selected', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'ask',
      steps: { ask: { type: 'interactive', ui: { events: [] }, transitions: [] } },
    });
    const ui = (toDefinition(model)['steps'] as Record<string, Record<string, unknown>>)['ask'][
      'ui'
    ] as Record<string, unknown>;
    expect('template' in ui).toBe(false);
  });

  it('keeps the handler of a file field across a load/save round trip', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'upload',
      steps: {
        upload: {
          type: 'interactive',
          ui: {
            fields: [
              {
                name: 'zertifikat',
                label: 'Zertifikat',
                type: 'file',
                handler: 'uefa_certificate',
              },
            ],
          },
          transitions: [],
        },
      },
    });
    expect(model.steps[0].fields[0].handler).toBe('uefa_certificate');

    const ui = (toDefinition(model)['steps'] as Record<string, Record<string, unknown>>)['upload'][
      'ui'
    ] as Record<string, unknown>;
    expect((ui['fields'] as Record<string, unknown>[])[0]['handler']).toBe('uefa_certificate');
  });

  it('keeps required fields and skipRequired transitions across a round trip (ADR 15)', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'ask',
      steps: {
        ask: {
          type: 'interactive',
          ui: {
            fields: [
              { name: 'ok', label: 'Einverstanden', type: 'boolean', required: true },
              { name: 'notiz', label: 'Notiz', type: 'text', required: 'ja' },
              { name: 'anzeige', label: 'Anzeige', type: 'display', required: true },
            ],
          },
          transitions: [
            { to: 'end', event: 'weiter' },
            { to: 'end', event: 'abbrechen', skipRequired: true },
          ],
        },
        end: { type: 'automatic' },
      },
    });
    const fields = model.steps[0].fields;
    expect(fields.map((f) => f.required)).toEqual([true, undefined, undefined]);
    expect(model.steps[0].transitions.map((t) => t.skipRequired)).toEqual([undefined, true]);

    const ask = (toDefinition(model)['steps'] as Record<string, Record<string, unknown>>)['ask'];
    const written = (ask['ui'] as Record<string, unknown>)['fields'] as Record<string, unknown>[];
    expect(written.map((f) => f['required'])).toEqual([true, undefined, undefined]);
    const transitions = ask['transitions'] as Record<string, unknown>[];
    expect(transitions.map((t) => t['skipRequired'])).toEqual([undefined, true]);
  });

  it('drops the handler when the field is not a file field', () => {
    // Der Editor laesst den Typ umstellen; ein Handler an einem Textfeld
    // wirkte nirgends, bliebe aber als Altlast in der Definition stehen.
    const model = fromDefinition({
      id: 'f',
      startStep: 'ask',
      steps: {
        ask: {
          type: 'interactive',
          ui: {
            fields: [{ name: 'wert', label: 'Wert', type: 'text', handler: 'uefa_certificate' }],
          },
          transitions: [],
        },
      },
    });
    expect(model.steps[0].fields[0].handler).toBeUndefined();

    const ui = (toDefinition(model)['steps'] as Record<string, Record<string, unknown>>)['ask'][
      'ui'
    ] as Record<string, unknown>;
    expect('handler' in (ui['fields'] as Record<string, unknown>[])[0]).toBe(false);
  });

  /**
   * Einen Schritt zu loeschen liess die Reihenfolge im Editor «zufaellig»
   * aussehen. Der Grund war keine Sortierung, sondern ein Abriss: die
   * Uebergaenge zeigten weiter auf den geloeschten Namen, die Kette brach
   * dort ab, und alles dahinter fiel in die Sammelstelle fuer unerreichbare
   * Schritte am Ende — in Einfuege- statt Ablaufreihenfolge.
   *
   * Loeschen heisst deshalb: die Kette schliessen, nicht nur ein Element
   * entfernen.
   */
  describe('removeStep', () => {
    function kette(): EditorModel {
      return fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: {
          a: { type: 'automatic', transitions: [{ to: 'b' }] },
          b: { type: 'automatic', transitions: [{ to: 'c' }] },
          c: { type: 'automatic', transitions: [{ to: 'd' }] },
          d: { type: 'automatic', transitions: [] },
        },
      });
    }

    it('bridges the gap so the chain stays intact', () => {
      const model = removeStep(kette(), 1); // b raus

      expect(model.steps.map((s) => s.name)).toEqual(['a', 'c', 'd']);
      expect(model.steps[0].transitions[0].to).toBe('c');
      // Der eigentliche Nachweis: die Ablaufreihenfolge stimmt noch. Vorher
      // stand hier ['a', 'c', 'd'] nur zufaellig — weil c und d als
      // unerreichbar hinten angehaengt wurden.
      expect(orderedStepNames(model)).toEqual(['a', 'c', 'd']);
    });

    it('keeps every remaining step reachable when the start step goes', () => {
      const model = removeStep(kette(), 0); // a raus

      expect(model.startStep).toBe('b');
      expect(orderedStepNames(model)).toEqual(['b', 'c', 'd']);
    });

    /**
     * Bei mehreren Ausgaengen gibt es kein eindeutiges Ersatzziel — eine
     * Verzweigung waere geraten. Dann bleiben die eingehenden Uebergaenge
     * nicht als Verweise ins Leere stehen (die Definition liesse sich nicht
     * mehr speichern), sondern fallen weg.
     */
    it('drops incoming transitions when the deleted step branched', () => {
      const model = removeStep(
        fromDefinition({
          id: 'f',
          startStep: 'a',
          steps: {
            a: { type: 'automatic', transitions: [{ to: 'gabel' }] },
            gabel: { type: 'automatic', transitions: [{ to: 'links' }, { to: 'rechts' }] },
            links: { type: 'automatic', transitions: [] },
            rechts: { type: 'automatic', transitions: [] },
          },
        }),
        1,
      );

      expect(model.steps[0].transitions).toEqual([]);
      // Kein Verweis auf einen Schritt, den es nicht mehr gibt.
      const namen = new Set(model.steps.map((s) => s.name));
      for (const step of model.steps) {
        for (const t of step.transitions) {
          expect(namen.has(t.to)).toBe(true);
        }
      }
    });

    it('does not invent a self-loop when bridging would create one', () => {
      // a -> b -> a: waere b weg, zeigte a auf sich selbst. Eine Schleife, die
      // niemand angelegt hat, ist schlimmer als ein fehlender Uebergang.
      const model = removeStep(
        fromDefinition({
          id: 'f',
          startStep: 'a',
          steps: {
            a: { type: 'automatic', transitions: [{ to: 'b' }] },
            b: { type: 'automatic', transitions: [{ to: 'a' }] },
          },
        }),
        1,
      );

      expect(model.steps.map((s) => s.name)).toEqual(['a']);
      expect(model.steps[0].transitions).toEqual([]);
    });

    describe('Weg nach einer Ablehnung (ADR 29)', () => {
      const ende = { type: 'automatic', transitions: [] };
      function freigabe(uebergaenge: object[], start = 'formular'): EditorModel {
        return fromDefinition({
          id: 'f',
          startStep: start,
          steps: {
            formular: { type: 'interactive', transitions: [{ event: 'submit', to: 'chef' }] },
            chef: { type: 'approval', approval: { stages: [] }, transitions: uebergaenge },
            absage: ende,
            gut: ende,
          },
        } as Parameters<typeof fromDefinition>[0]);
      }
      const effekte = (vorher: EditorModel, name: string) => {
        const index = vorher.steps.findIndex((s) => s.name === name);
        const nachher = removeStep(vorher, index);
        return { nachher, folgen: removalMessages(vorher, nachher, name).slice(1) };
      };

      it('führt das Formular nie in die Absage, wenn die Freigabe nur diesen Weg hat', () => {
        const { nachher, folgen } = effekte(freigabe([{ event: 'reject', to: 'absage' }]), 'chef');

        expect(nachher.steps[0].transitions).toEqual([]);
        expect(folgen).toEqual([
          { key: 'editor.step.deleted.open', params: { steps: '«formular»' } },
        ]);
      });

      it('nimmt den Weg nach der Freigabe, wenn es beide gibt', () => {
        const { nachher, folgen } = effekte(
          freigabe([{ to: 'gut' }, { event: 'reject', to: 'absage' }]),
          'chef',
        );

        expect(nachher.steps[0].transitions[0].to).toBe('gut');
        expect(folgen).toEqual([]);
      });

      it('beginnt nicht mit der Absage, wenn die erste Freigabe geht', () => {
        const model = freigabe([{ event: 'reject', to: 'absage' }], 'chef');
        const vorher = { ...model, steps: model.steps.filter((s) => s.name !== 'formular') };
        const { nachher, folgen } = effekte(vorher, 'chef');

        expect(nachher.startStep).toBe('gut');
        expect(folgen).toEqual([{ key: 'editor.step.deleted.start', params: { name: 'gut' } }]);
      });

      it('nennt die Freigabe, deren Ablehnungsweg mit dem Ziel wegfällt', () => {
        const { nachher, folgen } = effekte(
          freigabe([{ to: 'gut' }, { event: 'reject', to: 'absage' }]),
          'absage',
        );

        expect(nachher.steps[1].transitions.map((t) => t.to)).toEqual(['gut']);
        expect(folgen).toEqual([
          { key: 'editor.step.deleted.rejection', params: { steps: '«chef»' } },
        ]);
      });

      it('überbrückt einen Knopf, der zufällig «reject» heisst, wie bisher', () => {
        const model = freigabe([{ event: 'reject', to: 'absage' }]);
        model.steps[1] = { ...model.steps[1], type: 'interactive' };

        expect(removeStep(model, 1).steps[0].transitions[0].to).toBe('absage');
      });

      it('meldet am normalen Ende des Ablaufs nichts', () => {
        const { folgen } = effekte(kette(), 'd');
        expect(folgen).toEqual([]);
      });
    });

    it('leaves the model alone for an index that does not exist', () => {
      const model = kette();
      expect(removeStep(model, 9)).toBe(model);
    });

    it('empties the start step when the last step goes', () => {
      const model = removeStep(
        fromDefinition({
          id: 'f',
          startStep: 'a',
          steps: { a: { type: 'automatic', transitions: [] } },
        }),
        0,
      );

      expect(model.steps).toEqual([]);
      expect(model.startStep).toBe('');
    });
  });

  /**
   * `ui.public` entscheidet, ob ein Schritt auf der oeffentlichen Seite
   * erscheint. Der Vorgabefall ist «nur Eingabe-Schritte» und steht NICHT in
   * der Definition — sonst waere jede bestehende Definition beim naechsten
   * Speichern um ein Feld reicher, das nichts aendert.
   */
  describe('ui.public', () => {
    function uiVon(model: EditorModel, step: string): Record<string, unknown> | undefined {
      const steps = toDefinition(model)['steps'] as Record<string, Record<string, unknown>>;
      return steps[step]['ui'] as Record<string, unknown> | undefined;
    }

    it('leaves ui.public out when the step follows the default', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: { a: { type: 'interactive', ui: { title: 'A' }, transitions: [] } },
      });

      expect(model.steps[0].publicVisible).toBeNull();
      expect('public' in (uiVon(model, 'a') ?? {})).toBe(false);
    });

    it('round-trips an explicit show and an explicit hide', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'zeigen',
        steps: {
          zeigen: {
            type: 'automatic',
            ui: { public: true, title: 'Wird geprüft' },
            transitions: [],
          },
          verstecken: { type: 'interactive', ui: { public: false }, transitions: [] },
        },
      });

      expect(model.steps[0].publicVisible).toBe(true);
      expect(model.steps[1].publicVisible).toBe(false);
      expect(uiVon(model, 'zeigen')?.['public']).toBe(true);
      expect(uiVon(model, 'verstecken')?.['public']).toBe(false);
    });

    /**
     * Ein automatischer Schritt hatte bisher gar kein `ui` in der Definition.
     * Ohne diesen Fall waere «anzeigen» an ihm im Editor einstellbar, aber
     * nach dem Speichern wieder weg — die stille Sorte Fehler.
     */
    it('creates a ui block for an automatic step that opts in', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: { a: { type: 'automatic', transitions: [] } },
      });
      model.steps[0].publicVisible = true;

      expect(uiVon(model, 'a')?.['public']).toBe(true);
    });

    it('keeps a heading on a visible background step', () => {
      // Ohne sie stand in der Checkliste der technische Schrittname — genau
      // das war auf dem Screenshot zu sehen.
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: {
          a: {
            type: 'automatic',
            ui: { public: true, title: 'Zertifikat hochladen' },
            transitions: [],
          },
        },
      });

      expect(model.steps[0].title).toBe('Zertifikat hochladen');
      expect(uiVon(model, 'a')?.['title']).toBe('Zertifikat hochladen');
    });

    it('does not create a ui block for an automatic step on the default', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: { a: { type: 'automatic', transitions: [] } },
      });

      expect(uiVon(model, 'a')).toBeUndefined();
    });
  });

  /**
   * `ui.showSensitive` gibt je Schritt einzelne Kontext-Schlüssel für die
   * öffentliche Seite frei. Welche Felder heikel sind, entscheidet die
   * Host-App; der Editor trägt die Freigabe nur, wie er `ui.public` trägt.
   *
   * GEMELDET war der Fall, den der letzte Test hier festhält: ein von Hand
   * eingetragenes `showSensitive` verschwand beim nächsten Speichern im
   * Editor, weil `toDefinition` das `ui` eines Eingabe-Schritts neu aufbaut.
   */
  describe('ui.showSensitive', () => {
    function uiVon(model: EditorModel, step: string): Record<string, unknown> | undefined {
      const steps = toDefinition(model)['steps'] as Record<string, Record<string, unknown>>;
      return steps[step]['ui'] as Record<string, unknown> | undefined;
    }

    it('round-trips the released keys', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: {
          a: {
            type: 'interactive',
            ui: { title: 'Deine Daten', showSensitive: ['p_iban', 'p_ahv_nummer'] },
            transitions: [],
          },
        },
      });

      expect(model.steps[0].sensitiveKeys).toEqual(['p_iban', 'p_ahv_nummer']);
      expect(uiVon(model, 'a')?.['showSensitive']).toEqual(['p_iban', 'p_ahv_nummer']);
    });

    it('leaves ui.showSensitive out when nothing is released', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: { a: { type: 'interactive', ui: { title: 'A' }, transitions: [] } },
      });

      expect(model.steps[0].sensitiveKeys).toEqual([]);
      expect('showSensitive' in (uiVon(model, 'a') ?? {})).toBe(false);
    });

    /**
     * Eine Freigabe ist eine Entscheidung, kein Tippfehler: was nicht wie ein
     * Schlüssel aussieht, darf nicht als Freigabe durchgehen. Sonst stünde in
     * der Definition `showSensitive: [""]`, und niemand sähe, was es freigibt.
     */
    it('drops entries that are not keys', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: {
          a: {
            type: 'interactive',
            ui: { showSensitive: ['p_iban', '', '  ', 7, null, ' p_ort '] },
            transitions: [],
          },
        },
      });

      expect(model.steps[0].sensitiveKeys).toEqual(['p_iban', 'p_ort']);
    });

    /** Ein String statt einer Liste ist keine Freigabe. */
    it('ignores a string instead of a list', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: { a: { type: 'interactive', ui: { showSensitive: 'p_iban' }, transitions: [] } },
      });

      expect(model.steps[0].sensitiveKeys).toEqual([]);
    });

    /**
     * DER GEMELDETE FALL. Vor dieser Zuordnung baute `toDefinition` das `ui`
     * eines Eingabe-Schritts aus Titel, Beschreibung, Feldern und Vorlage neu
     * auf — ein von Hand eingetragenes `showSensitive` war nach dem nächsten
     * Speichern im Editor still weg, und die Seite zeigte wieder nichts.
     */
    it('survives a save that changes something else', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: {
          a: {
            type: 'interactive',
            ui: { title: 'Alt', showSensitive: ['p_ahv_nummer'] },
            transitions: [],
          },
        },
      });
      model.steps[0].title = 'Neu';

      expect(uiVon(model, 'a')?.['title']).toBe('Neu');
      expect(uiVon(model, 'a')?.['showSensitive']).toEqual(['p_ahv_nummer']);
    });

    /**
     * Auch ein sichtbarer Hintergrundschritt zeigt seine Seitenvorlage — und
     * in der kann ein Platzhalter auf ein heikles Feld zeigen. Sein `ui` baut
     * `toDefinition` in einem eigenen Zweig auf; ohne diesen Test wäre die
     * Freigabe dort weitergefallen.
     */
    it('keeps the release on a visible background step', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: {
          a: {
            type: 'automatic',
            ui: { public: true, title: 'Wird geprüft', showSensitive: ['p_iban'] },
            transitions: [],
          },
        },
      });

      expect(uiVon(model, 'a')?.['showSensitive']).toEqual(['p_iban']);
    });

    it('starts a new step without a release', () => {
      expect(emptyStep('neu', 'interactive').sensitiveKeys).toEqual([]);
    });
  });

  /**
   * Knopftexte stehen in v3 am Übergang (`label`), so liest sie die Engine
   * (`currentStep.events[].label`). Der 2.x-Schlüssel `ui.eventLabels` wird noch gelesen.
   */
  describe('button labels', () => {
    function transitionsVon(model: EditorModel, step: string): Record<string, unknown>[] {
      const steps = toDefinition(model)['steps'] as Record<string, Record<string, unknown>>;
      return steps[step]['transitions'] as Record<string, unknown>[];
    }

    function uiVon(model: EditorModel, step: string): Record<string, unknown> {
      const steps = toDefinition(model)['steps'] as Record<string, Record<string, unknown>>;
      return (steps[step]['ui'] ?? {}) as Record<string, unknown>;
    }

    it('reads labels from the transitions and writes them back there', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'frage',
        steps: {
          frage: {
            type: 'interactive',
            transitions: [
              { to: 'weiter', event: 'submit' },
              { to: 'hilfe_schritt', event: 'hilfe', label: 'Ich komme nicht weiter' },
            ],
          },
          weiter: { type: 'automatic', transitions: [] },
          hilfe_schritt: { type: 'automatic', transitions: [] },
        },
      });

      expect(model.steps[0].transitions.map((t) => t.label)).toEqual([
        '',
        'Ich komme nicht weiter',
      ]);
      expect(transitionsVon(model, 'frage')).toEqual([
        { to: 'weiter', event: 'submit' },
        { to: 'hilfe_schritt', event: 'hilfe', label: 'Ich komme nicht weiter' },
      ]);
      expect('eventLabels' in uiVon(model, 'frage')).toBe(false);
    });

    it('takes 2.x ui.eventLabels as fallback and moves them to the transitions', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'frage',
        steps: {
          frage: {
            type: 'interactive',
            ui: { eventLabels: { submit: 'Absenden' } },
            transitions: [
              { to: 'a', event: 'submit', when: "context['x'] == 'y'" },
              { to: 'b', event: 'submit' },
            ],
          },
          a: { type: 'automatic', transitions: [] },
          b: { type: 'automatic', transitions: [] },
        },
      });

      expect(transitionsVon(model, 'frage').map((t) => t['label'])).toEqual([
        'Absenden',
        'Absenden',
      ]);
      expect('eventLabels' in uiVon(model, 'frage')).toBe(false);
    });

    it('drops labels at background steps', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: {
          a: { type: 'automatic', transitions: [{ to: 'b', label: 'x' }] },
          b: { transitions: [] },
        },
      });
      expect(transitionsVon(model, 'a')).toEqual([{ to: 'b' }]);
    });
  });

  /**
   * Der deklarierte Startkontext (`inputs`). Ohne ihn steht nirgends, was ein
   * Ablauf beim Start braucht — und fehlt etwas, lief er bisher trotzdem an.
   */
  describe('inputs', () => {
    it('reads a declaration with all its properties', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        inputs: [
          { name: 'trainer_id', label: 'Trainer-ID', required: true, beispiel: 'TR-0123' },
          { name: 'kjs_mail' },
        ],
        steps: { a: { type: 'automatic', transitions: [] } },
      });

      expect(model.inputs[0]).toEqual({
        name: 'trainer_id',
        label: 'Trainer-ID',
        required: true,
        beispiel: 'TR-0123',
      });
      // Ohne Angabe: Label faellt auf den Namen zurueck, Pflicht ist aus.
      expect(model.inputs[1]).toEqual({
        name: 'kjs_mail',
        label: 'kjs_mail',
        required: false,
        beispiel: '',
      });
    });

    it('writes the declaration back', () => {
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        inputs: [{ name: 'mail', label: 'E-Mail', required: true, beispiel: 'a@b.ch' }],
        steps: { a: { type: 'automatic', transitions: [] } },
      });

      expect(toDefinition(model)['inputs']).toEqual([
        { name: 'mail', label: 'E-Mail', required: true, beispiel: 'a@b.ch' },
      ]);
    });

    it('writes no inputs key when nothing is declared', () => {
      // Sonst waere jede bestehende Definition beim naechsten Speichern um ein
      // leeres Feld reicher.
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: { a: { type: 'automatic', transitions: [] } },
      });

      expect(model.inputs).toEqual([]);
      expect('inputs' in toDefinition(model)).toBe(false);
    });

    it('drops a nameless row', () => {
      // Der Editor legt eine leere Zeile an, sobald jemand «+ Angabe» drueckt.
      // Sie darf keinen Start blockieren.
      const model = fromDefinition({
        id: 'f',
        startStep: 'a',
        steps: { a: { type: 'automatic', transitions: [] } },
      });
      model.inputs = [
        { name: '  ', label: 'leer', required: true, beispiel: '' },
        { name: 'mail', label: '', required: false, beispiel: '' },
      ];

      expect(toDefinition(model)['inputs']).toEqual([
        { name: 'mail', label: 'mail', required: false, beispiel: '' },
      ]);
    });
  });

  it('orders steps breadth-first from the start step', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'a',
      steps: {
        a: { type: 'automatic', transitions: [{ to: 'b' }] },
        b: { type: 'automatic', transitions: [] },
        orphan: { type: 'automatic', transitions: [] },
      },
    });
    expect(orderedStepNames(model)).toEqual(['a', 'b', 'orphan']);
  });

  /**
   * GEMELDET: nach Abschluss eines Kind-Workflows wurde der nächste Schritt
   * im Eltern-Ablauf übersprungen.
   *
   * Der Übergang aus dem Workflow-Schritt trug ein `"event": "submit"` — ein
   * Rest davon, dass der Schritt vorher interaktiv war. Ein automatischer
   * Schritt bekommt nie einen Knopfdruck; die Engine fand keinen Weg hinaus
   * und hielt das für das Ende des Ablaufs.
   *
   * Das Feld ist im Editor bei automatischen Schritten gar nicht sichtbar —
   * genau deshalb muss das Speichern es entfernen: sonst schleppt die
   * Definition eine Einstellung mit, die niemand mehr sehen oder ändern kann.
   */
  it('schreibt kein Ereignis an einen Übergang aus einem automatischen Schritt', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'a',
      steps: {
        a: {
          type: 'automatic',
          action: 'start_workflow',
          config: { workflowId: 'kind', waitForCompletion: true },
          transitions: [{ to: 'b', event: 'submit' }],
        },
        b: { type: 'automatic', transitions: [] },
      },
    });

    const json = toDefinition(model) as Record<string, any>;

    expect(json['steps']['a']['transitions'][0]['event']).toBeUndefined();
    expect(json['steps']['a']['transitions'][0]['to']).toBe('b');
  });

  /** Die Gegenprobe: beim interaktiven Schritt bleibt es natürlich stehen. */
  it('behält das Ereignis am interaktiven Schritt', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'a',
      steps: {
        a: { type: 'interactive', transitions: [{ to: 'b', event: 'submit' }] },
        b: { type: 'automatic', transitions: [] },
      },
    });

    const json = toDefinition(model) as Record<string, any>;

    expect(json['steps']['a']['transitions'][0]['event']).toBe('submit');
  });

  /**
   * Ein Hintergrundschritt kann stehen bleiben — der Schritt, der auf einen
   * verknüpften Ablauf wartet, ist genau so einer. Die öffentliche Seite zeigt
   * dann seinen Text, also muss er einen haben können.
   */
  it('schreibt Beschreibung und Seitenvorlage auch an einem sichtbaren Hintergrundschritt', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'a',
      steps: {
        a: {
          type: 'automatic',
          action: 'start_workflow',
          ui: {
            public: true,
            title: 'Wird geprüft',
            description: 'Das dauert einen Moment.',
            template: 'warten',
          },
          transitions: [{ to: 'b' }],
        },
        b: { type: 'automatic', transitions: [] },
      },
    });

    const json = toDefinition(model) as Record<string, any>;
    const ui = json['steps']['a']['ui'];

    expect(ui['title']).toBe('Wird geprüft');
    expect(ui['description']).toBe('Das dauert einen Moment.');
    expect(ui['template']).toBe('warten');
    expect(ui['public']).toBe(true);
  });

  /**
   * Die Gegenprobe: ein Schritt auf «Standard» bekommt weiterhin gar kein `ui`.
   * Sonst wäre jede bestehende Definition beim nächsten Speichern um ein Objekt
   * reicher, das nichts ändert.
   */
  it('schreibt kein ui an einen Hintergrundschritt ohne Sichtbarkeits-Entscheid', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'a',
      steps: {
        a: { type: 'automatic', transitions: [{ to: 'b' }] },
        b: { type: 'automatic', transitions: [] },
      },
    });
    model.steps[0].description = 'wird nicht geschrieben';

    const json = toDefinition(model) as Record<string, any>;

    expect(json['steps']['a']['ui']).toBeUndefined();
  });
  /**
   * Die Vorschau eines Ablaufs mit Verzweigung.
   *
   * `orderedStepNames()` ist eine Breitensuche und liefert eine flache Liste.
   * Bei einem Schritt mit zwei Ausgaengen standen danach beide Ziele
   * nebeneinander in der Reihe, mit einem Pfeil dazwischen — als liefe der eine
   * nach dem anderen. Es laeuft aber entweder der eine oder der andere, und
   * wovon das abhaengt, war nicht zu sehen. Das Bild war nicht unvollstaendig,
   * es war falsch.
   *
   * Die Faelle unten gehen alle durch `fromDefinition()` und damit durch den
   * echten Lese-Weg. Das ist hier wesentlich: ein Uebergang ohne Bedingung
   * steht in der JSON als `when: "true"` und kommt als `mode: 'raw'` zurueck,
   * nicht als leerer Assistent. Mit handgebauten Objekten waere genau dieser
   * Fall nie aufgefallen.
   */
  describe('previewFlow', () => {
    /** Kompakte Schreibweise, damit die Erwartung in eine Zeile passt. */
    function kurz(nodes: PreviewNode[]): string[] {
      return nodes.map((n) =>
        n.kind === 'step'
          ? `S:${n.name}`
          : `F:${n.from}[` +
            n.lanes
              .map((l) => `${l.isElse ? 'sonst' : l.condition}>${l.steps.join('+')}`)
              .join('|') +
            `]=>${n.merge ?? '-'}`,
      );
    }

    function ablauf(steps: Record<string, unknown>, startStep = 'a'): EditorModel {
      return fromDefinition({ id: 'f', startStep, steps });
    }

    it('reiht einen geraden Ablauf als Schritte', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: { type: 'automatic', transitions: [{ to: 'b' }] },
              b: { type: 'automatic', transitions: [{ to: 'c' }] },
              c: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(['S:a', 'S:b', 'S:c']);
    });

    it('macht aus zwei Ausgaengen eine Verzweigung mit Zusammenfuehrung', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: {
                type: 'automatic',
                transitions: [{ to: 'b', when: "context['status'] == 'paid'" }, { to: 'c' }],
              },
              b: { type: 'automatic', transitions: [{ to: 'd' }] },
              c: { type: 'automatic', transitions: [{ to: 'd' }] },
              d: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(["F:a[context['status'] == 'paid'>b|sonst>c]=>d"]);
    });

    /**
     * Der Fall, den nur der echte Lese-Weg zeigt: `{ to: 'c' }` ohne `when`
     * wird beim Speichern zu `when: "true"`. Ohne diese Zusage stuende in der
     * Vorschau die «Bedingung» `true`, wo «Sonst» hingehoert.
     */
    it('liest `when: "true"` als bedingungslos, nicht als Bedingung', () => {
      const [fork] = previewFlow(
        ablauf({
          a: {
            type: 'automatic',
            transitions: [
              { to: 'b', when: "context['x'] == 1" },
              { to: 'c', when: 'true' },
            ],
          },
          b: { type: 'automatic', transitions: [] },
          c: { type: 'automatic', transitions: [] },
        }),
      );

      expect(fork.kind).toBe('fork');
      if (fork.kind !== 'fork') {
        return;
      }
      expect(fork.lanes[1].isElse).toBe(true);
      expect(fork.lanes[1].condition).toBe('');
    });

    it('nimmt mehrere Schritte auf eine Spur und findet die gemeinsame Zusammenfuehrung', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: {
                type: 'automatic',
                transitions: [
                  { to: 'b', when: "context['x'] == 1" },
                  { to: 'c', when: "context['x'] == 2" },
                  { to: 'e' },
                ],
              },
              b: { type: 'automatic', transitions: [{ to: 'z' }] },
              c: { type: 'automatic', transitions: [{ to: 'c2' }] },
              c2: { type: 'automatic', transitions: [{ to: 'z' }] },
              e: { type: 'automatic', transitions: [{ to: 'z' }] },
              z: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(["F:a[context['x'] == 1>b|context['x'] == 2>c+c2|sonst>e]=>z"]);
    });

    /**
     * GEMELDET an einem echten Ablauf: «nachweise gibt eine Verzweigung, diese
     * wird aber wieder zusammengefuehrt bei notify_complete. Ein Zweig geht zu
     * upload_uefa_certificate und anschliessend zu notify_complete, der andere
     * direkt. Danach zu done und dort ist Schluss.»
     *
     * Die Vorschau zeigte stattdessen zwei Spuren ohne Zusammenfuehrung und
     * schob `notify_complete` samt `done` in die «Sonst»-Spur. Der Grund:
     * `upload_uefa_certificate` hat selbst mehrere Ausgaenge, und die Suche sah
     * nur die einspurige Kette — was dahinter lag, war fuer sie nicht da.
     */
    it('findet die Zusammenfuehrung auch hinter einem Schritt, der selbst verzweigt', () => {
      expect(
        kurz(
          previewFlow(
            ablauf(
              {
                nachweise: {
                  type: 'interactive',
                  transitions: [
                    { to: 'upload_uefa_certificate', when: "context['uefa_webinar'] == true" },
                    { to: 'notify_complete' },
                  ],
                },
                upload_uefa_certificate: {
                  type: 'automatic',
                  transitions: [
                    { to: 'notify_complete', when: "context['ok'] == true" },
                    { to: 'notify_complete' },
                  ],
                },
                notify_complete: { type: 'automatic', transitions: [{ to: 'done' }] },
                done: { type: 'automatic', transitions: [] },
              },
              'nachweise',
            ),
          ),
        ),
      ).toEqual([
        "F:nachweise[context['uefa_webinar'] == true>upload_uefa_certificate|sonst>]=>notify_complete",
        'S:done',
      ]);
    });

    /**
     * Die naheliegende falsche Antwort waere `done`: auch dort kommen beide
     * Wege an. Gesucht ist aber der Punkt, an dem sie sich TREFFEN.
     */
    it('nimmt den ersten gemeinsamen Punkt, nicht irgendeinen', () => {
      const [fork] = previewFlow(
        ablauf({
          a: {
            type: 'automatic',
            transitions: [{ to: 'b', when: "context['x'] == 1" }, { to: 'c' }],
          },
          b: { type: 'automatic', transitions: [{ to: 'treffpunkt' }] },
          c: { type: 'automatic', transitions: [{ to: 'treffpunkt' }] },
          treffpunkt: { type: 'automatic', transitions: [{ to: 'danach' }] },
          danach: { type: 'automatic', transitions: [] },
        }),
      );

      expect(fork.kind === 'fork' ? fork.merge : null).toBe('treffpunkt');
    });

    it('laesst die Spuren offen, wenn sie nirgends zusammenlaufen', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: {
                type: 'automatic',
                transitions: [{ to: 'b', when: "context['x'] == 1" }, { to: 'c' }],
              },
              b: { type: 'automatic', transitions: [] },
              c: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(["F:a[context['x'] == 1>b|sonst>c]=>-"]);
    });

    /**
     * Zwei Bedingungen auf dasselbe Ziel: die Spuren sind leer, die
     * Zusammenfuehrung ist dieses Ziel. Im Bild zwei Spuren, die nur ihre
     * Bedingung tragen — und genau das ist richtig, denn mehr passiert nicht.
     */
    it('fuehrt zwei Uebergaenge auf dasselbe Ziel sofort zusammen', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: {
                type: 'automatic',
                transitions: [{ to: 'b', when: "context['x'] == 1" }, { to: 'b' }],
              },
              b: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(["F:a[context['x'] == 1>|sonst>]=>b"]);
    });

    it('geht nach der Zusammenfuehrung einspurig weiter', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: {
                type: 'automatic',
                transitions: [{ to: 'b', when: "context['x'] == 1" }, { to: 'c' }],
              },
              b: { type: 'automatic', transitions: [{ to: 'd' }] },
              c: { type: 'automatic', transitions: [{ to: 'd' }] },
              d: { type: 'automatic', transitions: [{ to: 'e' }] },
              e: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(["F:a[context['x'] == 1>b|sonst>c]=>d", 'S:e']);
    });

    it('zeichnet eine zweite Verzweigung, wenn die Zusammenfuehrung selbst verzweigt', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: {
                type: 'automatic',
                transitions: [{ to: 'b', when: "context['x'] == 1" }, { to: 'c' }],
              },
              b: { type: 'automatic', transitions: [{ to: 'd' }] },
              c: { type: 'automatic', transitions: [{ to: 'd' }] },
              d: {
                type: 'automatic',
                transitions: [{ to: 'e', when: "context['y'] == 2" }, { to: 'f' }],
              },
              e: { type: 'automatic', transitions: [{ to: 'g' }] },
              f: { type: 'automatic', transitions: [{ to: 'g' }] },
              g: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(["F:a[context['x'] == 1>b|sonst>c]=>d", "F:d[context['y'] == 2>e|sonst>f]=>g"]);
    });

    /**
     * Ein Ablauf darf im Kreis laufen — eine Erinnerung, die erneut wartet.
     * Die Vorschau darf es nicht.
     */
    it('endet an einem Zyklus statt sich zu verlaufen', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: { type: 'automatic', transitions: [{ to: 'b' }] },
              b: { type: 'automatic', transitions: [{ to: 'a' }] },
            }),
          ),
        ),
      ).toEqual(['S:a', 'S:b']);
    });

    it('haengt nicht erreichbare Schritte hinten an, aber keinen zweimal', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: {
                type: 'automatic',
                transitions: [{ to: 'b', when: "context['x'] == 1" }, { to: 'c' }],
              },
              b: { type: 'automatic', transitions: [{ to: 'd' }] },
              c: { type: 'automatic', transitions: [{ to: 'd' }] },
              d: { type: 'automatic', transitions: [] },
              waise: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(["F:a[context['x'] == 1>b|sonst>c]=>d", 'S:waise']);
    });

    it('ignoriert einen Uebergang auf einen Schritt, den es nicht gibt', () => {
      expect(
        kurz(
          previewFlow(
            ablauf({
              a: {
                type: 'automatic',
                transitions: [{ to: 'b', when: "context['x'] == 1" }, { to: 'gibtsnicht' }],
              },
              b: { type: 'automatic', transitions: [] },
            }),
          ),
        ),
      ).toEqual(['S:a', 'S:b']);
    });
  });

  /**
   * #45: Der Editor zeigt Rolle, Frist und «heikel» noch nicht. Verlieren darf er sie
   * trotzdem nicht: ohne `role` lässt sich der Ablauf nicht mehr speichern, ohne
   * `sensitive` gäbe die API den Wert danach aus.
   */
  it('lässt einen Schritt mit Aufgaben unverändert (ADR 26)', () => {
    const steps = {
      vorbereiten: {
        type: 'tasks',
        ui: { title: 'Eintritt vorbereiten', description: 'Bis zum ersten Tag' },
        tasks: [{ key: 'konto', title: 'Konto anlegen', role: 'it', dueDays: 3 }],
        transitions: [{ to: 'ende' }],
      },
      ende: { type: 'automatic', transitions: [] },
    };
    const json = { id: 'eintritt', name: 'Eintritt', startStep: 'vorbereiten', steps };
    expect(toDefinition(fromDefinition(json))['steps']).toEqual(steps);
  });

  describe('Freigaben und heikle Felder (ADR 18)', () => {
    const spesen = {
      id: 'spesen',
      name: 'Spesen',
      startStep: 'formular',
      steps: {
        formular: {
          type: 'interactive',
          ui: {
            title: 'Spesen',
            description: '',
            fields: [
              { name: 'betrag', label: 'Betrag', type: 'number', required: true },
              { name: 'iban', label: 'IBAN', type: 'text', sensitive: true },
              { name: 'anzeige', label: 'Anzeige', type: 'display', sensitive: true },
              { name: 'art', label: 'Art', type: 'text', options: { r: 'Reise' } },
            ],
          },
          transitions: [{ to: 'freigabe', event: 'einreichen', label: 'Einreichen' }],
        },
        freigabe: {
          type: 'approval',
          role: 'leitung',
          dueDays: 7,
          ui: {
            title: 'Freigabe Leitung',
            description: 'Bitte prüfen',
            template: 'hinweis',
            public: true,
            showSensitive: ['iban'],
          },
          transitions: [{ to: 'sofort' }],
        },
        sofort: {
          type: 'approval',
          role: 'finanzen',
          dueDays: 0,
          transitions: [
            { to: 'ende' },
            { to: 'absage', event: 'reject', when: "context['betrag'] > 100" },
          ],
        },
        absage: { type: 'automatic', transitions: [{ to: 'ende' }] },
        ende: { type: 'automatic', transitions: [] },
      },
    };

    it('bleiben beim Laden und Speichern unverändert', () => {
      expect(toDefinition(fromDefinition(spesen))).toEqual(spesen);
    });

    it('überstehen Umbenennen und Ändern anderer Angaben', () => {
      let model = renameStep(fromDefinition(spesen), 'freigabe', 'freigabe_1');
      model = updateStep(model, 'formular', (s) => ({
        ...s,
        fields: s.fields.map((f) => ({ ...f, label: `${f.label}!` })),
      }));
      const steps = toDefinition(model)['steps'] as typeof spesen.steps &
        Record<string, Record<string, unknown>>;
      expect(steps['freigabe_1']).toEqual(spesen.steps.freigabe);
      expect(steps.formular.ui.fields[1]).toEqual({
        name: 'iban',
        label: 'IBAN!',
        type: 'text',
        sensitive: true,
      });
    });

    it('nimmt den Weg nach einer Ablehnung nur an Freigaben (ADR 29)', () => {
      const model = updateStep(fromDefinition(spesen), 'sofort', (s) => ({
        ...s,
        type: 'automatic' as const,
      }));
      const steps = toDefinition(model)['steps'] as Record<string, Record<string, unknown>>;
      expect(JSON.stringify(steps['sofort'])).not.toContain('reject');
    });

    it('schreibt Rolle und Frist nur an Freigaben, «heikel» nur bei genau true', () => {
      const model = fromDefinition({
        id: 'x',
        startStep: 'a',
        steps: {
          a: {
            type: 'interactive',
            role: 'leitung',
            dueDays: 3,
            ui: { fields: [{ name: 'f', label: 'F', type: 'text', sensitive: 'ja' }] },
            transitions: [],
          },
        },
      });
      const step = (toDefinition(model)['steps'] as Record<string, Record<string, unknown>>)['a'];
      expect(step).not.toHaveProperty('role');
      expect(step).not.toHaveProperty('dueDays');
      expect((step['ui'] as { fields: unknown[] }).fields[0]).not.toHaveProperty('sensitive');
    });

    it('fallen weg, wenn der Schritt eine andere Art bekommt', () => {
      const model = setKind(fromDefinition(spesen), 'freigabe', 'timer');
      const step = (toDefinition(model)['steps'] as Record<string, Record<string, unknown>>)[
        'freigabe'
      ];
      expect(step['type']).toBe('timer');
      expect(step).not.toHaveProperty('role');
      expect(step).not.toHaveProperty('dueDays');
    });

    /** Kommt im Vertrag etwas dazu, muss der Editor es erhalten (docs/schritt-ui.md). */
    it('erhalten jede Angabe des Vertrags der Schritt-UI', () => {
      const active = (props: object): string[] =>
        Object.entries(props)
          .filter(([, spec]) => (spec as { deprecated?: boolean }).deprecated !== true)
          .map(([name]) => name)
          .sort();
      const example = contract.examples[0];
      const fieldKeys = [...new Set(example.fields.flatMap((f) => Object.keys(f)))].sort();
      expect(Object.keys(example).sort()).toEqual(active(contract.properties));
      expect(fieldKeys).toEqual(active(contract.$defs.field.properties));

      const definition = {
        id: 'x',
        name: 'x',
        startStep: 'a',
        steps: { a: { type: 'interactive', ui: example, transitions: [] } },
      };
      expect(toDefinition(fromDefinition(definition))).toEqual(definition);
    });
  });

  /** #45: Was der Editor nicht kennt, zeigt er nicht. Verlieren darf er es trotzdem nicht. */
  describe('Rundlauf unbekannter Angaben', () => {
    const fremd = {
      id: 'fremd',
      name: 'Fremd',
      startStep: 'formular',
      'x-host': { farbe: 'blau' },
      inputs: [{ name: 'a', label: 'A', required: true, beispiel: '1', 'x-art': 'zahl' }],
      steps: {
        formular: {
          type: 'interactive',
          'x-notiz': ['eins', 2, null],
          ui: {
            title: 'Formular',
            description: '',
            layout: { spalten: 2 },
            fields: [
              { name: 'f', label: 'F', type: 'text', placeholder: 'z. B. 5', 'x-breite': 6 },
            ],
          },
          transitions: [{ to: 'warten', event: 'submit', 'x-stil': 'primaer' }],
        },
        warten: {
          type: 'timer',
          until: "context['termin']",
          ui: { title: 'Bis zum Termin', symbol: 'uhr' },
          transitions: [{ to: 'frei' }],
        },
        frei: {
          type: 'approval',
          role: 'leitung',
          'x-notiz': 'n',
          ui: { back: true, symbol: 'haken' },
          transitions: [{ to: 'ende' }],
        },
        ende: {
          type: 'automatic',
          ui: { fields: [{ name: 'iban', label: 'IBAN', type: 'text', sensitive: true }] },
          transitions: [],
        },
      },
    };

    const stepOf = (model: EditorModel, name: string): Record<string, unknown> =>
      (toDefinition(model)['steps'] as Record<string, Record<string, unknown>>)[name];

    it('bleiben auf jeder Ebene unverändert', () => {
      expect(toDefinition(fromDefinition(fremd))).toEqual(fremd);
    });

    it('überstehen Umbenennen und Ändern anderer Angaben', () => {
      let model = renameStep(fromDefinition(fremd), 'warten', 'pause');
      model = updateStep(model, 'pause', (s) => ({ ...s, title: 'Pause' }));
      expect(stepOf(model, 'pause')).toEqual({
        ...fremd.steps.warten,
        ui: { title: 'Pause', symbol: 'uhr' },
      });
    });

    it('überschreiben nie, was der Editor selbst schreibt', () => {
      const model = fromDefinition(fremd);
      model.steps[0].extra = { type: 'timer' };
      expect(stepOf(model, 'formular')['type']).toBe('interactive');
    });

    it('die Version vergibt der Server, alte 2.x-Schlüssel kommen nicht zurück', () => {
      const out = toDefinition(
        fromDefinition({
          id: 'x',
          version: 7,
          startStep: 'a',
          steps: {
            a: {
              type: 'interactive',
              ui: { events: ['submit'], eventLabels: { submit: 'Los' }, templateId: 't' },
              transitions: [{ to: 'a', event: 'submit' }],
            },
          },
        }),
      );
      expect(out).not.toHaveProperty('version');
      const ui = (out['steps'] as Record<string, Record<string, unknown>>)['a']['ui'];
      expect(ui).toEqual({ title: '', description: '', fields: [], template: 't' });
    });

    it('`until` gilt nur am Timer und fällt beim Wechsel der Art weg', () => {
      const model = setKind(fromDefinition(fremd), 'warten', 'automatic');
      expect(stepOf(model, 'warten')).not.toHaveProperty('until');
      expect(stepOf(setKind(model, 'warten', 'timer'), 'warten')).not.toHaveProperty('until');
    });

    it('eine neu gesetzte Dauer ersetzt `until`, das daneben wirkungslos wäre', () => {
      const model = updateStep(fromDefinition(fremd), 'warten', (s) => setDelay(s, 7200));
      const step = stepOf(model, 'warten');
      expect(step['delaySeconds']).toBe(7200);
      expect(step).not.toHaveProperty('until');
    });

    it('Felder eines Formulars bleiben nach dem Wechsel zu «Automatisch» nicht zurück', () => {
      let model = setKind(fromDefinition(fremd), 'formular', 'automatic');
      expect(stepOf(model, 'formular')['ui']).toEqual({ layout: { spalten: 2 } });
      model = setKind(setKind(fromDefinition(fremd), 'ende', 'interactive'), 'ende', 'automatic');
      expect(stepOf(model, 'ende')).not.toHaveProperty('ui');
    });
  });
});
