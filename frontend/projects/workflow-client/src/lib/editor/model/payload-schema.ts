/**
 * JSON Schema des Payloads eines Endpunkts und die Zuordnung im Schritt «API-Aufruf»
 * (ADR 14). Die Regeln entsprechen dem PayloadBuilder der Engine; massgeblich ist die
 * Engine, hier geht es um Anzeige, Vorschau und die Prüfungen im Editor.
 *
 * Zuordnung je Feld: Text (`{{variable}}` oder Text mit Platzhaltern), fester Wert
 * (`{ value }`), Objekt (Zuordnung seiner Felder), Array mit festen Einträgen
 * (`{ items: [...] }`) oder je Element einer Liste (`{ each: '{{liste}}', item }`).
 */

export type SchemaType = 'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array' | 'any';

export interface SchemaNode {
  readonly type: SchemaType;
  readonly title: string | null;
  readonly description: string | null;
  readonly format: string | null;
  readonly enumValues: readonly unknown[] | null;
  readonly properties: readonly SchemaField[];
  readonly items: SchemaNode | null;
}

export interface SchemaField {
  readonly name: string;
  readonly required: boolean;
  readonly node: SchemaNode;
}

export type Mapping = Record<string, unknown>;
export type MappingPath = readonly (string | number)[];

type Json = Record<string, unknown>;

const MAX_DEPTH = 16;
const SINGLE = /^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/;

