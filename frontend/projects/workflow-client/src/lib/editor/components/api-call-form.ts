import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { ApiEndpointInfo } from '../../api/models';
import { WfI18n, WfTranslatePipe } from '../../i18n/i18n';
import { WfButton } from '../../ui/button';
import { WfField } from '../../ui/field';
import { WfSegment, WfSegmentOption } from '../../ui/segment';
import { contextVariables } from '../model/context-vars';
import {
  getAt,
  isEach,
  isItems,
  isLiteral,
  Mapping,
  MappingPath,
  parseSchema,
  previewPayload,
  SchemaField,
  SchemaNode,
  schemaTree,
  setAt,
  singleVariable,
  unknownMapped,
  unmappedRequired,
} from '../model/payload-schema';
import { DataForm } from './data-forms';
import { valueOf } from './dom';

const CUSTOM = '__custom__';

/**
 * Wert eines Felds: verfügbare Variable, eigener Wert (Text mit Platzhaltern) oder nichts.
 * Feste Werte (`{ value }`) erscheinen als eigener Wert.
 */
@Component({
  selector: 'wf-value-picker',
  imports: [WfTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'wf-ed-stack' },
  template: `
    <select
      class="wf-inp"
      [disabled]="readOnly()"
      (change)="choose(val($event))"
      [attr.data-pick]="testId()"
    >
      <option value="" [selected]="choice() === ''">{{ 'editor.api.unset' | wfT }}</option>
      @for (v of variables(); track v) {
        <option [value]="v" [selected]="choice() === v">{{ token(v) }}</option>
      }
      @if (allowCustom()) {
        <option [value]="custom" [selected]="choice() === custom">
          {{ 'editor.api.custom' | wfT }}
        </option>
      }
    </select>
    @if (choice() === custom) {
      <input
        class="wf-inp wf-mono"
        [value]="text()"
        [readonly]="readOnly()"
        [placeholder]="'editor.api.customPlaceholder' | wfT"
        (input)="valueChange.emit(val($event))"
        [attr.data-pick-custom]="testId()"
      />
    }
  `,
})
export class WfValuePicker {
  readonly value = input<unknown>(undefined);
  readonly variables = input.required<readonly string[]>();
  readonly readOnly = input(false);
  readonly allowCustom = input(true);
  readonly testId = input<string>('');
  readonly valueChange = output<string>();
  protected readonly custom = CUSTOM;
  protected val = valueOf;
  private readonly customOpen = signal(false);

  protected readonly text = computed(() => {
    const v = this.value();
    if (isLiteral(v)) {
      return v.value === null || v.value === undefined ? '' : String(v.value);
    }
    return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'
      ? String(v)
      : '';
  });

  protected readonly choice = computed(() => {
    const text = this.text();
    if (text.trim() === '') {
      return this.customOpen() ? CUSTOM : '';
    }
    const single = singleVariable(text);
    return single !== null && this.variables().includes(single) ? single : CUSTOM;
  });

  protected token(name: string): string {
    return `{{${name}}}`;
  }

  protected choose(choice: string): void {
    this.customOpen.set(choice === CUSTOM);
    if (choice !== CUSTOM) {
      this.valueChange.emit(choice === '' ? '' : this.token(choice));
    }
  }
}

type ArrayMode = 'fixed' | 'each' | 'whole';

/**
 * Felder eines Objekts im Schema, rekursiv: einfache Felder mit {@link WfValuePicker},
 * Objekte verschachtelt, Listen mit festen Einträgen, aus einer Listen-Variable oder als
 * ganze Variable.
 */
