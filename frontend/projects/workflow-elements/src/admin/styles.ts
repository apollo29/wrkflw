import { css } from 'lit';

/** Liste neben Formular; schmal steht das Formular darunter. */
export const adminStyles = css`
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
  .pill {
    display: inline-block;
    padding: 0.125rem 0.5rem;
    border: 1px solid var(--_bd, ButtonBorder);
    border-radius: var(--wfb-radius, 0.5rem);
    background: var(--_bg, transparent);
    color: var(--_fg, inherit);
    font-size: 0.875rem;
    font-weight: 400;
  }
  [data-state='active'],
  [data-state='ok'] {
    --_fg: var(--wfb-ok-fg);
    --_bg: var(--wfb-ok-bg);
    --_bd: var(--wfb-ok-bd);
  }
  [data-state='expired'],
  [data-state='error'] {
    --_fg: var(--wfb-err-fg);
    --_bg: var(--wfb-err-bg);
    --_bd: var(--wfb-err-bd);
  }
  .inputs {
    display: grid;
    gap: var(--wfb-space-3, 0.75rem);
  }
  .note {
    padding: var(--wfb-space-3, 0.75rem);
    border: 1px solid var(--wfb-tim-bd, ButtonBorder);
    border-radius: var(--wfb-radius-sm, 0.375rem);
    background: var(--wfb-tim-bg, transparent);
    color: var(--wfb-tim-fg, inherit);
  }
  .areas,
  .inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .areas button[aria-pressed='true'] {
    border-color: var(--wfb-primary, Highlight);
    box-shadow: inset 0 0 0 1px var(--wfb-primary, Highlight);
    font-weight: 600;
  }
  button[data-locked] {
    cursor: not-allowed;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    gap: var(--wfb-space-3, 0.75rem);
    align-items: start;
  }
  /* Auf der Höhe der Eingaben, unter ihrer Beschriftung. */
  .row > .remove {
    margin-block-start: 1.6em;
  }
  .row > .full {
    grid-column: 1 / -1;
  }
  .row.fields {
    grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
  }
  .row.fields,
  .row.condition {
    padding-block-end: var(--wfb-space-3, 0.75rem);
    border-block-end: 1px solid var(--wfb-border, ButtonBorder);
  }
  .row.condition {
    grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  }
  .tree li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
    padding-block-start: 0;
    border: 0;
  }
  .tree [data-depth='1'] {
    padding-inline-start: 1rem;
  }
  .tree [data-depth='2'] {
    padding-inline-start: 2rem;
  }
  .tree li:not([data-depth='0'], [data-depth='1'], [data-depth='2']) {
    padding-inline-start: 3rem;
  }
  .tree button {
    text-align: start;
  }
  .remove {
    min-width: 2.75rem;
    padding: 0.5rem;
  }
  .remove svg {
    display: block;
    width: 1.25rem;
    height: 1.25rem;
    margin-inline: auto;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
  }
  textarea[rows] {
    height: auto;
  }
  summary {
    padding-block: 0.625rem;
    min-height: 2.75rem;
    cursor: pointer;
  }
  .copy {
    display: flex;
    flex-wrap: wrap;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .copy input {
    flex: 1 1 14rem;
    width: auto;
  }
  @container (max-width: 48rem) {
    .layout,
    .columns,
    .row,
    .row.fields,
    .row.condition {
      grid-template-columns: minmax(0, 1fr);
    }
    .row {
      padding-block-end: var(--wfb-space-3, 0.75rem);
      border-block-end: 1px solid var(--wfb-border, ButtonBorder);
    }
    .row > .remove {
      margin: 0;
      justify-self: start;
    }
  }
`;
