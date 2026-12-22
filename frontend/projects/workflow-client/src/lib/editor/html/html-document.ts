import { Editor, getSchema, type JSONContent } from '@tiptap/core';
import Image from '@tiptap/extension-image';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { DOMParser as SchemaParser, type Schema } from '@tiptap/pm/model';
import StarterKit from '@tiptap/starter-kit';
import {
  Column,
  Columns,
  EmailButton,
  emailifyHtml,
  PlaceholderHighlight,
} from './email-extensions';

/**
 * Kern des HTML-Editors ohne Framework (TipTap 3): Inhalt, Befehle und Prüfung von Adressen.
 * Angular-Client und Web Components (ADR 19) nutzen denselben.
 */

export type HtmlCommand =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'h2'
  | 'h3'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'left'
  | 'center'
  | 'right'
  | 'clear'
  | 'undo'
  | 'redo'
  | 'rule'
  | 'columns'
  | 'table'
  | 'rowAdd'
  | 'rowDelete'
  | 'colAdd'
  | 'colDelete'
  | 'headerRow'
  | 'tableDelete';

/** Nur http(s), mailto und Platzhalter als Ziel; alles andere wird nicht übernommen. */
export function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (href === '') {
    return null;
  }
  return /^(https?:\/\/|mailto:|\{\{[\w.]+\}\})/i.test(href) ? href : null;
}

/** Bilder nur über `https:` (oder Platzhalter); keine Daten-URLs in E-Mails. */
export function safeImageSrc(raw: string): string | null {
  const src = raw.trim();
  return /^(https:\/\/|\/(?!\/)|\{\{[\w.]+\}\})/i.test(src) ? src : null;
}

/** Erlaubte Namen für «eigener Platzhalter». */
export const PLACEHOLDER_NAME = /^[\w.]+$/;

/**
 * Setzt die Stile aus den `style`-Attributen über das CSSOM. Eine Content-Security-Policy ohne
 * `unsafe-inline` übergeht die Attribute selbst.
 */
export function applyInlineStyles(root: ParentNode): void {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('[style]'))) {
    el.style.cssText = el.getAttribute('style') ?? '';
  }
}

function contentOf(html: string, schema: Schema): JSONContent {
  const { body } = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  // Die Ausrichtung liest TipTap aus `style`.
  applyInlineStyles(body);
  return SchemaParser.fromSchema(schema).parse(body).toJSON() as JSONContent;
}

export interface HtmlEditorOptions {
  readonly element: HTMLElement;
  readonly html: string;
  readonly editable?: boolean;
  /** Grundstile von ProseMirror in den `<head>` schreiben; im Shadow DOM wirken sie dort nicht. */
  readonly injectCSS?: boolean;
  /** Attribute des bearbeitbaren Elements, z. B. sein Name. */
  readonly attributes?: Record<string, string>;
  readonly onUpdate: (html: string) => void;
  readonly onSelectionUpdate: () => void;
}

export function createHtmlEditor(options: HtmlEditorOptions): Editor {
  const extensions = [
    StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Image.configure({
      inline: false,
      allowBase64: false,
      HTMLAttributes: { style: 'max-width:100%;height:auto;' },
    }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    PlaceholderHighlight,
    EmailButton,
    Columns,
    Column,
  ];
  return new Editor({
    element: options.element,
    editable: options.editable ?? true,
    injectCSS: options.injectCSS ?? true,
    editorProps: { attributes: options.attributes ?? {} },
    extensions,
    content: contentOf(options.html, getSchema(extensions)),
    onUpdate: ({ editor }) => options.onUpdate(emailifyHtml(editor.getHTML())),
    onSelectionUpdate: () => options.onSelectionUpdate(),
  });
}

/** Ersetzt den Inhalt, ohne `onUpdate` auszulösen. */
export function setHtml(editor: Editor, html: string): void {
  editor.commands.setContent(contentOf(html, editor.schema), { emitUpdate: false });
}

export function runHtmlCommand(editor: Editor, command: HtmlCommand): void {
  const c = editor.chain().focus();
  switch (command) {
    case 'bold':
      c.toggleBold().run();
      break;
    case 'italic':
      c.toggleItalic().run();
      break;
    case 'underline':
      c.toggleUnderline().run();
      break;
    case 'strike':
      c.toggleStrike().run();
      break;
    case 'h2':
      c.toggleHeading({ level: 2 }).run();
      break;
    case 'h3':
      c.toggleHeading({ level: 3 }).run();
      break;
    case 'bulletList':
      c.toggleBulletList().run();
      break;
    case 'orderedList':
      c.toggleOrderedList().run();
      break;
    case 'blockquote':
      c.toggleBlockquote().run();
      break;
    case 'left':
    case 'center':
    case 'right':
      c.setTextAlign(command).run();
      break;
    case 'clear':
      c.unsetAllMarks().clearNodes().run();
      break;
    case 'undo':
      c.undo().run();
      break;
    case 'redo':
      c.redo().run();
      break;
    case 'rule':
      c.setHorizontalRule().run();
      break;
    case 'columns':
      c.insertContent({
        type: 'columns',
        content: [
          { type: 'column', content: [{ type: 'paragraph' }] },
          { type: 'column', content: [{ type: 'paragraph' }] },
        ],
      }).run();
      break;
    case 'table':
      c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
      break;
    case 'rowAdd':
      c.addRowAfter().run();
      break;
    case 'rowDelete':
      c.deleteRow().run();
      break;
    case 'colAdd':
      c.addColumnAfter().run();
      break;
    case 'colDelete':
      c.deleteColumn().run();
      break;
    case 'headerRow':
      c.toggleHeaderRow().run();
      break;
    case 'tableDelete':
      c.deleteTable().run();
      break;
  }
}