@Component({
  selector: 'wf-payload-fields',
  imports: [WfButton, WfField, WfSegment, WfTranslatePipe, WfValuePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'wf-g12' },
  template: `
    @for (f of node().properties; track f.name) {
      @let path = pathOf(f);
      @let key = keyOf(f);
      @switch (f.node.type) {
        @case ('object') {
          <fieldset class="wf-c-12 wf-ed-payload" [attr.data-payload]="key">
            <legend class="wf-field-label">{{ labelOf(f) }}</legend>
            @if (f.node.description; as d) {
              <p class="wf-hint">{{ d }}</p>
            }
            <wf-payload-fields
              [node]="f.node"
              [path]="path"
              [prefix]="prefix() === null ? null : key + '.'"
              [mapping]="mapping()"
              [variables]="variables()"
              [missing]="missing()"
              [readOnly]="readOnly()"
              (mappingChange)="mappingChange.emit($event)"
            />
          </fieldset>
        }
        @case ('array') {
          @let mode = modeOf(f);
          <fieldset class="wf-c-12 wf-ed-payload" [attr.data-payload]="key">
            <legend class="wf-field-label">{{ labelOf(f) }}</legend>
            @if (missingHere(f)) {
              <span class="wf-field__error" role="alert">{{ 'editor.api.missing' | wfT }}</span>
            }
            <wf-segment
              [label]="'editor.api.array.mode' | wfT: { name: f.name }"
              [options]="arrayModes()"
              [value]="mode"
              (valueChange)="setMode(f, $event)"
            />
            @switch (mode) {
              @case ('each') {
                <wf-field [label]="'editor.api.array.source' | wfT">
                  <wf-value-picker
                    [value]="eachSource(f)"
                    [variables]="variables()"
                    [allowCustom]="false"
                    [readOnly]="readOnly()"
                    [testId]="key + '.each'"
                    (valueChange)="mappingChange.emit({ path: [...path, 'each'], value: $event })"
                  />
                </wf-field>
                <span class="wf-hint">{{ 'editor.api.array.itemHint' | wfT }}</span>
                @if (f.node.items; as item) {
                  @if (item.type === 'object') {
                    <wf-payload-fields
                      [node]="item"
                      [path]="[...path, 'item']"
                      [prefix]="null"
                      [mapping]="mapping()"
                      [variables]="itemVariables(item)"
                      [missing]="missing()"
                      [readOnly]="readOnly()"
                      (mappingChange)="mappingChange.emit($event)"
                    />
                  } @else {
                    <wf-field [label]="'editor.api.array.element' | wfT">
                      <wf-value-picker
                        [value]="at([...path, 'item'])"
                        [variables]="itemVariables(item)"
                        [readOnly]="readOnly()"
                        [testId]="key + '.item'"
                        (valueChange)="
                          mappingChange.emit({ path: [...path, 'item'], value: $event })
                        "
                      />
                    </wf-field>
                  }
                }
              }
              @case ('whole') {
                <wf-value-picker
                  [value]="at(path)"
                  [variables]="variables()"
                  [allowCustom]="false"
                  [readOnly]="readOnly()"
                  [testId]="key"
                  (valueChange)="mappingChange.emit({ path, value: $event })"
                />
              }
              @default {
                @for (entry of entries(f); track $index; let i = $index) {
                  <div class="wf-ed-payload__entry" [attr.data-entry]="key + '.' + i">
                    <div class="wf-ed-row">
                      <span class="wf-field-label">{{
                        'editor.api.array.entry' | wfT: { n: i + 1 }
                      }}</span>
                      <span class="wf-ed-spacer"></span>
                      @if (!readOnly()) {
                        <button
                          type="button"
                          wfButton
                          variant="text"
                          size="sm"
                          (click)="removeEntry(f, i)"
                        >
                          {{ 'editor.api.array.remove' | wfT }}
                        </button>
                      }
                    </div>
                    @if (f.node.items?.type === 'object') {
                      <wf-payload-fields
                        [node]="f.node.items!"
                        [path]="[...path, 'items', i]"
                        [prefix]="null"
                        [mapping]="mapping()"
                        [variables]="variables()"
                        [missing]="missing()"
                        [readOnly]="readOnly()"
                        (mappingChange)="mappingChange.emit($event)"
                      />
                    } @else {
                      <wf-value-picker
                        [value]="at([...path, 'items', i])"
                        [variables]="variables()"
                        [readOnly]="readOnly()"
                        [testId]="key + '.' + i"
                        (valueChange)="
                          mappingChange.emit({ path: [...path, 'items', i], value: $event })
                        "
                      />
                    }
                  </div>
                }
                @if (!readOnly()) {
                  <button
                    type="button"
                    wfButton
                    variant="text"
                    size="sm"
                    (click)="addEntry(f)"
                    [attr.data-add-entry]="key"
                  >
                    {{ 'editor.api.array.add' | wfT }}
                  </button>
                }
              }
            }
          </fieldset>
        }
        @default {
          <wf-field
            class="wf-c-6 wf-c-sm-12"
            [label]="labelOf(f)"
            [hint]="hintOf(f)"
            [error]="missingHere(f) ? ('editor.api.missing' | wfT) : null"
          >
            <wf-value-picker
              [value]="at(path)"
              [variables]="variables()"
              [readOnly]="readOnly()"
              [testId]="key"
              (valueChange)="mappingChange.emit({ path, value: $event })"
            />
          </wf-field>
        }
      }
    }
  `,
})
export class WfPayloadFields {
  private readonly i18n = inject(WfI18n);
  readonly node = input.required<SchemaNode>();
  readonly path = input.required<MappingPath>();
  /** Punkt-Pfad für die Pflicht-Markierung; `null` in Listen (prüft erst der Durchlauf). */
  readonly prefix = input<string | null>('');
  readonly mapping = input.required<Mapping>();
  readonly variables = input.required<readonly string[]>();
  readonly missing = input.required<ReadonlySet<string>>();
  readonly readOnly = input(false);
  readonly mappingChange = output<{ path: MappingPath; value: unknown }>();
  /** Gewählte Belegung je Liste, auch solange sie noch leer ist. */
  private readonly modes = signal<ReadonlyMap<string, ArrayMode>>(new Map());

