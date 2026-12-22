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
  [data-state='active'] {
    --_fg: var(--wfb-ok-fg);
    --_bg: var(--wfb-ok-bg);
    --_bd: var(--wfb-ok-bd);
  }
  [data-state='expired'] {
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
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;
