import { css } from 'lit';

export const runnerStyles = css`
  .page {
    overflow-x: auto;
  }
  .page img {
    max-width: 100%;
    height: auto;
  }
  .check {
    display: flex;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
    min-height: 2.75rem;
  }
  .check input {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    margin: 0;
    accent-color: var(--wfb-primary, auto);
  }
  button.back {
    margin-inline-start: auto;
    border-color: transparent;
    background: transparent;
    color: var(--wfb-primary-fg, inherit);
    text-decoration: underline;
  }
  @container (max-width: 28rem) {
    button.back {
      margin-inline-start: 0;
    }
  }
`;