  protected readonly arrayModes = computed<WfSegmentOption<ArrayMode>[]>(() => [
    { value: 'fixed', label: this.i18n.t('editor.api.array.fixed') },
    { value: 'each', label: this.i18n.t('editor.api.array.each') },
    { value: 'whole', label: this.i18n.t('editor.api.array.whole') },
  ]);

  protected pathOf(f: SchemaField): MappingPath {
    return [...this.path(), f.name];
  }

  protected keyOf(f: SchemaField): string {
    return this.pathOf(f).join('.');
  }

  protected at(path: MappingPath): unknown {
    return getAt(this.mapping(), path);
  }

  protected labelOf(f: SchemaField): string {
    const name = f.node.title ? `${f.node.title} (${f.name})` : f.name;
    return f.required ? `${name} · ${this.i18n.t('editor.api.required')}` : name;
  }

  protected hintOf(f: SchemaField): string | null {
    const parts = [f.node.type === 'any' ? null : f.node.type, f.node.format];
    if (f.node.enumValues) {
      parts.push(f.node.enumValues.map((v) => JSON.stringify(v)).join(' | '));
    }
    const head = parts.filter((p) => p !== null).join(' · ');
    return [head, f.node.description].filter((p) => p).join(' — ') || null;
  }

  protected missingHere(f: SchemaField): boolean {
    const prefix = this.prefix();
    return prefix !== null && this.missing().has(prefix + f.name);
  }

  protected modeOf(f: SchemaField): ArrayMode {
    const value = this.at(this.pathOf(f));
    if (isEach(value)) {
      return 'each';
    }
    if (isItems(value)) {
      return 'fixed';
    }
    if (typeof value === 'string' && value !== '') {
      return 'whole';
    }
    return this.modes().get(this.keyOf(f)) ?? 'fixed';
  }

  protected setMode(f: SchemaField, mode: ArrayMode): void {
    this.modes.update((m) => new Map(m).set(this.keyOf(f), mode));
    const value = mode === 'each' ? { each: '' } : mode === 'fixed' ? { items: [{}] } : undefined;
    this.mappingChange.emit({ path: this.pathOf(f), value });
  }

  protected entries(f: SchemaField): readonly unknown[] {
    const value = this.at(this.pathOf(f));
    return isItems(value) ? value.items : [];
  }

  protected addEntry(f: SchemaField): void {
    const next = [...this.entries(f), f.node.items?.type === 'object' ? {} : ''];
    this.mappingChange.emit({ path: [...this.pathOf(f), 'items'], value: next });
  }

  protected removeEntry(f: SchemaField, index: number): void {
    const next = this.entries(f).filter((_, i) => i !== index);
    this.mappingChange.emit({
      path: next.length === 0 ? this.pathOf(f) : [...this.pathOf(f), 'items'],
      value: next.length === 0 ? undefined : next,
    });
  }

  protected eachSource(f: SchemaField): unknown {
    const value = this.at(this.pathOf(f));
    return isEach(value) ? value.each : undefined;
  }

  /** Im Element: `item` bzw. `item.<feld>`, dazu die übrigen Variablen. */
  protected itemVariables(item: SchemaNode): readonly string[] {
    const own = item.type === 'object' ? item.properties.map((p) => `item.${p.name}`) : ['item'];
    return [...own, ...this.variables()];
  }
}

/**
 * Schritt «API-Aufruf» (ADR 14): Endpunkt, Pfad- und Query-Parameter, Payload nach dem
 * Schema des Endpunkts, Vorschau und Ergebnis-Variable.
 */
