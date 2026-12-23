import { html, svg, type TemplateResult } from 'lit';
import type { EditorKind } from './store';

const cylinder = (x: number, r: number): TemplateResult =>
  svg`<ellipse cx=${x} cy="3.8" rx=${r} ry="1.9" />`;

/** Zeichen der Schritt-Arten aus dem Design-Canvas (viewBox 0 0 16 16). */
const ICONS: Readonly<Record<EditorKind, TemplateResult>> = {
  automatic: svg`<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />`,
  interactive: svg`<rect x="2.5" y="2" width="11" height="12" rx="1.5" /><path d="M5 5.5h6M5 8h6M5 10.5h3.5" />`,
  timer: svg`<circle cx="8" cy="8" r="6" /><path d="M8 4.8V8l2.3 1.5" />`,
  approval: svg`<circle cx="8" cy="8" r="6" /><path d="m5.2 8.2 2 2 3.6-4.2" />`,
  tasks: svg`<path d="m2 4 1.2 1.2L5.5 3M2 8.5l1.2 1.2 2.3-2.2M2 13l1.2 1.2L5.5 12M8 4.2h6M8 8.7h6M8 13.2h6" />`,
  workflow: svg`<circle cx="3.8" cy="8" r="2.2" /><circle cx="12.2" cy="8" r="2.2" /><path d="M6 8h4" />`,
  'data-check': svg`${cylinder(8, 5)}<path d="M3 3.8v8.4c0 1 2.2 1.9 5 1.9s5-.9 5-1.9V3.8M3 8c0 1 2.2 1.9 5 1.9s5-.9 5-1.9" />`,
  'data-write': svg`${cylinder(9.5, 4.5)}<path d="M5 3.8v8.4c0 1 2 1.8 4.5 1.8s4.5-.8 4.5-1.8V3.8M1 9h5.5M4.5 7l2 2-2 2" />`,
  'api-call': svg`<path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4M9 3 7 13" />`,
  'otp-request': svg`<rect x="1.5" y="3.5" width="13" height="9" rx="1.5" /><path d="m2 4.5 6 4.5 6-4.5" />`,
  'otp-verify': svg`<path d="M8 1.5 13 3.5v4c0 3.2-2.2 5.6-5 7-2.8-1.4-5-3.8-5-7v-4z" /><path d="m5.6 8 1.7 1.7L10.6 6.3" />`,
};

/** Rein dekorativ; der Text daneben nennt die Art. */
export const kindIcon = (kind: EditorKind): TemplateResult =>
  html`<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${ICONS[kind]}</svg>`;
