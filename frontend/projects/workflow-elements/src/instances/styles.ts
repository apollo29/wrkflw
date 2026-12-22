import { css } from 'lit';

/** Tabelle; schmal steht jede Zeile als Block da, mit der Überschrift der Spalte vor dem Wert. */
export const instancesStyles = css`
  .bar,
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .bar {
    align-items: start;
    justify-content: space-between;
  }
  .filters {
    flex: 1 1 20rem;
    min-width: 0;
  }
  .filters button {
    display: inline-flex;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
    max-width: 100%;
    border-radius: var(--wfb-radius-full, 999px);
    text-align: start;
  }
  .filters button[aria-pressed='true'] {
    border-color: var(--wfb-primary, Highlight);
    box-shadow: inset 0 0 0 1px var(--wfb-primary, Highlight);
    font-weight: 600;
  }
  .dot,
  .square {
    display: inline-block;
    flex: none;
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 50%;
    background: var(--_fg, currentColor);
  }
  .square {
    margin-inline-end: var(--wfb-space-1, 0.25rem);
    border-radius: 0.1875rem;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: var(--wfb-space-1, 0.25rem);
    padding: 0.125rem 0.5rem;
    border: 1px solid var(--_bd, ButtonBorder);
    border-radius: var(--wfb-radius, 0.5rem);
    background: var(--_bg, transparent);
    color: var(--_fg, inherit);
    font-size: 0.875em;
  }

  /* Die Farbe wiederholt nur, was daneben steht. */
  [data-kind='automatic'] {
    --_fg: var(--wfb-auto-fg);
    --_bg: var(--wfb-auto-bg);
    --_bd: var(--wfb-auto-bd);
  }
  [data-kind='interactive'] {
    --_fg: var(--wfb-int-fg);
    --_bg: var(--wfb-int-bg);
    --_bd: var(--wfb-int-bd);
  }
  [data-kind='timer'] {
    --_fg: var(--wfb-tim-fg);
    --_bg: var(--wfb-tim-bg);
    --_bd: var(--wfb-tim-bd);
  }
  [data-kind='ok'] {
    --_fg: var(--wfb-ok-fg);
    --_bg: var(--wfb-ok-bg);
    --_bd: var(--wfb-ok-bd);
  }
  [data-kind='error'] {
    --_fg: var(--wfb-err-fg);
    --_bg: var(--wfb-err-bg);
    --_bd: var(--wfb-err-bd);
  }
  [data-kind='workflow'] {
    --_fg: var(--wfb-wf-fg);
  }
  [data-kind='data-check'] {
    --_fg: var(--wfb-dc-fg);
  }
  [data-kind='data-write'] {
    --_fg: var(--wfb-dw-fg);
  }
  [data-kind='api-call'] {
    --_fg: var(--wfb-api-fg);
  }
  [data-kind='otp-request'],
  [data-kind='otp-verify'] {
    --_fg: var(--wfb-otp-fg);
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }
  th,
  td {
    padding: var(--wfb-space-2, 0.5rem);
    text-align: start;
    vertical-align: top;
  }
  th {
    color: var(--wfb-text-muted, inherit);
    font-size: 0.875em;
  }
  td {
    border-block-start: 1px solid var(--wfb-border, ButtonBorder);
  }
  .labelled .hint,
  .labelled .error {
    display: block;
  }
  .col {
    display: none;
  }
  .row-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--wfb-space-4, 1rem);
  }
  .row-actions .open {
    font-weight: inherit;
  }
  .history {
    display: grid;
    gap: var(--wfb-space-3, 0.75rem);
    justify-items: start;
    padding-block-end: var(--wfb-space-3, 0.75rem);
  }
  .history ol {
    gap: var(--wfb-space-2, 0.5rem);
    width: 100%;
  }
  .history li {
    grid-template-columns: 11rem minmax(0, 1fr);
    padding: 0;
    border: 0;
  }
  .more {
    justify-self: start;
  }

  @container (max-width: 60rem) {
    table,
    tbody,
    tr,
    td {
      display: block;
    }
    thead {
      display: none;
    }
    tr {
      padding-block: var(--wfb-space-3, 0.75rem);
      border-block-start: 1px solid var(--wfb-border, ButtonBorder);
    }
    td {
      padding: var(--wfb-space-1, 0.25rem) 0;
      border: 0;
    }
    .labelled {
      display: grid;
      grid-template-columns: 8rem minmax(0, 1fr);
      gap: var(--wfb-space-2, 0.5rem);
    }
    .col {
      display: block;
      color: var(--wfb-text-muted, inherit);
      font-size: 0.875em;
    }
    .history-row {
      padding-block-start: 0;
      border: 0;
    }
  }
  @container (max-width: 28rem) {
    .history li {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
  }
`;