@Component({
  selector: 'wf-api-call-form',
  imports: [WfButton, WfField, WfPayloadFields, WfTranslatePipe, WfValuePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'wf-ed-stack', 'data-testid': 'api-call-form' },
  template: `
    <div class="wf-g12">
      <wf-field
        class="wf-c-6 wf-c-sm-12"
        [label]="'editor.api.endpoint' | wfT"
        [hint]="endpointHint()"
        [error]="
          unknownEndpoint()
            ? ('editor.api.endpoint.unknown' | wfT: { name: text('endpoint') })
            : null
        "
      >
        <select
          class="wf-inp"
          [disabled]="store.readOnly()"
          (change)="setEndpoint(val($event))"
          data-testid="api-endpoint"
        >
          <option value="">{{ 'editor.api.endpoint.none' | wfT }}</option>
          @for (e of store.catalogs().endpoints; track e.name) {
            <option [value]="e.name" [selected]="e.name === text('endpoint')">
              {{ e.label }} ({{ e.name }})
            </option>
          }
        </select>
      </wf-field>
      <wf-field
        class="wf-c-6 wf-c-sm-12"
        [label]="'editor.api.as' | wfT"
        [hint]="'editor.api.asHint' | wfT: { vars: resultVars() }"
      >
        <input
          class="wf-inp wf-mono"
          [value]="text('as')"
          placeholder="api"
          [readonly]="store.readOnly()"
          (input)="setConfig('as', val($event))"
          data-testid="api-as"
        />
      </wf-field>
    </div>

    @if (endpoint(); as e) {
      @if ((e.pathParams ?? []).length > 0) {
        <h4 class="wf-field-label">{{ 'editor.api.params' | wfT }}</h4>
        <div class="wf-g12">
          @for (p of e.pathParams ?? []; track p) {
            <wf-field
              class="wf-c-6 wf-c-sm-12"
              [label]="p + ' · ' + ('editor.api.required' | wfT)"
              [error]="paramMissing(p) ? ('editor.api.missing' | wfT) : null"
            >
              <wf-value-picker
                [value]="params()[p]"
                [variables]="variables()"
                [readOnly]="store.readOnly()"
                [testId]="'param.' + p"
                (valueChange)="setParam(p, $event)"
              />
            </wf-field>
          }
        </div>
      }

      <h4 class="wf-field-label">{{ 'editor.api.query' | wfT }}</h4>
      <span class="wf-hint">{{ 'editor.api.query.hint' | wfT }}</span>
      @for (q of query(); track $index; let i = $index) {
        <div class="wf-g12" [attr.data-query]="i">
          <wf-field class="wf-c-4 wf-c-sm-12" [label]="'editor.api.query.key' | wfT">
            <input
              class="wf-inp wf-mono"
              [value]="q.key"
              [readonly]="store.readOnly()"
              (input)="setQuery(i, { key: val($event) })"
            />
          </wf-field>
          <wf-field class="wf-c-6 wf-c-sm-12" [label]="q.key || '…'">
            <wf-value-picker
              [value]="q.value"
              [variables]="variables()"
              [readOnly]="store.readOnly()"
              [testId]="'query.' + i"
              (valueChange)="setQuery(i, { value: $event })"
            />
          </wf-field>
          @if (!store.readOnly()) {
            <div class="wf-c-2 wf-c-sm-12 wf-ed-row">
              <button type="button" wfButton variant="text" size="sm" (click)="removeQuery(i)">
                {{ 'editor.api.query.remove' | wfT }}
              </button>
            </div>
          }
        </div>
      }
      @if (!store.readOnly()) {
        <div>
          <button
            type="button"
            wfButton
            variant="text"
            size="sm"
            (click)="addQuery()"
            data-testid="api-query-add"
          >
            {{ 'editor.api.query.add' | wfT }}
          </button>
        </div>
      }

      <h4 class="wf-field-label">{{ 'editor.api.payload' | wfT }}</h4>
      @if (tree(); as t) {
        <p class="wf-hint">{{ 'editor.api.payload.hint' | wfT }}</p>
        <wf-payload-fields
          [node]="t"
          [path]="[]"
          [mapping]="payload()"
          [variables]="variables()"
          [missing]="missing()"
          [readOnly]="store.readOnly()"
          (mappingChange)="setPayload($event.path, $event.value)"
        />
        @if (unknown().length > 0) {
          <p class="wf-hint" data-testid="api-unknown">
            {{ 'editor.api.unknownFields' | wfT: { paths: unknown().join(', ') } }}
          </p>
        }
        <details class="wf-ed-preview" data-testid="api-preview">
          <summary class="wf-field-label">{{ 'editor.api.preview' | wfT }}</summary>
          <p class="wf-hint">{{ 'editor.api.preview.hint' | wfT }}</p>
          <pre class="wf-mono">{{ preview() }}</pre>
        </details>
      } @else {
        <p class="wf-hint">{{ 'editor.api.payload.none' | wfT }}</p>
      }
    } @else if (store.catalogs().endpoints.length === 0) {
      <p class="wf-hint" data-testid="api-no-endpoints">{{ 'editor.api.endpoint.empty' | wfT }}</p>
    }
  `,
})
export class WfApiCallForm extends DataForm {
  private readonly i18n = inject(WfI18n);

