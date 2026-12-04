import {
  getAt,
  parseSchema,
  previewPayload,
  schemaTree,
  setAt,
  singleVariable,
  unknownMapped,
  unmappedRequired,
} from './payload-schema';

const SCHEMA = JSON.stringify({
  type: 'object',
  required: ['name', 'email', 'meta'],
  properties: {
    name: { type: 'string', title: 'Name' },
    email: { type: 'string', format: 'email' },
    alter: { type: 'integer' },
    aktiv: { type: 'boolean' },
    adresse: {
      type: 'object',
      required: ['ort'],
      properties: { strasse: { type: 'string' }, ort: { type: 'string' } },
    },
    telefone: {
      type: 'array',
      items: { type: 'object', properties: { nummer: { type: 'string' } } },
    },
    meta: { $ref: '#/$defs/meta' },
  },
  $defs: {
    meta: { type: 'object', required: ['quelle'], properties: { quelle: { type: 'string' } } },
  },
});

const tree = () => schemaTree(parseSchema(SCHEMA)!);

describe('payload schema', () => {
  it('reads the tree with required marks and resolved references', () => {
    const t = tree();
    expect(t.properties.map((p) => `${p.name}:${p.node.type}${p.required ? '*' : ''}`)).toEqual([
      'name:string*',
      'email:string*',
      'alter:integer',
      'aktiv:boolean',
      'adresse:object',
      'telefone:array',
      'meta:object*',
    ]);
    expect(t.properties[6]!.node.properties[0]).toMatchObject({ name: 'quelle', required: true });
    expect(t.properties[5]!.node.items?.properties[0]?.name).toBe('nummer');
    expect(parseSchema('[1]')).toBeNull();
    expect(parseSchema('{kaputt')).toBeNull();
  });

  it('lists required fields without mapping, like the engine', () => {
    expect(unmappedRequired(tree(), {})).toEqual(['name', 'email', 'meta']);
    expect(unmappedRequired(tree(), { meta: {} })).toContain('meta.quelle');
    expect(
      unmappedRequired(tree(), {
        name: '{{name}}',
        email: ' ',
        meta: { quelle: { value: 'workflow' } },
        adresse: {},
      }),
    ).toEqual(['email']);
    expect(
      unknownMapped(tree(), { name: 'x', fehlt: 'y', meta: { quelle: 'q', extra: 1 } }),
    ).toEqual(['fehlt', 'meta.extra']);
  });

  it('previews the payload without empty or unmapped parts', () => {
    const preview = previewPayload(tree(), {
      name: '{{vorname}} {{nachname}}',
      email: '{{mail}}',
      alter: '42',
      aktiv: { value: 'ja' },
      adresse: { strasse: '' },
      telefone: { each: '{{nummern}}', item: { nummer: '{{item.nr}}' } },
      meta: { quelle: 'workflow' },
    });
    expect(preview).toEqual({
      name: '{{vorname}} {{nachname}}',
      email: '{{mail}}',
      alter: 42,
      aktiv: true,
      telefone: [{ nummer: '{{item.nr}}' }],
      meta: { quelle: 'workflow' },
    });
    expect(previewPayload(tree(), { telefone: { items: [{}, { nummer: '1' }] } })).toEqual({
      telefone: [{ nummer: '1' }],
    });
  });

  it('sets values by path and drops what becomes empty', () => {
    let m = setAt({}, ['adresse', 'ort'], '{{ort}}');
    expect(m).toEqual({ adresse: { ort: '{{ort}}' } });
    m = setAt(m, ['telefone', 'items', 1, 'nummer'], '079');
    expect(getAt(m, ['telefone', 'items', 1, 'nummer'])).toBe('079');
    expect(getAt(m, ['telefone', 'items', 0])).toEqual({});
    m = setAt(m, ['adresse', 'ort'], '');
    expect(m).toEqual({ telefone: { items: [{}, { nummer: '079' }] } });
    expect(singleVariable(' {{ kunde.id }} ')).toBe('kunde.id');
    expect(singleVariable('Frau {{name}}')).toBeNull();
  });
});
