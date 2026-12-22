import './index';
import type { DefinitionSummary, Template } from '../../../workflow-client/src/lib/api/models';
import { WfApiError, type WfElementsApi } from '../api';
import type { WfElementsConfig } from '../config';
import type { WfTemplateEventDetail, WfTemplates } from './wf-templates';

// jsdom misst nichts; ProseMirror fragt beim Scrollen zur Auswahl nach Rechtecken.
for (const proto of [Range.prototype, Text.prototype, Element.prototype] as unknown as Range[]) {
  proto.getClientRects ??= () => [] as unknown as DOMRectList;
  proto.getBoundingClientRect ??= () => new DOMRect();
}
// ProseMirror hält jsdom für Safari und fragt die Auswahl darüber ab.
document.execCommand ??= () => false;
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  if (this.open) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  }
};

const OK: Template = {
  id: 'antrag-ok',
  name: 'Antrag <b>ok</b>',
  type: 'email',
  subject: 'Hallo {{name}} & {{x}}',
  body: '<p style="text-align: right">Text</p>',
};
const PAGE: Template = {
  id: 'info',
  name: 'Info',
  type: 'page',
  subject: '',
  body: '<p>Info</p>',
  revision: 'r1',
};

function fakeApi() {
  let revisions = 1;
  const store = new Map([OK, PAGE].map((t) => [t.id, t]));
  return {
    store,
    templates: vi.fn<WfElementsApi['templates']>((type) =>
      Promise.resolve({ templates: [...store.values()].filter((t) => t.type === type) }),
    ),
    loadTemplate: vi.fn<WfElementsApi['loadTemplate']>((id) => {
      const t = store.get(id);
      return t ? Promise.resolve(t) : Promise.reject(new WfApiError(404, 'not_found'));
    }),
    saveTemplate: vi.fn<WfElementsApi['saveTemplate']>((id, { create, revision, ...t }) => {
      const stored = store.get(id);
      if (create && stored) {
        return Promise.reject(new WfApiError(409, 'exists', 'Gibt es.'));
      }
      if (revision !== undefined && revision !== stored?.revision) {
        return Promise.reject(new WfApiError(409, 'stale', 'Inzwischen geändert.'));
      }
      const saved = { id, ...t, revision: `r${++revisions}` };
      store.set(id, saved);
      return Promise.resolve(saved);
    }),
    deleteTemplate: vi.fn<WfElementsApi['deleteTemplate']>((id) => {
      store.delete(id);
      return Promise.resolve();
    }),
    templateUsage: vi.fn<WfElementsApi['templateUsage']>((id) =>
      Promise.resolve({
        usage:
          id === OK.id
            ? [
                { definitionId: 'antrag', version: 3, step: 'mail' },
                { definitionId: 'antrag', version: 2, step: 'mail' },
              ]
            : [],
      }),
    ),
    definitions: vi.fn<WfElementsApi['definitions']>(() =>
      Promise.resolve({
        definitions: [{ id: 'antrag', name: 'Antrag', version: 3 } as DefinitionSummary],
      }),
    ),
    definitionVersion: vi.fn<WfElementsApi['definitionVersion']>((id, version) =>
      version === 3
        ? Promise.resolve({
            id,
            version,
            status: 'active',
            readOnly: false,
            updatedAt: '',
            definition: {
              name: 'Antrag',
              startStep: 'a',
              inputs: [{ name: 'name', label: 'Name', beispiel: 'Anna' }],
              steps: [{ name: 'a', type: 'automatic', transitions: [] }],
            },
          })
        : Promise.reject(new WfApiError(500, 'internal_error')),
    ),
  };
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

afterEach(() => document.body.replaceChildren());

describe('<wf-templates>', () => {
  let el: WfTemplates;
  let events: WfTemplateEventDetail[];
  const $ = <T extends Element = HTMLElement>(selector: string): T =>
    el.renderRoot.querySelector<T>(selector)!;
  const field = () => $('wf-html-field');
  const inField = <T extends Element = HTMLElement>(selector: string): T =>
    (field() as HTMLElement).shadowRoot!.querySelector<T>(selector)!;
  const text = (): string => (el.renderRoot.textContent ?? '').replace(/\s+/g, ' ');
  const type = (selector: string, value: string): void => {
    const input = $<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  /** Ändert den Inhalt über den Quelltext. */
  async function source(html: string): Promise<void> {
    if (!inField('textarea')) {
      inField('[data-toggle=source]').click();
      await settle();
    }
    const area = inField<HTMLTextAreaElement>('textarea');
    area.value = html;
    area.dispatchEvent(new Event('input'));
  }
  const save = async (): Promise<void> => {
    $('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
  };

  async function mount(
    api: Partial<WfElementsApi>,
    attributes: Record<string, string> = {},
    config: WfElementsConfig = {},
  ): Promise<void> {
    events = [];
    el = document.createElement('wf-templates');
    Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
    el.config = { ...config, api };
    el.addEventListener('wf-template-change', (e) =>
      events.push((e as CustomEvent<WfTemplateEventDetail>).detail),
    );
    document.body.append(el);
    await settle();
  }

  it('öffnet eine Vorlage aus der Liste mit Verwendung, Vorschlägen und Betreff', async () => {
    await mount(fakeApi(), { 'version-url': '/w/{id}/v/{version}' });
    expect(text()).toContain('Wähle eine Vorlage');
    expect($('[data-template]').textContent.trim()).toBe('Antrag <b>ok</b>');
    $('[data-template]').click();
    await settle();
    expect(events).toEqual([{ templateId: 'antrag-ok', type: 'email' }]);
    expect(el.getAttribute('template-id')).toBe('antrag-ok');
    expect($('[data-template]').getAttribute('aria-current')).toBe('true');
    expect($<HTMLInputElement>('#template-id').readOnly).toBe(true);
    expect($('[data-subject-preview]').textContent.trim()).toBe(
      'Betreff: Hallo Anna & [Beispielwert x]',
    );
    expect($('.usage').textContent.replace(/\s+/g, ' ')).toContain('Antrag · v2 · mail');
    expect(
      [...el.renderRoot.querySelectorAll('.usage a')].map((a) => a.getAttribute('href')),
    ).toEqual(['/w/antrag/v/2']);
    expect([...inField('select').querySelectorAll('option')].map((o) => o.value)).toEqual([
      '',
      'name',
    ]);
    expect(el.dirty).toBe(false);
  });

  it('zeigt mit template-id gleich die Vorlage, auch wenn die Art nicht stimmt', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'info' });
    expect(el.getAttribute('type')).toBe('page');
    expect(el.renderRoot.querySelector('#template-subject')).toBeNull();
    expect($('[data-template]').dataset['template']).toBe('info');
    expect(api.loadTemplate).toHaveBeenCalledTimes(1);
    // Der Host nannte die falsche Art; so stimmt danach auch seine Adresse.
    expect(events).toEqual([{ templateId: 'info', type: 'page' }]);
  });

  it('meldet, was offen bleibt, wenn ein Wechsel des Hosts abgelehnt wird', async () => {
    await mount(fakeApi(), { 'template-id': 'antrag-ok' });
    const name = $<HTMLInputElement>('#template-name');
    name.value = 'Neu';
    name.dispatchEvent(new Event('input'));
    el.templateId = null;
    await settle();
    expect(events).toEqual([]);
    $('[data-cancel]').click();
    await settle();
    expect(el.templateId).toBe('antrag-ok');
    expect(events).toEqual([{ templateId: 'antrag-ok', type: 'email' }]);
  });

  it('öffnet nach «Verwerfen», was der Host inzwischen gewählt hat', async () => {
    await mount(fakeApi(), { 'template-id': 'antrag-ok' });
    const name = $<HTMLInputElement>('#template-name');
    name.value = 'Neu';
    name.dispatchEvent(new Event('input'));
    el.templateId = null; // «Zurück» …
    await settle();
    el.templateId = 'info'; // … und «Vorwärts», während die Rückfrage offen ist.
    await settle();
    $('[data-confirm]').click();
    await settle();
    expect(el.templateId).toBe('info');
    expect($<HTMLInputElement>('#template-name').value).toBe('Info');
  });

  it('formatiert über die Werkzeuge und fügt Platzhalter ein', async () => {
    await mount(fakeApi(), { 'template-id': 'antrag-ok' });
    const right = inField('[data-command=right]');
    expect(right.getAttribute('aria-pressed')).toBe('true');
    inField('[data-command=center]').click();
    await settle();
    expect(right.getAttribute('aria-pressed')).toBe('false');
    const select = inField<HTMLSelectElement>('select');
    select.value = 'name';
    select.dispatchEvent(new Event('change'));
    await settle();
    expect(inField('.wf-ph').textContent).toBe('{{name}}');
    expect(el.dirty).toBe(true);
    inField('[data-toggle=source]').click();
    await settle();
    expect(inField<HTMLTextAreaElement>('textarea').value).toContain('text-align: center');
  });

  it('nimmt nur sichere Adressen an und nutzt den Bild-Upload des Hosts', async () => {
    const uploadImage = vi.fn(() => Promise.resolve('javascript:x()'));
    await mount(fakeApi(), { 'template-id': 'info' }, { uploadImage });
    inField('[data-bar=image]').click();
    await settle();
    const url = inField<HTMLInputElement>('#bar-url');
    url.value = 'data:image/png;base64,AAA';
    url.dispatchEvent(new Event('input'));
    inField('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect(url.getAttribute('aria-invalid')).toBe('true');
    const file = inField<HTMLInputElement>('input[type=file]');
    Object.defineProperty(file, 'files', { value: [new File(['x'], 'a.png')] });
    file.dispatchEvent(new Event('change'));
    await settle();
    expect(uploadImage).toHaveBeenCalledTimes(1);
    expect(inField('.content img')).toBeNull();
    expect(inField('p.error')).not.toBeNull();
  });

  it('speichert, was im Quelltext steht, ohne ihn erst zu schliessen', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'info' });
    await source('<p>Neu</p>');
    await save();
    expect(api.saveTemplate).toHaveBeenCalledExactlyOnceWith('info', {
      name: 'Info',
      type: 'page',
      subject: '',
      body: '<p>Neu</p>',
      revision: 'r1',
    });
    expect($('[part=notice]').textContent).toBe('Gespeichert: info.');
    expect(el.dirty).toBe(false);
  });

  it('prüft Adressen auch im Quelltext und lässt das Getippte bis zum Verlassen des Felds stehen', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'info' });
    const link = (href: string) => `<table><td nowrap><a href="${href}">x</a></td></table>`;
    await source(link('javascript:x()'));
    await settle();
    const area = inField<HTMLTextAreaElement>('textarea');
    expect(area.value).toBe(link('javascript:x()'));
    await save();
    expect(api.store.get('info')!.body).toBe(link('#'));
    area.dispatchEvent(new Event('change'));
    await settle();
    expect(area.value).toBe(link('#'));
  });

  it('legt eine neue Vorlage an und überschreibt keine bestehende', async () => {
    const api = fakeApi();
    await mount(api);
    $('[data-new]').click();
    await settle();
    await save();
    expect($('#id-error').textContent).toBe('Bitte eine ID angeben.');
    type('#template-id', 'mit leer');
    await save();
    expect($('#id-error').textContent).toContain('Buchstaben, Ziffern');
    // `info` ist eine Seite und steht darum nicht in der Liste der E-Mails.
    type('#template-id', 'info');
    await save();
    expect($('#id-error').textContent).toBe('Diese ID gibt es schon.');
    expect(api.store.get('info')).toEqual(PAGE);
    type('#template-id', 'neu');
    await save();
    expect(api.store.get('neu')).toMatchObject({ name: 'neu', type: 'email' });
    expect(events.at(-1)).toEqual({ templateId: 'neu', type: 'email' });
    expect($('[data-template="neu"]').getAttribute('aria-current')).toBe('true');
    expect($<HTMLInputElement>('#template-id').readOnly).toBe(true);
  });

  it('lädt den aktuellen Stand, wenn man die offene Vorlage nochmals wählt', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'antrag-ok' });
    type('#template-name', 'Meine');
    api.store.set('antrag-ok', { ...OK, name: 'Fremd' });
    $('[data-template="antrag-ok"]').click();
    await settle();
    $('[data-confirm]').click();
    await settle();
    expect($<HTMLInputElement>('#template-name').value).toBe('Fremd');
    expect($('[data-template="antrag-ok"]').textContent.trim()).toBe('Fremd');
    expect(el.dirty).toBe(false);
  });

  it('überschreibt eine fremde Änderung erst nach Rückfrage', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'info' });
    type('#template-name', 'Eins');
    await save();
    type('#template-name', 'Zwei');
    await save();
    expect($('[part=notice]').textContent).toBe('Gespeichert: info.');

    api.store.set('info', { ...PAGE, name: 'Fremd', revision: 'fremd' });
    type('#template-name', 'Drei');
    await save();
    expect($('dialog').textContent).toContain('Trotzdem speichern');
    $('[data-cancel]').click();
    await settle();
    expect(api.store.get('info')!.name).toBe('Fremd');
    expect($<HTMLInputElement>('#template-name').value).toBe('Drei');
    expect(el.dirty).toBe(true);
    expect($('[role=alert]').textContent).toBe('Inzwischen geändert.');

    await save();
    $('[data-confirm]').click();
    await settle();
    expect(api.store.get('info')!.name).toBe('Drei');
    expect(el.dirty).toBe(false);
    type('#template-name', 'Vier');
    await save();
    expect(api.store.get('info')!.name).toBe('Vier');
  });

  it('behält, was während des Speicherns dazukam', async () => {
    const api = fakeApi();
    let done!: () => void;
    api.saveTemplate.mockImplementationOnce(
      (id, { create: _, ...t }) => new Promise((resolve) => (done = () => resolve({ id, ...t }))),
    );
    await mount(api, { 'template-id': 'info' });
    type('#template-name', 'Eins');
    await save();
    type('#template-name', 'Zwei');
    done();
    await settle();
    expect($<HTMLInputElement>('#template-name').value).toBe('Zwei');
    expect(el.dirty).toBe(true);
  });

  it('entscheidet erst nach dem Speichern über einen Wechsel, auch bei einer fremden Änderung', async () => {
    const api = fakeApi();
    let fail!: () => void;
    api.saveTemplate.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          fail = () => reject(new WfApiError(409, 'stale', 'Inzwischen geändert.'));
        }),
    );
    await mount(api, { 'template-id': 'info' });
    type('#template-name', 'Meine');
    await save();
    el.templateId = 'antrag-ok';
    await settle();
    // Erst das Ergebnis zeigt, ob noch etwas zu verwerfen ist.
    expect($('dialog')).toBeNull();
    fail();
    await settle();
    expect($('dialog').textContent).toContain('inzwischen');
    $('[data-cancel]').click();
    await settle();
    expect($('dialog').textContent).toContain('noch nicht gespeichert');
    $('[data-confirm]').click();
    await settle();
    expect($<HTMLInputElement>('#template-id').value).toBe('antrag-ok');
    expect($('dialog')).toBeNull();
    expect(api.saveTemplate).toHaveBeenCalledTimes(1);
    expect(api.store.get('antrag-ok')).toEqual(OK);
  });

  it('fragt vor einem Wechsel nach offenen Änderungen, auch wenn der Host wechselt', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'antrag-ok' });
    type('#template-name', 'Anders');
    const select = $<HTMLSelectElement>('#type');
    select.value = 'page';
    select.dispatchEvent(new Event('change'));
    await settle();
    expect($('dialog').textContent).toContain('noch nicht gespeichert');
    $('[data-cancel]').click();
    await settle();
    expect(select.value).toBe('email');
    expect($<HTMLInputElement>('#template-name').value).toBe('Anders');

    el.templateId = 'info';
    await settle();
    $('[data-cancel]').click();
    await settle();
    expect(el.templateId).toBe('antrag-ok');
    expect(el.renderRoot.querySelector('dialog')).toBeNull();

    el.templateId = 'info';
    await settle();
    $('[data-confirm]').click();
    await settle();
    expect($<HTMLInputElement>('#template-name').value).toBe('Info');
    expect(el.type).toBe('page');
  });

  it('hält eine Turbo-Navigation und das Schliessen auf, solange etwas offen ist', async () => {
    const visit = vi.fn();
    vi.stubGlobal('Turbo', { visit });
    const leave = (): Event => {
      const event = new CustomEvent('turbo:before-visit', {
        cancelable: true,
        detail: { url: '/weg' },
      });
      document.dispatchEvent(event);
      return event;
    };
    const unload = (): boolean =>
      window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    await mount(fakeApi(), { 'template-id': 'info' });
    expect(leave().defaultPrevented).toBe(false);
    expect(unload()).toBe(true);
    type('#template-name', 'Anders');
    await settle();
    expect(unload()).toBe(false);
    expect(leave().defaultPrevented).toBe(true);
    await settle();
    $('[data-confirm]').click();
    await settle();
    expect(visit).toHaveBeenCalledExactlyOnceWith('/weg');
    el.remove();
    expect(unload()).toBe(true);
    vi.unstubAllGlobals();
  });

  it('löscht nach Rückfrage und nennt die Verwendungen', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'antrag-ok' });
    api.deleteTemplate.mockRejectedValueOnce(new WfApiError(409, 'in_use', 'Wird noch verwendet.'));
    $('[data-delete]').click();
    await settle();
    expect($('dialog').textContent).toContain('noch von 2 Schritt(en) verwendet');
    $('[data-confirm]').click();
    await settle();
    expect($('[role=alert]').textContent).toBe('Wird noch verwendet.');
    $('[data-delete]').click();
    await settle();
    $('[data-confirm]').click();
    await settle();
    expect($('[part=notice]').textContent).toBe('Gelöscht: antrag-ok.');
    expect(events.at(-1)).toEqual({ templateId: null, type: 'email' });
    expect(text()).toContain('Noch keine Vorlagen.');
  });

  it('sagt, wenn die Verwendung nicht lädt, auch in der Rückfrage beim Löschen', async () => {
    const api = fakeApi();
    api.templateUsage.mockRejectedValueOnce(new WfApiError(500, 'internal_error'));
    await mount(api, { 'template-id': 'antrag-ok' });
    expect(text()).not.toContain('von keinem Workflow verwendet');
    expect($('.usage').textContent).toContain('liess sich nicht laden');
    $('[data-delete]').click();
    await settle();
    expect($('dialog').textContent).toContain('ist nicht bekannt');
    $('[data-cancel]').click();
    await settle();
    $('[data-usage-retry]').click();
    await settle();
    expect($('.usage').textContent).toContain('Verwendet in 2 Schritt(en)');
  });

  it('zeigt die Verwendung auch ohne die Namen der Abläufe', async () => {
    const api = fakeApi();
    api.definitions.mockRejectedValueOnce(new WfApiError(500, 'internal_error'));
    await mount(api, { 'template-id': 'antrag-ok' });
    expect($('.usage').textContent.replace(/\s+/g, ' ')).toContain('antrag · v2 · mail');
  });

  it('lädt die Verwendung nach, wenn das Element vorher umgehängt wurde', async () => {
    const api = fakeApi();
    api.templateUsage.mockImplementationOnce(
      (_, signal) =>
        new Promise((_resolve, reject) =>
          signal?.addEventListener('abort', () => reject(new WfApiError(0, 'aborted'))),
        ),
    );
    await mount(api, { 'template-id': 'antrag-ok' });
    type('#template-name', 'Offen');
    document.body.appendChild(document.createElement('div')).append(el);
    await settle();
    expect(el.dirty).toBe(true);
    expect($('.usage').textContent).toContain('Verwendet in 2 Schritt(en)');
  });

  it('schliesst eine neue Rückfrage nicht mit dem späten Ereignis der alten', async () => {
    await mount(fakeApi(), { 'template-id': 'antrag-ok' });
    type('#template-name', 'Offen');
    el.templateId = 'info';
    await settle();
    $('[data-cancel]').click();
    await settle();
    el.templateId = 'info';
    await settle();
    // Browser melden `close` verspätet, jsdom sofort; hier kommt es darum von Hand.
    $('dialog').dispatchEvent(new Event('close'));
    await settle();
    expect($<HTMLDialogElement>('dialog')?.open).toBe(true);
  });

  it('behält offene Änderungen, wenn das Element auf der Seite verschoben wird', async () => {
    await mount(fakeApi(), { 'template-id': 'info' });
    await source('<p>Offen</p>');
    const box = document.body.appendChild(document.createElement('div'));
    box.append(el);
    await settle();
    expect(el.dirty).toBe(true);
    expect(inField<HTMLTextAreaElement>('textarea').value).toBe('<p>Offen</p>');
    expect(inField('.ProseMirror').textContent).toBe('Offen');
  });

  it('teilt die Einstellungen mit dem anderen Einstieg', async () => {
    const a = await import('../config');
    vi.resetModules();
    const b = await import('../config');
    expect(a.configureWorkflowElements).not.toBe(b.configureWorkflowElements);
    a.configureWorkflowElements({ apiBase: '/geteilt' });
    expect(b.sharedConfig().apiBase).toBe('/geteilt');
    a.configureWorkflowElements({ apiBase: undefined });
  });

  it('schickt offene Änderungen nie an eine andere API und sagt, dass sie weg sind', async () => {
    const api = fakeApi();
    const other = fakeApi();
    other.store.set('info', { ...other.store.get('info')!, name: 'Dort' });
    await mount(api, { 'template-id': 'info' });
    type('#template-name', 'Hier geändert');
    el.config = { api: other };
    await settle();
    expect($<HTMLInputElement>('#template-name').value).toBe('Dort');
    expect(el.dirty).toBe(false);
    expect($('[data-discarded]').textContent).toContain('verworfen');
    await save();
    expect(other.saveTemplate.mock.lastCall?.[1].name).toBe('Dort');
    expect(api.saveTemplate).not.toHaveBeenCalled();
    $<HTMLButtonElement>('[data-discarded] button').click();
    await settle();
    expect($('[data-discarded]')).toBeNull();

    // Ohne offene Änderungen kein Hinweis; die alte Liste ist trotzdem weg.
    other.templates.mockReturnValue(new Promise(() => undefined));
    el.apiBase = '/andere';
    await settle();
    expect($('[data-discarded]')).toBeNull();
    expect($('[data-template]')).toBeNull();
  });

  it('schliesst eine offene Rückfrage zum Löschen, wenn die API wechselt', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'info' });
    $<HTMLButtonElement>('[data-delete]').click();
    await settle();
    expect($('dialog')).not.toBeNull();
    el.config = { api: fakeApi() };
    await settle();
    expect($('dialog')).toBeNull();
    expect(api.deleteTemplate).not.toHaveBeenCalled();
  });

  it('schliesst die Rückfrage, wenn der Host zur offenen Vorlage zurückkehrt', async () => {
    const api = fakeApi();
    await mount(api, { 'template-id': 'info' });
    type('#template-name', 'Meine');
    el.templateId = 'antrag-ok';
    await settle();
    expect($('dialog')).not.toBeNull();
    el.templateId = 'info';
    await settle();
    expect($('dialog')).toBeNull();
    expect(el.dirty).toBe(true);

    // Die Frage nach der fremden Änderung gehört zum Speichern und bleibt.
    api.saveTemplate.mockRejectedValueOnce(new WfApiError(409, 'stale', 'Inzwischen geändert.'));
    const saving = el.save();
    el.templateId = 'antrag-ok';
    await settle();
    el.templateId = 'info';
    await settle();
    expect($('dialog').textContent).toContain('inzwischen');
    $('[data-cancel]').click();
    expect(await saving).toBe(false);
  });
});
