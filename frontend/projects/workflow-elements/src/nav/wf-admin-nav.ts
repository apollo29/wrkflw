import { css, html, nothing, type TemplateResult } from 'lit';
import type { Capabilities } from '../../../workflow-client/src/lib/api/models';
import { MESSAGES_ADMIN } from '../admin/messages.de';
import type { WfElementsApi } from '../api';
import { WfElement } from '../element';
import { baseStyles, listStyles } from '../styles';

/** Teile der Verwaltung, wie sie `current` nennt. */
export type WfAdminPage = 'overview' | 'instances' | 'templates' | 'publications' | 'data-sources';

interface Tab {
  readonly page: WfAdminPage;
  readonly url:
    'overviewUrl' | 'instancesUrl' | 'templatesUrl' | 'publicationsUrl' | 'dataSourcesUrl';
  readonly label: string;
  /** Erscheint nur, wenn die Host-App diesen Teil eingerichtet hat. */
  readonly requires?: keyof Capabilities;
}

const TABS: readonly Tab[] = [
  { page: 'overview', url: 'overviewUrl', label: 'nav.workflows' },
  { page: 'instances', url: 'instancesUrl', label: 'nav.instances' },
  { page: 'templates', url: 'templatesUrl', label: 'nav.templates' },
  {
    page: 'publications',
    url: 'publicationsUrl',
    label: 'nav.publications',
    requires: 'publications',
  },
  {
    page: 'data-sources',
    url: 'dataSourcesUrl',
    label: 'nav.dataSources',
    requires: 'dataSources',
  },
];

/**
 * `<wf-admin-nav api-base="/api/wrkflw" current="instances" overview-url="/workflows" …>`: die Bereiche
 * der Verwaltung als gewöhnliche Links. Die Seiten dahinter gehören der Host-App.
 *
 * Ohne Adresse fehlt der Link. «Veröffentlichungen» und «Datenquellen» stehen nur da, wenn
 * `GET /capabilities` sie meldet.
 */
export class WfAdminNav extends WfElement {
  static override readonly styles = [
    baseStyles,
    listStyles,
    css`
      ul {
        display: flex;
        flex-wrap: wrap;
        gap: 0 var(--wfb-space-2, 0.5rem);
        border-block-end: 1px solid var(--wfb-border, ButtonBorder);
      }
      li {
        display: block;
        padding: 0;
        border: 0;
      }
      a {
        display: flex;
        align-items: center;
        min-height: 2.75rem;
        padding-inline: var(--wfb-space-3, 0.75rem);
        border-block-end: 3px solid transparent;
        color: var(--wfb-text-muted, inherit);
        text-decoration: none;
      }
      a:hover {
        color: var(--wfb-text, inherit);
        text-decoration: underline;
      }
      a[aria-current] {
        border-block-end-color: var(--wfb-primary, Highlight);
        color: var(--wfb-text, inherit);
        font-weight: 600;
      }
    `,
  ];

  static override readonly properties = {
    current: {},
    overviewUrl: { attribute: 'overview-url' },
    instancesUrl: { attribute: 'instances-url' },
    templatesUrl: { attribute: 'templates-url' },
    publicationsUrl: { attribute: 'publications-url' },
    dataSourcesUrl: { attribute: 'data-sources-url' },
  };

  declare current: string | null;
  declare overviewUrl: string | null;
  declare instancesUrl: string | null;
  declare templatesUrl: string | null;
  declare publicationsUrl: string | null;
  declare dataSourcesUrl: string | null;

  #api: Pick<WfElementsApi, 'capabilities'> | null = null;
  #load: AbortController | null = null;
  #capabilities: Capabilities | null = null;

  constructor() {
    super();
    this.current = null;
    this.overviewUrl = null;
    this.instancesUrl = null;
    this.templatesUrl = null;
    this.publicationsUrl = null;
    this.dataSourcesUrl = null;
  }

  protected override get catalog(): Readonly<Record<string, string>> {
    return MESSAGES_ADMIN;
  }

  protected override get loaded(): boolean {
    return this.#capabilities !== null;
  }

  /** Fragt neu, welche Teile eingerichtet sind. */
  async refresh(): Promise<void> {
    const api = this.#api;
    if (api === null) {
      return;
    }
    this.#load?.abort();
    const { signal } = (this.#load = new AbortController());
    let capabilities: Capabilities | null = null;
    try {
      capabilities = await api.capabilities(signal);
    } catch {
      // Dann fehlen die beiden Links; den Grund nennt die Seite selbst.
    }
    if (!signal.aborted) {
      this.#capabilities = capabilities;
      this.requestUpdate();
    }
  }

  protected override forget(): void {
    this.#capabilities = null;
  }

  protected override start(): void {
    this.stop();
    this.#api = this.connect();
    void this.refresh();
  }

  protected override stop(): void {
    this.#api = null;
    this.#load?.abort();
    this.#load = null;
  }

  protected override render(): TemplateResult {
    return html`<nav part="nav" aria-label=${this.t('nav.label')}>
      <ul part="list">
        ${TABS.map(({ page, url, label, requires }) => {
          const href = this[url];
          return !href || (requires !== undefined && this.#capabilities?.[requires] !== true)
            ? nothing
            : html`<li part="item">
                <a
                  part=${page === this.current ? 'link link-current' : 'link'}
                  href=${href}
                  aria-current=${page === this.current ? 'page' : nothing}
                  >${this.t(label)}</a
                >
              </li>`;
        })}
      </ul>
    </nav>`;
  }
}
