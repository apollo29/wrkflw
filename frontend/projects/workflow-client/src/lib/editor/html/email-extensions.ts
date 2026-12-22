import { Extension, mergeAttributes, Node } from '@tiptap/core';
import Image from '@tiptap/extension-image';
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
 * Prüft gespeicherte und eingefügte Adressen: erlaubt sind die genannten Schemas und Adressen ohne
 * Schema (relativ, Platzhalter), nicht aber `javascript:` und Ähnliches. Browser übergehen Leer-
 * und Steuerzeichen im Schema, darum zählt die Adresse ohne sie.
 */
function hasScheme(address: string, allowed: RegExp): boolean {
  // eslint-disable-next-line no-control-regex
  const scheme = /^([^/?#{]*?):/.exec(address.replace(/[\u0000-\u0020]/g, ''))?.[1];
  return scheme === undefined || allowed.test(scheme);
}

function buttonHref(raw: unknown): string {
  return typeof raw === 'string' && hasScheme(raw, /^(https?|mailto|tel|sms)$/i) ? raw : '#';
}

/** Bilder ohne Daten-URLs und andere Schemas, die in E-Mails nichts verloren haben. */
export const EmailImage = Image.extend({
  parseHTML() {
    return [
      {
        tag: 'img[src]',
        getAttrs: (el) =>
          hasScheme(el.getAttribute('src') ?? '', /^(https?|cid)$/i) ? null : false,
      },
    ];
  },
});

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

/** Vertritt `style`, solange der Browser den Inhalt liest. */
const STYLE = 'data-wf-style';

/** Benennt ein Attribut in allen Tags um; Text und Werte bleiben unberührt. */
function renameAttribute(html: string, from: string, to: string): string {
  const attribute = new RegExp(`"[^"]*"|'[^']*'|([\\s/])${from}(?=\\s*=)`, 'gi');
  return html.replace(/<[a-z](?:"[^"]*"|'[^']*'|[^"'>])*>/gi, (tag) =>
    tag.replace(attribute, (match, before?: string) =>
      before === undefined ? match : before + to,
    ),
  );
}

type HtmlPolicy = { createHTML(html: string): string };
const page = globalThis as unknown as {
  trustedTypes?: { createPolicy(name: string, rules: HtmlPolicy): HtmlPolicy };
};
let policy: HtmlPolicy | undefined;

/**
 * Für Seiten mit `require-trusted-types-for 'script'`. Die Policy prüft nichts: Das HTML landet nur
 * in einem Dokument, das nichts ausführt, und ein Filter verlöre Angaben der Vorlage beim Speichern.
 * Darum bleibt sie in diesem Modul, für andere Skripte der Seite nicht erreichbar.
 */
function trusted(html: string): string {
  policy ??= page.trustedTypes?.createPolicy('wrkflw-html', { createHTML: (s) => s });
  return policy?.createHTML(html) ?? html;
}

/**
 * Liest HTML in ein Dokument, das nichts lädt und nichts ausführt. `style` heisst darin
 * `data-wf-style`: Unter einer Content-Security-Policy ohne `unsafe-inline` wirkt das Attribut
 * nicht, und manche Browser melden jedes einzelne als Verstoss. {@link applyStyles} setzt es um.
 */
export function parseHtml(html: string): HTMLElement {
  const source = `<body>${renameAttribute(html, 'style', STYLE)}</body>`;
  return new DOMParser().parseFromString(trusted(source), 'text/html').body;
}

/** Setzt die Stile aus {@link parseHtml} über das CSSOM, das jede Policy erlaubt. */
export function applyStyles(root: ParentNode): void {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>(`[${STYLE}]`))) {
    el.style.cssText = el.getAttribute(STYLE) ?? '';
    el.removeAttribute(STYLE);
  }
}

/**
 * Macht Tabellen E-Mail-tauglich (E-48): Rahmen und Abstände stehen direkt an den Zellen,
 * Spaltenbreiten in Prozent; die `colgroup` des Editors fällt weg. «2 Spalten» und andere
 * Layout-Tabellen (`role=presentation`) bleiben unverändert.
 */
export function emailifyHtml(html: string): string {
  if (!html.includes('<table') || typeof DOMParser === 'undefined') {
    return html;
  }
  const body = parseHtml(html);
  for (const table of Array.from(body.querySelectorAll('table:not([role="presentation"])'))) {
    table.querySelectorAll('colgroup').forEach((c) => c.remove());
    table.setAttribute('width', '100%');
    table.setAttribute('cellpadding', '0');
    table.setAttribute('cellspacing', '0');
    table.setAttribute(STYLE, EMAIL_TABLE_STYLE);
    for (const row of Array.from(table.querySelectorAll('tr'))) {
      const cells = Array.from(row.children).filter(
        (c) => c.tagName === 'TD' || c.tagName === 'TH',
      );
      const width = cells.length > 0 ? `${Math.round((100 / cells.length) * 100) / 100}%` : '';
      for (const cell of cells) {
        cell.removeAttribute('colwidth');
        cell.setAttribute(
          STYLE,
          EMAIL_CELL_STYLE + (cell.tagName === 'TH' ? EMAIL_HEADER_BG : '') + `width:${width};`,
        );
      }
    }
  }
  return renameAttribute(body.innerHTML, STYLE, 'style');
}

export const PREVIEW_CSS =
  'body{margin:0;padding:12px 14px;font:14px/1.5 system-ui,sans-serif;color:#18181b;background:#fff;overflow-wrap:anywhere}' +
  'p{margin:0 0 8px}img{max-width:100%;height:auto}a{color:#4f46e5}';

/**
 * Ganzes Dokument für die Vorschau im abgeschotteten `iframe`: weiss wie ein
 * Mailprogramm, damit Inline-Stile (Rahmen, Breiten) genau so erscheinen wie beim Empfänger.
 */
export function previewDocument(body: string): string {
  return (
    '<!doctype html><html><head><meta charset="utf-8"><style>' +
    PREVIEW_CSS +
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
  return fillSamples(html, (name) => escape(samples[name] ?? unknown(name)));
}

/** Wie {@link previewHtml} für reinen Text, z. B. den Betreff. */
export function previewText(
  text: string,
  samples: Readonly<Record<string, string>>,
  unknown: (name: string) => string,
): string {
  return fillSamples(text, (name) => samples[name] ?? unknown(name));
}

function fillSamples(text: string, value: (name: string) => string): string {
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, name: string) => value(name));
}
