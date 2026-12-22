import { css } from 'lit';

export const templatesStyles = css`
  .layout {
    display: grid;
    grid-template-columns: minmax(12rem, 1fr) 3fr;
    gap: var(--wfb-space-4, 1rem);
    align-items: start;
  }
  .layout > *,
  .form {
    display: grid;
    gap: var(--wfb-space-4, 1rem);
    min-width: 0;
  }
  .form {
    margin: 0;
  }
  button.link[aria-current='true'] {
    text-decoration: none;
  }
  li:has([aria-current='true']) {
    padding-inline-start: var(--wfb-space-2, 0.5rem);
    border-inline-start: 3px solid var(--wfb-primary, Highlight);
  }
  .add {
    justify-self: start;
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--wfb-space-4, 1rem);
  }
  .field {
    align-content: start;
  }
  .usage ul {
    margin-block-start: var(--wfb-space-2, 0.5rem);
  }
  .usage a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
  }
  @container (max-width: 48rem) {
    .layout,
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;

export const htmlFieldStyles = css`
  .editor {
    border: 1px solid var(--wfb-border-strong, ButtonBorder);
    border-radius: var(--wfb-radius, 0.5rem);
    background: var(--wfb-bg, Field);
    color: var(--wfb-text, FieldText);
  }
  .toolbar,
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: var(--wfb-space-2, 0.5rem);
    padding: var(--wfb-space-2, 0.5rem);
    border-block-end: 1px solid var(--wfb-border, ButtonBorder);
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-1, 0.25rem);
    min-width: 0;
    max-width: 100%;
  }
  .group button {
    min-width: 2.75rem;
    padding-inline: 0.5rem;
  }
  .group select,
  .group input {
    width: 11rem;
    max-width: 100%;
  }
  .bar .field {
    flex: 1 1 12rem;
  }
  button[aria-pressed='true'],
  button[aria-expanded='true'] {
    border-color: var(--wfb-primary, Highlight);
    box-shadow: inset 0 0 0 1px var(--wfb-primary, Highlight);
  }
  svg {
    display: block;
    width: 1.25rem;
    height: 1.25rem;
    margin: auto;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .bold {
    font-weight: 700;
  }
  .italic {
    font-style: italic;
  }
  .underline {
    text-decoration: underline;
  }
  .strike {
    text-decoration: line-through;
  }
  textarea.source {
    display: block;
    min-height: 18rem;
    border: 0;
    resize: vertical;
  }
  .preview {
    display: grid;
    gap: var(--wfb-space-2, 0.5rem);
    margin-block-start: var(--wfb-space-3, 0.75rem);
  }
  iframe {
    display: block;
    width: 100%;
    min-height: 8rem;
    border: 1px solid var(--wfb-border, ButtonBorder);
    border-radius: var(--wfb-radius-sm, 0.375rem);
  }

  /* Was ProseMirror verlangt; TipTap schriebe es in den Kopf der Seite, wo es hier nicht wirkt. */
  .ProseMirror {
    position: relative;
    min-height: 18rem;
    padding: var(--wfb-space-3, 0.75rem);
    white-space: break-spaces;
    overflow-wrap: anywhere;
    font-variant-ligatures: none;
  }
  .ProseMirror:focus-visible {
    outline-offset: -2px;
  }
  .ProseMirror [contenteditable='false'] {
    white-space: normal;
  }
  .ProseMirror-hideselection *::selection {
    background: transparent;
  }
  .ProseMirror-gapcursor {
    position: absolute;
    display: none;
    pointer-events: none;
  }
  .ProseMirror-gapcursor::after {
    content: '';
    position: absolute;
    top: -2px;
    display: block;
    width: 1.25rem;
    border-block-start: 1px solid currentColor;
  }
  .ProseMirror-focused .ProseMirror-gapcursor {
    display: block;
  }
  .ProseMirror-selectednode,
  .selectedCell {
    outline: 2px solid var(--wfb-primary, Highlight);
    outline-offset: -2px;
  }
  .ProseMirror p {
    margin: 0 0 0.5rem;
  }
  .ProseMirror :is(table) {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
  }
  .ProseMirror :is(td, th) {
    padding: 0.5rem;
    border: 1px solid var(--wfb-border-strong, ButtonBorder);
    vertical-align: top;
    text-align: start;
  }
  .ProseMirror img {
    max-width: 100%;
    height: auto;
  }
  .ProseMirror blockquote {
    margin: 0.5rem 0;
    padding-inline-start: 0.75rem;
    border-inline-start: 3px solid var(--wfb-border-strong, ButtonBorder);
  }
  .wf-ph {
    padding: 0 0.25rem;
    border-radius: var(--wfb-radius-sm, 0.25rem);
    background: var(--wfb-primary-soft, Highlight);
    color: var(--wfb-primary-fg, HighlightText);
  }
`;
