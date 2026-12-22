import type { Editor } from '@tiptap/core';
import { provideHttpClient } from '@angular/common/http';
import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideWorkflowAdmin } from '../../config/config';
import {
  applyStyles,
  emailifyHtml,
  parseHtml,
  placeholderMatches,
  previewHtml,
} from './email-extensions';
import { createHtmlEditor, safeHref, safeImageSrc, setHtml } from './html-document';
import { WfHtmlEditor } from './html-editor';

// jsdom misst nichts; ProseMirror fragt beim Scrollen zur Auswahl nach Rechtecken.
const emptyRects = (): DOMRectList =>
  Object.assign([], { item: () => null }) as unknown as DOMRectList;
const emptyRect = (): DOMRect =>
  ({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    toJSON: () => ({}),
  }) as DOMRect;
// jsdom kennt es nicht; `pasteHTML` erzeugt eines.
globalThis.ClipboardEvent ??= class extends Event {} as unknown as typeof ClipboardEvent;
for (const proto of [
  Range.prototype,
  Text.prototype as unknown as Range,
  Element.prototype as unknown as Range,
]) {
  proto.getClientRects ??= emptyRects;
  proto.getBoundingClientRect ??= emptyRect;
}

@Component({
  imports: [WfHtmlEditor],
  template: `<wf-html-editor
    [label]="label()"
    [(value)]="html"
    [placeholders]="['antrag_id']"
    [sampleValues]="{ antrag_id: 'A-1024' }"
  />`,
})
class Host {
  readonly label = signal('Inhalt');
  readonly html = signal('<p>Hallo {{name}}</p>');
  readonly editor = viewChild.required(WfHtmlEditor);
}

function setup(uploadImage?: (f: File) => Promise<string>) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideWorkflowAdmin({ apiBaseUrl: '/api', ...(uploadImage ? { uploadImage } : {}) }),
    ],
  });
  const fixture = TestBed.createComponent(Host);
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

const click = (el: HTMLElement, text: string): void =>
  [...el.querySelectorAll('button')]
    .find((b) => b.textContent?.trim() === text || b.getAttribute('aria-label') === text)!
    .click();

describe('placeholderMatches', () => {
  it('finds values and Bausteine of the host app, not loose braces', () => {
    // `{{>fuss}}` ist ein Baustein der Host-App (z. B. Coach-Admin), kein Wert der Engine.
    expect(placeholderMatches('Hallo {{name}}, {{>fuss}} {{ x }} {{>}} {{a.b}}')).toEqual([
      { index: 6, text: '{{name}}' },
      { index: 16, text: '{{>fuss}}' },
      { index: 40, text: '{{a.b}}' },
    ]);
  });
});