function isObject(v: unknown): v is Json {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Das Schema aus dem Text des Endpunkts; `null`, wenn keines oder kein Objekt. */
export function parseSchema(text: string | null | undefined): Json | null {
  if (!text || text.trim() === '') {
    return null;
  }
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

function pointer(root: Json, ref: string): Json | null {
  if (!ref.startsWith('#/')) {
    return null;
  }
  let node: unknown = root;
  for (const raw of ref.slice(2).split('/')) {
    const key = decodeURIComponent(raw).replace(/~1/g, '/').replace(/~0/g, '~');
    if (!isObject(node) || !(key in node)) {
      return null;
    }
    node = node[key];
  }
  return isObject(node) ? node : null;
}

function resolve(root: Json, node: Json, depth = 0): Json {
  const ref = node['$ref'];
  if (typeof ref !== 'string' || depth > MAX_DEPTH) {
    return node;
  }
  const target = pointer(root, ref);
  return target ? resolve(root, target, depth + 1) : node;
}

function typeOf(node: Json): SchemaType {
  const raw = node['type'];
  const candidates = Array.isArray(raw) ? raw : [raw];
  for (const t of candidates) {
    if (
      t === 'string' ||
      t === 'number' ||
      t === 'integer' ||
      t === 'boolean' ||
      t === 'object' ||
      t === 'array'
    ) {
      return t;
    }
  }
  if (isObject(node['properties'])) {
    return 'object';
  }
  return isObject(node['items']) ? 'array' : 'any';
}

function text(node: Json, key: string): string | null {
  const v = node[key];
  return typeof v === 'string' && v.trim() !== '' ? v : null;
}

function build(root: Json, raw: Json, depth: number): SchemaNode {
  const node = resolve(root, raw);
  const type = typeOf(node);
  const required = Array.isArray(node['required'])
    ? node['required'].filter((r): r is string => typeof r === 'string')
    : [];
  const props = isObject(node['properties']) ? node['properties'] : {};
  return {
    type,
    title: text(node, 'title'),
    description: text(node, 'description'),
    format: text(node, 'format'),
    enumValues: Array.isArray(node['enum']) ? node['enum'] : null,
    properties:
      depth >= MAX_DEPTH
        ? []
        : Object.entries(props)
            .filter((entry): entry is [string, Json] => isObject(entry[1]))
            .map(([name, child]) => ({
              name,
              required: required.includes(name),
              node: build(root, child, depth + 1),
            })),
    items:
      type === 'array' && isObject(node['items']) && depth < MAX_DEPTH
        ? build(root, node['items'], depth + 1)
        : null,
  };
}

/** Der Baum des Schemas, Referenzen aufgelöst. */
export function schemaTree(schema: Json): SchemaNode {
  return build(schema, schema, 0);
}

// ------------------------------------------------------------ Zuordnung lesen

/** Fester Wert `{ value }` (bei einem Objekt mit Feld «value» gilt das als Zuordnung). */
export function isLiteral(map: unknown, node?: SchemaNode): map is { value: unknown } {
  if (!isObject(map) || Object.keys(map).length !== 1 || !('value' in map)) {
    return false;
  }
  return !node || node.type !== 'object' || !node.properties.some((p) => p.name === 'value');
}

export function isEach(map: unknown): map is { each: string; item?: unknown } {
  return isObject(map) && 'each' in map;
}

export function isItems(map: unknown): map is { items: unknown[] } {
  return isObject(map) && Array.isArray(map['items']);
}

/** Name der Variable, wenn der Text genau ein Platzhalter ist. */
export function singleVariable(value: unknown): string | null {
  return typeof value === 'string' ? (SINGLE.exec(value)?.[1] ?? null) : null;
}

function mapped(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }
  if (typeof value === 'string') {
    return value.trim() !== '';
  }
  if (isLiteral(value)) {
    return value.value !== null && value.value !== '';
  }
  if (isEach(value)) {
    return typeof value.each === 'string' && value.each.trim() !== '';
  }
  if (isItems(value)) {
    return value.items.length > 0;
  }
  return isObject(value) ? Object.keys(value).length > 0 : true;
}

/**
 * Pflichtfelder ohne Zuordnung, als Punkt-Pfade. Pflicht-Objekte werden durchlaufen,
 * optionale nicht (wie `PayloadSchema::unmappedRequired` der Engine).
 */
export function unmappedRequired(node: SchemaNode, mapping: Mapping, prefix = ''): string[] {
  const missing: string[] = [];
  for (const field of node.properties) {
    if (!field.required) {
      continue;
    }
    const value = mapping[field.name];
    if (field.node.type === 'object' && isObject(value) && !isLiteral(value, field.node)) {
      missing.push(...unmappedRequired(field.node, value, `${prefix}${field.name}.`));
    } else if (!mapped(value)) {
      missing.push(prefix + field.name);
    }
  }
  return missing;
}

/** Zugeordnete Felder, die das Schema nicht kennt (die Engine übergeht sie). */
export function unknownMapped(node: SchemaNode, mapping: Mapping, prefix = ''): string[] {
  const unknown: string[] = [];
  for (const [key, value] of Object.entries(mapping)) {
    const field = node.properties.find((p) => p.name === key);
    if (!field) {
      unknown.push(prefix + key);
    } else if (field.node.type === 'object' && isObject(value) && !isLiteral(value, field.node)) {
      unknown.push(...unknownMapped(field.node, value, `${prefix}${key}.`));
    }
  }
  return unknown;
}

// ------------------------------------------------------------ Vorschau

const OMIT = Symbol('omit');

function convert(value: unknown, node: SchemaNode): unknown {
  if (typeof value !== 'string' || /\{\{/.test(value)) {
    return value;
  }
  const t = value.trim();
  switch (node.type) {
    case 'integer':
      return /^-?\d+$/.test(t) ? Number(t) : value;
    case 'number':
      return t !== '' && !Number.isNaN(Number(t)) ? Number(t) : value;
    case 'boolean': {
      const lower = t.toLowerCase();
      if (['1', 'true', 'ja', 'yes', 'on'].includes(lower)) {
        return true;
      }
      return ['0', 'false', 'nein', 'no', 'off'].includes(lower) ? false : value;
    }
    default:
      return value;
  }
}

function previewNode(node: SchemaNode, map: unknown, required: boolean): unknown {
  if (map === undefined || map === null) {
    return OMIT;
  }
  if (isLiteral(map, node)) {
    const v = map.value;
    if (v === null || (typeof v === 'string' && v.trim() === '')) {
      return OMIT;
    }
    return convert(v, node);
  }
  if (typeof map === 'string') {
    return map.trim() === '' ? OMIT : convert(map, node);
  }
  if (typeof map === 'number' || typeof map === 'boolean') {
    return map;
  }
  if (node.type === 'array') {
    const item = node.items ?? emptyNode();
    const entries = isEach(map) ? [map.item] : isItems(map) ? map.items : null;
    if (entries === null) {
      return OMIT;
    }
    const values = entries.map((e) => previewNode(item, e, false)).filter((v) => v !== OMIT);
    return values.length === 0 && !required ? OMIT : values;
  }
  if (!isObject(map)) {
    return OMIT;
  }
  const out: Json = {};
  for (const field of node.properties) {
    const v = previewNode(field.node, map[field.name], field.required);
    if (v !== OMIT) {
      out[field.name] = v;
    }
  }
  return Object.keys(out).length === 0 && !required ? OMIT : out;
}

function emptyNode(): SchemaNode {
  return {
    type: 'any',
    title: null,
    description: null,
    format: null,
    enumValues: null,
    properties: [],
    items: null,
  };
}

/**
 * So sieht der Payload aus, Werte als Platzhalter. Nicht zugeordnete und leere Felder
 * fehlen; ob eine Variable zur Laufzeit leer ist, weiss erst der Durchlauf. Bei «aus Liste»
 * steht ein Element als Beispiel.
 */
export function previewPayload(node: SchemaNode, mapping: Mapping): Json {
  const result = previewNode(node, mapping, true);
  return isObject(result) ? result : {};
}

// ------------------------------------------------------------ Zuordnung ändern

export function getAt(root: unknown, path: MappingPath): unknown {
  let node = root;
  for (const key of path) {
    if (typeof key === 'number') {
      node = Array.isArray(node) ? node[key] : undefined;
    } else {
      node = isObject(node) ? node[key] : undefined;
    }
  }
  return node;
}

function empty(value: unknown): boolean {
  return (
    value === undefined ||
    (typeof value === 'string' && value.trim() === '') ||
    (isObject(value) && Object.keys(value).length === 0)
  );
}

/**
 * Setzt einen Wert an einem Pfad, unverändert im Rest. `undefined` oder leerer Text
 * entfernen ihn; dabei leer gewordene Objekte fallen mit weg, Array-Einträge bleiben an
 * ihrem Platz.
 */
export function setAt(root: Mapping, path: MappingPath, value: unknown): Mapping {
  const result = setIn(root, path, value);
  return isObject(result) ? result : {};
}

function setIn(node: unknown, path: MappingPath, value: unknown): unknown {
  if (path.length === 0) {
    return empty(value) ? undefined : value;
  }
  const [key, ...rest] = path;
  if (typeof key === 'number') {
    const list = Array.isArray(node) ? [...(node as unknown[])] : [];
    while (list.length < key) {
      list.push({});
    }
    const next = setIn(list[key], rest, value);
    list[key] = next === undefined ? {} : next;
    return list;
  }
  const obj: Json = isObject(node) ? { ...node } : {};
  const next = setIn(obj[key as string], rest, value);
  if (next === undefined) {
    delete obj[key as string];
  } else {
    obj[key as string] = next;
  }
  return Object.keys(obj).length === 0 ? undefined : obj;
}
