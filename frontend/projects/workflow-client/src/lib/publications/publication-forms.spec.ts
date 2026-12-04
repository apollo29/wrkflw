import type { DefinitionVersion, Publication } from '../api/models';
import {
  draftKey,
  exampleUrl,
  localDate,
  publicationDraft,
  publicationFacts,
  publicationStatus,
  setFixedValue,
  setFromUrl,
  StartInput,
  toPublicationInput,
  validatePublication,
} from './publication-forms';

const PUBLICATION: Publication = {
  name: 'anmeldung',
  definitionId: 'anmeldung',
  title: 'Anmeldung',
  description: 'Für die neue Saison.',
  active: true,
  validUntil: '2027-07-31',
  fixedInputs: { saison: '2026/27' },
  urlInputs: ['team'],
  starts: 4,
  updatedAt: '2026-12-01T10:00:00+00:00',
  url: 'https://coach.example.org/w/anmeldung',
};

const INPUTS: StartInput[] = [
  { name: 'team', label: 'Team', required: true, example: 'Da' },
  { name: 'saison', label: 'Saison', required: true, example: '' },
  { name: 'notiz', label: 'Notiz', required: false, example: '' },
];

describe('publication forms', () => {
  it('maps a stored publication and starts a new one switched off', () => {
    expect(publicationDraft(PUBLICATION)).toEqual({
      name: 'anmeldung',
      definitionId: 'anmeldung',
      title: 'Anmeldung',
      description: 'Für die neue Saison.',
      active: true,
      validUntil: '2027-07-31',
      fixedInputs: { saison: '2026/27' },
      urlInputs: ['team'],
    });
    expect(publicationDraft(null)).toEqual({
      name: '',
      definitionId: '',
      title: '',
      description: '',
      active: false,
      validUntil: '',
      fixedInputs: {},
      urlInputs: [],
    });
  });

  /** Ein fester Wert und «aus Adresse erlaubt» schliessen sich aus. */
  it('clears the fixed value when the address may set it, and the other way round', () => {
    const base = publicationDraft(PUBLICATION);

    const fromUrl = setFromUrl(base, 'saison', true);
    expect(fromUrl.fixedInputs).toEqual({});
    expect(fromUrl.urlInputs).toEqual(['team', 'saison']);

    const fixed = setFixedValue(fromUrl, 'team', 'Da');
    expect(fixed.fixedInputs).toEqual({ team: 'Da' });
    expect(fixed.urlInputs).toEqual(['saison']);

    const cleared = setFixedValue(fixed, 'team', '');
    expect(cleared.fixedInputs).toEqual({});
    expect(setFromUrl(cleared, 'saison', false).urlInputs).toEqual([]);
  });

  it('compares drafts regardless of the order of values', () => {
    const a = { ...publicationDraft(null), fixedInputs: { a: '1', b: '2' }, urlInputs: ['x', 'y'] };
    const b = { ...a, fixedInputs: { b: '2', a: '1' }, urlInputs: ['y', 'x'] };
    expect(draftKey(a)).toBe(draftKey(b));
    expect(draftKey(a)).not.toBe(draftKey({ ...a, title: 'anders' }));
  });

  it('builds the input for the engine: trimmed, without empty values or unknown inputs', () => {
    const input = toPublicationInput(
      {
        ...publicationDraft(PUBLICATION),
        name: ' anmeldung ',
        title: ' Anmeldung ',
        validUntil: '',
        fixedInputs: { saison: ' 2026/27 ', alt: 'weg', notiz: ' ' },
        urlInputs: ['team', 'alt'],
      },
      ['team', 'saison', 'notiz'],
    );
    expect(input).toEqual({
      name: 'anmeldung',
      definitionId: 'anmeldung',
      title: 'Anmeldung',
      description: 'Für die neue Saison.',
      active: true,
      validUntil: null,
      fixedInputs: { saison: '2026/27' },
      urlInputs: ['team'],
    });

    // Ohne geladene Startangaben bleibt alles stehen; die Engine prüft.
    expect(
      toPublicationInput({ ...publicationDraft(PUBLICATION), urlInputs: ['alt'] }, null).urlInputs,
    ).toEqual(['alt']);
  });

  it('checks name, workflow, date and required inputs like the engine', () => {
    const ok = publicationDraft(PUBLICATION);
    expect(validatePublication(ok, INPUTS)).toEqual({});

    for (const name of ['', 'Anmeldung', 'a--b', '-a', 'a-', 'a_b', 'a'.repeat(65)]) {
      expect(validatePublication({ ...ok, name }, INPUTS), name).toEqual({
        name: 'publications.name.invalid',
      });
    }
    expect(validatePublication({ ...ok, name: 'a'.repeat(64) }, INPUTS)).toEqual({});
    expect(validatePublication({ ...ok, name: 'u17-da-2' }, INPUTS)).toEqual({});

    expect(validatePublication({ ...ok, definitionId: '' }, INPUTS)).toEqual({
      definitionId: 'publications.workflow.missing',
    });
    expect(validatePublication({ ...ok, validUntil: '31.07.2027' }, INPUTS)).toEqual({
      validUntil: 'publications.validUntil.invalid',
    });
    expect(validatePublication({ ...ok, fixedInputs: {}, urlInputs: [] }, INPUTS)).toEqual({
      'inputs.team': 'publications.inputs.uncovered',
      'inputs.saison': 'publications.inputs.uncovered',
    });
    // Startangaben noch nicht geladen: Die Engine prüft beim Speichern.
    expect(validatePublication({ ...ok, urlInputs: [] }, null)).toEqual({});
  });

  it('tells active, off and expired apart; the last day still counts', () => {
    const today = '2026-12-04';
    expect(publicationStatus({ active: true, validUntil: null }, today)).toBe('active');
    expect(publicationStatus({ active: true, validUntil: '2026-12-04' }, today)).toBe('active');
    expect(publicationStatus({ active: true, validUntil: '2026-12-03' }, today)).toBe('expired');
    expect(publicationStatus({ active: false, validUntil: '2026-12-03' }, today)).toBe('off');
    expect(publicationStatus({ active: false, validUntil: null }, today)).toBe('off');
    expect(localDate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('shows an example with the inputs the address may set', () => {
    const url = 'https://coach.example.org/w/anmeldung';
    expect(exampleUrl(url, [])).toBeNull();
    expect(exampleUrl(url, ['team'])).toBe(`${url}?team=…`);
    expect(exampleUrl(url, ['team', 'jahr gang'])).toBe(`${url}?team=…&jahr%20gang=…`);
  });

  it('reads start inputs and data-writing steps from the definition', () => {
    const version: DefinitionVersion = {
      id: 'anmeldung',
      version: 2,
      status: 'active',
      readOnly: false,
      updatedAt: '2026-12-01T10:00:00+00:00',
      definition: {
        startStep: 'erfassen',
        inputs: [
          { name: 'team', label: 'Team', required: true, beispiel: 'Da' },
          { name: 'notiz' },
        ],
        steps: {
          erfassen: { type: 'interactive', transitions: [{ to: 'ablegen', event: 'submit' }] },
          ablegen: { type: 'automatic', action: 'write_data', transitions: [{ to: 'pruefen' }] },
          pruefen: { type: 'automatic', action: 'check_data', transitions: [] },
        },
      },
    };
    expect(publicationFacts(version)).toEqual({
      inputs: [
        { name: 'team', label: 'Team', required: true, example: 'Da' },
        { name: 'notiz', label: 'notiz', required: false, example: '' },
      ],
      writeSteps: ['ablegen'],
    });
  });
});
