import { Extension, mergeAttributes, Node } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

/**
 * Platzhalter im Text: Werte `{{feld}}` und Bausteine der Host-App `{{>name}}` (z. B.
 * Textbausteine der Coach-Admin). Lose Klammern wie `{{ x }}` zählen nicht.
 */
export function placeholderMatches(text: string): { index: number; text: string }[] {
  return [...text.matchAll(/\{\{>?[\w.]+\}\}/g)].map((m) => ({ index: m.index, text: m[0] }));
}

/**
 * Zeigt `{{platzhalter}}` und `{{>baustein}}` als Chips an, rein visuell. Der Inhalt (und `getHTML()`) bleibt
 * der Text `{{feld}}`, den die Engine beim Versand ersetzt. Port aus 2.x.
 */
export const PlaceholderHighlight = Extension.create({
  name: 'placeholderHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (!node.isText || typeof node.text !== 'string') {
                return;
              }
              for (const match of placeholderMatches(node.text)) {
                const from = pos + match.index;
                decorations.push(
                  Decoration.inline(from, from + match.text.length, { class: 'wf-ph' }),
                );
              }
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});

/** Inline gestylte Farbe des Knopfs in E-Mails; Tokens wirken in Mail-Clients nicht. */
export const EMAIL_BUTTON_STYLE =
  'display:inline-block;padding:12px 22px;background:#4338ca;color:#ffffff;border-radius:6px;text-decoration:none;font-weight:600;';

/**
 * Adresse eines gespeicherten oder eingefügten Knopfs. Erlaubt sind die üblichen Schemas und
 * Adressen ohne Schema (relativ, Platzhalter); `javascript:` und Ähnliches werden zu `#`. Browser
 * übergehen Leer- und Steuerzeichen im Schema, darum zählt die Adresse ohne sie.
 */
function buttonHref(raw: unknown): string {
  const href = typeof raw === 'string' ? raw : '#';
  // eslint-disable-next-line no-control-regex
  const scheme = /^([^/?#{]*?):/.exec(href.replace(/[\u0000-\u0020]/g, ''))?.[1];
  return scheme === undefined || /^(https?|mailto|tel|sms)$/i.test(scheme) ? href : '#';
}

/**
 * Inhalt für den Editor. Nach einem Knopf am Ende hängt TipTap einen leeren Absatz an, aber erst
 * beim ersten Fokus. Das gälte als Änderung, und ein Klick auf den Knopf liefe ins Leere.
 */
export function editorContent(html: string): string {
  return /<a\s[^>]*data-email-button[^>]*>[^<]*<\/a>\s*$/i.test(html)
    ? `${html}<p></p>`
    : html || '<p></p>';
}

/**
 * E-Mail-tauglicher Knopf (atomarer Block). `getHTML()` liefert einen inline gestylten Link,
 * der auch in E-Mail-Clients funktioniert. Port aus 2.x.
 */
export const EmailButton = Node.create({
  name: 'emailButton',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      label: {
        default: 'Button',
        parseHTML: (el) => el.textContent ?? 'Button',
        renderHTML: () => ({}),
      },
      href: {
        default: '#',
        parseHTML: (el) => buttonHref(el.getAttribute('href')),
        renderHTML: (attributes) => ({ href: buttonHref(attributes['href']) }),
      },
    };
  },

  parseHTML() {
    // Vor der Regel für Links (`a[href]`), sonst wird der Knopf beim Öffnen zum Link.
    return [{ tag: 'a[data-email-button]', priority: 60 }];
  },

  addProseMirrorPlugins() {
    // Der Knopf ist nicht editierbar; einem Klick darauf würde der Browser folgen.
    const stay = (_: unknown, event: Event): boolean => {
      if (event.target instanceof Element && event.target.closest('a[data-email-button]')) {
        event.preventDefault();
      }
      return false;
    };
    return [new Plugin({ props: { handleDOMEvents: { click: stay, auxclick: stay } } })];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'a',
      mergeAttributes(HTMLAttributes, { 'data-email-button': '', style: EMAIL_BUTTON_STYLE }),
      String(node.attrs['label']),
    ];
  },
});

/** Eine Spalte von {@link Columns} – `<td>` im E-Mail-Layout (Port aus 2.x). */
export const Column = Node.create({
  name: 'column',
  content: 'block+',
  isolating: true,
  parseHTML() {
    // Vor der Regel für gewöhnliche Zellen, aber nur im Baustein selbst.
    return [{ tag: 'td[data-column]', priority: 60, context: 'columns/' }];
  },
  renderHTML() {
    return ['td', { 'data-column': '', style: 'width:50%;vertical-align:top;padding:0 8px;' }, 0];
  },
});