describe('Inline-Stile unter einer strengen Content-Security-Policy', () => {
  it('macht die Policy für Trusted Types nicht für andere Skripte erreichbar', () => {
    const before = Object.getOwnPropertySymbols(globalThis).length;
    const createPolicy = vi.fn((_name: string, rules: object) => rules);
    vi.stubGlobal('trustedTypes', { createPolicy });
    parseHtml('<p>x</p>');
    parseHtml('<p>y</p>');
    vi.unstubAllGlobals();
    expect(createPolicy.mock.calls.map(([name]) => name)).toEqual(['wrkflw-html']);
    expect(Object.getOwnPropertySymbols(globalThis)).toHaveLength(before);
  });

  it('gibt dem Browser nie ein style-Attribut zu lesen, das er melden würde', () => {
    const parse = vi.spyOn(DOMParser.prototype, 'parseFromString');
    const set = vi.spyOn(Element.prototype, 'setAttribute');
    const html =
      '<p title="a > b style=c" style="text-align: right">x style="y"</p><p STYLE=\'color:red\'>z</p>' +
      '<table style="width:100%"><tbody><tr><td><p>1</p></td></tr></tbody></table>';
    const result = emailifyHtml(html);
    const body = parseHtml(html);
    applyStyles(body);
    expect(parse.mock.calls.map(([source]) => source).join()).not.toMatch(/ style=["'](?!y)/i);
    expect(set.mock.calls.filter(([name]) => name === 'style')).toEqual([]);
    parse.mockRestore();
    set.mockRestore();
    expect(result).toContain('style="text-align: right">x style="y"</p><p style="color:red">');
    expect(result).toContain('a > b style=c'.replace('>', result.includes('&gt;') ? '&gt;' : '>'));
    expect(result).toContain('border:1px solid #d4d4d9');
    expect(result).not.toContain('data-wf-style');
    expect(body.querySelector('p')!.style.textAlign).toBe('right');
    expect(body.querySelector('[data-wf-style]')).toBeNull();
  });
});

describe('Baustein «Button»', () => {
  const button = (href: string): string => `<a data-email-button href="${href}">Los</a>`;

  function editorWith(html: string) {
    const element = document.body.appendChild(document.createElement('div'));
    let saved = '';
    const editor = createHtmlEditor({
      element,
      html,
      onUpdate: (value) => (saved = value),
      onSelectionUpdate: () => undefined,
    });
    onTestFinished(() => {
      editor.destroy();
      element.remove();
    });
    const href = () => element.querySelector('a[data-email-button]')?.getAttribute('href');
    return { editor, element, href, saved: () => saved };
  }

  it.each([
    'javascript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'java&#10;script:alert(1)',
    '&#1;javascript:alert(1)',
    'vbscript:x',
    'data:text/html,x',
  ])('übernimmt %j weder beim Laden noch beim Einfügen oder Speichern', (address) => {
    const loaded = editorWith(button(address));
    expect(loaded.href()).toBe('#');
    loaded.editor.commands.insertContentAt(0, '<p>Neu</p>');
    expect(loaded.saved()).toContain('data-email-button');
    expect(loaded.saved()).not.toMatch(/script:|data:text/i);

    const pasted = editorWith('<p>Text</p>');
    pasted.editor.view.pasteHTML(button(address));
    expect(pasted.href()).toBe('#');
    expect(pasted.saved()).not.toMatch(/script:|data:text/i);

    // Auch wer den Knopf als JSON einfügt, umgeht die Prüfung nicht.
    pasted.editor.commands.insertContent({
      type: 'emailButton',
      attrs: { label: 'x', href: 'javascript:alert(1)' },
    });
    expect(pasted.saved()).not.toContain('script:');
  });

  it.each([
    'https://example.org/a?b=1',
    'mailto:a@b.ch',
    'tel:+41441234567',
    '/antrag',
    '{{link}}',
    '#',
  ])('bleibt mit %j beim nächsten Öffnen ein Button', (address) => {
    const first = editorWith('<p>Text</p>');
    first.editor.commands.insertContent({
      type: 'emailButton',
      attrs: { label: 'Los', href: address },
    });
    expect(first.saved()).toContain(`href="${address}"`);

    const second = editorWith('');
    setHtml(second.editor, first.saved());
    expect(second.href()).toBe(address);
    second.editor.commands.insertContentAt(0, '<p>Neu</p>');
    expect(second.saved()).toContain('data-email-button');
    expect(second.saved()).toContain(`href="${address}"`);
  });

  it.each(['javascript:alert(1)', 'java&#10;script:alert(1)', 'data:text/html,x'])(
    'lässt auch Links und Bilder mit %j weg',
    (address) => {
      const html = `<p><a href="${address}">Link</a></p><img src="${address}"><p>Ende</p>`;
      const loaded = editorWith(html);
      expect(loaded.element.innerHTML).toContain('Link');
      expect(loaded.element.innerHTML).not.toMatch(/script:|data:text/i);
      const pasted = editorWith('<p>Text</p>');
      pasted.editor.view.pasteHTML(html);
      expect(pasted.saved()).toContain('Link');
      expect(pasted.saved()).not.toMatch(/script:|data:text/i);
    },
  );

  it('gilt am Ende des Inhalts nicht schon beim Fokus als geändert', () => {
    const { editor, saved } = editorWith(button('https://example.org'));
    editor.view.dispatch(editor.state.tr.setMeta('focus', true));
    expect(saved()).toBe('');
  });

  it('folgt im Editor keinem Klick', () => {
    const { element } = editorWith(button('https://example.org'));
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    element.querySelector('a[data-email-button]')!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
  });
});

describe('Beschriftung', () => {
  it('steht am Eingabefeld selbst, nicht an der Hülle, und wechselt mit', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    const field = el.querySelector('.ProseMirror')!;
    expect(field.getAttribute('aria-label')).toBe('Inhalt');
    expect(field.getAttribute('aria-multiline')).toBe('true');
    fixture.componentInstance.label.set('Seite');
    await fixture.whenStable();
    expect(field.getAttribute('aria-label')).toBe('Seite');
    expect(field.getAttribute('role')).toBe('textbox');
    expect(el.querySelector('.wf-html__content')!.hasAttribute('aria-label')).toBe(false);
  });
});

describe('Baustein «2 Spalten»', () => {
  it('bleibt beim nächsten Öffnen zweispaltig, auch mit Tabelle und Button darin', async () => {
    const cell = (html: string): string =>
      `<td data-column="" style="width:50%;vertical-align:top;padding:0 8px;">${html}</td>`;
    const { fixture, el } = setup();
    fixture.componentInstance.html.set(
      '<table data-columns="" role="presentation" width="100%" style="width:100%;border-collapse:collapse;"><tbody><tr>' +
        cell('<p>Links</p><table><tbody><tr><td><p>Zelle</p></td></tr></tbody></table>') +
        cell('<a data-email-button href="https://example.org">Los</a>') +
        '</tr></tbody></table><p>Ende</p>',
    );
    await fixture.whenStable();
    const { editor } = el.querySelector('.ProseMirror') as unknown as { editor: Editor };
    editor.commands.insertContentAt(0, '<p>Neu</p>');

    const saved = new DOMParser().parseFromString(fixture.componentInstance.html(), 'text/html');
    const columns = saved.querySelector('body > table')!;
    expect(columns.hasAttribute('data-columns')).toBe(true);
    expect(columns.getAttribute('role')).toBe('presentation');
    const cells = [...columns.querySelectorAll<HTMLElement>('td[data-column]')];
    expect(cells).toHaveLength(2);
    expect(cells[0]!.querySelector('p')!.textContent).toBe('Links');
    expect(cells[1]!.querySelector('a[data-email-button]')!.textContent).toBe('Los');
    expect(cells.map((c) => c.getAttribute('style')).join()).not.toContain('border');
    // Die Tabelle in der Spalte bleibt eine gewöhnliche mit Rahmen.
    const inner = cells[0]!.querySelector('table')!;
    expect(inner.hasAttribute('data-columns')).toBe(false);
    expect(inner.querySelector('td')!.getAttribute('style')).toContain('border:1px solid');
    expect(saved.querySelectorAll('table')).toHaveLength(2);

    // Nochmals öffnen und speichern ändert nichts mehr.
    const first = fixture.componentInstance.html();
    editor.commands.setContent(first);
    editor.commands.insertContentAt(0, '<p>Neu</p>');
    expect(fixture.componentInstance.html()).toBe(`<p>Neu</p>${first}`);
  });

  it('verliert keinen Inhalt, wenn der Baustein von Hand geändert wurde', async () => {
    const { fixture, el } = setup();
    fixture.componentInstance.html.set(
      '<table data-columns=""><tbody><tr><td data-column=""><p>A</p></td><td data-column=""><p>B</p></td></tr>' +
        '<tr><td data-column=""><p>C</p></td><td data-column=""><p>D</p></td></tr></tbody></table>',
    );
    await fixture.whenStable();
    const { editor } = el.querySelector('.ProseMirror') as unknown as { editor: Editor };
    editor.commands.insertContentAt(0, '<p>Neu</p>');
    const saved = new DOMParser().parseFromString(fixture.componentInstance.html(), 'text/html');
    expect(saved.querySelectorAll('table')).toHaveLength(1);
    expect([...saved.querySelectorAll('td')].map((c) => c.textContent)).toEqual([
      'A',
      'B',
      'C',
      'D',
    ]);
  });
});

describe('WfHtmlEditor', () => {
  it('accepts only safe link and image targets', () => {
    expect(safeHref('https://example.org')).toBe('https://example.org');
    expect(safeHref('mailto:a@b.ch')).toBe('mailto:a@b.ch');
    expect(safeHref('{{link}}')).toBe('{{link}}');
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeImageSrc('https://cdn.example.org/a.png')).toBe('https://cdn.example.org/a.png');
    expect(safeImageSrc('/demo-bild.png')).toBe('/demo-bild.png');
    expect(safeImageSrc('data:image/png;base64,AAA')).toBeNull();
    expect(safeImageSrc('http://unsicher.example.org/a.png')).toBeNull();
  });

  it('makes tables e-mail-safe: inline borders, padding and widths in percent (E-48)', () => {
    const html = emailifyHtml(
      '<table style="min-width: 75px"><colgroup><col></colgroup><tbody><tr><th><p>A</p></th><th><p>B</p></th></tr><tr><td><p>{{x}}</p></td><td><p>2</p></td></tr></tbody></table>',
    );
    expect(html).not.toContain('colgroup');
    const table = new DOMParser().parseFromString(html, 'text/html').querySelector('table')!;
    expect(table.getAttribute('width')).toBe('100%');
    expect(table.getAttribute('style')).toBe('width:100%;border-collapse:collapse;');
    expect(html).toContain(
      '<th style="border:1px solid #d4d4d9;padding:8px 10px;vertical-align:top;text-align:left;background:#f4f4f5;width:50%;">',
    );
    expect(html).toContain('{{x}}');
    expect(
      emailifyHtml('<table role="presentation"><tbody><tr><td>x</td></tr></tbody></table>'),
    ).toBe('<table role="presentation"><tbody><tr><td>x</td></tr></tbody></table>');
  });

  it('fills the preview with escaped sample values (E-45)', () => {
    expect(
      previewHtml('<p>{{a}} {{ b }}</p>', { a: '<b>x</b>' }, (n) => `[Beispielwert ${n}]`),
    ).toBe('<p>&lt;b&gt;x&lt;/b&gt; [Beispielwert b]</p>');
  });

  it('inserts a 3×3 table with header, shows the table group and changes rows and columns (E-47)', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="html-tablebar"]')).toBeNull();
    click(el, 'Tabelle');
    await fixture.whenStable();
    const html = () => fixture.componentInstance.html();
    expect((html().match(/<tr>/g) ?? []).length).toBe(3);
    expect((html().match(/<th /g) ?? []).length).toBe(3);
    expect(html()).toContain('width:33.33%');
    expect(el.querySelector('[data-testid="html-tablebar"]')).not.toBeNull();

    click(el, 'Spalte +');
    click(el, 'Zeile +');
    await fixture.whenStable();
    expect((html().match(/<tr>/g) ?? []).length).toBe(4);
    expect(html()).toContain('width:25%');

    click(el, 'Tabelle entfernen');
    await fixture.whenStable();
    expect(html()).not.toContain('<table');
  });

  it('inserts placeholders from the list and custom ones, and a button without browser dialogs (9.14)', async () => {
    const prompt = vi.spyOn(window, 'prompt');
    const { fixture, el } = setup();
    await fixture.whenStable();
    expect(el.querySelector('.ProseMirror')?.textContent).toContain('Hallo {{name}}');

    const select = el.querySelector<HTMLSelectElement>('[data-testid="html-placeholder"]')!;
    select.value = 'antrag_id';
    select.dispatchEvent(new Event('change'));
    const custom = el.querySelector<HTMLInputElement>('[data-testid="html-custom"]')!;
    custom.value = 'nicht gültig';
    custom.dispatchEvent(new Event('input'));
    custom.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    custom.value = 'betrag';
    custom.dispatchEvent(new Event('input'));
    custom.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(fixture.componentInstance.html()).toContain('{{antrag_id}}');
    expect(fixture.componentInstance.html()).toContain('{{betrag}}');
    expect(fixture.componentInstance.html()).not.toContain('nicht gültig');

    click(el, 'Button');
    await fixture.whenStable();
    const text = el.querySelector<HTMLInputElement>('[data-testid="html-bar-text"]')!;
    const url = el.querySelector<HTMLInputElement>('[data-testid="html-bar-url"]')!;
    text.value = 'Zum Antrag';
    text.dispatchEvent(new Event('input'));
    url.value = 'javascript:alert(1)';
    url.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    url.value = 'https://example.org/a';
    url.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(fixture.componentInstance.html()).toContain('href="https://example.org/a"');
    expect(prompt).not.toHaveBeenCalled();
  });

  it('shows the image upload only with uploadImage and inserts the returned URL', async () => {
    const plain = setup();
    await plain.fixture.whenStable();
    expect(plain.el.querySelector('[data-testid="html-image-file"]')).toBeNull();
    TestBed.resetTestingModule();

    const upload = vi.fn().mockResolvedValue('https://cdn.example.org/bild.png');
    const { fixture, el } = setup(upload);
    await fixture.whenStable();
    const input = el.querySelector<HTMLInputElement>('[data-testid="html-image-file"]')!;
    Object.defineProperty(input, 'files', {
      value: [new File(['x'], 'bild.png')],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(upload).toHaveBeenCalled();
    expect(fixture.componentInstance.html()).toContain('src="https://cdn.example.org/bild.png"');
  });

  it('edits the HTML source and shows the preview', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('[data-testid="html-source-toggle"]')!.click();
    await fixture.whenStable();
    const source = el.querySelector<HTMLTextAreaElement>('[data-testid="html-source"]')!;
    expect(source.value).toContain('Hallo {{name}}');
    source.value = '<h2>Neu {{antrag_id}}</h2>';
    source.dispatchEvent(new Event('input'));
    el.querySelector<HTMLButtonElement>('[data-testid="html-source-toggle"]')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.html()).toContain('<h2>Neu {{antrag_id}}</h2>');

    el.querySelector<HTMLButtonElement>('[data-testid="html-preview-toggle"]')!.click();
    await fixture.whenStable();
    const frame = el.querySelector<HTMLIFrameElement>('[data-testid="html-preview-frame"]')!;
    expect(frame.getAttribute('sandbox')).toBe('allow-same-origin');
    expect(frame.getAttribute('srcdoc')).toContain('<h2>Neu A-1024</h2>');
  });
});
