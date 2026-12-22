import DOMPurify from 'dompurify';
import type { TemplateResult } from 'lit';
import { html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { JsonObject } from '../../workflow-client/src/lib/api/models';
import { renderTemplate } from '../../workflow-client/src/lib/runner/runner-model';

/**
 * Was in einer Seitenvorlage erlaubt ist: Text und seine Gliederung, Tabellen, Bilder und Links.
 * Kein `style` und keine Formulare, und auch kein `class`: Im Shadow DOM träfen die Klassen des
 * Runners (`banner`, `primary`, `sr-only`), eine Vorlage könnte damit Meldungen und Knöpfe nachahmen.
 * Dieselbe Liste steht für PHP in `HtmlSanitizerInterface`; ein Test hält beide gleich.
 */
export const ALLOWED_TAGS =
  'a abbr address article aside b bdi bdo blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s samp section small span strike strong sub summary sup table tbody td tfoot th thead time tr tt u ul var'.split(
    ' ',
  );
export const ALLOWED_ATTR =
  'href src alt title width height colspan rowspan scope lang dir start target align valign bgcolor border cellpadding cellspacing datetime open'.split(
    ' ',
  );

// Eine Seite, die ein Link öffnet, soll nie an die Host-App kommen, was auch immer in der Vorlage steht.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.nodeName === 'A') {
    node.setAttribute('rel', 'noopener');
  }
});

export function sanitizePage(markup: string): string {
  return DOMPurify.sanitize(markup, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
}

/**
 * Seitenvorlage (F-53): Platzhalterwerte werden escapt, danach geht das Ganze durch DOMPurify.
 * Die einzige Stelle im Paket, die HTML aus Definitionen einsetzt (ADR 19); ein Test hält das fest.
 */
export function pageTemplate(body: string, context: JsonObject): TemplateResult {
  return html`${unsafeHTML(sanitizePage(renderTemplate(body, context)))}`;
}