/** Die einzige Zeile von {@link Columns}, oder `null` bei anderem Aufbau. */
function columnsRow(table: HTMLElement): HTMLTableRowElement | null {
  const rows = (table as HTMLTableElement).rows;
  const cells = [...(rows[0]?.cells ?? [])];
  return rows.length === 1 && cells.length === 2 && cells.every((c) => c.matches('td[data-column]'))
    ? rows[0]!
    : null;
}

/** «2 Spalten» als E-Mail-sichere Tabelle (`role=presentation`, E-46). */
export const Columns = Node.create({
  name: 'columns',
  group: 'block',
  content: 'column column',
  isolating: true,
  parseHTML() {
    return [
      {
        tag: 'table[data-columns]',
        // Sonst werden die Spalten beim Öffnen zur gewöhnlichen Tabelle mit Rahmen.
        priority: 60,
        // Von Hand geändert (weitere Zeilen, andere Zellen): als Tabelle lesen, nichts verlieren.
        getAttrs: (table) => (columnsRow(table) ? null : false),
        // Ohne die Zeile, sonst macht die Tabellen-Regel daraus eine Tabelle in der Spalte.
        contentElement: (table) => columnsRow(table as HTMLElement) ?? (table as HTMLElement),
      },
    ];
  },
  renderHTML() {
    return [
      'table',
      {
        'data-columns': '',
        role: 'presentation',
        width: '100%',
        style: 'width:100%;border-collapse:collapse;',
      },
      ['tbody', {}, ['tr', {}, 0]],
    ];
  },
});

export const EMAIL_TABLE_STYLE = 'width:100%;border-collapse:collapse;';
export const EMAIL_CELL_STYLE =
  'border:1px solid #d4d4d9;padding:8px 10px;vertical-align:top;text-align:left;';
export const EMAIL_HEADER_BG = 'background:#f4f4f5;';

/**
 * Macht Tabellen E-Mail-tauglich (E-48): Rahmen und Abstände stehen direkt an den Zellen,
 * Spaltenbreiten in Prozent; die `colgroup` des Editors fällt weg. «2 Spalten» und andere
 * Layout-Tabellen (`role=presentation`) bleiben unverändert.
 */
export function emailifyHtml(html: string): string {
  if (!html.includes('<table') || typeof DOMParser === 'undefined') {
    return html;
  }
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  for (const table of Array.from(doc.querySelectorAll('table:not([role="presentation"])'))) {
    table.querySelectorAll('colgroup').forEach((c) => c.remove());
    table.setAttribute('width', '100%');
    table.setAttribute('cellpadding', '0');
    table.setAttribute('cellspacing', '0');
    table.setAttribute('style', EMAIL_TABLE_STYLE);
    for (const row of Array.from(table.querySelectorAll('tr'))) {
      const cells = Array.from(row.children).filter(
        (c) => c.tagName === 'TD' || c.tagName === 'TH',
      );
      const width = cells.length > 0 ? `${Math.round((100 / cells.length) * 100) / 100}%` : '';
      for (const cell of cells) {
        cell.removeAttribute('colwidth');
        cell.setAttribute(
          'style',
          EMAIL_CELL_STYLE + (cell.tagName === 'TH' ? EMAIL_HEADER_BG : '') + `width:${width};`,
        );
      }
    }
  }
  return doc.body.innerHTML;
}

/**
 * Ganzes Dokument für die Vorschau im abgeschotteten `iframe`: weiss wie ein
 * Mailprogramm, damit Inline-Stile (Rahmen, Breiten) genau so erscheinen wie beim Empfänger.
 */
export function previewDocument(body: string): string {
  return (
    '<!doctype html><html><head><meta charset="utf-8"><style>' +
    'body{margin:0;padding:12px 14px;font:14px/1.5 system-ui,sans-serif;color:#18181b;background:#fff;overflow-wrap:anywhere}' +
    'p{margin:0 0 8px}img{max-width:100%;height:auto}a{color:#4f46e5}' +
    '</style></head><body>' +
    body +
    '</body></html>'
  );
}

/** Platzhalter mit Beispielwerten für die Vorschau (E-45); Werte werden escaped. */
export function previewHtml(
  html: string,
  samples: Readonly<Record<string, string>>,
  unknown: (name: string) => string,
): string {
  const escape = (v: string): string =>
    v.replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
    );
  return html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, name: string) =>
    escape(samples[name] ?? unknown(name)),
  );
}