  protected readonly endpoint = computed<ApiEndpointInfo | undefined>(() =>
    this.store.endpoint(this.text('endpoint')),
  );
  protected readonly unknownEndpoint = computed(
    () => this.text('endpoint') !== '' && this.endpoint() === undefined,
  );
  protected readonly endpointHint = computed(() => {
    const e = this.endpoint();
    return e
      ? this.i18n.t('editor.api.endpoint.info', {
          method: e.method,
          path: e.path,
          connection: e.connectionName,
        })
      : null;
  });
  protected readonly tree = computed<SchemaNode | null>(() => {
    const schema = parseSchema(this.endpoint()?.requestSchema);
    return schema ? schemaTree(schema) : null;
  });
  protected readonly payload = computed<Mapping>(() => record(this.step().config['payload']));
  protected readonly params = computed(() => record(this.step().config['params']));
  protected readonly query = computed(() =>
    Object.entries(record(this.step().config['query'])).map(([key, value]) => ({
      key,
      value: typeof value === 'string' ? value : '',
    })),
  );
  protected readonly missing = computed<ReadonlySet<string>>(() => {
    const t = this.tree();
    return new Set(t ? unmappedRequired(t, this.payload()) : []);
  });
  protected readonly unknown = computed(() => {
    const t = this.tree();
    return t ? unknownMapped(t, this.payload()) : [];
  });
  protected readonly preview = computed(() => {
    const t = this.tree();
    return t ? JSON.stringify(previewPayload(t, this.payload()), null, 2) : '';
  });
  /** Verfügbare Variablen, ohne die, die dieser Schritt selbst erst setzt. */
  protected readonly variables = computed(() =>
    contextVariables(this.store.model(), (name) => this.store.endpoint(name))
      .filter((v) => v.origin.kind === 'input' || v.origin.step !== this.step().name)
      .map((v) => v.name),
  );
  protected readonly resultVars = computed(() => {
    const as = this.text('as').trim() || 'api';
    const fields = this.endpoint()?.responseFields ?? [];
    return [`${as}Status`, `${as}Ok`, ...fields.map((f) => `${as}_${f.name}`)]
      .map((v) => `{{${v}}}`)
      .join(', ');
  });

  protected paramMissing(name: string): boolean {
    const v = this.params()[name];
    return typeof v !== 'string' || v.trim() === '';
  }

  /** Wechsel des Endpunkts verwirft Zuordnungen, die zum alten gehörten. */
  protected setEndpoint(name: string): void {
    this.store.updateStep(this.step().name, (step) => {
      const config = { ...step.config };
      delete config['params'];
      delete config['payload'];
      if (name === '') {
        delete config['endpoint'];
      } else {
        config['endpoint'] = name;
      }
      return { ...step, config };
    });
  }

  protected setParam(name: string, value: string): void {
    const next = { ...this.params() };
    if (value.trim() === '') {
      delete next[name];
    } else {
      next[name] = value;
    }
    this.setConfig('params', Object.keys(next).length > 0 ? next : undefined);
  }

  protected setPayload(path: MappingPath, value: unknown): void {
    const next = setAt(this.payload(), path, value);
    this.setConfig('payload', Object.keys(next).length > 0 ? next : undefined);
  }

  private writeQuery(rows: readonly { key: string; value: string }[]): void {
    const next: Record<string, string> = {};
    for (const row of rows) {
      next[row.key] = row.value;
    }
    this.setConfig('query', rows.length > 0 ? next : undefined);
  }

  protected addQuery(): void {
    const rows = this.query();
    let n = rows.length + 1;
    while (rows.some((r) => r.key === `param${n}`)) {
      n++;
    }
    this.writeQuery([...rows, { key: `param${n}`, value: '' }]);
  }

  protected setQuery(index: number, change: Partial<{ key: string; value: string }>): void {
    this.writeQuery(this.query().map((r, i) => (i === index ? { ...r, ...change } : r)));
  }

  protected removeQuery(index: number): void {
    this.writeQuery(this.query().filter((_, i) => i !== index));
  }
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
